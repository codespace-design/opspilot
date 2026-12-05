from django.utils import timezone
from django.db.models import Count
from rest_framework import viewsets, status
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from .models import Credential, Resource
from .serializers import CredentialSerializer, ResourceSerializer, ResourceCreateUpdateSerializer
from apps.accounts.permissions import IsOperator, IsAdmin

class ResourceViewSet(viewsets.ModelViewSet):
    """
    CRUD ViewSet for managing Infrastructure Resources:
    Linux Servers, Proxmox VMs, Docker Containers, AWS EC2 Instances.
    """
    queryset = Resource.objects.all()

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return ResourceCreateUpdateSerializer
        return ResourceSerializer

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'ping', 'credentials']:
            permission_classes = [IsOperator]
        elif self.action == 'destroy':
            permission_classes = [IsAdmin]
        else:
            permission_classes = [IsAuthenticated]
        return [permission() for permission in permission_classes]

    def get_queryset(self):
        qs = super().get_queryset()
        resource_type = self.request.query_params.get('type')
        res_status = self.request.query_params.get('status')
        search = self.request.query_params.get('search')

        if resource_type:
            qs = qs.filter(resource_type=resource_type.upper())
        if res_status:
            qs = qs.filter(status=res_status.upper())
        if search:
            qs = qs.filter(name__icontains=search) | qs.filter(ip_address__icontains=search)
        return qs

    @action(detail=False, methods=['get'])
    def summary(self, request):
        """Returns aggregate resource metrics and status counts for the dashboard."""
        total = Resource.objects.count()
        by_type = dict(Resource.objects.values_list('resource_type').annotate(count=Count('id')))
        by_status = dict(Resource.objects.values_list('status').annotate(count=Count('id')))

        return Response({
            "total_resources": total,
            "by_type": {
                "LINUX_SERVER": by_type.get('LINUX_SERVER', 0),
                "PROXMOX_VM": by_type.get('PROXMOX_VM', 0),
                "DOCKER_CONTAINER": by_type.get('DOCKER_CONTAINER', 0),
                "AWS_EC2": by_type.get('AWS_EC2', 0),
            },
            "by_status": {
                "ONLINE": by_status.get('ONLINE', 0),
                "WARNING": by_status.get('WARNING', 0),
                "CRITICAL": by_status.get('CRITICAL', 0),
                "OFFLINE": by_status.get('OFFLINE', 0),
            }
        })

    @action(detail=True, methods=['post'])
    def ping(self, request, pk=None):
        """Simulate pinging the resource to refresh its status and last_seen timestamp."""
        resource = self.get_object()
        resource.last_seen_at = timezone.now()
        resource.status = Resource.ResourceStatus.ONLINE
        resource.save()
        return Response({
            "status": "success",
            "message": f"Resource {resource.name} is reachable.",
            "last_seen_at": resource.last_seen_at
        })

    @action(detail=True, methods=['post'])
    def credentials(self, request, pk=None):
        """Attach or update SSH/API credentials directly for a Resource."""
        resource = self.get_object()
        auth_type = str(request.data.get('auth_type', Credential.AuthType.PASSWORD)).upper()
        if auth_type not in Credential.AuthType.values:
            return Response({"detail": f"Invalid auth_type '{auth_type}'."}, status=status.HTTP_400_BAD_REQUEST)

        username = str(request.data.get('username', '')).strip()
        secret = str(request.data.get('secret', '')).strip()
        if not username or not secret:
            return Response(
                {"detail": "Both username and secret (password or key) are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        cred, _ = Credential.objects.update_or_create(
            resource=resource,
            auth_type=auth_type,
            defaults={
                'username': username[:100],
                'encrypted_secret': secret,
            },
        )
        return Response(CredentialSerializer(cred).data, status=status.HTTP_201_CREATED)


@api_view(["GET"])
@permission_classes([AllowAny])
def inventory_status(request):
    return Response({
        "module": "inventory",
        "description": "Infrastructure Inventory Management Module",
        "status": "ready",
        "supported_types": [t[0] for t in Resource.ResourceType.choices]
    })
