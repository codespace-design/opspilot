from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ResourceViewSet, inventory_status

app_name = "inventory"

router = DefaultRouter()
router.register(r"resources", ResourceViewSet, basename="resource")

urlpatterns = [
    path("status/", inventory_status, name="status"),
    path("", include(router.urls)),
]
