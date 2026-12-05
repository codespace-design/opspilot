from rest_framework import serializers
from .models import AnsiblePlaybook, AutomationExecutionAudit, AutomationRequest


class AnsiblePlaybookSerializer(serializers.ModelSerializer):
    class Meta:
        model = AnsiblePlaybook
        fields = [
            'id',
            'name',
            'slug',
            'description',
            'playbook_file',
            'allowed_resource_types',
            'default_parameters',
            'risk_level',
            'requires_approval',
            'is_active',
            'created_at',
        ]
        read_only_fields = fields


class AutomationExecutionAuditSerializer(serializers.ModelSerializer):
    class Meta:
        model = AutomationExecutionAudit
        fields = [
            'id',
            'command_preview',
            'return_code',
            'stdout',
            'stderr',
            'duration_ms',
            'executed_at',
        ]
        read_only_fields = fields


class AutomationRequestSerializer(serializers.ModelSerializer):
    playbook_name = serializers.CharField(source='playbook.name', read_only=True)
    playbook_file = serializers.CharField(source='playbook.playbook_file', read_only=True)
    risk_level = serializers.CharField(source='playbook.risk_level', read_only=True)
    target_resource_name = serializers.CharField(
        source='target_resource.name', read_only=True, default=None
    )
    requested_by_username = serializers.CharField(source='requested_by.username', read_only=True)
    approved_by_username = serializers.CharField(
        source='approved_by.username', read_only=True, default=None
    )
    audit = AutomationExecutionAuditSerializer(read_only=True)

    class Meta:
        model = AutomationRequest
        fields = [
            'id',
            'playbook',
            'playbook_name',
            'playbook_file',
            'risk_level',
            'target_resource',
            'target_resource_name',
            'target_label',
            'parameters',
            'dry_run',
            'reason',
            'requested_by',
            'requested_by_username',
            'status',
            'approved_by',
            'approved_by_username',
            'rejection_reason',
            'audit',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'requested_by',
            'status',
            'approved_by',
            'rejection_reason',
            'audit',
            'created_at',
            'updated_at',
        ]
