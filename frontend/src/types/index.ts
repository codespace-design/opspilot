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
  type: ResourceType;
  ipAddress: string;
  status: ResourceStatus;
  regionOrHost?: string;
  osInfo?: string;
  cpuCores?: number;
  memoryGb?: number;
  diskGb?: number;
  lastSeen: string;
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
