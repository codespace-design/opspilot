import React from 'react';
import { Activity, ShieldCheck } from 'lucide-react';

interface NavbarProps {
  activeTab: string;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab }) => {
  return (
    <header className="topbar">
      <div className="brand">
        <Activity size={24} />
        <span>OpsPilot</span>
        <span className="badge-nav">{activeTab.toUpperCase()}</span>
      </div>
      <div className="status-container">
        <span className="status">
          <span className="status-dot"></span> Development (Phase 1)
        </span>
        <div className="user-pill">
          <ShieldCheck size={16} />
          <span>Admin</span>
        </div>
      </div>
    </header>
  );
};
