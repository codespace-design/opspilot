from celery import shared_task
from .services import execute_automation_request


@shared_task(name="apps.automation.tasks.run_automation_playbook")
def run_automation_playbook(request_id: str):
    """Execute an approved Ansible AutomationRequest asynchronously via Celery worker."""
    return execute_automation_request(request_id)
