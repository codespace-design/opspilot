import React, { useState } from 'react';
import {
  LayoutDashboard,
  Server,
  Activity,
  AlertTriangle,
  Terminal,
  Settings,
  ChevronRight,
  ChevronDown,
  FileCode2,
  Box,
  Cloud,
  Sun,
  Moon,
  UserCircle2,
  Radio,
} from 'lucide-react';
import { InfrastructureResource, ResourceType } from '../../types';

interface SidebarProps {
  currentTab: string;
  showExplorer: boolean;
  resources: InfrastructureResource[];
  activeAlertCount: number;
  theme: 'dark' | 'light';
  onTabChange: (tab: string) => void;
  onSelectResourceForMetrics?: (resourceId: string) => void;
  onToggleTheme: () => void;
  onOpenAuth: () => void;
}

const WORKSPACE_FILES = [
  { id: 'dashboard', filename: 'overview.md', label: 'Dashboard' },
  { id: 'inventory', filename: 'inventory.json', label: 'Infrastructure' },
  { id: 'monitoring', filename: 'metrics.prom', label: 'Live Metrics' },
  { id: 'alerts', filename: 'alerts.log', label: 'Alerts & Incidents' },
  { id: 'automation', filename: 'playbooks.yml', label: 'Automation' },
  { id: 'settings', filename: 'settings.env', label: 'Settings' },
];

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  showExplorer,
  resources,
  activeAlertCount,
  theme,
  onTabChange,
  onSelectResourceForMetrics,
  onToggleTheme,
  onOpenAuth,
}) => {
  const [openSections, setOpenSections] = useState({
    workspace: true,
    inventory: true,
    exporters: true,
  });

  const activityItems = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'inventory', label: 'Infrastructure Explorer', icon: Server },
    { id: 'monitoring', label: 'Live Metrics (Prometheus)', icon: Activity },
    { id: 'alerts', label: 'Alerts & Problems', icon: AlertTriangle, badge: activeAlertCount },
    { id: 'automation', label: 'Ansible Automation', icon: Terminal },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const getResourceIcon = (type: ResourceType) => {
    switch (type) {
      case 'DOCKER_CONTAINER':
        return <Box size={13} />;
      case 'AWS_EC2':
        return <Cloud size={13} />;
      case 'PROXMOX_VM':
        return <Terminal size={13} />;
      default:
        return <Server size={13} />;
    }
  };

  return (
    <aside className="ide-left-chrome">
      {/* Far-left 48px Activity Bar */}
      <div className="ide-activitybar">
        <div className="ide-activity-top">
          {activityItems.map(({ id, label, icon: Icon, badge }) => (
            <button
              key={id}
              className={`ide-activity-btn ${currentTab === id ? 'active' : ''}`}
              onClick={() => onTabChange(id)}
              title={label}
            >
              <Icon size={21} strokeWidth={1.7} />
              {badge !== undefined && badge > 0 && (
                <span className="ide-activity-badge">{badge > 99 ? '99+' : badge}</span>
              )}
            </button>
          ))}
        </div>

        <div className="ide-activity-bottom">
          <button
            className="ide-activity-btn"
            onClick={onToggleTheme}
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Theme`}
          >
            {theme === 'dark' ? <Sun size={19} strokeWidth={1.7} /> : <Moon size={19} strokeWidth={1.7} />}
          </button>
          <button className="ide-activity-btn" onClick={onOpenAuth} title="Account / Sign In">
            <UserCircle2 size={20} strokeWidth={1.7} />
          </button>
        </div>
      </div>

      {/* Collapsible Explorer Tree */}
      {showExplorer && (
        <div className="ide-explorer">
          <div className="ide-explorer-header">
            <span>EXPLORER</span>
          </div>

          {/* Section 1: Control Plane Views */}
          <div className="ide-tree-section">
            <button className="ide-tree-heading" onClick={() => toggleSection('workspace')}>
              {openSections.workspace ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              <span>OPSPILOT WORKSPACE</span>
            </button>

            {openSections.workspace && (
              <div className="ide-tree-list">
                {WORKSPACE_FILES.map((item) => (
                  <button
                    key={item.id}
                    className={`ide-tree-item ${currentTab === item.id ? 'active' : ''}`}
                    onClick={() => onTabChange(item.id)}
                  >
                    <FileCode2 size={14} className="tree-file-icon" />
                    <span className="tree-label">{item.filename}</span>
                    {item.id === 'alerts' && activeAlertCount > 0 && (
                      <span className="tree-count tree-count-warn">{activeAlertCount}</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Section 2: Registered Infrastructure Tree */}
          <div className="ide-tree-section">
            <button className="ide-tree-heading" onClick={() => toggleSection('inventory')}>
              {openSections.inventory ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              <span>INFRASTRUCTURE ({resources.length})</span>
            </button>

            {openSections.inventory && (
              <div className="ide-tree-list">
                {resources.length === 0 ? (
                  <div className="ide-tree-empty">No resources registered</div>
                ) : (
                  resources.map((res) => (
                    <button
                      key={res.id}
                      className="ide-tree-item"
                      onClick={() => {
                        if (onSelectResourceForMetrics) {
                          onSelectResourceForMetrics(res.id);
                        } else {
                          onTabChange('inventory');
                        }
                      }}
                      title={`${res.name} (${res.ip_address || 'no IP'}) — click to inspect metrics`}
                    >
                      <span className={`tree-dot dot-${(res.status || 'OFFLINE').toLowerCase()}`} />
                      {getResourceIcon(res.resource_type)}
                      <span className="tree-label">{res.name}</span>
                      <span className="tree-meta">{res.ip_address || ''}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Section 3: Exporters */}
          <div className="ide-tree-section">
            <button className="ide-tree-heading" onClick={() => toggleSection('exporters')}>
              {openSections.exporters ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              <span>SCRAPE EXPORTERS</span>
            </button>

            {openSections.exporters && (
              <div className="ide-tree-list">
                <button className="ide-tree-item" onClick={() => onTabChange('monitoring')}>
                  <Radio size={13} className="text-ok" />
                  <span className="tree-label">prometheus</span>
                  <span className="tree-meta">:9090</span>
                </button>
                <button className="ide-tree-item" onClick={() => onTabChange('monitoring')}>
                  <Radio size={13} className="text-ok" />
                  <span className="tree-label">node-exporter</span>
                  <span className="tree-meta">:9100</span>
                </button>
                <button className="ide-tree-item" onClick={() => onTabChange('monitoring')}>
                  <Radio size={13} className="text-ok" />
                  <span className="tree-label">cadvisor</span>
                  <span className="tree-meta">:8080</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
};
