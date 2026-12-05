from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from apps.accounts.permissions import IsAdmin, IsOperator
from .models import AnsiblePlaybook, AutomationRequest
from .serializers import AnsiblePlaybookSerializer, AutomationRequestSerializer
from .services import (
    ensure_default_playbooks,
    execute_automation_request,
    get_automation_summary,
    sanitize_parameters,
)
from .tasks import run_automation_playbook


@api_view(["GET"])
@permission_classes([AllowAny])
def automation_status(request):
    return Response({
        "module": "automation",
        "description": "Approval-Gated Ansible Automation & AuditLog Module",
        "status": "active",
    })


class AnsiblePlaybookViewSet(viewsets.ReadOnlyModelViewSet):
    """Read-only catalog of whitelisted Ansible YAML playbooks."""

    serializer_class = AnsiblePlaybookSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        ensure_default_playbooks()
        return AnsiblePlaybook.objects.filter(is_active=True)


class AutomationRequestViewSet(viewsets.ModelViewSet):
    """Create, review, approve/reject, and audit controlled Ansible execution requests."""

    queryset = AutomationRequest.objects.select_related(
        'playbook', 'target_resource', 'requested_by', 'approved_by', 'audit'
    ).all()
    serializer_class = AutomationRequestSerializer
    permission_classes = [IsOperator]
    http_method_names = ['get', 'post', 'head', 'options']

    def get_queryset(self):
        qs = super().get_queryset()
        status_filter = self.request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter.upper())
        return qs

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())[:100]
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    def create(self, request, *args, **kwargs):
        ensure_default_playbooks()
        playbook_id = request.data.get('playbook')
        playbook = AnsiblePlaybook.objects.filter(id=playbook_id, is_active=True).first()
        if not playbook:
            return Response({"detail": "Selected Ansible playbook not found."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            clean_params = sanitize_parameters(request.data.get('parameters') or {})
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        target_resource = None
        target_id = request.data.get('target_resource')
        target_label = 'local-host'
        if target_id:
            from apps.inventory.models import Resource
            target_resource = Resource.objects.filter(id=target_id).first()
            if not target_resource:
                return Response({"detail": "Target resource not found."}, status=status.HTTP_400_BAD_REQUEST)
            target_label = target_resource.name

            allowed = playbook.allowed_resource_types or []
            wants_ssh = (target_resource.metadata or {}).get('transport') == 'ssh'
            if allowed and target_resource.resource_type not in allowed and not wants_ssh:
                return Response(
                    {
                        "detail": (
                            f"Playbook '{playbook.name}' is restricted to {', '.join(allowed)} "
                            f"(cannot run against {target_resource.resource_type} '{target_resource.name}' without SSH)."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

        dry_run = bool(request.data.get('dry_run', True))
        reason = str(request.data.get('reason', '')).strip()[:255]

        req = AutomationRequest.objects.create(
            playbook=playbook,
            target_resource=target_resource,
            target_label=target_label,
            parameters=clean_params,
            dry_run=dry_run,
            reason=reason,
            requested_by=request.user,
            status=AutomationRequest.Status.PENDING_APPROVAL,
        )
        return Response(AutomationRequestSerializer(req).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'], permission_classes=[IsAdmin])
    def approve(self, request, pk=None):
        """Approve pending request (ADMIN only) and run playbook synchronously or via Celery."""
        req = self.get_object()
        if req.status != AutomationRequest.Status.PENDING_APPROVAL:
            return Response(
                {"detail": f"Cannot approve request in status '{req.status}'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        req.status = AutomationRequest.Status.APPROVED
        req.approved_by = request.user
        req.save(update_fields=['status', 'approved_by', 'updated_at'])

        run_async = bool(request.data.get('async', False))
        if run_async:
            run_automation_playbook.delay(str(req.id))
        else:
            execute_automation_request(str(req.id))

        req.refresh_from_db()
        return Response(AutomationRequestSerializer(req).data)

    @action(detail=True, methods=['post'], permission_classes=[IsAdmin])
    def reject(self, request, pk=None):
        """Reject pending request (ADMIN only) with optional reason."""
        req = self.get_object()
        if req.status != AutomationRequest.Status.PENDING_APPROVAL:
            return Response(
                {"detail": f"Cannot reject request in status '{req.status}'."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        req.status = AutomationRequest.Status.REJECTED
        req.approved_by = request.user
        req.rejection_reason = str(request.data.get('reason', 'Rejected by administrator')).strip()[:255]
        req.save(update_fields=['status', 'approved_by', 'rejection_reason', 'updated_at'])
        return Response(AutomationRequestSerializer(req).data)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def automation_summary(request):
    return Response(get_automation_summary())
