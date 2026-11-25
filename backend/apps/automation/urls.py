from django.urls import path
from .views import automation_status

app_name = "automation"

urlpatterns = [
    path("status/", automation_status, name="status"),
]
