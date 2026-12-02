import React from 'react';
import { GitBranch, AlertTriangle, XCircle, CheckCircle2, Sun, Moon } from 'lucide-react';
import { AlertSummary, User } from '../../types';

interface StatusBarProps {
  backendHealth: 'checking' | 'ok' | 'offline';
  prometheusUp: boolean;
  alertSummary: AlertSummary | null;
  currentUser: User | null;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenAlerts: () => void;
}

export const StatusBar: React.FC<StatusBarProps> = ({
  backendHealth,
  prometheusUp,
  alertSummary,
  currentUser,
  theme,
  onToggleTheme,
  onOpenAlerts,
}) => {
  const criticalCount = alertSummary?.open_critical ?? 0;
  const warningCount = (alertSummary?.active ?? 0) + (alertSummary?.acknowledged ?? 0) - criticalCount;

  return (
    <footer className="ide-statusbar">
      <div className="ide-status-left">
        <span className="ide-status-item ide-status-accent">
          <GitBranch size={12} />
          <span>develop</span>
        </span>

        <span className="ide-status-item" title="Django REST Backend">
          <CheckCircle2 size={12} className={backendHealth === 'ok' ? 'text-ok' : 'text-warn'} />
          <span>API: {backendHealth.toUpperCase()}</span>
        </span>

        <span className="ide-status-item" title="Prometheus Metrics Scraper">
          <span>PROM: {prometheusUp ? 'UP' : 'STANDBY'}</span>
        </span>

        <button className="ide-status-item ide-status-btn" onClick={onOpenAlerts} title="Open Alerts">
          <XCircle size={12} />
          <span>{criticalCount}</span>
          <AlertTriangle size={12} />
          <span>{Math.max(0, warningCount)}</span>
        </button>
      </div>

      <div className="ide-status-right">
        <span className="ide-status-item">
          {currentUser ? `${currentUser.username} (${currentUser.role})` : 'Guest'}
        </span>
        <button className="ide-status-item ide-status-btn" onClick={onToggleTheme} title="Toggle Theme">
          {theme === 'dark' ? <Moon size={12} /> : <Sun size={12} />}
          <span>{theme === 'dark' ? 'Dark Modern' : 'Light Modern'}</span>
        </button>
        <span className="ide-status-item">Phase 3</span>
      </div>
    </footer>
  );
};
