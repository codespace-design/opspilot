from django.urls import path
from .views import (
    ConversationSessionDetailView,
    ConversationSessionListCreateView,
    ask_assistant,
    assistant_context,
    assistant_status,
    send_session_message,
)

app_name = "assistant"

urlpatterns = [
    path("status/", assistant_status, name="status"),
    path("context/", assistant_context, name="context"),
    path("ask/", ask_assistant, name="ask"),
    path("sessions/", ConversationSessionListCreateView.as_view(), name="session-list"),
    path("sessions/<uuid:pk>/", ConversationSessionDetailView.as_view(), name="session-detail"),
    path("sessions/<uuid:pk>/messages/", send_session_message, name="session-messages"),
]
