import uuid
from django.conf import settings
from django.db import models
from apps.inventory.models import Resource


class AlertRule(models.Model):
    class Operator(models.TextChoices):
        GT = 'GT', 'Greater Than (>)'
        GTE = 'GTE', 'Greater or Equal (>=)'
        LT = 'LT', 'Less Than (<)'
        LTE = 'LTE', 'Less or Equal (<=)'
        EQ = 'EQ', 'Equal (==)'

    class Severity(models.TextChoices):
        CRITICAL = 'CRITICAL', 'Critical'
        WARNING = 'WARNING', 'Warning'
        INFO = 'INFO', 'Info'

    class MetricName(models.TextChoices):
        CPU = 'cpu_utilization_pct', 'CPU Utilization (%)'
        MEMORY = 'memory_utilization_pct', 'Memory Utilization (%)'
        DISK = 'disk_utilization_pct', 'Disk Utilization (%)'
        IS_UP = 'is_up', 'Host Availability (1=Up, 0=Down)'

    name = models.CharField(max_length=128, unique=True)
    metric_name = models.CharField(
        max_length=64,
        choices=MetricName.choices,
        default=MetricName.CPU,
    )
    operator = models.CharField(
        max_length=10,
        choices=Operator.choices,
        default=Operator.GT,
    )
    threshold = models.FloatField()
    duration_seconds = models.PositiveIntegerField(default=60)
    severity = models.CharField(
        max_length=20,
        choices=Severity.choices,
        default=Severity.WARNING,
    )
    is_enabled = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['id']

    def __str__(self):
        return f"{self.name} ({self.metric_name} {self.operator} {self.threshold})"


class Alert(models.Model):
    class Status(models.TextChoices):
        ACTIVE = 'ACTIVE', 'Active'
        ACKNOWLEDGED = 'ACKNOWLEDGED', 'Acknowledged'
        RESOLVED = 'RESOLVED', 'Resolved'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    rule = models.ForeignKey(
        AlertRule,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='alerts',
    )
    resource = models.ForeignKey(
        Resource,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='alerts',
    )
    source_label = models.CharField(max_length=128, default='local-host', db_index=True)
    severity = models.CharField(
        max_length=20,
        choices=AlertRule.Severity.choices,
        default=AlertRule.Severity.WARNING,
        db_index=True,
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.ACTIVE,
        db_index=True,
    )
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True, default='')
    triggered_value = models.FloatField(default=0.0)
    triggered_at = models.DateTimeField(auto_now_add=True, db_index=True)
    acknowledged_at = models.DateTimeField(null=True, blank=True)
    acknowledged_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='acknowledged_alerts',
    )
    resolved_at = models.DateTimeField(null=True, blank=True)
    resolved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='resolved_alerts',
    )

    class Meta:
        ordering = ['-triggered_at']

    def __str__(self):
        return f"[{self.severity}] {self.title} ({self.status})"


class Incident(models.Model):
    class Status(models.TextChoices):
        OPEN = 'OPEN', 'Open'
        INVESTIGATING = 'INVESTIGATING', 'Investigating'
        REMEDIATING = 'REMEDIATING', 'Remediating'
        RESOLVED = 'RESOLVED', 'Resolved'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    alert = models.OneToOneField(Alert, on_delete=models.CASCADE, related_name='incident')
    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_incidents',
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.OPEN,
    )
    notes = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Incident for {self.alert.title} ({self.status})"
