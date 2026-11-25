from django.urls import path
from .views import auth_status

app_name = "accounts"

urlpatterns = [
    path("status/", auth_status, name="status"),
]
