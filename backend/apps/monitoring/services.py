from datetime import datetime, timedelta, timezone as dt_timezone
import logging
from typing import Any

from django.conf import settings
import requests

logger = logging.getLogger(__name__)


class PrometheusClient:
    """Thin, fault-tolerant HTTP client for Prometheus instant & range queries."""

    def __init__(self, base_url: str | None = None, timeout: float = 5.0):
        self.base_url = (base_url or getattr(settings, "PROMETHEUS_URL", "http://prometheus:9090")).rstrip("/")
        self.timeout = timeout
        self.session = requests.Session()

    def query(self, promql: str) -> list[dict[str, Any]]:
        resp = self.session.get(
            f"{self.base_url}/api/v1/query",
            params={"query": promql},
            timeout=self.timeout,
        )
        resp.raise_for_status()
        payload = resp.json()
        if payload.get("status") != "success":
            raise RuntimeError(payload.get("error", "Prometheus query failed"))
        return payload.get("data", {}).get("result", [])

    def query_scalar(self, promql: str, default: float | None = None) -> float | None:
        results = self.query(promql)
        if not results:
            return default
        try:
            val = float(results[0]["value"][1])
            if val != val:  # NaN guard
                return default
            return round(val, 2)
        except (KeyError, IndexError, ValueError, TypeError):
            return default

    def query_range(self, promql: str, start: datetime, end: datetime, step: str = "60s") -> list[dict[str, Any]]:
        resp = self.session.get(
            f"{self.base_url}/api/v1/query_range",
            params={
                "query": promql,
                "start": start.timestamp(),
                "end": end.timestamp(),
                "step": step,
            },
            timeout=self.timeout + 3.0,
        )
        resp.raise_for_status()
        payload = resp.json()
        if payload.get("status") != "success":
            raise RuntimeError(payload.get("error", "Prometheus range query failed"))
        return payload.get("data", {}).get("result", [])

    def get_targets(self) -> dict[str, Any]:
        resp = self.session.get(f"{self.base_url}/api/v1/targets", timeout=self.timeout)
        resp.raise_for_status()
        payload = resp.json()
        active = payload.get("data", {}).get("activeTargets", [])
        formatted = [
            {
                "job": t.get("labels", {}).get("job", "unknown"),
                "instance": t.get("labels", {}).get("instance", ""),
                "scrape_url": t.get("scrapeUrl", ""),
                "health": t.get("health", "unknown"),
                "last_scrape": t.get("lastScrape"),
                "last_scrape_duration_ms": round((t.get("lastScrapeDuration") or 0) * 1000, 2),
                "last_error": t.get("lastError", ""),
            }
            for t in active
        ]
        return {"reachable": True, "targets": formatted}

    @staticmethod
    def _inst_filter(instance: str | None) -> str:
        return f'instance="{instance}"' if instance else 'job="node-exporter"'

    def get_host_live_metrics(self, instance: str | None = None) -> dict[str, Any]:
        flt = self._inst_filter(instance)
        cpu_expr = f'100 - (avg(rate(node_cpu_seconds_total{{{flt},mode="idle"}}[1m])) * 100)'
        mem_expr = f'(1 - (sum(node_memory_MemAvailable_bytes{{{flt}}}) / sum(node_memory_MemTotal_bytes{{{flt}}}))) * 100'
        disk_expr = (
            f'max((1 - (node_filesystem_avail_bytes{{{flt},mountpoint="/",fstype!="tmpfs"}} '
            f'/ node_filesystem_size_bytes{{{flt},mountpoint="/",fstype!="tmpfs"}})) * 100)'
        )
        rx_expr = f'sum(rate(node_network_receive_bytes_total{{{flt},device!="lo"}}[1m]))'
        tx_expr = f'sum(rate(node_network_transmit_bytes_total{{{flt},device!="lo"}}[1m]))'
        up_expr = f'max(up{{{flt}}})'
        load_expr = f'avg(node_load1{{{flt}}})'
        uptime_expr = f'max(time() - node_boot_time_seconds{{{flt}}})'

        cpu = self.query_scalar(cpu_expr)
        mem = self.query_scalar(mem_expr)
        disk = self.query_scalar(disk_expr)
        if disk is None:
            # Fallback for environments where rootfs mountpoint differs
            disk = self.query_scalar(
                f'max((1 - (node_filesystem_avail_bytes{{{flt},fstype!~"tmpfs|overlay|squashfs|proc|sysfs"}} '
                f'/ node_filesystem_size_bytes{{{flt},fstype!~"tmpfs|overlay|squashfs|proc|sysfs"}})) * 100)'
            )
        rx = self.query_scalar(rx_expr, 0.0)
        tx = self.query_scalar(tx_expr, 0.0)
        up_val = self.query_scalar(up_expr, 0.0)
        load1 = self.query_scalar(load_expr)
        uptime_sec = self.query_scalar(uptime_expr)

        return {
            "prometheus_reachable": True,
            "instance": instance or "node-exporter:9100",
            "is_up": bool(up_val and up_val >= 1.0),
            "cpu_utilization_pct": cpu if cpu is not None else 0.0,
            "memory_utilization_pct": mem if mem is not None else 0.0,
            "disk_utilization_pct": disk if disk is not None else 0.0,
            "network_rx_bps": int(rx or 0),
            "network_tx_bps": int(tx or 0),
            "load_1m": load1,
            "uptime_seconds": int(uptime_sec) if uptime_sec is not None else None,
            "timestamp": datetime.now(dt_timezone.utc).isoformat(),
        }

    def get_host_history(self, range_minutes: int = 60, instance: str | None = None) -> list[dict[str, Any]]:
        end = datetime.now(dt_timezone.utc)
        start = end - timedelta(minutes=range_minutes)
        step = "15s" if range_minutes <= 15 else ("60s" if range_minutes <= 120 else "300s")
        flt = self._inst_filter(instance)

        queries = {
            "cpu_utilization_pct": f'100 - (avg(rate(node_cpu_seconds_total{{{flt},mode="idle"}}[1m])) * 100)',
            "memory_utilization_pct": f'(1 - (sum(node_memory_MemAvailable_bytes{{{flt}}}) / sum(node_memory_MemTotal_bytes{{{flt}}}))) * 100',
            "disk_utilization_pct": (
                f'max((1 - (node_filesystem_avail_bytes{{{flt},mountpoint="/",fstype!="tmpfs"}} '
                f'/ node_filesystem_size_bytes{{{flt},mountpoint="/",fstype!="tmpfs"}})) * 100)'
            ),
            "network_rx_bps": f'sum(rate(node_network_receive_bytes_total{{{flt},device!="lo"}}[1m]))',
            "network_tx_bps": f'sum(rate(node_network_transmit_bytes_total{{{flt},device!="lo"}}[1m]))',
        }

        series_by_ts: dict[int, dict[str, Any]] = {}
        for key, expr in queries.items():
            try:
                results = self.query_range(expr, start, end, step=step)
            except Exception as exc:
                logger.warning("Range query failed for %s: %s", key, exc)
                continue
            if not results:
                continue
            for ts_raw, val_raw in results[0].get("values", []):
                ts_int = int(float(ts_raw))
                point = series_by_ts.setdefault(
                    ts_int,
                    {
                        "timestamp": datetime.fromtimestamp(ts_int, tz=dt_timezone.utc).isoformat(),
                        "cpu_utilization_pct": 0.0,
                        "memory_utilization_pct": 0.0,
                        "disk_utilization_pct": 0.0,
                        "network_rx_bps": 0,
                        "network_tx_bps": 0,
                    },
                )
                try:
                    num = float(val_raw)
                    if num == num:
                        point[key] = int(num) if "network_" in key else round(num, 2)
                except (ValueError, TypeError):
                    pass

        return [series_by_ts[ts] for ts in sorted(series_by_ts.keys())]

    def get_container_metrics(self) -> list[dict[str, Any]]:
        queries = {
            "cpu_pct": 'sum by (name, id, container_label_com_docker_compose_service) (rate(container_cpu_usage_seconds_total{id=~"/docker/.*|/system.slice/docker-.*"}[1m])) * 100',
            "memory_bytes": 'sum by (name, id, container_label_com_docker_compose_service) (container_memory_working_set_bytes{id=~"/docker/.*|/system.slice/docker-.*"})',
            "network_rx_bps": 'sum by (name, id, container_label_com_docker_compose_service) (rate(container_network_receive_bytes_total{id=~"/docker/.*|/system.slice/docker-.*"}[1m]))',
            "network_tx_bps": 'sum by (name, id, container_label_com_docker_compose_service) (rate(container_network_transmit_bytes_total{id=~"/docker/.*|/system.slice/docker-.*"}[1m]))',
        }

        containers: dict[str, dict[str, Any]] = {}
        for field, expr in queries.items():
            try:
                results = self.query(expr)
            except Exception as exc:
                logger.warning("cAdvisor query failed for %s: %s", field, exc)
                continue
            for item in results:
                metric = item.get("metric", {})
                raw_id = metric.get("id", "")
                name = (
                    metric.get("name")
                    or metric.get("container_label_com_docker_compose_service")
                    or raw_id.split("/")[-1][:12]
                )
                if not name:
                    continue
                entry = containers.setdefault(
                    name,
                    {
                        "name": name,
                        "container_id": raw_id.split("/")[-1][:12],
                        "cpu_pct": 0.0,
                        "memory_mb": 0.0,
                        "network_rx_bps": 0,
                        "network_tx_bps": 0,
                    },
                )
                try:
                    val = float(item["value"][1])
                    if val != val:
                        continue
                    if field == "memory_bytes":
                        entry["memory_mb"] = round(val / (1024 * 1024), 1)
                    elif field == "cpu_pct":
                        entry["cpu_pct"] = round(val, 2)
                    else:
                        entry[field] = int(val)
                except (KeyError, IndexError, ValueError, TypeError):
                    pass

        return sorted(containers.values(), key=lambda c: c["memory_mb"], reverse=True)
