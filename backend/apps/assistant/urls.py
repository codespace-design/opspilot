from django.urls import path
from .views import assistant_status

app_name = "assistant"

urlpatterns = [
    path("status/", assistant_status, name="status"),
]
