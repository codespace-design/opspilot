import React from 'react';
import { Activity, ShieldCheck, User as UserIcon, LogOut, LogIn } from 'lucide-react';
import { User } from '../../types';

interface NavbarProps {
  activeTab: string;
  currentUser: User | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ 
  activeTab, 
  currentUser, 
  onOpenAuth, 
  onSignOut 
}) => {
  const getRoleBadgeClass = (role?: string) => {
    switch (role) {
      case 'ADMIN': return 'role-badge-admin';
      case 'OPERATOR': return 'role-badge-operator';
      case 'VIEWER': return 'role-badge-viewer';
      default: return '';
    }
  };

  return (
    <header className="topbar">
      <div className="brand">
        <Activity size={24} />
        <span>OpsPilot</span>
        <span className="badge-nav">{activeTab.toUpperCase()}</span>
      </div>

      <div className="status-container">
        <span className="status">
          <span className="status-dot"></span> Phase 3 Active
        </span>

        {currentUser ? (
          <div className="user-profile-menu">
            <div className="user-pill">
              <ShieldCheck size={16} />
              <span>{currentUser.username}</span>
              <span className={`role-badge ${getRoleBadgeClass(currentUser.role)}`}>
                {currentUser.role}
              </span>
            </div>
            <button className="btn-signout" onClick={onSignOut} title="Sign Out">
              <LogOut size={15} />
            </button>
          </div>
        ) : (
          <button className="btn-signin" onClick={onOpenAuth}>
            <LogIn size={15} />
            <span>Sign In / Register</span>
          </button>
        )}
      </div>
    </header>
  );
};
