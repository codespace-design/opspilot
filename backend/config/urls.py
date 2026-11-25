from django.contrib import admin
from django.urls import path, include
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

urlpatterns = [
    path("admin/", admin.site.urls),
    # Core system endpoints
    path("api/v1/", include("core.urls")),
    # Modular domain APIs
    path("api/v1/auth/", include("apps.accounts.urls")),
    path("api/v1/inventory/", include("apps.inventory.urls")),
    path("api/v1/monitoring/", include("apps.monitoring.urls")),
    path("api/v1/alerts/", include("apps.alerts.urls")),
    path("api/v1/assistant/", include("apps.assistant.urls")),
    path("api/v1/anomaly/", include("apps.anomaly.urls")),
    path("api/v1/automation/", include("apps.automation.urls")),
    # API Documentation (drf-spectacular)
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
]
