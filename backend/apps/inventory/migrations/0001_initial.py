import uuid
from django.db import migrations, models
import django.db.models.deletion

class Migration(migrations.Migration):

    initial = True

    dependencies = [
    ]

    operations = [
        migrations.CreateModel(
            name='Resource',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('name', models.CharField(db_index=True, max_length=255)),
                ('resource_type', models.CharField(choices=[('LINUX_SERVER', 'Linux Server'), ('PROXMOX_VM', 'Proxmox VM'), ('DOCKER_CONTAINER', 'Docker Container'), ('AWS_EC2', 'AWS EC2 Instance')], db_index=True, default='LINUX_SERVER', max_length=30)),
                ('status', models.CharField(choices=[('ONLINE', 'Online / Healthy'), ('WARNING', 'Warning'), ('CRITICAL', 'Critical'), ('OFFLINE', 'Offline')], db_index=True, default='ONLINE', max_length=20)),
                ('ip_address', models.GenericIPAddressField(blank=True, db_index=True, null=True)),
                ('hostname', models.CharField(blank=True, default='', max_length=255)),
                ('ssh_port', models.PositiveIntegerField(default=22)),
                ('region_or_dc', models.CharField(blank=True, default='Local', max_length=100)),
                ('os_info', models.CharField(blank=True, default='Linux', max_length=255)),
                ('cpu_cores', models.PositiveIntegerField(blank=True, default=2, null=True)),
                ('memory_mb', models.PositiveBigIntegerField(blank=True, default=4096, null=True)),
                ('disk_gb', models.FloatField(blank=True, default=50.0, null=True)),
                ('metadata', models.JSONField(blank=True, default=dict)),
                ('is_monitored', models.BooleanField(default=True)),
                ('last_seen_at', models.DateTimeField(blank=True, db_index=True, null=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={
                'ordering': ['-created_at'],
            },
        ),
        migrations.CreateModel(
            name='Credential',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('auth_type', models.CharField(choices=[('SSH_KEY', 'SSH Key'), ('PASSWORD', 'Password'), ('API_TOKEN', 'API Token')], default='SSH_KEY', max_length=30)),
                ('username', models.CharField(blank=True, default='root', max_length=100)),
                ('encrypted_secret', models.TextField(blank=True, default='')),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('resource', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='credentials', to='inventory.resource')),
            ],
        ),
    ]
