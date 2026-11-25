from django.urls import path
from .views import monitoring_status

app_name = "monitoring"

urlpatterns = [
    path("status/", monitoring_status, name="status"),
]
