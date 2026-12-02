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
