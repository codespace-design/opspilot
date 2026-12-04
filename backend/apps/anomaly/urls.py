from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import (
    AnomalyEventViewSet,
    AnomalyModelViewSet,
    anomaly_status,
    anomaly_summary,
    trigger_anomaly_scan,
)

app_name = "anomaly"

router = DefaultRouter()
router.register(r"models", AnomalyModelViewSet, basename="anomaly-model")
router.register(r"events", AnomalyEventViewSet, basename="anomaly-event")

urlpatterns = [
    path("status/", anomaly_status, name="status"),
    path("summary/", anomaly_summary, name="summary"),
    path("scan/", trigger_anomaly_scan, name="scan"),
    path("", include(router.urls)),
]
