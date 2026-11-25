from rest_framework import status, generics
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView
from .models import User
from .serializers import (
    OpsPilotTokenObtainPairSerializer, 
    UserRegistrationSerializer, 
    UserSerializer
)
from .permissions import IsAdmin

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = OpsPilotTokenObtainPairSerializer


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = UserRegistrationSerializer
    permission_classes = [AllowAny]


class CurrentUserView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


class UserListView(generics.ListAPIView):
    queryset = User.objects.all().order_by('-date_joined')
    serializer_class = UserSerializer
    permission_classes = [IsAdmin]


@api_view(["GET"])
@permission_classes([AllowAny])
def auth_status(request):
    return Response({
        "module": "accounts",
        "description": "Authentication and User Management Module",
        "status": "ready",
        "roles": [r[0] for r in User.Role.choices]
    })
