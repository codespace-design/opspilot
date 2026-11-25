from django.urls import path
from .views import anomaly_status

app_name = "anomaly"

urlpatterns = [
    path("status/", anomaly_status, name="status"),
]
