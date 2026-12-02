from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import AlertRuleViewSet, AlertViewSet, IncidentViewSet, alerts_status

app_name = "alerts"

router = DefaultRouter()
router.register(r"rules", AlertRuleViewSet, basename="alert-rule")
router.register(r"incidents", IncidentViewSet, basename="incident")
router.register(r"", AlertViewSet, basename="alert")

urlpatterns = [
    path("status/", alerts_status, name="status"),
    path("", include(router.urls)),
]
