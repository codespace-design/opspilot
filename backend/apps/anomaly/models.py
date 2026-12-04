import uuid
from django.conf import settings
from django.db import models
from apps.inventory.models import Resource


class AnomalyModel(models.Model):
    """Trained anomaly detection model metadata and baseline feature bounds."""

    name = models.CharField(max_length=128, unique=True)
    algorithm = models.CharField(max_length=64, default='IsolationForest')
    trained_at = models.DateTimeField(auto_now=True)
    sample_count = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    parameters = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ['-trained_at']

    def __str__(self):
        return f"{self.name} ({self.algorithm}, samples={self.sample_count})"


class AnomalyEvent(models.Model):
    """Detected anomalous telemetry event produced by Isolation Forest analysis."""

    class Severity(models.TextChoices):
        INFO = 'INFO', 'Info'
        WARNING = 'WARNING', 'Warning'
        CRITICAL = 'CRITICAL', 'Critical'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    model = models.ForeignKey(
        AnomalyModel,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='events',
    )
    resource = models.ForeignKey(
        Resource,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='anomaly_events',
    )
    source_label = models.CharField(max_length=128, default='local-host', db_index=True)
    metric_name = models.CharField(max_length=64, db_index=True)
    anomaly_score = models.FloatField(help_text='Normalized IsolationForest decision score [-1.0, 1.0]; negative means outlier.')
    detected_value = models.FloatField()
    expected_range_min = models.FloatField()
    expected_range_max = models.FloatField()
    severity = models.CharField(
        max_length=20,
        choices=Severity.choices,
        default=Severity.WARNING,
        db_index=True,
    )
    summary = models.CharField(max_length=255, blank=True, default='')
    is_acknowledged = models.BooleanField(default=False, db_index=True)
    acknowledged_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='acknowledged_anomalies',
    )
    acknowledged_at = models.DateTimeField(null=True, blank=True)
    detected_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-detected_at']
        indexes = [
            models.Index(fields=['source_label', '-detected_at']),
            models.Index(fields=['is_acknowledged', '-detected_at']),
        ]

    def __str__(self):
        return f"[{self.severity}] {self.source_label} {self.metric_name}={self.detected_value:.2f} (score={self.anomaly_score:.3f})"
