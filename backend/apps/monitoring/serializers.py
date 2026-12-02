from rest_framework import serializers
from .models import PrometheusTarget, MetricSnapshot


class PrometheusTargetSerializer(serializers.ModelSerializer):
    resource_name = serializers.CharField(source='resource.name', read_only=True)

    class Meta:
        model = PrometheusTarget
        fields = [
            'id',
            'resource',
            'resource_name',
            'job_name',
            'scrape_url',
            'instance_label',
            'exporter_type',
            'is_active',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class MetricSnapshotSerializer(serializers.ModelSerializer):
    resource_name = serializers.CharField(source='resource.name', read_only=True, default=None)

    class Meta:
        model = MetricSnapshot
        fields = [
            'id',
            'resource',
            'resource_name',
            'source_label',
            'timestamp',
            'cpu_utilization_pct',
            'memory_utilization_pct',
            'disk_utilization_pct',
            'network_rx_bps',
            'network_tx_bps',
            'is_up',
        ]
