from django.contrib import admin
from .models import AnsiblePlaybook, AutomationExecutionAudit, AutomationRequest


@admin.register(AnsiblePlaybook)
class AnsiblePlaybookAdmin(admin.ModelAdmin):
    list_display = ('name', 'playbook_file', 'risk_level', 'requires_approval', 'is_active')
    list_filter = ('risk_level', 'is_active')


@admin.register(AutomationRequest)
class AutomationRequestAdmin(admin.ModelAdmin):
    list_display = ('playbook', 'target_label', 'status', 'dry_run', 'requested_by', 'approved_by', 'created_at')
    list_filter = ('status', 'dry_run')


@admin.register(AutomationExecutionAudit)
class AutomationExecutionAuditAdmin(admin.ModelAdmin):
    list_display = ('request', 'return_code', 'duration_ms', 'executed_at')
