import React from 'react';
import {
  PanelRight,
  Sun,
  Moon,
  LogIn,
  LogOut,
  ShieldCheck,
  Search,
  Home,
} from 'lucide-react';
import { User } from '../../types';
import { OpsPilotLogo } from '../common/OpsPilotLogo';

interface NavbarProps {
  activeTab: string;
  currentUser: User | null;
  theme: 'dark' | 'light';
  showCopilot: boolean;
  onToggleTheme: () => void;
  onToggleCopilot: () => void;
  onGoHome: () => void;
  onOpenAuth: () => void;
  onSignOut: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  currentUser,
  theme,
  showCopilot,
  onToggleTheme,
  onToggleCopilot,
  onGoHome,
  onOpenAuth,
  onSignOut,
}) => {
  return (
    <header className="ide-titlebar">
      <div className="ide-titlebar-left">
        <button className="ide-logo ide-logo-btn" onClick={onGoHome} title="Go to Landing Page">
          <OpsPilotLogo size={26} showText className="ide-stacked-brand" />
        </button>
        <div className="ide-menubar">
          <button className="ide-menu-btn" onClick={onGoHome} title="Back to Landing Page">
            <Home size={12} /> Home
          </button>
        </div>
      </div>

      <div className="ide-command-center" title="Active Workspace Context">
        <Search size={13} />
        <span>opspilot-control-plane — {activeTab}</span>
      </div>

      <div className="ide-titlebar-right">
        <div className="ide-layout-toggles">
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
