from rest_framework import serializers
from .models import Resource, Credential

class CredentialSerializer(serializers.ModelSerializer):
    class Meta:
        model = Credential
        fields = ['id', 'auth_type', 'username', 'created_at']


class ResourceSerializer(serializers.ModelSerializer):
    credentials = CredentialSerializer(many=True, read_only=True)
    memory_gb = serializers.SerializerMethodField()

    class Meta:
        model = Resource
        fields = [
            'id',
            'name',
            'resource_type',
            'status',
            'ip_address',
            'hostname',
            'ssh_port',
            'region_or_dc',
            'os_info',
            'cpu_cores',
            'memory_mb',
            'memory_gb',
            'disk_gb',
            'metadata',
            'is_monitored',
            'last_seen_at',
            'created_at',
            'updated_at',
            'credentials',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def get_memory_gb(self, obj):
        if obj.memory_mb:
            return round(obj.memory_mb / 1024, 1)
        return None


class ResourceCreateUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Resource
        fields = [
            'id',
            'name',
            'resource_type',
            'status',
            'ip_address',
            'hostname',
            'ssh_port',
            'region_or_dc',
            'os_info',
            'cpu_cores',
            'memory_mb',
            'disk_gb',
            'metadata',
            'is_monitored',
        ]
        read_only_fields = ['id']
