from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import ConversationSession
from .serializers import (
    AskAssistantSerializer,
    ChatMessageSerializer,
    ConversationSessionDetailSerializer,
    ConversationSessionListSerializer,
)
from .services import gather_infrastructure_context, process_assistant_turn


@api_view(["GET"])
@permission_classes([AllowAny])
def assistant_status(request):
    return Response({
        "module": "assistant",
        "description": "Raven AI Infrastructure Troubleshooting Assistant Module",
        "status": "active",
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def assistant_context(request):
    """Return attached live telemetry, inventory, alert, and anomaly snapshot."""
    resource_id = request.query_params.get('resource_id') or None
    return Response(gather_infrastructure_context(resource_id=resource_id))


class ConversationSessionListCreateView(generics.ListCreateAPIView):
    """List current user's assistant sessions or create a new troubleshooting session."""

    serializer_class = ConversationSessionListSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return ConversationSession.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class ConversationSessionDetailView(generics.RetrieveDestroyAPIView):
    """Retrieve full message history or delete a user-owned troubleshooting session."""

    serializer_class = ConversationSessionDetailSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return ConversationSession.objects.filter(user=self.request.user).prefetch_related('messages')


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def send_session_message(request, pk):
    """Post a message into an existing user session and get grounded assistant diagnostics."""
    session = ConversationSession.objects.filter(id=pk, user=request.user).first()
    if not session:
        return Response({"detail": "Conversation session not found."}, status=status.HTTP_404_NOT_FOUND)

    serializer = AskAssistantSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    result = process_assistant_turn(
        session=session,
        content=serializer.validated_data['content'],
        resource_id=serializer.validated_data.get('resource_id'),
    )
    return Response(
        {
            "session_id": str(session.id),
            "session_title": session.title,
            "user_message": ChatMessageSerializer(result['user_message']).data,
            "assistant_message": ChatMessageSerializer(result['assistant_message']).data,
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def ask_assistant(request):
    """One-shot conversational ask endpoint that reuses session_id or creates a session."""
    serializer = AskAssistantSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    session_id = serializer.validated_data.get('session_id')
    if session_id:
        session = ConversationSession.objects.filter(id=session_id, user=request.user).first()
        if not session:
            return Response({"detail": "Conversation session not found."}, status=status.HTTP_404_NOT_FOUND)
    else:
        session = ConversationSession.objects.create(user=request.user)

    result = process_assistant_turn(
        session=session,
        content=serializer.validated_data['content'],
        resource_id=serializer.validated_data.get('resource_id'),
    )
    return Response(
        {
            "session_id": str(session.id),
            "session_title": session.title,
            "user_message": ChatMessageSerializer(result['user_message']).data,
            "assistant_message": ChatMessageSerializer(result['assistant_message']).data,
        },
        status=status.HTTP_201_CREATED,
    )
