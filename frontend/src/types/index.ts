// OpsPilot Core TypeScript Interfaces and Data Contracts

export type UserRole = 'ADMIN' | 'OPERATOR' | 'VIEWER';

export interface User {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  dateJoined: string;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export type ResourceType = 'LINUX_SERVER' | 'PROXMOX_VM' | 'DOCKER_CONTAINER' | 'AWS_EC2';
export type ResourceStatus = 'ONLINE' | 'WARNING' | 'CRITICAL' | 'OFFLINE';

export interface InfrastructureResource {
  id: string;
  name: string;
  resource_type: ResourceType;
  ip_address: string | null;
  hostname?: string;
  ssh_port?: number;
  status: ResourceStatus;
  region_or_dc?: string;
  os_info?: string;
  cpu_cores?: number | null;
  memory_mb?: number | null;
  memory_gb?: number | null;
  disk_gb?: number | null;
  is_monitored?: boolean;
  last_seen_at?: string | null;
}

export interface MetricSnapshot {
  resourceId: string;
  timestamp: string;
  cpuUsagePercent: number;
  memoryUsagePercent: number;
  diskUsagePercent: number;
  networkInBps: number;
  networkOutBps: number;
}

export type AlertSeverity = 'CRITICAL' | 'WARNING' | 'INFO';
export type AlertStatus = 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED';

export interface Alert {
  id: string;
  resourceId: string;
  resourceName: string;
  severity: AlertSeverity;
  status: AlertStatus;
  title: string;
  description: string;
  triggeredAt: string;
  resolvedAt?: string;
}

export interface Incident {
  id: string;
  alertId: string;
  resourceId: string;
  title: string;
  status: 'OPEN' | 'INVESTIGATING' | 'REMEDIATING' | 'RESOLVED';
  assignedTo?: string;
  notes?: string;
  createdAt: string;
}

export interface AIChatMessage {
  id: string;
  sender: 'USER' | 'ASSISTANT' | 'SYSTEM';
  content: string;
  timestamp: string;
  evidenceContext?: {
    resourceId?: string;
    metricValues?: Record<string, number>;
    relatedAlertIds?: string[];
  };
  suggestedAction?: {
    playbookId: string;
    playbookName: string;
    params: Record<string, string>;
  };
}

export type ExecutionStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'RUNNING' | 'SUCCESS' | 'FAILED' | 'REJECTED';

export interface AutomationExecution {
  id: string;
  playbookName: string;
  targetResourceId: string;
  targetResourceName: string;
  requestedBy: string;
  approvedBy?: string;
  status: ExecutionStatus;
  outputLog?: string;
  startedAt?: string;
  completedAt?: string;
}

// Phase 3: Monitoring & Alerts API Contracts
export interface LiveMetricsResponse {
  prometheus_reachable: boolean;
  fallback?: string;
  instance?: string;
  resource_id?: string;
  resource_name?: string;
  is_up: boolean;
  cpu_utilization_pct: number;
  memory_utilization_pct: number;
  disk_utilization_pct: number;
  network_rx_bps: number;
  network_tx_bps: number;
  load_1m: number | null;
  uptime_seconds: number | null;
  timestamp: string;
  error?: string;
}

export interface MetricHistoryPoint {
  timestamp: string;
  cpu_utilization_pct: number;
  memory_utilization_pct: number;
  disk_utilization_pct: number;
  network_rx_bps: number;
  network_tx_bps: number;
}

export interface ContainerMetric {
  name: string;
  container_id: string;
  cpu_pct: number;
  memory_mb: number;
  network_rx_bps: number;
  network_tx_bps: number;
}

export interface ScrapeTarget {
  job: string;
  instance: string;
  scrape_url: string;
  health: string;
  last_scrape: string | null;
  last_scrape_duration_ms: number;
  last_error: string;
}

export interface AlertRuleItem {
  id: number;
  name: string;
  metric_name: 'cpu_utilization_pct' | 'memory_utilization_pct' | 'disk_utilization_pct' | 'is_up';
  operator: 'GT' | 'GTE' | 'LT' | 'LTE' | 'EQ';
  threshold: number;
  duration_seconds: number;
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  is_enabled: boolean;
  created_at: string;
}

export interface AlertItem {
  id: string;
  rule: number | null;
  rule_name: string | null;
  resource: string | null;
  resource_name: string | null;
  source_label: string;
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  status: 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED';
  title: string;
  description: string;
  triggered_value: number;
  triggered_at: string;
  acknowledged_at: string | null;
  acknowledged_by_username: string | null;
  resolved_at: string | null;
  resolved_by_username: string | null;
  incident_id: string | null;
}

export interface AlertSummary {
  total_alerts: number;
  active: number;
  acknowledged: number;
  resolved: number;
  open_critical: number;
  open_warning: number;
  enabled_rules: number;
}

// Phase 4: Anomaly Detection & AI Assistant Contracts
export interface AnomalyBaselineMetricStat {
  mean: number;
  std: number;
  min: number;
  max: number;
  expected_min: number;
  expected_max: number;
}

export interface AnomalyModelItem {
  id: number;
  name: string;
  algorithm: string;
  trained_at: string;
  sample_count: number;
  is_active: boolean;
  parameters: {
    contamination?: number;
    n_estimators?: number;
    lookback_hours?: number;
    features?: string[];
    baseline_stats?: Record<string, AnomalyBaselineMetricStat>;
  };
}

export interface AnomalyEventItem {
  id: string;
  model: number | null;
  model_name: string | null;
  resource: string | null;
  resource_name: string | null;
  source_label: string;
  metric_name: string;
  anomaly_score: number;
  detected_value: number;
  expected_range_min: number;
  expected_range_max: number;
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  summary: string;
  is_acknowledged: boolean;
  acknowledged_by: number | null;
  acknowledged_by_username: string | null;
  acknowledged_at: string | null;
  detected_at: string;
}

export interface AnomalySummary {
  total_events: number;
  unacknowledged: number;
  critical: number;
  warning: number;
  info: number;
  latest_model: {
    id: number;
    name: string;
    algorithm: string;
    sample_count: number;
    trained_at: string;
    baseline_stats: Record<string, AnomalyBaselineMetricStat>;
  } | null;
}

export interface AssistantSuggestedAction {
  label: string;
  target_tab: 'monitoring' | 'alerts' | 'anomaly' | 'automation' | 'inventory' | 'dashboard';
  playbook_hint?: string;
  note?: string;
}

export interface AssistantMessageItem {
  id: number;
  session: string;
  sender: 'USER' | 'ASSISTANT' | 'SYSTEM';
  content: string;
  evidence_context?: {
    engine?: string;
    intent?: string;
    confidence?: number;
    prometheus_reachable?: boolean;
    selected_resource?: string;
    metrics?: {
      cpu_pct: number;
      memory_pct: number;
      disk_pct: number;
      network_rx: string;
      network_tx: string;
    };
    open_alerts_count?: number;
    unacked_anomalies_count?: number;
    suggested_followups?: string[];
  };
  suggested_action?: AssistantSuggestedAction | null;
  created_at: string;
}

export interface ConversationSessionItem {
  id: string;
  title: string;
  message_count?: number;
  last_message?: string;
  messages?: AssistantMessageItem[];
  created_at: string;
  updated_at: string;
}

// Phase 5: Approval-Gated Ansible Automation & AuditLog Contracts
export interface AnsiblePlaybookItem {
  id: number;
  name: string;
  slug: string;
  description: string;
  playbook_file: string;
  allowed_resource_types: string[];
  default_parameters: Record<string, string>;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH';
  requires_approval: boolean;
  is_active: boolean;
  created_at: string;
}

export interface AutomationExecutionAuditItem {
  id: number;
  command_preview: string;
  return_code: number;
  stdout: string;
  stderr: string;
  duration_ms: number;
  executed_at: string;
}

export interface AutomationRequestItem {
  id: string;
  playbook: number;
  playbook_name: string;
  playbook_file: string;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH';
  target_resource: string | null;
  target_resource_name: string | null;
  target_label: string;
  parameters: Record<string, string>;
  dry_run: boolean;
  reason: string;
  requested_by: number;
  requested_by_username: string;
  status: ExecutionStatus;
  approved_by: number | null;
  approved_by_username: string | null;
  rejection_reason: string;
  audit: AutomationExecutionAuditItem | null;
  created_at: string;
  updated_at: string;
}

export interface AutomationSummary {
  total_playbooks: number;
  total_requests: number;
  pending_approval: number;
  running: number;
  succeeded: number;
  failed: number;
}
