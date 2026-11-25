from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

@api_view(["GET"])
@permission_classes([AllowAny])
def automation_status(request):
    return Response({
        "module": "automation",
        "description": "Infrastructure Automation and Ansible Playbooks Module",
        "status": "ready"
    })
