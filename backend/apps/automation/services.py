import json
import logging
import os
import re
import subprocess
import tempfile
import time
from pathlib import Path
from django.conf import settings

from .models import AnsiblePlaybook, AutomationExecutionAudit, AutomationRequest

logger = logging.getLogger(__name__)

PLAYBOOKS_DIR = Path(settings.BASE_DIR) / 'playbooks'
SAFE_PARAM_KEY_RE = re.compile(r'^[a-zA-Z_][a-zA-Z0-9_]{0,48}$')
SAFE_PARAM_VAL_RE = re.compile(r'^[a-zA-Z0-9_.\-/:@]{1,96}$')

DEFAULT_PLAYBOOKS = [
    {
        'slug': 'host-health-check',
        'name': 'Host Health Check',
        'description': 'Verifies host identity, kernel distribution, and root filesystem capacity safely.',
        'playbook_file': 'host-health-check.yml',
        'allowed_resource_types': ['LINUX_SERVER', 'PROXMOX_VM', 'AWS_EC2'],
        'default_parameters': {},
        'risk_level': AnsiblePlaybook.RiskLevel.LOW,
        'requires_approval': True,
    },
    {
        'slug': 'safe-disk-cleanup',
        'name': 'Safe Disk Cleanup',
        'description': 'Scans /tmp for expired files older than max_age_days; supports --check preview before removal.',
        'playbook_file': 'safe-disk-cleanup.yml',
        'allowed_resource_types': ['LINUX_SERVER', 'PROXMOX_VM', 'AWS_EC2'],
        'default_parameters': {'max_age_days': '7'},
        'risk_level': AnsiblePlaybook.RiskLevel.MEDIUM,
        'requires_approval': True,
    },
    {
        'slug': 'service-health-check',
        'name': 'Service Process Check',
        'description': 'Probes running host processes matching service_name without mutating runtime state.',
        'playbook_file': 'service-health-check.yml',
        'allowed_resource_types': ['LINUX_SERVER', 'PROXMOX_VM', 'DOCKER_CONTAINER', 'AWS_EC2'],
        'default_parameters': {'service_name': 'python'},
        'risk_level': AnsiblePlaybook.RiskLevel.LOW,
        'requires_approval': True,
    },
    {
        'slug': 'container-diagnostics',
        'name': 'Runtime Memory Diagnostics',
        'description': 'Captures structured host and container memory headroom via free -m.',
        'playbook_file': 'container-diagnostics.yml',
        'allowed_resource_types': ['LINUX_SERVER', 'DOCKER_CONTAINER', 'PROXMOX_VM'],
        'default_parameters': {},
        'risk_level': AnsiblePlaybook.RiskLevel.LOW,
        'requires_approval': True,
    },
    {
        'slug': 'service-restart',
        'name': 'Controlled Service Restart',
        'description': 'Validates systemd unit state and prepares controlled service restart (strict Admin gate).',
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


def _build_inventory_line(req: AutomationRequest) -> str:
    res = req.target_resource
    if not res or not res.ip_address or res.ip_address in ('127.0.0.1', '::1'):
        return "local-host ansible_connection=local ansible_python_interpreter=/usr/local/bin/python"
    ssh_port = res.ssh_port or 22
    ssh_user = (res.metadata or {}).get('ssh_user', 'ubuntu')
    return (
        f"{res.name.replace(' ', '_')} ansible_host={res.ip_address} "
        f"ansible_port={ssh_port} ansible_user={ssh_user} "
        f"ansible_ssh_common_args='-o StrictHostKeyChecking=no -o ConnectTimeout=5'"
    )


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

    try:
        playbook_path = _resolve_playbook_path(req.playbook.playbook_file)
        clean_params = sanitize_parameters({**(req.playbook.default_parameters or {}), **(req.parameters or {})})
        inv_line = _build_inventory_line(req)

        with tempfile.NamedTemporaryFile('w', suffix='.ini', delete=False, encoding='utf-8') as inv_file:
            inv_file.write(inv_line + '\n')
            inv_path = inv_file.name

        try:
            cmd = ['ansible-playbook', '-i', inv_path, str(playbook_path)]
            if req.dry_run:
                cmd.append('--check')
            if clean_params:
                cmd.extend(['-e', json.dumps(clean_params)])

            cmd_preview = f"ansible-playbook {playbook_path.name}" + (' --check' if req.dry_run else '')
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
            stdout = proc.stdout or ''
            stderr = proc.stderr or ''
        finally:
            try:
                os.unlink(inv_path)
            except OSError:
                pass

    except Exception as exc:
        logger.exception("Automation execution error for %s", req.id)
        stderr = str(exc)
        return_code = 1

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
