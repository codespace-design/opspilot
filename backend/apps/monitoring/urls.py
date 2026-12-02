from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import (
    MetricSnapshotListView,
    PrometheusTargetViewSet,
    container_metrics,
    live_metrics,
    metrics_history,
    monitoring_status,
    scrape_targets,
    trigger_collect,
)

app_name = "monitoring"

router = DefaultRouter()
router.register(r"targets-config", PrometheusTargetViewSet, basename="prometheus-target")

urlpatterns = [
    path("status/", monitoring_status, name="status"),
    path("live/", live_metrics, name="live_metrics"),
    path("history/", metrics_history, name="metrics_history"),
    path("containers/", container_metrics, name="container_metrics"),
    path("targets/", scrape_targets, name="scrape_targets"),
    path("snapshots/", MetricSnapshotListView.as_view(), name="snapshot_list"),
    path("collect/", trigger_collect, name="trigger_collect"),
    path("", include(router.urls)),
]
