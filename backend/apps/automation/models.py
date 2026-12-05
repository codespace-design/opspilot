import uuid
from django.conf import settings
from django.db import models
from apps.inventory.models import Resource


class AnsiblePlaybook(models.Model):
    """Curated, whitelisted Ansible YAML playbook registered for controlled execution."""

    class RiskLevel(models.TextChoices):
        LOW = 'LOW', 'Low (Read-only)'
        MEDIUM = 'MEDIUM', 'Medium (Cleanup)'
        HIGH = 'HIGH', 'High (State Change)'

    name = models.CharField(max_length=128, unique=True)
    slug = models.SlugField(max_length=128, unique=True)
    description = models.TextField()
    playbook_file = models.CharField(
        max_length=255,
        help_text='Whitelisted YAML filename inside backend/playbooks/',
    )
    allowed_resource_types = models.JSONField(default=list, blank=True)
    default_parameters = models.JSONField(default=dict, blank=True)
    risk_level = models.CharField(
        max_length=20,
        choices=RiskLevel.choices,
        default=RiskLevel.LOW,
    )
    requires_approval = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['id']

    def __str__(self):
        return f"{self.name} ({self.playbook_file})"


class AutomationRequest(models.Model):
    """RBAC approval-gated execution request for a whitelisted Ansible playbook."""

    class Status(models.TextChoices):
        PENDING_APPROVAL = 'PENDING_APPROVAL', 'Pending Approval'
        APPROVED = 'APPROVED', 'Approved'
        RUNNING = 'RUNNING', 'Running'
        SUCCESS = 'SUCCESS', 'Success'
        FAILED = 'FAILED', 'Failed'
        REJECTED = 'REJECTED', 'Rejected'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    playbook = models.ForeignKey(
        AnsiblePlaybook,
        on_delete=models.RESTRICT,
        related_name='requests',
    )
    target_resource = models.ForeignKey(
        Resource,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='automation_requests',
    )
    target_label = models.CharField(max_length=128, default='local-host')
    parameters = models.JSONField(default=dict, blank=True)
    dry_run = models.BooleanField(default=True)
    reason = models.CharField(max_length=255, blank=True, default='')
    requested_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.RESTRICT,
        related_name='requested_automations',
    )
    status = models.CharField(
        max_length=24,
        choices=Status.choices,
        default=Status.PENDING_APPROVAL,
        db_index=True,
    )
    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='approved_automations',
    )
    rejection_reason = models.CharField(max_length=255, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.playbook.name} -> {self.target_label} [{self.status}]"


class AutomationExecutionAudit(models.Model):
    """Immutable audit log capturing exact Ansible CLI return code, stdout, stderr, and duration."""

    request = models.OneToOneField(
        AutomationRequest,
        on_delete=models.CASCADE,
        related_name='audit',
    )
    command_preview = models.CharField(max_length=512, blank=True, default='')
    return_code = models.IntegerField(default=0)
    stdout = models.TextField(blank=True, default='')
    stderr = models.TextField(blank=True, default='')
    duration_ms = models.PositiveIntegerField(default=0)
    executed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-executed_at']

    def __str__(self):
        return f"Audit {self.request_id} rc={self.return_code} ({self.duration_ms}ms)"
