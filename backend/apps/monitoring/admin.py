from django.contrib import admin
from .models import MetricSnapshot, PrometheusTarget


@admin.register(PrometheusTarget)
class PrometheusTargetAdmin(admin.ModelAdmin):
    list_display = ('resource', 'job_name', 'scrape_url', 'instance_label', 'exporter_type', 'is_active')
    list_filter = ('exporter_type', 'is_active', 'job_name')
    search_fields = ('resource__name', 'scrape_url', 'instance_label')


@admin.register(MetricSnapshot)
class MetricSnapshotAdmin(admin.ModelAdmin):
    list_display = ('source_label', 'cpu_utilization_pct', 'memory_utilization_pct', 'disk_utilization_pct', 'is_up', 'timestamp')
    list_filter = ('source_label', 'is_up')
