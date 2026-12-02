import React, { useState } from 'react';
import { X, AlertTriangle, CheckCircle2, ChevronUp, ChevronDown, ExternalLink } from 'lucide-react';
import { AlertItem, User } from '../../types';

export interface ConsoleLogEntry {
  id: string;
  timestamp: string;
  level: 'INFO' | 'OK' | 'WARN' | 'ERR';
  message: string;
}

interface BottomPanelProps {
  isOpen: boolean;
  alerts: AlertItem[];
  logs: ConsoleLogEntry[];
  currentUser: User | null;
  onClose: () => void;
  onAcknowledgeAlert: (id: string) => void;
  onResolveAlert: (id: string) => void;
  onOpenAlertsTab: () => void;
}

const SERVICE_PORTS = [
  { name: 'Frontend (Vite)', port: 5173, protocol: 'HTTP', url: 'http://localhost:5173' },
  { name: 'Backend API (Django)', port: 8000, protocol: 'HTTP', url: 'http://localhost:8000/api/docs/' },
  { name: 'Prometheus TSDB', port: 9090, protocol: 'HTTP', url: 'http://localhost:9090' },
  { name: 'Node Exporter', port: 9100, protocol: 'HTTP', url: 'http://localhost:9100/metrics' },
  { name: 'cAdvisor', port: 8080, protocol: 'HTTP', url: 'http://localhost:8080' },
  { name: 'PostgreSQL 16', port: 5432, protocol: 'TCP', url: null },
  { name: 'Redis 7', port: 6379, protocol: 'TCP', url: null },
];

export const BottomPanel: React.FC<BottomPanelProps> = ({
  isOpen,
  alerts,
  logs,
  currentUser,
  onClose,
  onAcknowledgeAlert,
  onResolveAlert,
  onOpenAlertsTab,
}) => {
  const [panelTab, setPanelTab] = useState<'problems' | 'output' | 'ports'>('problems');
  const [expanded, setExpanded] = useState(false);

  if (!isOpen) return null;

  const openAlerts = alerts.filter((a) => a.status !== 'RESOLVED');
  const canOperate = currentUser?.role === 'ADMIN' || currentUser?.role === 'OPERATOR';

  return (
    <section className={`ide-bottom-panel ${expanded ? 'expanded' : ''}`}>
      <div className="ide-panel-header">
        <div className="ide-panel-tabs">
          <button
            className={`ide-panel-tab ${panelTab === 'problems' ? 'active' : ''}`}
            onClick={() => setPanelTab('problems')}
          >
            <span>PROBLEMS</span>
            <span className="ide-panel-badge">{openAlerts.length}</span>
          </button>
          <button
            className={`ide-panel-tab ${panelTab === 'output' ? 'active' : ''}`}
            onClick={() => setPanelTab('output')}
          >
            <span>OUTPUT</span>
          </button>
          <button
            className={`ide-panel-tab ${panelTab === 'ports' ? 'active' : ''}`}
            onClick={() => setPanelTab('ports')}
          >
            <span>PORTS</span>
            <span className="ide-panel-badge">{SERVICE_PORTS.length}</span>
          </button>
        </div>

        <div className="ide-panel-actions">
          <button
            className="ide-icon-btn"
            onClick={() => setExpanded(!expanded)}
            title={expanded ? 'Restore Panel Size' : 'Maximize Panel'}
          >
            {expanded ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </button>
          <button className="ide-icon-btn" onClick={onClose} title="Close Panel">
            <X size={14} />
          </button>
        </div>
      </div>

      <div className="ide-panel-body">
        {panelTab === 'problems' && (
          <div className="ide-problems-list">
            {openAlerts.length === 0 ? (
              <div className="ide-panel-empty">
                <CheckCircle2 size={15} className="text-ok" />
                <span>No active problems detected across monitored infrastructure.</span>
              </div>
            ) : (
              openAlerts.map((a) => (
                <div className="ide-problem-row" key={a.id}>
                  <AlertTriangle
                    size={14}
                    className={a.severity === 'CRITICAL' ? 'text-err' : 'text-warn'}
                  />
                  <span className="problem-title" onClick={onOpenAlertsTab}>
                    {a.title}
                  </span>
                  <span className="problem-desc">{a.description}</span>
                  <span className="problem-source">{a.source_label}</span>
                  <span className={`ide-badge badge-${a.status.toLowerCase()}`}>{a.status}</span>
                  {canOperate && (
                    <div className="problem-actions">
                      {a.status === 'ACTIVE' && (
                        <button className="btn-xs" onClick={() => onAcknowledgeAlert(a.id)}>
                          Ack
                        </button>
                      )}
                      <button className="btn-xs btn-xs-primary" onClick={() => onResolveAlert(a.id)}>
                        Resolve
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {panelTab === 'output' && (
          <div className="ide-output-log">
            {logs.map((entry) => (
              <div className="ide-log-line" key={entry.id}>
                <span className="log-ts">[{entry.timestamp}]</span>
                <span className={`log-lvl lvl-${entry.level.toLowerCase()}`}>[{entry.level}]</span>
                <span className="log-msg">{entry.message}</span>
              </div>
            ))}
          </div>
        )}

        {panelTab === 'ports' && (
          <table className="data-table compact">
            <thead>
              <tr>
                <th>Service</th>
                <th>Port</th>
                <th>Protocol</th>
                <th>Local Address</th>
              </tr>
            </thead>
            <tbody>
              {SERVICE_PORTS.map((p) => (
                <tr key={p.port}>
                  <td>{p.name}</td>
                  <td><code>{p.port}</code></td>
                  <td>{p.protocol}</td>
                  <td>
                    {p.url ? (
                      <a href={p.url} target="_blank" rel="noreferrer" className="ide-port-link">
                        {p.url} <ExternalLink size={11} />
                      </a>
                    ) : (
                      <code>localhost:{p.port}</code>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
};
