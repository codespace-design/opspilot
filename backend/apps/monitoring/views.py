from datetime import timedelta
import logging

from django.utils import timezone
from rest_framework import generics, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from apps.accounts.permissions import IsAdmin, IsOperator
from apps.inventory.models import Resource
from .models import MetricSnapshot, PrometheusTarget
from .serializers import MetricSnapshotSerializer, PrometheusTargetSerializer
from .services import PrometheusClient
from .tasks import run_collection_cycle

logger = logging.getLogger(__name__)


def _resolve_instance(resource_id: str | None) -> tuple[str | None, Resource | None]:
    if not resource_id:
        return None, None
    try:
        resource = Resource.objects.get(id=resource_id)
    except Resource.DoesNotExist:
        return None, None
    target = getattr(resource, "prometheus_target", None)
    if target and target.is_active:
        return target.instance_label, resource
    return None, resource


class PrometheusTargetViewSet(viewsets.ModelViewSet):
    queryset = PrometheusTarget.objects.select_related("resource").all()
    serializer_class = PrometheusTargetSerializer

    def get_permissions(self):
        if self.action in ["create", "update", "partial_update"]:
            permission_classes_list = [IsOperator]
        elif self.action == "destroy":
            permission_classes_list = [IsAdmin]
        else:
            permission_classes_list = [IsAuthenticated]
        return [p() for p in permission_classes_list]


class MetricSnapshotListView(generics.ListAPIView):
    serializer_class = MetricSnapshotSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = MetricSnapshot.objects.select_related("resource").all()
        resource_id = self.request.query_params.get("resource_id")
        if resource_id:
            qs = qs.filter(resource_id=resource_id)
        return qs[:120]


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def live_metrics(request):
    resource_id = request.query_params.get("resource_id")
    instance, resource = _resolve_instance(resource_id)
    client = PrometheusClient()
    try:
        data = client.get_host_live_metrics(instance=instance)
        if resource:
            data["resource_id"] = str(resource.id)
            data["resource_name"] = resource.name
        return Response(data)
    except Exception as exc:
        logger.warning("Prometheus live query fallback: %s", exc)
        latest = MetricSnapshot.objects.filter(
            resource=resource if resource else None
        ).first() or MetricSnapshot.objects.first()
        if latest:
            return Response({
                "prometheus_reachable": False,
                "fallback": "database_snapshot",
                "instance": instance or latest.source_label,
                "is_up": latest.is_up,
                "cpu_utilization_pct": latest.cpu_utilization_pct,
                "memory_utilization_pct": latest.memory_utilization_pct,
                "disk_utilization_pct": latest.disk_utilization_pct,
                "network_rx_bps": latest.network_rx_bps,
                "network_tx_bps": latest.network_tx_bps,
                "load_1m": None,
                "uptime_seconds": None,
                "timestamp": latest.timestamp.isoformat(),
                "error": str(exc),
            })
        return Response({
            "prometheus_reachable": False,
            "is_up": False,
            "cpu_utilization_pct": 0.0,
            "memory_utilization_pct": 0.0,
            "disk_utilization_pct": 0.0,
            "network_rx_bps": 0,
            "network_tx_bps": 0,
            "load_1m": None,
            "uptime_seconds": None,
            "timestamp": timezone.now().isoformat(),
            "error": str(exc),
        })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def metrics_history(request):
    range_param = request.query_params.get("range", "1h")
    range_map = {"15m": 15, "1h": 60, "6h": 360, "24h": 1440}
    range_minutes = range_map.get(range_param, 60)

    resource_id = request.query_params.get("resource_id")
    instance, resource = _resolve_instance(resource_id)
    client = PrometheusClient()

    series = []
    source = "prometheus"
    try:
        series = client.get_host_history(range_minutes=range_minutes, instance=instance)
    except Exception as exc:
        logger.warning("Prometheus history query failed: %s", exc)

    if not series:
        source = "snapshots"
        since = timezone.now() - timedelta(minutes=range_minutes)
        qs = MetricSnapshot.objects.filter(timestamp__gte=since)
        if resource:
            qs = qs.filter(resource=resource)
        series = [
            {
                "timestamp": snap.timestamp.isoformat(),
                "cpu_utilization_pct": snap.cpu_utilization_pct,
                "memory_utilization_pct": snap.memory_utilization_pct,
                "disk_utilization_pct": snap.disk_utilization_pct,
                "network_rx_bps": snap.network_rx_bps,
                "network_tx_bps": snap.network_tx_bps,
            }
            for snap in qs.order_by("timestamp")[:120]
        ]

    return Response({
        "range": range_param,
        "source": source,
        "resource_id": str(resource.id) if resource else None,
        "points": series,
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def container_metrics(request):
    client = PrometheusClient()
    try:
        containers = client.get_container_metrics()
        return Response({"prometheus_reachable": True, "containers": containers})
    except Exception as exc:
        logger.warning("Container metrics error: %s", exc)
        return Response({"prometheus_reachable": False, "containers": [], "error": str(exc)})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def scrape_targets(request):
    client = PrometheusClient()
    try:
        data = client.get_targets()
        return Response(data)
    except Exception as exc:
        logger.warning("Prometheus targets query error: %s", exc)
        return Response({"reachable": False, "targets": [], "error": str(exc)})


@api_view(["POST"])
@permission_classes([IsOperator])
def trigger_collect(request):
    summary = run_collection_cycle()
    return Response(summary)


@api_view(["GET"])
@permission_classes([AllowAny])
def monitoring_status(request):
    return Response({
        "module": "monitoring",
        "description": "Monitoring and Metrics Collection Module",
        "status": "ready",
        "exporters": ["prometheus", "node-exporter", "cadvisor"],
    })
