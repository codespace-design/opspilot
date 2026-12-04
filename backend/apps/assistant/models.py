import uuid
from django.conf import settings
from django.db import models


class ConversationSession(models.Model):
    """Persistent conversational troubleshooting session owned by an authenticated user."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='assistant_sessions',
    )
    title = models.CharField(max_length=255, default='Troubleshooting Session')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at']

    def __str__(self):
        return f"{self.title} ({self.user.username})"


class ChatMessage(models.Model):
    """Individual user, assistant, or system message with grounded infrastructure evidence."""

    class Sender(models.TextChoices):
        USER = 'USER', 'User'
        ASSISTANT = 'ASSISTANT', 'Assistant'
        SYSTEM = 'SYSTEM', 'System'

    session = models.ForeignKey(
        ConversationSession,
        on_delete=models.CASCADE,
        related_name='messages',
    )
    sender = models.CharField(
        max_length=20,
        choices=Sender.choices,
        default=Sender.USER,
    )
    content = models.TextField()
    evidence_context = models.JSONField(default=dict, blank=True)
    suggested_action = models.JSONField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['created_at', 'id']

    def __str__(self):
        return f"[{self.sender}] {self.content[:60]}"
