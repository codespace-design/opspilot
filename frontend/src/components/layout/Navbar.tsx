import React from 'react';
import {
  Activity,
  PanelLeft,
  PanelBottom,
  PanelRight,
  Sun,
  Moon,
  LogIn,
  LogOut,
  ShieldCheck,
  Search,
} from 'lucide-react';
import { User } from '../../types';

interface NavbarProps {
  activeTab: string;
  currentUser: User | null;
  theme: 'dark' | 'light';
  showExplorer: boolean;
  showBottomPanel: boolean;
  showCopilot: boolean;
  onToggleTheme: () => void;
  onToggleExplorer: () => void;
  onToggleBottomPanel: () => void;
  onToggleCopilot: () => void;
  onOpenAuth: () => void;
  onSignOut: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  currentUser,
  theme,
  showExplorer,
  showBottomPanel,
  showCopilot,
  onToggleTheme,
  onToggleExplorer,
  onToggleBottomPanel,
  onToggleCopilot,
  onOpenAuth,
  onSignOut,
}) => {
  return (
    <header className="ide-titlebar">
      <div className="ide-titlebar-left">
        <div className="ide-logo">
          <Activity size={16} />
          <span>OpsPilot</span>
        </div>
        <div className="ide-menubar">
          <span className="ide-menu-item">Workspace</span>
          <span className="ide-menu-item">Inventory</span>
          <span className="ide-menu-item">Telemetry</span>
          <span className="ide-menu-item">Alerts</span>
          <span className="ide-menu-item">Runbooks</span>
        </div>
      </div>

      <div className="ide-command-center" title="Active Workspace Context">
        <Search size={13} />
        <span>opspilot-control-plane — {activeTab}</span>
      </div>

      <div className="ide-titlebar-right">
        <div className="ide-layout-toggles">
          <button
            className={`ide-icon-btn ${showExplorer ? 'active' : ''}`}
            onClick={onToggleExplorer}
            title="Toggle Explorer Sidebar"
          >
            <PanelLeft size={15} />
          </button>
          <button
            className={`ide-icon-btn ${showBottomPanel ? 'active' : ''}`}
            onClick={onToggleBottomPanel}
            title="Toggle Bottom Panel (Problems / Output / Ports)"
          >
            <PanelBottom size={15} />
          </button>
          <button
            className={`ide-icon-btn ${showCopilot ? 'active' : ''}`}
            onClick={onToggleCopilot}
            title="Toggle OpsPilot AI Pane"
          >
            <PanelRight size={15} />
          </button>
        </div>

        <button
          className="ide-theme-btn"
          onClick={onToggleTheme}
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
        >
          {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>

        {currentUser ? (
          <div className="ide-user-cluster">
            <span className="ide-user-chip">
              <ShieldCheck size={13} />
              <span>{currentUser.username}</span>
              <span className={`ide-role-tag role-${currentUser.role.toLowerCase()}`}>
                {currentUser.role}
              </span>
            </span>
            <button className="ide-icon-btn" onClick={onSignOut} title="Sign Out">
              <LogOut size={14} />
            </button>
          </div>
        ) : (
          <button className="ide-auth-btn" onClick={onOpenAuth}>
            <LogIn size={13} />
            <span>Sign In</span>
          </button>
        )}
      </div>
    </header>
  );
};
