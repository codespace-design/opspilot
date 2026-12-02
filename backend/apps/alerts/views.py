from django.db.models import Count
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from apps.accounts.permissions import IsAdmin, IsOperator
from apps.monitoring.services import PrometheusClient
from .models import Alert, AlertRule, Incident
from .serializers import AlertRuleSerializer, AlertSerializer, IncidentSerializer
from .services import ensure_default_rules, evaluate_metrics_against_rules


class AlertRuleViewSet(viewsets.ModelViewSet):
    queryset = AlertRule.objects.all()
    serializer_class = AlertRuleSerializer

    def get_queryset(self):
        ensure_default_rules()
        return super().get_queryset()

    def get_permissions(self):
        if self.action in ["create", "update", "partial_update"]:
            permission_classes_list = [IsOperator]
        elif self.action == "destroy":
            permission_classes_list = [IsAdmin]
        else:
            permission_classes_list = [IsAuthenticated]
        return [p() for p in permission_classes_list]


class IncidentViewSet(viewsets.ModelViewSet):
    queryset = Incident.objects.select_related("alert", "assigned_to").all()
    serializer_class = IncidentSerializer
    http_method_names = ["get", "patch", "put", "head", "options"]

    def get_permissions(self):
        if self.action in ["update", "partial_update"]:
            permission_classes_list = [IsOperator]
        else:
            permission_classes_list = [IsAuthenticated]
        return [p() for p in permission_classes_list]


class AlertViewSet(viewsets.ModelViewSet):
    queryset = Alert.objects.select_related(
        "rule", "resource", "acknowledged_by", "resolved_by", "incident"
    ).all()
    serializer_class = AlertSerializer

    def get_permissions(self):
        if self.action in ["create", "update", "partial_update", "acknowledge", "resolve", "evaluate"]:
            permission_classes_list = [IsOperator]
        elif self.action == "destroy":
            permission_classes_list = [IsAdmin]
        else:
            permission_classes_list = [IsAuthenticated]
        return [p() for p in permission_classes_list]

    def get_queryset(self):
        qs = super().get_queryset()
        alert_status = self.request.query_params.get("status")
        severity = self.request.query_params.get("severity")
        resource_id = self.request.query_params.get("resource_id")

        if alert_status:
            qs = qs.filter(status=alert_status.upper())
        if severity:
            qs = qs.filter(severity=severity.upper())
        if resource_id:
            qs = qs.filter(resource_id=resource_id)
        return qs

    def perform_create(self, serializer):
        alert = serializer.save()
        Incident.objects.get_or_create(alert=alert, defaults={"status": Incident.Status.OPEN})

    @action(detail=True, methods=["post"])
    def acknowledge(self, request, pk=None):
        alert = self.get_object()
        if alert.status == Alert.Status.RESOLVED:
            return Response(
                {"detail": "Resolved alerts cannot be acknowledged."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        alert.status = Alert.Status.ACKNOWLEDGED
        alert.acknowledged_at = timezone.now()
        alert.acknowledged_by = request.user
        alert.save(update_fields=["status", "acknowledged_at", "acknowledged_by"])

        incident = getattr(alert, "incident", None)
        if incident and incident.status == Incident.Status.OPEN:
            incident.status = Incident.Status.INVESTIGATING
            if not incident.assigned_to:
                incident.assigned_to = request.user
            incident.save(update_fields=["status", "assigned_to", "updated_at"])

        return Response(AlertSerializer(alert).data)

    @action(detail=True, methods=["post"])
    def resolve(self, request, pk=None):
        alert = self.get_object()
        alert.status = Alert.Status.RESOLVED
        alert.resolved_at = timezone.now()
        alert.resolved_by = request.user
        alert.save(update_fields=["status", "resolved_at", "resolved_by"])

        incident = getattr(alert, "incident", None)
        if incident:
            incident.status = Incident.Status.RESOLVED
            notes = request.data.get("notes")
            if notes:
                incident.notes = notes
            incident.save(update_fields=["status", "notes", "updated_at"])

        return Response(AlertSerializer(alert).data)

    @action(detail=False, methods=["get"])
    def summary(self, request):
        ensure_default_rules()
        by_status = dict(Alert.objects.values_list("status").annotate(count=Count("id")))
        active_by_severity = dict(
            Alert.objects.filter(status__in=[Alert.Status.ACTIVE, Alert.Status.ACKNOWLEDGED])
            .values_list("severity")
            .annotate(count=Count("id"))
        )
        return Response({
            "total_alerts": Alert.objects.count(),
            "active": by_status.get(Alert.Status.ACTIVE, 0),
            "acknowledged": by_status.get(Alert.Status.ACKNOWLEDGED, 0),
            "resolved": by_status.get(Alert.Status.RESOLVED, 0),
            "open_critical": active_by_severity.get(AlertRule.Severity.CRITICAL, 0),
            "open_warning": active_by_severity.get(AlertRule.Severity.WARNING, 0),
            "enabled_rules": AlertRule.objects.filter(is_enabled=True).count(),
        })

    @action(detail=False, methods=["post"])
    def evaluate(self, request):
        """Evaluate current Prometheus metrics (or custom payload) against enabled AlertRules."""
        metrics = request.data.get("metrics")
        source_label = request.data.get("source_label", "local-host")
        if not metrics:
            client = PrometheusClient()
            try:
                metrics = client.get_host_live_metrics()
            except Exception as exc:
                return Response(
                    {"detail": f"Unable to fetch Prometheus metrics: {exc}"},
                    status=status.HTTP_503_SERVICE_UNAVAILABLE,
                )

        created = evaluate_metrics_against_rules(metrics, resource=None, source_label=source_label)
        return Response({
            "evaluated": True,
            "alerts_created": len(created),
            "alerts": AlertSerializer(created, many=True).data,
        })


@api_view(["GET"])
@permission_classes([AllowAny])
def alerts_status(request):
    return Response({
        "module": "alerts",
        "description": "Alert and Incident Management Module",
        "status": "ready",
        "severities": [s[0] for s in AlertRule.Severity.choices],
        "statuses": [s[0] for s in Alert.Status.choices],
    })
