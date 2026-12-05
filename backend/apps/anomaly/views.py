from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from apps.accounts.permissions import IsOperator
from .models import AnomalyEvent, AnomalyModel
from .serializers import AnomalyEventSerializer, AnomalyModelSerializer
from .services import get_anomaly_summary, train_and_detect_anomalies


@api_view(["GET"])
@permission_classes([AllowAny])
def anomaly_status(request):
    return Response({
        "module": "anomaly",
        "description": "Scikit-learn Isolation Forest Anomaly Detection Module",
        "status": "active",
    })


class AnomalyModelViewSet(viewsets.ReadOnlyModelViewSet):
    """Read-only API exposing trained anomaly models and baseline statistics."""

    queryset = AnomalyModel.objects.all()
    serializer_class = AnomalyModelSerializer
    permission_classes = [IsAuthenticated]


class AnomalyEventViewSet(viewsets.ReadOnlyModelViewSet):
    """List and acknowledge detected telemetry anomaly events."""

    queryset = AnomalyEvent.objects.select_related('model', 'resource', 'acknowledged_by').all()
    serializer_class = AnomalyEventSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        ack = self.request.query_params.get('acknowledged')
        severity = self.request.query_params.get('severity')
        source_label = self.request.query_params.get('source_label')
        resource_id = self.request.query_params.get('resource_id')

        if ack is not None:
            if ack.lower() == 'true':
                qs = qs.filter(is_acknowledged=True)
            elif ack.lower() == 'false':
                qs = qs.filter(is_acknowledged=False)
        if severity:
            qs = qs.filter(severity=severity.upper())
        if source_label:
            qs = qs.filter(source_label=source_label)
        if resource_id:
            qs = qs.filter(resource_id=resource_id)
        return qs

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())[:100]
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'], permission_classes=[IsOperator])
    def acknowledge(self, request, pk=None):
        event = self.get_object()
        if not event.is_acknowledged:
            event.is_acknowledged = True
            event.acknowledged_by = request.user
            event.acknowledged_at = timezone.now()
            event.save(update_fields=['is_acknowledged', 'acknowledged_by', 'acknowledged_at'])
        return Response(AnomalyEventSerializer(event).data)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def anomaly_summary(request):
    return Response(get_anomaly_summary())


@api_view(["POST"])
@permission_classes([IsOperator])
def trigger_anomaly_scan(request):
    """Train/refresh Isolation Forest model on recent snapshots and score latest metrics."""
    source_label = request.data.get('source_label') or None
    lookback_hours = int(request.data.get('lookback_hours', 24))
    contamination = float(request.data.get('contamination', 0.08))
    result = train_and_detect_anomalies(
        source_label=source_label,
        lookback_hours=max(1, min(lookback_hours, 168)),
        contamination=max(0.01, min(contamination, 0.35)),
    )
    return Response(result, status=status.HTTP_200_OK)
