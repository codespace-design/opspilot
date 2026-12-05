import logging
from celery import shared_task
from django.utils import timezone

from apps.alerts.services import evaluate_metrics_against_rules
from apps.inventory.models import Resource
from .models import MetricSnapshot, PrometheusTarget
from .services import PrometheusClient

logger = logging.getLogger(__name__)


def run_collection_cycle() -> dict:
    """Collect live metrics from Prometheus, persist MetricSnapshots, and evaluate alert rules."""
    client = PrometheusClient()
    active_targets = list(
        PrometheusTarget.objects.select_related('resource').filter(is_active=True)
    )
    snapshots_created = 0
    alerts_triggered = 0

    has_default_node_exporter = any(
        t.instance_label == 'node-exporter:9100' for t in active_targets
    )
    if active_targets:
        for target in active_targets:
            try:
                metrics = client.get_host_live_metrics(instance=target.instance_label)
            except Exception as exc:
                logger.warning("Prometheus unreachable for target %s: %s", target.instance_label, exc)
                metrics = {
                    "is_up": False,
                    "cpu_utilization_pct": 0.0,
                    "memory_utilization_pct": 0.0,
                    "disk_utilization_pct": 0.0,
                    "network_rx_bps": 0,
                    "network_tx_bps": 0,
                }

            MetricSnapshot.objects.create(
                resource=target.resource,
                source_label=target.resource.name,
                cpu_utilization_pct=metrics["cpu_utilization_pct"],
                memory_utilization_pct=metrics["memory_utilization_pct"],
                disk_utilization_pct=metrics["disk_utilization_pct"],
                network_rx_bps=metrics["network_rx_bps"],
                network_tx_bps=metrics["network_tx_bps"],
                is_up=metrics["is_up"],
            )
            snapshots_created += 1

            # Sync Resource status and last_seen_at
            resource = target.resource
            if metrics["is_up"]:
                resource.last_seen_at = timezone.now()
                if metrics["cpu_utilization_pct"] >= 90 or metrics["memory_utilization_pct"] >= 90:
                    resource.status = Resource.ResourceStatus.CRITICAL
                elif metrics["cpu_utilization_pct"] >= 75 or metrics["memory_utilization_pct"] >= 80:
                    resource.status = Resource.ResourceStatus.WARNING
                else:
                    resource.status = Resource.ResourceStatus.ONLINE
            else:
                resource.status = Resource.ResourceStatus.OFFLINE
            resource.save(update_fields=["last_seen_at", "status", "updated_at"])

            created = evaluate_metrics_against_rules(
                metrics, resource=resource, source_label=resource.name
            )
            alerts_triggered += len(created)

    if not has_default_node_exporter:
        # Always collect default local-host Node Exporter metrics alongside custom targets
        try:
            metrics = client.get_host_live_metrics()
        except Exception as exc:
            logger.warning("Prometheus unreachable for local-host: %s", exc)
            return {
                "snapshots_created": snapshots_created,
                "alerts_triggered": alerts_triggered,
                "prometheus_reachable": False,
                "error": str(exc),
            }

        MetricSnapshot.objects.create(
            resource=None,
            source_label="local-host",
            cpu_utilization_pct=metrics["cpu_utilization_pct"],
            memory_utilization_pct=metrics["memory_utilization_pct"],
            disk_utilization_pct=metrics["disk_utilization_pct"],
            network_rx_bps=metrics["network_rx_bps"],
            network_tx_bps=metrics["network_tx_bps"],
            is_up=metrics["is_up"],
        )
        snapshots_created += 1
        created = evaluate_metrics_against_rules(metrics, resource=None, source_label="local-host")
        alerts_triggered += len(created)

    return {
        "snapshots_created": snapshots_created,
        "alerts_triggered": alerts_triggered,
        "prometheus_reachable": True,
    }


@shared_task(name="apps.monitoring.tasks.collect_metric_snapshots")
def collect_metric_snapshots():
    return run_collection_cycle()
