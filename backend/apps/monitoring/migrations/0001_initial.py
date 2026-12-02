from django.db import migrations, models
import django.db.models.deletion
import django.utils.timezone


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ('inventory', '0001_initial'),
    ]

    operations = [
        migrations.CreateModel(
            name='PrometheusTarget',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('job_name', models.CharField(default='node-exporter', max_length=64)),
                ('scrape_url', models.CharField(help_text='Host:port or full metrics URL', max_length=255)),
                ('instance_label', models.CharField(default='node-exporter:9100', help_text='Prometheus instance label used to filter metrics for this resource', max_length=255)),
                ('exporter_type', models.CharField(choices=[('NODE_EXPORTER', 'Node Exporter'), ('CADVISOR', 'cAdvisor'), ('PROMETHEUS', 'Prometheus')], default='NODE_EXPORTER', max_length=30)),
                ('is_active', models.BooleanField(default=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('resource', models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name='prometheus_target', to='inventory.resource')),
            ],
            options={
                'ordering': ['-created_at'],
            },
        ),
        migrations.CreateModel(
            name='MetricSnapshot',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('source_label', models.CharField(db_index=True, default='local-host', max_length=128)),
                ('timestamp', models.DateTimeField(db_index=True, default=django.utils.timezone.now)),
                ('cpu_utilization_pct', models.FloatField(default=0.0)),
                ('memory_utilization_pct', models.FloatField(default=0.0)),
                ('disk_utilization_pct', models.FloatField(default=0.0)),
                ('network_rx_bps', models.BigIntegerField(default=0)),
                ('network_tx_bps', models.BigIntegerField(default=0)),
                ('is_up', models.BooleanField(default=True)),
                ('resource', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='metric_snapshots', to='inventory.resource')),
            ],
            options={
                'ordering': ['-timestamp'],
                'indexes': [models.Index(fields=['source_label', '-timestamp'], name='monitoring__source__78cb51_idx')],
            },
        ),
    ]
