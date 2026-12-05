import json
import logging
import os
import requests
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from apps.alerts.models import Alert, Incident
from apps.anomaly.models import AnomalyEvent, AnomalyModel
from apps.automation.models import AnsiblePlaybook, AutomationRequest
from apps.inventory.models import Resource
from apps.monitoring.models import MetricSnapshot, PrometheusTarget
from apps.monitoring.services import PrometheusClient
from .models import ChatMessage, ConversationSession

logger = logging.getLogger(__name__)


INTENT_CORPUS = {
    'add_resource_linux': (
        "how to add a resource linux server rocky ubuntu debian virtual machine vm register form "
        "what information get from target device ip address hostname ssh port hardware specs nproc free"
    ),
    'virtualbox_network': (
        "virtualbox nat 10.0.2.15 bridged adapter port forwarding host.docker.internal cannot connect vm "
        "networking beginners firewall ssh port 2222 reachable docker"
    ),
    'external_analytics_anomaly': (
        "what to do externally get analytics metrics anomaly detection isolation forest prometheus "
        "node_exporter install port 9100 firewalld ufw prometheus.yml target scrape live graphs"
    ),
    'credentials_ssh_setup': (
        "ssh credentials password private key authentication permission ansible failed unable to connect "
        "add credential username rocky controlhost ec2-user root"
    ),
    'proxmox_aws_docker_add': (
        "how to add proxmox vm docker container aws ec2 cloud instance cadvisor boto3 port probe"
    ),
    'local_host_explained': (
        "what is local-host why local host telemetry node-exporter docker desktop"
    ),
    'automation_help': (
        "ansible playbook automation run check dry run approve rbac audit log restart cleanup health"
    ),
    'disk_storage': (
        "disk usage high storage full space filesystem cleanup df tmp logs"
    ),
    'compute_containers': (
        "cpu memory ram container usage cadvisor docker performance network rx tx load"
    ),
    'anomaly_diagnostics': (
        "anomaly detection isolation forest score outlier drift baseline ml events"
    ),
    'alerts_diagnostics': (
        "active alerts firing threshold rule incident critical warning acknowledge resolve"
    ),
    'system_overview': (
        "status summary overview health everything running control plane"
    ),
}

_INTENT_NAMES = list(INTENT_CORPUS.keys())
_VECTORIZER = TfidfVectorizer(ngram_range=(1, 2), stop_words='english')
_INTENT_MATRIX = _VECTORIZER.fit_transform([INTENT_CORPUS[k] for k in _INTENT_NAMES])


def _format_bps(bps: float) -> str:
    if bps >= 1024 * 1024:
        return f"{bps / (1024 * 1024):.2f} MB/s"
    if bps >= 1024:
        return f"{bps / 1024:.1f} KB/s"
    return f"{int(bps)} B/s"


def _classify_intent(query: str) -> tuple[str, float]:
    """Classify user query via TF-IDF cosine similarity + domain phrase boosts."""
    q = query.lower()
    vec = _VECTORIZER.transform([q])
    sims = cosine_similarity(vec, _INTENT_MATRIX)[0]

    # Deterministic priority overrides for crisp onboarding/networking UX
    boosts: dict[str, float] = {}
    if any(k in q for k in ('10.0.2.', 'virtualbox', 'nat ', 'bridged', 'port forward', 'host.docker.internal')):
        boosts['virtualbox_network'] = 0.45
    if any(k in q for k in ('externally', 'node_exporter', 'node exporter', 'prometheus.yml', 'get analytics', 'enable analytics', 'enable anomaly')):
        boosts['external_analytics_anomaly'] = 0.45
    if any(k in q for k in ('add a resource', 'add resource', 'new resource', 'rocky', 'ubuntu', 'target device', 'to be filled', 'onboarding')):
        boosts['add_resource_linux'] = 0.40
    if any(k in q for k in ('credential', 'password', 'ssh key', 'ssh port', 'ssh fail', 'ssh connect')):
        boosts['credentials_ssh_setup'] = 0.35
    if any(k in q for k in ('proxmox', 'aws', 'ec2')) and any(w in q for w in ('add', 'connect', 'configure', 'setup')):
        boosts['proxmox_aws_docker_add'] = 0.40
    if 'local-host' in q or 'local host' in q:
        boosts['local_host_explained'] = 0.50

    best_idx = 0
    best_score = -1.0
    for idx, name in enumerate(_INTENT_NAMES):
        score = float(sims[idx]) + boosts.get(name, 0.0)
        if score > best_score:
            best_score = score
            best_idx = idx

    if best_score < 0.08:
        return 'system_overview', best_score
    return _INTENT_NAMES[best_idx], round(best_score, 3)


def gather_infrastructure_context(resource_id=None) -> dict:
    """Gather grounded live metrics, inventory audit, open alerts, anomalies, and automation state."""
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

    # 2. Container metrics (zero-arg call)
    containers = []
    try:
        containers = client.get_container_metrics()[:5]
    except Exception:
        containers = []

    # 3. Detailed Inventory + Configuration Health Gaps (for smart onboarding advice!)
    resources_qs = Resource.objects.prefetch_related('credentials').select_related('prometheus_target').all()
    resources_detail = []
    missing_creds = []
    missing_telemetry = []
    nat_only_hosts = []

    for r in resources_qs:
        has_cred = r.credentials.exists()
        has_target = hasattr(r, 'prometheus_target') and r.prometheus_target.is_active
        ip_str = str(r.ip_address or '')
        if r.resource_type in (Resource.ResourceType.LINUX_SERVER, Resource.ResourceType.PROXMOX_VM, Resource.ResourceType.AWS_EC2):
            if not has_cred:
                missing_creds.append(r.name)
            if not has_target:
                missing_telemetry.append(r.name)
        if ip_str.startswith('10.0.2.'):
            nat_only_hosts.append(r.name)
        resources_detail.append({
            'id': str(r.id),
            'name': r.name,
            'type': r.resource_type,
            'status': r.status,
            'addr': ip_str or r.hostname or 'unset',
            'ssh_port': r.ssh_port,
            'has_credential': has_cred,
            'has_prometheus_target': has_target,
        })

    inventory_summary = {
        'total': resources_qs.count(),
        'online': resources_qs.filter(status=Resource.ResourceStatus.ONLINE).count(),
        'warning': resources_qs.filter(status=Resource.ResourceStatus.WARNING).count(),
        'critical': resources_qs.filter(status=Resource.ResourceStatus.CRITICAL).count(),
        'offline': resources_qs.filter(status=Resource.ResourceStatus.OFFLINE).count(),
        'resources': resources_detail[:10],
        'missing_credentials': missing_creds,
        'missing_prometheus_targets': missing_telemetry,
        'nat_ip_warnings': nat_only_hosts,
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
    active_targets_count = PrometheusTarget.objects.filter(is_active=True).count()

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
        'prometheus_targets_count': active_targets_count,
        'open_alerts_count': open_alerts_qs.count(),
        'open_alerts': open_alerts,
        'open_incidents_count': open_incidents_count,
        'unacked_anomalies_count': unacked_anomalies_qs.count(),
        'recent_anomalies': recent_anomalies,
        'anomaly_model_samples': active_model.sample_count if active_model else 0,
        'playbooks_count': AnsiblePlaybook.objects.filter(is_active=True).count(),
        'pending_automations': AutomationRequest.objects.filter(
            status=AutomationRequest.Status.PENDING_APPROVAL
        ).count(),
    }


def _select_suggested_action(intent: str, query_lower: str) -> dict:
    if intent in ('add_resource_linux', 'virtualbox_network', 'credentials_ssh_setup', 'proxmox_aws_docker_add'):
        return {
            'label': 'Open Infrastructure Registry',
            'target_tab': 'inventory',
            'playbook_hint': 'host-health-check.yml',
            'note': 'Add your server/VM, set SSH Port & Credentials, and test connectivity.',
        }
    if intent == 'external_analytics_anomaly' or any(k in query_lower for k in ('node_exporter', 'prometheus.yml')):
        return {
            'label': 'Open Live Metrics',
            'target_tab': 'monitoring',
            'playbook_hint': 'host-health-check.yml',
            'note': 'Inspect Prometheus targets and trigger a live snapshot collection.',
        }
    if intent == 'automation_help' or any(k in query_lower for k in ('ansible', 'playbook', 'automat', 'restart', 'cleanup')):
        return {
            'label': 'Open Ansible Automation',
            'target_tab': 'automation',
            'playbook_hint': 'host-health-check.yml',
            'note': 'Submit an approval-gated playbook request with --check dry-run preview.',
        }
    if intent == 'anomaly_diagnostics' or any(k in query_lower for k in ('anomal', 'isolation', 'outlier')):
        return {
            'label': 'Open Anomaly Detection',
            'target_tab': 'anomaly',
            'playbook_hint': 'container-diagnostics.yml',
            'note': 'Review Isolation Forest scores and run an ML scan.',
        }
    if intent == 'alerts_diagnostics':
        return {
            'label': 'Inspect Alerts & Incidents',
            'target_tab': 'alerts',
            'playbook_hint': 'host-health-check.yml',
            'note': 'Acknowledge or resolve firing rules.',
        }
    return {
        'label': 'Open Live Metrics',
        'target_tab': 'monitoring',
        'playbook_hint': 'host-health-check.yml',
        'note': 'Inspect live Prometheus and cAdvisor telemetry streams.',
    }


def _try_openai_reply(query: str, ctx: dict) -> str | None:
    """Optionally enhance with configured OPENAI_API_KEY grounded strictly in real context."""
    api_key = os.getenv('OPENAI_API_KEY', '').strip()
    if not api_key:
        return None
    model = os.getenv('OPENAI_MODEL', 'gpt-4o-mini').strip()
    system_prompt = (
        "You are Raven, the OpsPilot Infrastructure Onboarding & Troubleshooting Copilot. "
        "Help non-expert users easily add Linux/Rocky/Ubuntu/Proxmox/Docker/AWS EC2 resources, configure SSH/VirtualBox NAT vs Bridged networking, "
        "enable Node Exporter + Prometheus + Isolation Forest anomaly detection, and diagnose live issues. "
        "Cite ONLY verified numbers and resources present in LIVE_CONTEXT.\n\n"
        f"LIVE_CONTEXT={json.dumps(ctx)}"
    )
    try:
        resp = requests.post(
            'https://api.openai.com/v1/chat/completions',
            headers={'Authorization': f'Bearer {api_key}', 'Content-Type': 'application/json'},
            json={
                'model': model,
                'temperature': 0.2,
                'max_tokens': 550,
                'messages': [
                    {'role': 'system', 'content': system_prompt},
                    {'role': 'user', 'content': query},
                ],
            },
            timeout=15,
        )
        if resp.status_code == 200:
            return resp.json()['choices'][0]['message']['content'].strip()
    except Exception as exc:
        logger.warning("External LLM call failed, falling back to Raven NLP synthesizer: %s", exc)
    return None


def _build_onboarding_audit_note(inv: dict) -> str:
    notes = []
    if inv.get('missing_credentials'):
        notes.append(f"Missing SSH credentials on: `{'`, `'.join(inv['missing_credentials'])}`")
    if inv.get('nat_ip_warnings'):
        notes.append(f"VirtualBox NAT IP (`10.0.2.x`) detected on: `{'`, `'.join(inv['nat_ip_warnings'])}`")
    if inv.get('missing_prometheus_targets'):
        notes.append(f"No `node_exporter` target linked yet for: `{'`, `'.join(inv['missing_prometheus_targets'])}`")
    if not notes:
        return ""
    return "**Current Environment Notes:**\n" + "\n".join(f"- {n}" for n in notes)


def _synthesize_nlp_reply(query: str, intent: str, ctx: dict) -> tuple[str, str, list[str]]:
    """Generate rich, beginner-friendly, actionable answers using TF-IDF intent + live context."""
    llm_reply = _try_openai_reply(query, ctx)
    if llm_reply:
        return llm_reply, 'llm-grounded', [
            'How do I enable analytics on my VM?',
            'Summarize active alerts and anomalies',
        ]

    m = ctx['metrics']
    inv = ctx['inventory']
    alerts = ctx['open_alerts']
    anomalies = ctx['recent_anomalies']
    containers = ctx['containers']
    target = ctx['selected_resource']
    q = query.lower()

    if intent == 'add_resource_linux':
        is_rocky = 'rocky' in q or 'rhel' in q or 'centos' in q
        os_ex = 'Rocky Linux 9.8' if is_rocky else 'Ubuntu 24.04 / Rocky Linux 9'
        reply = (
            "**Step 1 — Run this quick discovery command on your Linux VM:**\n"
            "```bash\n"
            "hostname -f && ip -4 -br addr show && nproc && free -m | awk '/Mem:/ {print $2}' && df -BG --output=size / | tail -1\n"
            "```\n\n"
            "**Step 2 — Fill in OpsPilot (`Infrastructure → + Add Resource`):**\n"
            f"- **Resource Category:** `LINUX_SERVER` (or `PROXMOX_VM` on Proxmox)\n"
            "- **IP Address:** Your LAN/Bridged IP *(if VirtualBox shows `10.0.2.15`, leave blank, set **Hostname** = `host.docker.internal`, **SSH Port** = `2222`, and forward TCP `2222 → 22` in VirtualBox NAT)*\n"
            f"- **Operating System & Hardware:** e.g. `{os_ex}`, plus your `CPU Cores`, `RAM (MB)`, and `Disk (GB)`\n"
            "- **SSH Credentials (inside modal):** Enter your Linux username (`whoami`) + Password or SSH Key.\n\n"
            "**Step 3 — External step for Live Metrics & ML Anomaly Detection:**\n"
            "Run Prometheus `node_exporter` on port `9100` on the VM and enter its **Exporter URL** (e.g. `192.168.x.x:9100` or `host.docker.internal:9101`)."
        )
        followups = [
            'What do I run on the VM for analytics and anomaly detection?',
            'Explain VirtualBox 10.0.2.15 NAT vs Bridged',
            'Verify SSH port and firewall on Linux',
        ]
        return reply, 'raven-nlp-onboarding', followups

    if intent == 'virtualbox_network':
        reply = (
            "**Why `10.0.2.15` cannot be reached directly:** VirtualBox **NAT** places your VM on an isolated virtual subnet (`10.0.2.15`) hidden behind your Windows PC, so OpsPilot Docker containers cannot reach it directly.\n\n"
            "**Easiest Fix A — VirtualBox Port Forwarding (2 clicks):**\n"
            "- Open VirtualBox → **VM Settings → Network → Adapter 1 (NAT) → Advanced → Port Forwarding**\n"
            "- Add Rule: Name `ssh`, Protocol `TCP`, Host Port `2222`, Guest Port `22`\n"
            "- *(Optional for Live Analytics)* Add Rule: Name `nodeexp`, Protocol `TCP`, Host Port `9101`, Guest Port `9100`\n"
            "- In OpsPilot, set **Hostname** = `host.docker.internal`, **SSH Port** = `2222`, and leave **IP Address** blank.\n\n"
            "**Cleanest Fix B — Bridged Adapter (Direct LAN IP):**\n"
            "Switch VirtualBox Adapter 1 to **Bridged Adapter**, then re-run `ip -4 -br addr show` to get a direct `192.168.x.x` IP reachable on SSH port `22`."
        )
        followups = [
            'How do I enable analytics and anomaly detection on that VM?',
            'Check firewall rules on Rocky Linux / Ubuntu',
        ]
        return reply, 'raven-nlp-networking', followups

    if intent == 'external_analytics_anomaly':
        audit_note = _build_onboarding_audit_note(inv)
        reply = (
            "**To get live CPU/RAM/Disk graphs, alerts, and Scikit-learn Anomaly Detection for an external VM:**\n\n"
            "**1. Install & start `node_exporter` on the target Linux machine:**\n"
            "```bash\n"
            "curl -LO https://github.com/prometheus/node_exporter/releases/download/v1.8.2/node_exporter-1.8.2.linux-amd64.tar.gz\n"
            "tar xzf node_exporter-1.8.2.linux-amd64.tar.gz && sudo mv node_exporter-1.8.2.linux-amd64/node_exporter /usr/local/bin/\n"
            "nohup /usr/local/bin/node_exporter > /tmp/node_exporter.log 2>&1 &\n"
            "sudo firewall-cmd --permanent --add-port=9100/tcp && sudo firewall-cmd --reload  # (use 'sudo ufw allow 9100/tcp' on Ubuntu)\n"
            "```\n\n"
            "**2. Register the scrape target in `monitoring/prometheus.yml`:**\n"
            "```yaml\n"
            "  - job_name: rocky-vm\n"
            "    static_configs:\n"
            "      - targets: [\"host.docker.internal:9101\"]  # or \"<VM_BRIDGED_IP>:9100\"\n"
            "```\n"
            "Then reload Prometheus (`docker-compose restart prometheus`) and fill **Prometheus Exporter URL** when adding/editing the resource in OpsPilot. Celery (`30s`) + Isolation Forest (`60s`) will immediately include that VM!"
        )
        if audit_note:
            reply += f"\n\n{audit_note}"
        followups = [
            'What is local-host vs my VM?',
            'Explain how Isolation Forest scores anomalies',
        ]
        return reply, 'raven-nlp-analytics', followups

    if intent == 'credentials_ssh_setup':
        audit_note = _build_onboarding_audit_note(inv)
        reply = (
            "**How OpsPilot SSH Authentication Works:**\n"
            "- Every **Linux Server**, **Proxmox VM**, or **AWS EC2** target needs an SSH `Credential` (`PASSWORD` or `SSH_KEY`) so Ansible can authenticate remotely.\n"
            "- You can enter **SSH Username + Password/Key** directly inside **Infrastructure → `+ Add Resource`** (or edit an existing resource in Django Admin → **Inventory → Resources**).\n"
            "- Also ensure the SSH service is running & open on the target:\n"
            "```bash\n"
            "sudo systemctl enable --now sshd && sudo firewall-cmd --permanent --add-service=ssh && sudo firewall-cmd --reload\n"
            "```"
        )
        if audit_note:
            reply += f"\n\n{audit_note}"
        return reply, 'raven-nlp-credentials', [
            'How do I add a Rocky Linux VM?',
            'Explain VirtualBox NAT 2222 port forwarding',
        ]

    if intent == 'proxmox_aws_docker_add':
        reply = (
            "**Quick Setup by Infrastructure Type:**\n"
            "- **Docker Container (`DOCKER_CONTAINER`):** No SSH needed! OpsPilot automatically matches live CPU, RAM, and Network metrics from **cAdvisor** and verifies service port reachability via TCP probes.\n"
            "- **Proxmox VM (`PROXMOX_VM`):** Enter the VM's LAN IP (`22`), attach SSH credentials (`root` or your admin user), and optionally add `node_exporter:9100` for live telemetry.\n"
            "- **AWS EC2 (`AWS_EC2`):** Enter the instance public/VPC IP or DNS (`ec2-user` or `ubuntu`), allow port `22` (and `9100` for metrics) in the EC2 Security Group, and attach the `.pem` private key (`SSH_KEY`)."
        )
        return reply, 'raven-nlp-platform', [
            'What do I run externally for analytics and anomaly detection?',
            'Show currently registered inventory and container status',
        ]

    if intent == 'local_host_explained':
        reply = (
            f"**What is `local-host`?**\n"
            f"`local-host` represents **the machine running your OpsPilot Docker stack itself**. By default, `opspilot-node-exporter` scrapes `node-exporter:9100` every `30s` and saves metrics (`CPU {m['cpu_pct']:.1f}%`, `RAM {m['memory_pct']:.1f}%`, `Disk {m['disk_pct']:.1f}%`) under `source_label='local-host'` (`{ctx['anomaly_model_samples']}` samples in Isolation Forest).\n\n"
            "In **Ansible Automation**, picking `local-host` runs playbooks locally inside the control plane container instead of connecting over SSH."
        )
        return reply, 'raven-nlp-explain', [
            'How do I add monitoring for my Rocky Linux VM too?',
            'Summarize active alerts and anomalies',
        ]

    if intent == 'automation_help':
        reply = (
            f"**Approval-Gated Ansible Automation ({ctx['playbooks_count']} playbooks, {ctx['pending_automations']} pending approval):**\n"
            "- Any **Operator** or **Admin** can queue a playbook run (`Host Health Check`, `Runtime Memory Diagnostics`, `Service Process Check`, `Safe Disk Cleanup`, `Controlled Service Restart`) with safe `--check` dry-run enabled by default.\n"
            "- An **Admin** approves & executes the queued request in **Automation**, capturing an immutable `AuditLog` (`command`, `rc`, `stdout`, `stderr`, `duration_ms`)."
        )
        return reply, 'raven-nlp-automation', [
            'How do I attach SSH credentials for remote automation?',
            'What happens when targeting a Docker container?',
        ]

    if intent == 'disk_storage':
        disk_status = 'elevated (>= 75%)' if m['disk_pct'] >= 75 else 'within healthy headroom'
        return (
            f"**Storage Diagnostic (`{target}`):** Root disk utilization is **{m['disk_pct']:.1f}%** ({disk_status}).\n"
            "```bash\n"
            "df -h / && docker system df\n"
            "```\n"
            "You can also stage **Safe Disk Cleanup** (`--check` dry-run first) from **Automation** on Linux/VM targets.",
            'grounded-diagnostic',
            ['Open Safe Disk Cleanup advice', 'Summarize active alerts'],
        )

    if intent == 'compute_containers':
        top_lines = "\n".join(
            f"- `{c['name']}` — CPU `{c['cpu_pct']:.1f}%`, RAM `{c['memory_mb']:.1f} MB`"
            for c in containers[:5]
        ) or "No live cAdvisor container samples matched right now."
        return (
            f"**Compute Telemetry (`{target}`):** CPU **{m['cpu_pct']:.1f}%**, Memory **{m['memory_pct']:.1f}%**, Network RX/TX **{m['network_rx']} / {m['network_tx']}**.\n\n"
            f"**Top Live Containers (cAdvisor):**\n{top_lines}",
            'grounded-diagnostic',
            ['Explain recent ML anomalies', 'Summarize active infrastructure alerts'],
        )

    if intent == 'anomaly_diagnostics':
        if anomalies:
            ev_lines = "\n".join(
                f"- **[{ev['severity']}]** `{ev['source']}` `{ev['metric_name']}` = **{ev['detected_value']}** "
                f"(expected `{ev['expected_min']}–{ev['expected_max']}`, score `{ev['anomaly_score']:+.3f}`)"
                for ev in anomalies
            )
            msg = f"**Scikit-learn Isolation Forest ({ctx['anomaly_model_samples']} baseline samples):** {ctx['unacked_anomalies_count']} unacknowledged anomalies:\n{ev_lines}"
        else:
            msg = f"**Scikit-learn Isolation Forest ({ctx['anomaly_model_samples']} samples):** All telemetry streams are within trained baseline bounds (`0` unacknowledged outliers)."
        return msg, 'grounded-diagnostic', ['How do I enable anomaly detection for another VM?']

    if intent == 'alerts_diagnostics':
        if alerts:
            al_lines = "\n".join(
                f"- **[{a['severity']} · {a['status']}]** {a['title']} on `{a['source']}` (measured `{a['triggered_value']}`)"
                for a in alerts
            )
            msg = f"**Open Alerts ({ctx['open_alerts_count']} alerts, {ctx['open_incidents_count']} incidents):**\n{al_lines}"
        else:
            msg = f"**Alert Status:** All clear — `0` active threshold breaches and `{ctx['open_incidents_count']}` open incidents."
        return msg, 'grounded-diagnostic', ['Explain recent ML anomalies']

    # Default: Full live operational overview + proactive onboarding checks
    audit_note = _build_onboarding_audit_note(inv)
    summary_lines = [
        f"**OpsPilot Live Overview (`{target}`):** Prometheus **{'UP' if ctx['prometheus_reachable'] else 'OFFLINE'}** · "
        f"CPU **{m['cpu_pct']:.1f}%**, Memory **{m['memory_pct']:.1f}%**, Disk **{m['disk_pct']:.1f}%**.",
        f"**Inventory ({inv['total']} resources):** `{inv['online']}` online, `{inv['warning']}` warning, `{inv['critical']}` critical, `{inv['offline']}` offline · "
        f"`{len(containers)}` live cAdvisor containers tracked.",
        f"**Alerts & ML:** `{ctx['open_alerts_count']}` open alerts · `{ctx['unacked_anomalies_count']}` unacknowledged ML anomalies (`{ctx['anomaly_model_samples']}` training samples) · `{ctx['pending_automations']}` pending automations.",
    ]
    if audit_note:
        summary_lines.append(audit_note)
    return "\n\n".join(summary_lines), 'grounded-diagnostic', [
        'How do I add a new Rocky/Linux VM?',
        'What do I run externally for analytics & anomaly detection?',
        'Inspect container memory consumers',
    ]


def process_assistant_turn(
    session: ConversationSession,
    content: str,
    resource_id=None,
) -> dict:
    """Persist user prompt, run TF-IDF NLP + live DB inspection, and save both messages."""
    clean_content = content.strip()
    user_msg = ChatMessage.objects.create(
        session=session,
        sender=ChatMessage.Sender.USER,
        content=clean_content,
    )

    intent, confidence_score = _classify_intent(clean_content)
    ctx = gather_infrastructure_context(resource_id=resource_id)
    reply_text, engine_mode, followups = _synthesize_nlp_reply(clean_content, intent, ctx)
    suggested_action = _select_suggested_action(intent, clean_content.lower())

    evidence = {
        'engine': engine_mode,
        'intent': intent,
        'confidence': confidence_score,
        'prometheus_reachable': ctx['prometheus_reachable'],
        'selected_resource': ctx['selected_resource'],
        'metrics': ctx['metrics'],
        'open_alerts_count': ctx['open_alerts_count'],
        'related_alert_ids': [a['id'] for a in ctx['open_alerts']],
        'unacked_anomalies_count': ctx['unacked_anomalies_count'],
        'related_anomaly_ids': [ev['id'] for ev in ctx['recent_anomalies']],
        'suggested_followups': followups,
    }

    assistant_msg = ChatMessage.objects.create(
        session=session,
        sender=ChatMessage.Sender.ASSISTANT,
        content=reply_text,
        evidence_context=evidence,
        suggested_action=suggested_action,
    )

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
