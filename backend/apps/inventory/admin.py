from django.contrib import admin
from .models import Credential, Resource


class CredentialInline(admin.TabularInline):
    model = Credential
    extra = 1
    fields = ('auth_type', 'username', 'encrypted_secret')


@admin.register(Resource)
class ResourceAdmin(admin.ModelAdmin):
    list_display = ('name', 'resource_type', 'status', 'ip_address', 'hostname', 'ssh_port', 'is_monitored', 'last_seen_at')
    list_editable = ('ssh_port', 'is_monitored')
    list_filter = ('resource_type', 'status', 'is_monitored')
    search_fields = ('name', 'ip_address', 'hostname')
    inlines = [CredentialInline]


@admin.register(Credential)
class CredentialAdmin(admin.ModelAdmin):
    list_display = ('resource', 'auth_type', 'username', 'created_at')
    list_filter = ('auth_type',)
    search_fields = ('resource__name', 'username')
