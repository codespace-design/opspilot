from django.urls import path
from .views import alerts_status

app_name = "alerts"

urlpatterns = [
    path("status/", alerts_status, name="status"),
]
