import uuid
from django.db import models

class Resource(models.Model):
    class ResourceType(models.TextChoices):
        LINUX_SERVER = 'LINUX_SERVER', 'Linux Server'
        PROXMOX_VM = 'PROXMOX_VM', 'Proxmox VM'
        DOCKER_CONTAINER = 'DOCKER_CONTAINER', 'Docker Container'
        AWS_EC2 = 'AWS_EC2', 'AWS EC2 Instance'

    class ResourceStatus(models.TextChoices):
        ONLINE = 'ONLINE', 'Online / Healthy'
        WARNING = 'WARNING', 'Warning'
        CRITICAL = 'CRITICAL', 'Critical'
        OFFLINE = 'OFFLINE', 'Offline'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255, db_index=True)
    resource_type = models.CharField(
        max_length=30, 
        choices=ResourceType.choices, 
        default=ResourceType.LINUX_SERVER,
        db_index=True
    )
    status = models.CharField(
        max_length=20, 
        choices=ResourceStatus.choices, 
        default=ResourceStatus.ONLINE,
        db_index=True
    )
    ip_address = models.GenericIPAddressField(null=True, blank=True, db_index=True)
    hostname = models.CharField(max_length=255, blank=True, default='')
    ssh_port = models.PositiveIntegerField(default=22)
    region_or_dc = models.CharField(max_length=100, blank=True, default='Local')
    os_info = models.CharField(max_length=255, blank=True, default='Linux')
    cpu_cores = models.PositiveIntegerField(null=True, blank=True, default=2)
    memory_mb = models.PositiveBigIntegerField(null=True, blank=True, default=4096)
    disk_gb = models.FloatField(null=True, blank=True, default=50.0)
    metadata = models.JSONField(default=dict, blank=True)
    is_monitored = models.BooleanField(default=True)
    last_seen_at = models.DateTimeField(null=True, blank=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.name} ({self.resource_type} - {self.status})"


class Credential(models.Model):
    class AuthType(models.TextChoices):
        SSH_KEY = 'SSH_KEY', 'SSH Key'
        PASSWORD = 'PASSWORD', 'Password'
        API_TOKEN = 'API_TOKEN', 'API Token'

    resource = models.ForeignKey(Resource, on_delete=models.CASCADE, related_name='credentials')
    auth_type = models.CharField(max_length=30, choices=AuthType.choices, default=AuthType.SSH_KEY)
    username = models.CharField(max_length=100, blank=True, default='root')
    encrypted_secret = models.TextField(blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.auth_type} credential for {self.resource.name}"
