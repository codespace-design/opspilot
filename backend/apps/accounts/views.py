from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

@api_view(["GET"])
@permission_classes([AllowAny])
def auth_status(request):
    return Response({
        "module": "accounts",
        "description": "Authentication and User Management Module",
        "status": "ready"
    })
