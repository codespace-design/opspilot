import operator as op
from typing import Any

from apps.inventory.models import Resource
from .models import Alert, AlertRule, Incident

OPERATOR_MAP = {
    AlertRule.Operator.GT: op.gt,
    AlertRule.Operator.GTE: op.ge,
    AlertRule.Operator.LT: op.lt,
    AlertRule.Operator.LTE: op.le,
    AlertRule.Operator.EQ: op.eq,
}

DEFAULT_RULES = [
    {
        "name": "High CPU Utilization",
        "metric_name": AlertRule.MetricName.CPU,
        "operator": AlertRule.Operator.GT,
        "threshold": 85.0,
        "severity": AlertRule.Severity.WARNING,
    },
    {
        "name": "Critical Memory Pressure",
        "metric_name": AlertRule.MetricName.MEMORY,
        "operator": AlertRule.Operator.GT,
        "threshold": 90.0,
        "severity": AlertRule.Severity.CRITICAL,
    },
    {
        "name": "High Disk Utilization",
        "metric_name": AlertRule.MetricName.DISK,
        "operator": AlertRule.Operator.GT,
        "threshold": 90.0,
        "severity": AlertRule.Severity.CRITICAL,
    },
    {
        "name": "Host Unreachable",
        "metric_name": AlertRule.MetricName.IS_UP,
        "operator": AlertRule.Operator.EQ,
        "threshold": 0.0,
        "severity": AlertRule.Severity.CRITICAL,
    },
]


def ensure_default_rules() -> None:
    if AlertRule.objects.exists():
        return
    for spec in DEFAULT_RULES:
        AlertRule.objects.get_or_create(name=spec["name"], defaults=spec)


def evaluate_metrics_against_rules(
    metrics: dict[str, Any],
    resource: Resource | None = None,
    source_label: str = "local-host",
) -> list[Alert]:
    """Evaluate a live metrics snapshot against enabled AlertRules and emit Alerts/Incidents."""
    ensure_default_rules()
    created_alerts: list[Alert] = []
    target_name = resource.name if resource else source_label

    for rule in AlertRule.objects.filter(is_enabled=True):
        raw_val = metrics.get(rule.metric_name)
        if raw_val is None:
            continue
        value = float(1.0 if raw_val is True else (0.0 if raw_val is False else raw_val))
        comparator = OPERATOR_MAP.get(rule.operator)
        if not comparator or not comparator(value, rule.threshold):
            continue

        # Avoid duplicate open alerts for the same rule and resource/source
        existing = Alert.objects.filter(
            rule=rule,
            resource=resource,
            source_label=target_name,
            status__in=[Alert.Status.ACTIVE, Alert.Status.ACKNOWLEDGED],
        ).exists()
        if existing:
            continue

        alert = Alert.objects.create(
            rule=rule,
            resource=resource,
            source_label=target_name,
            severity=rule.severity,
            status=Alert.Status.ACTIVE,
            title=f"{rule.name} on {target_name}",
            description=(
                f"Metric {rule.metric_name} reported {value:.2f} "
                f"(threshold: {rule.operator} {rule.threshold})."
            ),
            triggered_value=round(value, 2),
        )
        Incident.objects.create(alert=alert, status=Incident.Status.OPEN)
        created_alerts.append(alert)

    return created_alerts
