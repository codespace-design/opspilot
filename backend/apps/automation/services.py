import json
import logging
import os
import re
import socket
import subprocess
import tempfile
import time
from pathlib import Path
from django.conf import settings

from apps.inventory.models import Credential, Resource
from apps.monitoring.services import PrometheusClient
from .models import AnsiblePlaybook, AutomationExecutionAudit, AutomationRequest

logger = logging.getLogger(__name__)

PLAYBOOKS_DIR = Path(settings.BASE_DIR) / 'playbooks'
SAFE_PARAM_KEY_RE = re.compile(r'^[a-zA-Z_][a-zA-Z0-9_]{0,48}$')
SAFE_PARAM_VAL_RE = re.compile(r'^[a-zA-Z0-9_.\-/:@]{1,96}$')

DEFAULT_CONTAINER_PORTS = {
    'redis': 6379,
    'postgres': 5432,
    'db': 5432,
    'prometheus': 9090,
    'cadvisor': 8080,
    'node-exporter': 9100,
    'backend': 8000,
    'frontend': 5173,
    'nginx': 80,
}

DEFAULT_PLAYBOOKS = [
    {
        'slug': 'host-health-check',
        'name': 'Host Health Check',
        'description': 'Verifies host/container reachability, identity, OS, and disk or socket health safely.',
        'playbook_file': 'host-health-check.yml',
        'allowed_resource_types': ['LINUX_SERVER', 'PROXMOX_VM', 'DOCKER_CONTAINER', 'AWS_EC2'],
        'default_parameters': {},
        'risk_level': AnsiblePlaybook.RiskLevel.LOW,
        'requires_approval': True,
    },
    {
        'slug': 'safe-disk-cleanup',
        'name': 'Safe Disk Cleanup',
        'description': 'Scans /tmp on Linux hosts/VMs for expired files older than max_age_days; supports --check preview.',
        'playbook_file': 'safe-disk-cleanup.yml',
        'allowed_resource_types': ['LINUX_SERVER', 'PROXMOX_VM', 'AWS_EC2'],
        'default_parameters': {'max_age_days': '7'},
        'risk_level': AnsiblePlaybook.RiskLevel.MEDIUM,
        'requires_approval': True,
    },
    {
        'slug': 'service-health-check',
        'name': 'Service Process Check',
        'description': 'Probes running processes or container service ports matching service_name cleanly.',
        'playbook_file': 'service-health-check.yml',
        'allowed_resource_types': ['LINUX_SERVER', 'PROXMOX_VM', 'DOCKER_CONTAINER', 'AWS_EC2'],
        'default_parameters': {'service_name': 'python'},
        'risk_level': AnsiblePlaybook.RiskLevel.LOW,
        'requires_approval': True,
    },
    {
        'slug': 'container-diagnostics',
        'name': 'Runtime Memory Diagnostics',
        'description': 'Captures live memory/CPU telemetry from cAdvisor/Prometheus (for containers) or host memory facts.',
        'playbook_file': 'container-diagnostics.yml',
        'allowed_resource_types': ['LINUX_SERVER', 'PROXMOX_VM', 'DOCKER_CONTAINER', 'AWS_EC2'],
        'default_parameters': {},
        'risk_level': AnsiblePlaybook.RiskLevel.LOW,
        'requires_approval': True,
    },
    {
        'slug': 'service-restart',
        'name': 'Controlled Service Restart',
        'description': 'Validates systemd unit state and prepares controlled service restart on Linux hosts/VMs.',
        'playbook_file': 'service-restart.yml',
        'allowed_resource_types': ['LINUX_SERVER', 'PROXMOX_VM', 'AWS_EC2'],
        'default_parameters': {'service_name': 'nginx'},
        'risk_level': AnsiblePlaybook.RiskLevel.HIGH,
        'requires_approval': True,
    },
]


def ensure_default_playbooks() -> None:
    """Idempotently register curated whitelisted YAML playbooks."""
    for spec in DEFAULT_PLAYBOOKS:
        AnsiblePlaybook.objects.update_or_create(
            slug=spec['slug'],
            defaults={
                'name': spec['name'],
                'description': spec['description'],
                'playbook_file': spec['playbook_file'],
                'allowed_resource_types': spec['allowed_resource_types'],
                'default_parameters': spec['default_parameters'],
                'risk_level': spec['risk_level'],
                'requires_approval': spec['requires_approval'],
                'is_active': True,
            },
        )


def _resolve_playbook_path(playbook_file: str) -> Path:
    """Strictly resolve playbook YAML inside PLAYBOOKS_DIR to block path traversal."""
    if not playbook_file or '/' in playbook_file or '\\' in playbook_file or '..' in playbook_file:
        raise ValueError(f"Invalid playbook filename: {playbook_file}")
    resolved = (PLAYBOOKS_DIR / playbook_file).resolve()
    base = PLAYBOOKS_DIR.resolve()
    if not resolved.is_relative_to(base):
        raise ValueError("Playbook path escaped whitelist directory")
    if not resolved.exists():
        raise FileNotFoundError(f"Playbook file not found: {resolved.name}")
    return resolved


def sanitize_parameters(raw_params: dict | None) -> dict:
    """Validate parameter keys and values against strict safe allowlist patterns."""
    if not raw_params:
        return {}
    clean = {}
    for key, val in raw_params.items():
        k_str = str(key).strip()
        v_str = str(val).strip()
        if not SAFE_PARAM_KEY_RE.match(k_str):
            raise ValueError(f"Unsafe parameter name '{k_str}'")
        if not SAFE_PARAM_VAL_RE.match(v_str):
            raise ValueError(f"Unsafe parameter value for '{k_str}'")
        clean[k_str] = v_str
    return clean


def _safe_host_alias(name: str) -> str:
    alias = re.sub(r'[^a-zA-Z0-9_.-]', '_', (name or 'target').strip())
    return alias[:64] or 'target'


def _tcp_probe(host: str, port: int, timeout: float = 2.5) -> tuple[bool, str]:
    try:
        with socket.create_connection((host, int(port)), timeout=timeout):
            return True, f"TCP {host}:{port} reachable"
    except Exception as exc:
        return False, f"TCP {host}:{port} unreachable ({exc})"


def _infer_container_port(res: Resource, params: dict) -> int:
    meta = res.metadata or {}
    if meta.get('service_port'):
        return int(meta['service_port'])
    if res.ssh_port and res.ssh_port != 22:
        return int(res.ssh_port)
    haystack = f"{res.name} {res.hostname} {params.get('service_name', '')}".lower()
    for token, port in DEFAULT_CONTAINER_PORTS.items():
        if token in haystack:
            return port
    return 80


def _collect_container_proxy_context(res: Resource, params: dict) -> dict:
    """Gather real cAdvisor/Prometheus metrics and TCP port reachability for Docker containers."""
    target_addr = str(res.ip_address or res.hostname or res.name)
    probe_port = _infer_container_port(res, params)
    reachable, probe_msg = _tcp_probe(target_addr, probe_port, timeout=2.0)
    if not reachable and res.hostname and res.ip_address and res.hostname != res.ip_address:
        reachable, probe_msg = _tcp_probe(res.hostname, probe_port, timeout=2.0)

    matched_metrics = None
    try:
        containers = PrometheusClient().get_container_metrics()
        candidates = {
            c_tok
            for c_tok in (
                res.name.lower(),
                (res.hostname or '').lower(),
                res.name.lower().replace('opspilot-', ''),
            )
            if c_tok
        }
        for c in containers:
            if str(c.get('name', '')).lower() in candidates:
                matched_metrics = c
                break
        if matched_metrics is None:
            for c in containers:
                cname = str(c.get('name', '')).lower()
                if any(tok in cname for tok in candidates):
                    matched_metrics = c
                    break
    except Exception as exc:
        logger.debug("Container telemetry lookup failed for %s: %s", res.name, exc)

    return {
        'opspilot_target_mode': 'container_proxy',
        'opspilot_target_name': res.name,
        'opspilot_target_type': res.resource_type,
        'opspilot_target_addr': target_addr,
        'opspilot_port_probe': {
            'port': probe_port,
            'reachable': reachable,
            'message': probe_msg,
        },
        'opspilot_container_metrics': matched_metrics or {},
    }


def _resolve_ssh_credentials(res: Resource) -> tuple[str, str | None, str | None]:
    """Return (ssh_user, private_key_material, password) using Resource credentials/metadata."""
    cred = res.credentials.filter(
        auth_type__in=[Credential.AuthType.SSH_KEY, Credential.AuthType.PASSWORD]
    ).order_by('-created_at').first()

    default_user = 'ec2-user' if res.resource_type == Resource.ResourceType.AWS_EC2 else 'root'
    meta_user = (res.metadata or {}).get('ssh_user')

    if cred:
        user = cred.username or meta_user or default_user
        secret = (cred.encrypted_secret or '').strip()
        if cred.auth_type == Credential.AuthType.SSH_KEY and secret:
            return user, secret, None
        if cred.auth_type == Credential.AuthType.PASSWORD and secret:
            return user, None, secret
        return user, None, None

    return str(meta_user or default_user), None, None


def _build_execution_plan(req: AutomationRequest, params: dict) -> tuple[str, dict, list[str], str | None]:
    """
    Resolve inventory line, extra telemetry vars, temporary secret file paths, and optional preflight error.
    Supports: local-host, DOCKER_CONTAINER (cAdvisor proxy unless explicit SSH), and remote SSH hosts.
    """
    res = req.target_resource
    cleanup_paths: list[str] = []

    # Case 1: Control Plane self-check or local loopback host
    target_addr = str(res.ip_address or res.hostname or '') if res else ''
    if not res or (
        res.resource_type != Resource.ResourceType.DOCKER_CONTAINER
        and target_addr in ('', '127.0.0.1', '::1', 'localhost')
    ):
        inv = "local-host ansible_connection=local ansible_python_interpreter=/usr/local/bin/python"
        return inv, {'opspilot_target_mode': 'local'}, cleanup_paths, None

    # Case 2: DOCKER_CONTAINER (uses Prometheus/cAdvisor + TCP probe unless SSH transport explicitly configured)
    meta = res.metadata or {}
    wants_ssh = meta.get('transport') == 'ssh' or res.credentials.filter(
        auth_type__in=[Credential.AuthType.SSH_KEY, Credential.AuthType.PASSWORD]
    ).exists()
    if res.resource_type == Resource.ResourceType.DOCKER_CONTAINER and not wants_ssh:
        alias = _safe_host_alias(res.name)
        inv = f"{alias} ansible_connection=local ansible_python_interpreter=/usr/local/bin/python"
        extra = _collect_container_proxy_context(res, params)
        return inv, extra, cleanup_paths, None

    # Case 3: Remote SSH target (LINUX_SERVER, PROXMOX_VM, AWS_EC2, or SSH-enabled container)
    if not target_addr:
        return '', {}, cleanup_paths, (
            f"Target resource '{res.name}' has no IP address or hostname configured for SSH connection."
        )

    ssh_port = int(res.ssh_port or 22)
    reachable, probe_msg = _tcp_probe(target_addr, ssh_port, timeout=2.5)
    if not reachable and res.hostname and res.ip_address and res.hostname != str(res.ip_address):
        alt_ok, alt_msg = _tcp_probe(res.hostname, ssh_port, timeout=2.5)
        if alt_ok:
            target_addr = res.hostname
            reachable = True
        else:
            probe_msg = f"{probe_msg}; {alt_msg}"

    if not reachable:
        return '', {}, cleanup_paths, (
            f"SSH pre-flight check failed for '{res.name}' ({res.resource_type}): {probe_msg}. "
            "Verify the host SSH daemon is running, firewall permits the SSH port, and credentials are attached."
        )

    ssh_user, key_secret, password_secret = _resolve_ssh_credentials(res)
    alias = _safe_host_alias(res.name)
    parts = [
        alias,
        f"ansible_host={target_addr}",
        f"ansible_port={ssh_port}",
        f"ansible_user={_safe_host_alias(ssh_user)}",
        "ansible_ssh_common_args='-o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o ConnectTimeout=5'",
    ]

    if key_secret:
        with tempfile.NamedTemporaryFile('w', suffix='.key', delete=False, encoding='utf-8') as kf:
            kf.write(key_secret.rstrip() + '\n')
            key_path = kf.name
        os.chmod(key_path, 0o600)
        cleanup_paths.append(key_path)
        parts.append(f"ansible_ssh_private_key_file={key_path}")
    elif password_secret:
        parts.append(f"ansible_password={password_secret}")

    return ' '.join(parts), {'opspilot_target_mode': 'ssh'}, cleanup_paths, None


def _redact_secrets(text: str, req: AutomationRequest) -> str:
    if not text or not req.target_resource:
        return text
    out = text
    for cred in req.target_resource.credentials.all():
        sec = (cred.encrypted_secret or '').strip()
        if sec and len(sec) >= 3:
            out = out.replace(sec, '***REDACTED***')
    return out


def execute_automation_request(request_id: str) -> dict:
    """Execute an approved AutomationRequest via ansible-playbook and record immutable audit log."""
    req = AutomationRequest.objects.select_related('playbook', 'target_resource').filter(id=request_id).first()
    if not req:
        return {'status': 'NOT_FOUND', 'request_id': str(request_id)}

    if req.status not in (
        AutomationRequest.Status.APPROVED,
        AutomationRequest.Status.RUNNING,
    ):
        return {'status': req.status, 'detail': 'Request is not approved for execution'}

    req.status = AutomationRequest.Status.RUNNING
    req.save(update_fields=['status', 'updated_at'])

    started = time.monotonic()
    cmd_preview = ''
    stdout = ''
    stderr = ''
    return_code = 1
    cleanup_paths: list[str] = []

    try:
        playbook_path = _resolve_playbook_path(req.playbook.playbook_file)
        clean_params = sanitize_parameters({**(req.playbook.default_parameters or {}), **(req.parameters or {})})

        inv_line, mode_vars, temp_secrets, preflight_error = _build_execution_plan(req, clean_params)
        cleanup_paths.extend(temp_secrets)

        cmd_preview = (
            f"ansible-playbook {playbook_path.name} --target {req.target_label}"
            + (' --check' if req.dry_run else '')
        )

        if preflight_error:
            stderr = preflight_error
            return_code = 255
        else:
            with tempfile.NamedTemporaryFile('w', suffix='.ini', delete=False, encoding='utf-8') as inv_file:
                inv_file.write(inv_line + '\n')
                inv_path = inv_file.name
            cleanup_paths.append(inv_path)

            all_vars = {**clean_params, **mode_vars}
            cmd = ['ansible-playbook', '-i', inv_path, str(playbook_path)]
            if req.dry_run:
                cmd.append('--check')
            if all_vars:
                cmd.extend(['-e', json.dumps(all_vars)])

            env = {
                **os.environ,
                'ANSIBLE_HOST_KEY_CHECKING': 'False',
                'ANSIBLE_NOCOLOR': '1',
                'PYTHONWARNINGS': 'ignore',
            }

            proc = subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                timeout=45,
                env=env,
            )
            return_code = proc.returncode
            stdout = _redact_secrets(proc.stdout or '', req)
            stderr = _redact_secrets(proc.stderr or '', req)

    except Exception as exc:
        logger.exception("Automation execution error for %s", req.id)
        stderr = _redact_secrets(str(exc), req)
        return_code = 1
    finally:
        for tmp_path in cleanup_paths:
            try:
                os.unlink(tmp_path)
            except OSError:
                pass

    duration_ms = max(1, int((time.monotonic() - started) * 1000))

    AutomationExecutionAudit.objects.update_or_create(
        request=req,
        defaults={
            'command_preview': cmd_preview[:512],
            'return_code': return_code,
            'stdout': stdout,
            'stderr': stderr,
            'duration_ms': duration_ms,
        },
    )

    req.status = AutomationRequest.Status.SUCCESS if return_code == 0 else AutomationRequest.Status.FAILED
    req.save(update_fields=['status', 'updated_at'])

    return {
        'request_id': str(req.id),
        'status': req.status,
        'return_code': return_code,
        'duration_ms': duration_ms,
    }


def get_automation_summary() -> dict:
    ensure_default_playbooks()
    return {
        'total_playbooks': AnsiblePlaybook.objects.filter(is_active=True).count(),
        'total_requests': AutomationRequest.objects.count(),
        'pending_approval': AutomationRequest.objects.filter(
            status=AutomationRequest.Status.PENDING_APPROVAL
        ).count(),
        'running': AutomationRequest.objects.filter(status=AutomationRequest.Status.RUNNING).count(),
        'succeeded': AutomationRequest.objects.filter(status=AutomationRequest.Status.SUCCESS).count(),
        'failed': AutomationRequest.objects.filter(status=AutomationRequest.Status.FAILED).count(),
    }
