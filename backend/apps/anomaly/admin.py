from django.contrib import admin
from .models import AnomalyEvent, AnomalyModel


@admin.register(AnomalyModel)
class AnomalyModelAdmin(admin.ModelAdmin):
    list_display = ('name', 'algorithm', 'sample_count', 'is_active', 'trained_at')
    list_filter = ('algorithm', 'is_active')


@admin.register(AnomalyEvent)
class AnomalyEventAdmin(admin.ModelAdmin):
    list_display = ('source_label', 'metric_name', 'severity', 'detected_value', 'anomaly_score', 'is_acknowledged', 'detected_at')
    list_filter = ('severity', 'is_acknowledged', 'metric_name')
    search_fields = ('source_label', 'summary')
