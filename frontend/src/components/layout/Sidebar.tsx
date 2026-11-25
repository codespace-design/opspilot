import React from 'react';
import { 
  LayoutDashboard, 
  Server, 
  Activity, 
  AlertTriangle, 
  Bot, 
  Terminal,
  Settings
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, onTabChange }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'inventory', label: 'Infrastructure', icon: Server },
    { id: 'monitoring', label: 'Live Metrics', icon: Activity },
    { id: 'alerts', label: 'Alerts & Incidents', icon: AlertTriangle },
    { id: 'assistant', label: 'AI Assistant', icon: Bot },
    { id: 'automation', label: 'Automation', icon: Terminal },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <nav className="nav-sidebar">
      <div className="sidebar-section">
        <small className="nav-heading">CONTROL PLANE</small>
        {menuItems.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={`nav-item ${currentTab === id ? 'active' : ''}`}
            onClick={() => onTabChange(id)}
          >
            <Icon size={18} />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
};
