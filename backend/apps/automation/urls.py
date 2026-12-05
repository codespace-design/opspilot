from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import (
    AnsiblePlaybookViewSet,
    AutomationRequestViewSet,
    automation_status,
    automation_summary,
)

app_name = "automation"

router = DefaultRouter()
router.register(r"playbooks", AnsiblePlaybookViewSet, basename="playbook")
router.register(r"requests", AutomationRequestViewSet, basename="automation-request")

urlpatterns = [
    path("status/", automation_status, name="status"),
    path("summary/", automation_summary, name="summary"),
    path("", include(router.urls)),
]
