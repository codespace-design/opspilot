from rest_framework import serializers
from .models import AnomalyEvent, AnomalyModel


class AnomalyModelSerializer(serializers.ModelSerializer):
    class Meta:
        model = AnomalyModel
        fields = [
            'id',
            'name',
            'algorithm',
            'trained_at',
            'sample_count',
            'is_active',
            'parameters',
        ]
        read_only_fields = ['id', 'trained_at']


class AnomalyEventSerializer(serializers.ModelSerializer):
    model_name = serializers.CharField(source='model.name', read_only=True, default=None)
    resource_name = serializers.CharField(source='resource.name', read_only=True, default=None)
    acknowledged_by_username = serializers.CharField(
        source='acknowledged_by.username', read_only=True, default=None
    )

    class Meta:
        model = AnomalyEvent
        fields = [
            'id',
            'model',
            'model_name',
            'resource',
            'resource_name',
            'source_label',
            'metric_name',
            'anomaly_score',
            'detected_value',
            'expected_range_min',
            'expected_range_max',
            'severity',
            'summary',
            'is_acknowledged',
            'acknowledged_by',
            'acknowledged_by_username',
            'acknowledged_at',
            'detected_at',
        ]
        read_only_fields = [
            'id',
            'model',
            'resource',
            'source_label',
            'metric_name',
            'anomaly_score',
            'detected_value',
            'expected_range_min',
            'expected_range_max',
            'severity',
            'summary',
            'acknowledged_by',
            'acknowledged_at',
            'detected_at',
        ]
