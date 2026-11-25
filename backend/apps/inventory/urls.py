from django.urls import path
from .views import inventory_status

app_name = "inventory"

urlpatterns = [
    path("status/", inventory_status, name="status"),
]
