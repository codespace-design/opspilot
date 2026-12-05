import React from 'react';
import {
  LayoutDashboard,
  Server,
  Activity,
  AlertTriangle,
  Sparkles,
  Terminal,
  Settings,
  Sun,
  Moon,
  UserCircle2,
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  activeAlertCount: number;
  unackedAnomalyCount?: number;
  pendingAutomationCount?: number;
  theme: 'dark' | 'light';
  onTabChange: (tab: string) => void;
  onToggleTheme: () => void;
  onOpenAuth: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  activeAlertCount,
  unackedAnomalyCount = 0,
  pendingAutomationCount = 0,
  theme,
  onTabChange,
  onToggleTheme,
  onOpenAuth,
}) => {
  const activityItems = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'inventory', label: 'Infrastructure', icon: Server },
    { id: 'monitoring', label: 'Live Metrics (Prometheus)', icon: Activity },
    { id: 'anomaly', label: 'ML Anomaly Detection', icon: Sparkles, badge: unackedAnomalyCount },
    { id: 'alerts', label: 'Alerts & Incidents', icon: AlertTriangle, badge: activeAlertCount },
    { id: 'automation', label: 'Ansible Automation', icon: Terminal, badge: pendingAutomationCount },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="ide-left-chrome">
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
    </aside>
  );
};
