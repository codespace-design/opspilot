from rest_framework import serializers
from .models import AlertRule, Alert, Incident


class AlertRuleSerializer(serializers.ModelSerializer):
    class Meta:
        model = AlertRule
        fields = [
            'id',
            'name',
            'metric_name',
            'operator',
            'threshold',
            'duration_seconds',
            'severity',
            'is_enabled',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class IncidentSerializer(serializers.ModelSerializer):
    alert_title = serializers.CharField(source='alert.title', read_only=True)
    alert_severity = serializers.CharField(source='alert.severity', read_only=True)
    assigned_to_username = serializers.CharField(
        source='assigned_to.username', read_only=True, default=None
    )

    class Meta:
        model = Incident
        fields = [
            'id',
            'alert',
            'alert_title',
            'alert_severity',
            'assigned_to',
            'assigned_to_username',
            'status',
            'notes',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'alert', 'created_at', 'updated_at']


class AlertSerializer(serializers.ModelSerializer):
    rule_name = serializers.CharField(source='rule.name', read_only=True, default=None)
    resource_name = serializers.CharField(source='resource.name', read_only=True, default=None)
    acknowledged_by_username = serializers.CharField(
        source='acknowledged_by.username', read_only=True, default=None
    )
    resolved_by_username = serializers.CharField(
        source='resolved_by.username', read_only=True, default=None
    )
    incident_id = serializers.UUIDField(source='incident.id', read_only=True, default=None)

    class Meta:
        model = Alert
        fields = [
            'id',
            'rule',
            'rule_name',
            'resource',
            'resource_name',
            'source_label',
            'severity',
            'status',
            'title',
            'description',
            'triggered_value',
            'triggered_at',
            'acknowledged_at',
            'acknowledged_by',
            'acknowledged_by_username',
            'resolved_at',
            'resolved_by',
            'resolved_by_username',
            'incident_id',
        ]
        read_only_fields = [
            'id',
            'triggered_at',
            'acknowledged_at',
            'acknowledged_by',
            'resolved_at',
            'resolved_by',
        ]
