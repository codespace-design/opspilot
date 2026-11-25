# OpsPilot Database Design & Entity-Relationship Specification (Phase 1)

This document formalizes the database architecture, table definitions, foreign keys, enums, and indexing strategies for OpsPilot.

---

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    USER ||--o{ USER_PROFILE : has
    USER ||--o{ ALERT : acknowledges
    USER ||--o{ INCIDENT : assigned_to
    USER ||--o{ CONVERSATION_SESSION : owns
    USER ||--o{ AUTOMATION_REQUEST : requests
    USER ||--o{ AUTOMATION_REQUEST : approves

    RESOURCE ||--o{ CREDENTIAL : has
    RESOURCE ||--o| PROMETHEUS_TARGET : scraped_by
    RESOURCE ||--o{ METRIC_SNAPSHOT : records
    RESOURCE ||--o{ ALERT : triggers
    RESOURCE ||--o{ ANOMALY_EVENT : flags
    RESOURCE ||--o{ AUTOMATION_REQUEST : targets

    ALERT_RULE ||--o{ ALERT : evaluates
    ALERT ||--o| INCIDENT : escalates_to

    CONVERSATION_SESSION ||--o{ CHAT_MESSAGE : contains

    ANSIBLE_PLAYBOOK ||--o{ AUTOMATION_REQUEST : specifies
    AUTOMATION_REQUEST ||--o| AUTOMATION_AUDIT : logs
```

---

## 2. Domain Models by App

### 2.1 Accounts & RBAC (`apps.accounts`)

#### `User` (extends Django `AbstractUser`)
| Field | Type | Attributes | Description |
|---|---|---|---|
| `id` | BigAutoField | Primary Key | User unique ID |
| `username` | CharField(150) | Unique | Username for login |
| `email` | EmailField | Unique, Indexed | User email address |
| `role` | CharField(20) | Choices: `ADMIN`, `OPERATOR`, `VIEWER` | RBAC role |
| `is_active` | BooleanField | Default: True | Account status |
| `date_joined` | DateTimeField | Auto now add | Registration timestamp |

#### `UserProfile`
| Field | Type | Attributes | Description |
|---|---|---|---|
| `id` | BigAutoField | Primary Key | Profile ID |
| `user` | OneToOneField(User) | On Delete: Cascade | Linked user account |
| `notification_preferences` | JSONField | Default: dict | Alert delivery channels |
| `theme` | CharField(20) | Default: 'dark' | UI theme preference |

---

### 2.2 Infrastructure Inventory (`apps.inventory`)

#### `Resource`
| Field | Type | Attributes | Description |
|---|---|---|---|
| `id` | UUIDField | Primary Key, default=uuid4 | Globally unique resource identifier |
| `name` | CharField(255) | Indexed | Human-readable hostname or alias |
| `resource_type` | CharField(30) | Choices: `LINUX_SERVER`, `PROXMOX_VM`, `DOCKER_CONTAINER`, `AWS_EC2` | Compute infrastructure category |
| `status` | CharField(20) | Choices: `ONLINE`, `WARNING`, `CRITICAL`, `OFFLINE` | Live operational health state |
| `ip_address` | GenericIPAddressField | Nullable, Indexed | Primary management IPv4/IPv6 |
| `hostname` | CharField(255) | Nullable | FQDN or DNS name |
| `ssh_port` | PositiveIntegerField | Default: 22 | Management port |
| `region_or_dc` | CharField(100) | Nullable | AWS region, Proxmox cluster, or DC |
| `os_info` | CharField(255) | Nullable | OS release (e.g. Ubuntu 24.04 LTS) |
| `cpu_cores` | PositiveIntegerField | Nullable | Allocated CPU vCPUs/cores |
| `memory_mb` | PositiveBigIntegerField | Nullable | Total RAM in megabytes |
| `disk_gb` | FloatField | Nullable | Total root storage in gigabytes |
| `metadata` | JSONField | Default: dict | Cloud tags, VMID, container labels |
| `is_monitored` | BooleanField | Default: True | Whether Prometheus collects metrics |
| `last_seen_at` | DateTimeField | Nullable, Indexed | Timestamp of last metric ping |
| `created_at` | DateTimeField | Auto now add | Registration timestamp |
| `updated_at` | DateTimeField | Auto now | Modification timestamp |

---

### 2.3 Monitoring & Metrics (`apps.monitoring`)

#### `PrometheusTarget`
| Field | Type | Attributes | Description |
|---|---|---|---|
| `id` | BigAutoField | Primary Key | Target ID |
| `resource` | OneToOneField(Resource) | On Delete: Cascade | Associated monitored host |
| `job_name` | CharField(64) | E.g. 'node-exporter', 'cadvisor' | Prometheus scrape job name |
| `scrape_url` | URLField | Scrape endpoint | Target address:port |
| `exporter_type` | CharField(30) | Choices: `NODE_EXPORTER`, `CADVISOR` | Exporter type |
| `is_active` | BooleanField | Default: True | Scraping active flag |

#### `MetricSnapshot` (Time-Series Cache / Summary)
| Field | Type | Attributes | Description |
|---|---|---|---|
| `id` | BigAutoField | Primary Key | Record ID |
| `resource` | ForeignKey(Resource) | On Delete: Cascade, Indexed | Target resource |
| `timestamp` | DateTimeField | Indexed | Timestamp of metric scrape |
| `cpu_utilization_pct` | FloatField | Min: 0.0, Max: 100.0 | Overall CPU load percentage |
| `memory_utilization_pct` | FloatField | Min: 0.0, Max: 100.0 | RAM usage percentage |
| `disk_utilization_pct` | FloatField | Min: 0.0, Max: 100.0 | Root disk usage percentage |
| `network_rx_bps` | BigIntegerField | Default: 0 | Inbound network throughput |
| `network_tx_bps` | BigIntegerField | Default: 0 | Outbound network throughput |

---

### 2.4 Alert & Incident Management (`apps.alerts`)

#### `AlertRule`
| Field | Type | Attributes | Description |
|---|---|---|---|
| `id` | BigAutoField | Primary Key | Rule ID |
| `name` | CharField(128) | Unique | Rule name (e.g. 'High CPU Load') |
| `metric_name` | CharField(64) | 'cpu', 'memory', 'disk' | Target metric |
| `operator` | CharField(10) | Choices: `GT`, `GTE`, `LT`, `LTE`, `EQ` | Comparison operator |
| `threshold` | FloatField | Threshold value | Trigger threshold |
| `duration_seconds` | PositiveIntegerField | Default: 300 | Persistence duration before firing |
| `severity` | CharField(20) | Choices: `CRITICAL`, `WARNING`, `INFO` | Alert severity |
| `is_enabled` | BooleanField | Default: True | Rule active switch |

#### `Alert`
| Field | Type | Attributes | Description |
|---|---|---|---|
| `id` | UUIDField | Primary Key, default=uuid4 | Alert unique ID |
| `rule` | ForeignKey(AlertRule) | Nullable, On Delete: Set Null | Triggering rule |
| `resource` | ForeignKey(Resource) | On Delete: Cascade, Indexed | Affected host |
| `severity` | CharField(20) | Choices: `CRITICAL`, `WARNING`, `INFO` | Current severity |
| `status` | CharField(20) | Choices: `ACTIVE`, `ACKNOWLEDGED`, `RESOLVED` | Lifecycle state |
| `title` | CharField(255) | Short summary | Alert title |
| `description` | TextField | Diagnostic details | Alert description |
| `triggered_value` | FloatField | Value at breach | Measured metric value |
| `triggered_at` | DateTimeField | Auto now add, Indexed | Trigger timestamp |
| `acknowledged_at` | DateTimeField | Nullable | Acknowledgement time |
| `acknowledged_by` | ForeignKey(User) | Nullable, On Delete: Set Null | User who acknowledged |
| `resolved_at` | DateTimeField | Nullable | Resolution timestamp |

#### `Incident`
| Field | Type | Attributes | Description |
|---|---|---|---|
| `id` | UUIDField | Primary Key, default=uuid4 | Incident ID |
| `alert` | OneToOneField(Alert) | On Delete: Cascade | Associated alert |
| `assigned_to` | ForeignKey(User) | Nullable, On Delete: Set Null | Operator assigned |
| `status` | CharField(20) | Choices: `OPEN`, `INVESTIGATING`, `REMEDIATING`, `RESOLVED` | Incident status |
| `notes` | TextField | Nullable | Remediation notes |
| `created_at` | DateTimeField | Auto now add | Incident created |
| `updated_at` | DateTimeField | Auto now | Incident updated |

---

### 2.5 AI Infrastructure Assistant (`apps.assistant`)

#### `ConversationSession`
| Field | Type | Attributes | Description |
|---|---|---|---|
| `id` | UUIDField | Primary Key, default=uuid4 | Session ID |
| `user` | ForeignKey(User) | On Delete: Cascade | User who started session |
| `title` | CharField(255) | Default: 'Troubleshooting Session' | Session topic |
| `created_at` | DateTimeField | Auto now add | Session creation timestamp |

#### `ChatMessage`
| Field | Type | Attributes | Description |
|---|---|---|---|
| `id` | BigAutoField | Primary Key | Message ID |
| `session` | ForeignKey(ConversationSession) | On Delete: Cascade | Linked conversation |
| `sender` | CharField(20) | Choices: `USER`, `ASSISTANT`, `SYSTEM` | Message origin |
| `content` | TextField | Message content | Markdown or plain text message |
| `evidence_context` | JSONField | Default: dict | Cited metric values, alert IDs |
| `suggested_action` | JSONField | Nullable | Suggested Ansible playbook & params |
| `created_at` | DateTimeField | Auto now add | Message timestamp |

---

### 2.6 Anomaly Detection (`apps.anomaly`)

#### `AnomalyModel`
| Field | Type | Attributes | Description |
|---|---|---|---|
| `id` | BigAutoField | Primary Key | Model ID |
| `name` | CharField(128) | E.g. 'isolation_forest_cpu_v1' | Model identifier |
| `algorithm` | CharField(64) | Default: 'IsolationForest' | Algorithm name |
| `trained_at` | DateTimeField | Auto now add | Training timestamp |
| `parameters` | JSONField | Contamination, n_estimators | Hyperparameters |

#### `AnomalyEvent`
| Field | Type | Attributes | Description |
|---|---|---|---|
| `id` | UUIDField | Primary Key, default=uuid4 | Anomaly ID |
| `resource` | ForeignKey(Resource) | On Delete: Cascade, Indexed | Affected host |
| `metric_name` | CharField(64) | Target metric | E.g. 'cpu_utilization_pct' |
| `anomaly_score` | FloatField | Range: [-1.0, 1.0] | Model anomaly score |
| `detected_value` | FloatField | Metric value | Value observed |
| `expected_range_min` | FloatField | Lower bound | Expected threshold |
| `expected_range_max` | FloatField | Upper bound | Expected threshold |
| `detected_at` | DateTimeField | Auto now add, Indexed | Detection timestamp |

---

### 2.7 Infrastructure Automation (`apps.automation`)

#### `AnsiblePlaybook`
| Field | Type | Attributes | Description |
|---|---|---|---|
| `id` | BigAutoField | Primary Key | Playbook ID |
| `name` | CharField(128) | Unique | Human-friendly name |
| `description` | TextField | Operation summary | Description of action |
| `playbook_file` | CharField(255) | Whitelisted path under `playbooks/` | YAML playbook filename |
| `allowed_resource_types` | JSONField | Default: list | Applicable compute types |
| `requires_approval` | BooleanField | Default: True | Human-in-the-loop requirement |
| `is_active` | BooleanField | Default: True | Available switch |

#### `AutomationRequest`
| Field | Type | Attributes | Description |
|---|---|---|---|
| `id` | UUIDField | Primary Key, default=uuid4 | Execution request ID |
| `playbook` | ForeignKey(AnsiblePlaybook) | On Delete: Restrict | Playbook to run |
| `target_resource` | ForeignKey(Resource) | On Delete: Cascade | Target infrastructure |
| `parameters` | JSONField | Default: dict | Safe parameters (e.g. service name) |
| `requested_by` | ForeignKey(User) | On Delete: Restrict | Initiating user |
| `status` | CharField(20) | Choices: `PENDING_APPROVAL`, `APPROVED`, `RUNNING`, `SUCCESS`, `FAILED`, `REJECTED` | Execution state |
| `approved_by` | ForeignKey(User) | Nullable, On Delete: Set Null | Approver |
| `created_at` | DateTimeField | Auto now add | Request creation timestamp |
| `updated_at` | DateTimeField | Auto now | Status update timestamp |

#### `AutomationExecutionAudit`
| Field | Type | Attributes | Description |
|---|---|---|---|
| `id` | BigAutoField | Primary Key | Audit log ID |
| `request` | OneToOneField(AutomationRequest) | On Delete: Cascade | Linked request |
| `return_code` | IntegerField | 0 = success, != 0 failure | Ansible process return code |
| `stdout` | TextField | Standard output logs | Raw execution log |
| `stderr` | TextField | Standard error logs | Error log |
| `duration_ms` | PositiveIntegerField | Milliseconds | Execution duration |
| `executed_at` | DateTimeField | Auto now add | Run timestamp |
