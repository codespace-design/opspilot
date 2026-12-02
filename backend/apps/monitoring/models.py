from django.db import models
from django.utils import timezone
from apps.inventory.models import Resource


class PrometheusTarget(models.Model):
    class ExporterType(models.TextChoices):
        NODE_EXPORTER = 'NODE_EXPORTER', 'Node Exporter'
        CADVISOR = 'CADVISOR', 'cAdvisor'
        PROMETHEUS = 'PROMETHEUS', 'Prometheus'

    resource = models.OneToOneField(
        Resource,
        on_delete=models.CASCADE,
        related_name='prometheus_target',
    )
    job_name = models.CharField(max_length=64, default='node-exporter')
    scrape_url = models.CharField(max_length=255, help_text='Host:port or full metrics URL')
    instance_label = models.CharField(
        max_length=255,
        default='node-exporter:9100',
        help_text='Prometheus instance label used to filter metrics for this resource',
    )
    exporter_type = models.CharField(
        max_length=30,
        choices=ExporterType.choices,
        default=ExporterType.NODE_EXPORTER,
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.resource.name} -> {self.job_name} ({self.instance_label})"


class MetricSnapshot(models.Model):
    resource = models.ForeignKey(
        Resource,
        on_delete=models.CASCADE,
        related_name='metric_snapshots',
        null=True,
        blank=True,
    )
    source_label = models.CharField(max_length=128, default='local-host', db_index=True)
    timestamp = models.DateTimeField(default=timezone.now, db_index=True)
    cpu_utilization_pct = models.FloatField(default=0.0)
    memory_utilization_pct = models.FloatField(default=0.0)
    disk_utilization_pct = models.FloatField(default=0.0)
    network_rx_bps = models.BigIntegerField(default=0)
    network_tx_bps = models.BigIntegerField(default=0)
    is_up = models.BooleanField(default=True)

    class Meta:
        ordering = ['-timestamp']
        indexes = [
            models.Index(fields=['source_label', '-timestamp']),
        ]

    def __str__(self):
        return f"{self.source_label} @ {self.timestamp:%Y-%m-%d %H:%M:%S} (CPU {self.cpu_utilization_pct:.1f}%)"
