from django.contrib import admin
from .models import Alert, AlertRule, Incident


@admin.register(AlertRule)
class AlertRuleAdmin(admin.ModelAdmin):
    list_display = ('name', 'metric_name', 'operator', 'threshold', 'severity', 'is_enabled')
    list_filter = ('severity', 'is_enabled', 'metric_name')


@admin.register(Alert)
class AlertAdmin(admin.ModelAdmin):
    list_display = ('title', 'source_label', 'severity', 'status', 'triggered_value', 'triggered_at')
    list_filter = ('severity', 'status')
    search_fields = ('title', 'source_label')


@admin.register(Incident)
class IncidentAdmin(admin.ModelAdmin):
    list_display = ('alert', 'status', 'assigned_to', 'created_at', 'updated_at')
    list_filter = ('status',)
