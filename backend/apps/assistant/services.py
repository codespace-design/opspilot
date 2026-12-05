import json
import logging
import os
import requests

from apps.alerts.models import Alert, Incident
from apps.anomaly.models import AnomalyEvent, AnomalyModel
from apps.inventory.models import Resource
from apps.monitoring.models import MetricSnapshot
from apps.monitoring.services import PrometheusClient
from .models import ChatMessage, ConversationSession

logger = logging.getLogger(__name__)


def _format_bps(bps: float) -> str:
    if bps >= 1024 * 1024:
        return f"{bps / (1024 * 1024):.2f} MB/s"
    if bps >= 1024:
        return f"{bps / 1024:.1f} KB/s"
    return f"{int(bps)} B/s"


def gather_infrastructure_context(resource_id=None) -> dict:
    """Gather grounded live metrics, inventory state, open alerts, anomalies, and top containers."""
    client = PrometheusClient()
    selected_resource = None
    if resource_id:
        selected_resource = Resource.objects.filter(id=resource_id).first()

    # 1. Live telemetry (with latest persisted snapshot fallback)
    instance = None
    if selected_resource and hasattr(selected_resource, 'prometheus_target'):
        instance = selected_resource.prometheus_target.instance_label

    live_metrics = {}
    prometheus_reachable = False
    try:
        live_metrics = client.get_host_live_metrics(instance=instance)
        prometheus_reachable = bool(live_metrics.get('is_up', True))
    except Exception as exc:
        logger.debug("Prometheus fallback in assistant context: %s", exc)
        latest_snap = MetricSnapshot.objects.order_by('-timestamp').first()
        if latest_snap:
            live_metrics = {
                'is_up': latest_snap.is_up,
                'cpu_utilization_pct': latest_snap.cpu_utilization_pct,
                'memory_utilization_pct': latest_snap.memory_utilization_pct,
                'disk_utilization_pct': latest_snap.disk_utilization_pct,
                'network_rx_bps': latest_snap.network_rx_bps,
                'network_tx_bps': latest_snap.network_tx_bps,
            }

    # 2. Container metrics
    containers = []
    try:
        containers = client.get_container_metrics(limit=5)
    except Exception:
        containers = []

    # 3. Inventory breakdown
    resources_qs = Resource.objects.all()
    unhealthy_resources = list(
        resources_qs.exclude(status=Resource.ResourceStatus.ONLINE).values(
            'id', 'name', 'resource_type', 'status', 'ip_address'
        )[:5]
    )
    for r in unhealthy_resources:
        r['id'] = str(r['id'])

    inventory_summary = {
        'total': resources_qs.count(),
        'online': resources_qs.filter(status=Resource.ResourceStatus.ONLINE).count(),
        'warning': resources_qs.filter(status=Resource.ResourceStatus.WARNING).count(),
        'critical': resources_qs.filter(status=Resource.ResourceStatus.CRITICAL).count(),
        'offline': resources_qs.filter(status=Resource.ResourceStatus.OFFLINE).count(),
        'unhealthy_hosts': unhealthy_resources,
    }

    # 4. Open Alerts & Incidents
    open_alerts_qs = Alert.objects.exclude(status=Alert.Status.RESOLVED).select_related('resource')
    open_alerts = [
        {
            'id': str(a.id),
            'title': a.title,
            'severity': a.severity,
            'status': a.status,
            'source': a.resource.name if a.resource else a.source_label,
            'triggered_value': round(a.triggered_value, 2),
        }
        for a in open_alerts_qs[:6]
    ]
    open_incidents_count = Incident.objects.exclude(status=Incident.Status.RESOLVED).count()

    # 5. Unacknowledged ML Anomalies
    unacked_anomalies_qs = AnomalyEvent.objects.filter(is_acknowledged=False).order_by('-detected_at')
    recent_anomalies = [
        {
            'id': str(ev.id),
            'source': ev.source_label,
            'metric_name': ev.metric_name,
            'severity': ev.severity,
            'detected_value': round(ev.detected_value, 2),
            'expected_min': round(ev.expected_range_min, 2),
            'expected_max': round(ev.expected_range_max, 2),
            'anomaly_score': round(ev.anomaly_score, 3),
        }
        for ev in unacked_anomalies_qs[:5]
    ]
    active_model = AnomalyModel.objects.filter(is_active=True).first()

    return {
        'prometheus_reachable': prometheus_reachable,
        'selected_resource': selected_resource.name if selected_resource else 'local-host',
        'metrics': {
            'cpu_pct': round(float(live_metrics.get('cpu_utilization_pct', 0.0)), 1),
            'memory_pct': round(float(live_metrics.get('memory_utilization_pct', 0.0)), 1),
            'disk_pct': round(float(live_metrics.get('disk_utilization_pct', 0.0)), 1),
            'network_rx': _format_bps(float(live_metrics.get('network_rx_bps', 0.0))),
            'network_tx': _format_bps(float(live_metrics.get('network_tx_bps', 0.0))),
        },
        'containers': containers,
        'inventory': inventory_summary,
        'open_alerts_count': open_alerts_qs.count(),
        'open_alerts': open_alerts,
        'open_incidents_count': open_incidents_count,
        'unacked_anomalies_count': unacked_anomalies_qs.count(),
        'recent_anomalies': recent_anomalies,
        'anomaly_model_samples': active_model.sample_count if active_model else 0,
    }


def _select_suggested_action(query_lower: str, ctx: dict) -> dict:
    if any(k in query_lower for k in ('ansible', 'playbook', 'automat', 'restart', 'remediat', 'cleanup', 'clean')):
        return {
            'label': 'Open Ansible Automation',
            'target_tab': 'automation',
            'playbook_hint': 'safe-disk-cleanup.yml' if 'clean' in query_lower or 'disk' in query_lower else 'host-health-check.yml',
            'note': 'Submit an approval-gated Ansible playbook request with --check dry-run preview.',
        }
    if any(k in query_lower for k in ('anomal', 'drift', 'isolation', 'ml', 'score', 'outlier')):
        return {
            'label': 'Open Anomaly Detection',
            'target_tab': 'anomaly',
            'playbook_hint': 'service-health-check.yml',
            'note': 'Inspect Isolation Forest scores and acknowledge verified anomalies.',
        }
    if any(k in query_lower for k in ('alert', 'incident', 'critical', 'acknowledge', 'warning')):
        return {
            'label': 'Inspect Alerts & Incidents',
            'target_tab': 'alerts',
            'playbook_hint': 'host-triage-diagnostics.yml',
            'note': 'Acknowledge or resolve firing rules and assign incident owners.',
        }
    if any(k in query_lower for k in ('disk', 'storage', 'space', 'cleanup', 'clean')):
        return {
            'label': 'View Storage Telemetry',
            'target_tab': 'monitoring',
            'playbook_hint': 'safe-disk-cleanup.yml',
            'note': 'Review host disk trends before scheduling approval-gated cleanup.',
        }
    if any(k in query_lower for k in ('inventory', 'host', 'vm', 'proxmox', 'ec2', 'offline')):
        return {
            'label': 'Open Infrastructure Inventory',
            'target_tab': 'inventory',
            'playbook_hint': 'host-connectivity-ping.yml',
            'note': 'Ping offline targets or register new Linux, Proxmox, Docker, or AWS EC2 nodes.',
        }
    return {
        'label': 'Open Live Metrics',
        'target_tab': 'monitoring',
        'playbook_hint': 'prometheus-target-check.yml',
        'note': 'Monitor live Prometheus & cAdvisor telemetry streams.',
    }


def _try_openai_reply(query: str, ctx: dict) -> str | None:
    """Optionally use configured OPENAI_API_KEY grounded strictly on observed infrastructure telemetry."""
    api_key = os.getenv('OPENAI_API_KEY', '').strip()
    if not api_key:
        return None
    model = os.getenv('OPENAI_MODEL', 'gpt-4o-mini').strip()
    system_prompt = (
        "You are Raven, the OpsPilot Infrastructure Troubleshooting Assistant. "
        "Answer concisely using ONLY the verified telemetry, alerts, anomalies, and inventory counts "
        "in the JSON context below. Never invent metrics or hosts not present in the context. "
        "When relevant, provide concrete diagnostic commands or remediation steps.\n\n"
        f"LIVE_CONTEXT={json.dumps(ctx)}"
    )
    try:
        resp = requests.post(
            'https://api.openai.com/v1/chat/completions',
            headers={'Authorization': f'Bearer {api_key}', 'Content-Type': 'application/json'},
            json={
                'model': model,
                'temperature': 0.2,
                'max_tokens': 450,
                'messages': [
                    {'role': 'system', 'content': system_prompt},
                    {'role': 'user', 'content': query},
                ],
            },
            timeout=15,
        )
        if resp.status_code == 200:
            data = resp.json()
            return data['choices'][0]['message']['content'].strip()
    except Exception as exc:
        logger.warning("External LLM call failed, falling back to grounded synthesizer: %s", exc)
    return None


def _synthesize_grounded_reply(query: str, ctx: dict) -> tuple[str, str]:
    """Generate a factual, evidence-backed response directly from live PostgreSQL & Prometheus state."""
    llm_reply = _try_openai_reply(query, ctx)
    if llm_reply:
        return llm_reply, 'llm-grounded'

    q = query.lower()
    m = ctx['metrics']
    inv = ctx['inventory']
    alerts = ctx['open_alerts']
    anomalies = ctx['recent_anomalies']
    containers = ctx['containers']
    target = ctx['selected_resource']

    sections = []

    if any(k in q for k in ('disk', 'storage', 'space', 'filesystem')):
        disk_status = (
            'elevated (>= 75%)' if m['disk_pct'] >= 75 else 'within normal operating headroom'
        )
        sections.append(
            f"**Storage Diagnostic ({target}):** Root disk utilization is currently **{m['disk_pct']:.1f}%** ({disk_status})."
        )
        sections.append(
            "Recommended checks:\n"
            "- Inspect large logs/images: `du -sh /var/log/*` and `docker system df`\n"
            "- Verify Prometheus TSDB retention volume alongside open storage threshold rules."
        )

    elif any(k in q for k in ('container', 'docker', 'memory', 'ram', 'cpu', 'load')):
        sections.append(
            f"**Compute Telemetry ({target}):** CPU is **{m['cpu_pct']:.1f}%**, Memory is **{m['memory_pct']:.1f}%**, "
            f"Network RX/TX is **{m['network_rx']} / {m['network_tx']}**."
        )
        if containers:
            top_lines = "\n".join(
                f"- `{c['name']}` — CPU `{c['cpu_pct']:.1f}%`, RAM `{c['memory_mb']:.1f} MB`"
                for c in containers[:4]
            )
            sections.append(f"**Top Running Containers (cAdvisor):**\n{top_lines}")
        else:
            sections.append("No active cAdvisor per-container samples were returned right now.")

    elif any(k in q for k in ('anomal', 'ml', 'isolation', 'outlier', 'drift')):
        if anomalies:
            ev_lines = "\n".join(
                f"- **[{ev['severity']}]** `{ev['source']}` `{ev['metric_name']}` observed at **{ev['detected_value']}** "
                f"(expected `{ev['expected_min']}–{ev['expected_max']}`, score `{ev['anomaly_score']:+.3f}`)"
                for ev in anomalies
            )
            sections.append(
                f"**Scikit-learn Isolation Forest ({ctx['anomaly_model_samples']} baseline samples):** "
                f"{ctx['unacked_anomalies_count']} unacknowledged anomalies detected:\n{ev_lines}"
            )
        else:
            sections.append(
                f"**Scikit-learn Isolation Forest ({ctx['anomaly_model_samples']} samples):** "
                "Zero unacknowledged anomalies right now; latest telemetry aligns with trained baseline bounds."
            )

    elif any(k in q for k in ('alert', 'incident', 'firing', 'problem', 'issue', 'error')):
        if alerts:
            al_lines = "\n".join(
                f"- **[{a['severity']} · {a['status']}]** {a['title']} on `{a['source']}` (measured `{a['triggered_value']}`)"
                for a in alerts
            )
            sections.append(
                f"**Active Alerts ({ctx['open_alerts_count']} alerts, {ctx['open_incidents_count']} open incidents):**\n{al_lines}"
            )
        else:
            sections.append(
                f"**Alert Status:** All clear — `0` firing alerts and `{ctx['open_incidents_count']}` open incidents."
            )

    else:
        # Comprehensive control plane situational overview
        sections.append(
            f"**Control Plane Summary (`{target}`):** Prometheus is "
            f"**{'UP' if ctx['prometheus_reachable'] else 'OFFLINE'}**. "
            f"CPU **{m['cpu_pct']:.1f}%**, Memory **{m['memory_pct']:.1f}%**, Disk **{m['disk_pct']:.1f}%**."
        )
        sections.append(
            f"**Inventory ({inv['total']} registered):** `{inv['online']}` online, "
            f"`{inv['warning']}` warning, `{inv['critical']}` critical, `{inv['offline']}` offline."
        )
        if alerts:
            sections.append(
                "**Top Firing Alert:** "
                f"[{alerts[0]['severity']}] {alerts[0]['title']} on `{alerts[0]['source']}` "
                f"(value `{alerts[0]['triggered_value']}`)."
            )
        if anomalies:
            sections.append(
                "**Latest ML Anomaly:** "
                f"`{anomalies[0]['source']}` `{anomalies[0]['metric_name']}` = `{anomalies[0]['detected_value']}` "
                f"(score `{anomalies[0]['anomaly_score']:+.3f}`)."
            )

    return "\n\n".join(sections), 'grounded-diagnostic'


def process_assistant_turn(
    session: ConversationSession,
    content: str,
    resource_id=None,
) -> dict:
    """Persist user prompt, gather grounded evidence context, generate reply, and save both messages."""
    clean_content = content.strip()
    user_msg = ChatMessage.objects.create(
        session=session,
        sender=ChatMessage.Sender.USER,
        content=clean_content,
    )

    ctx = gather_infrastructure_context(resource_id=resource_id)
    reply_text, engine_mode = _synthesize_grounded_reply(clean_content, ctx)
    suggested_action = _select_suggested_action(clean_content.lower(), ctx)

    evidence = {
        'engine': engine_mode,
        'prometheus_reachable': ctx['prometheus_reachable'],
        'selected_resource': ctx['selected_resource'],
        'metrics': ctx['metrics'],
        'open_alerts_count': ctx['open_alerts_count'],
        'related_alert_ids': [a['id'] for a in ctx['open_alerts']],
        'unacked_anomalies_count': ctx['unacked_anomalies_count'],
        'related_anomaly_ids': [ev['id'] for ev in ctx['recent_anomalies']],
    }

    assistant_msg = ChatMessage.objects.create(
        session=session,
        sender=ChatMessage.Sender.ASSISTANT,
        content=reply_text,
        evidence_context=evidence,
        suggested_action=suggested_action,
    )

    # Auto-name default sessions after first prompt
    if session.title == 'Troubleshooting Session':
        session.title = clean_content[:64] + ('...' if len(clean_content) > 64 else '')
        session.save(update_fields=['title', 'updated_at'])
    else:
        session.save(update_fields=['updated_at'])

    return {
        'session': session,
        'user_message': user_msg,
        'assistant_message': assistant_msg,
    }
