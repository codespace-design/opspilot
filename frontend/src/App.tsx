import { useState, useEffect, useCallback, Fragment } from 'react';
import {
  Server,
  Cpu,
  Activity,
  Cloud,
  ShieldCheck,
  Terminal,
  Layers,
  Plus,
  FileCode2,
  X,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { BottomPanel, ConsoleLogEntry } from './components/layout/BottomPanel';
import { CopilotPane } from './components/layout/CopilotPane';
import { StatusBar } from './components/layout/StatusBar';
import { StatCard } from './components/common/StatCard';
import { AuthModal } from './components/auth/AuthModal';
import { RegisterResourceModal } from './components/inventory/RegisterResourceModal';
import { ResourceList } from './components/inventory/ResourceList';
import { MonitoringView } from './components/monitoring/MonitoringView';
import { AlertsView } from './components/alerts/AlertsView';
import { api } from './services/api';
import {
  User,
  InfrastructureResource,
  LiveMetricsResponse,
  AlertSummary,
  AlertItem,
} from './types';

interface SummaryData {
  total_resources: number;
  by_type: {
    LINUX_SERVER: number;
    PROXMOX_VM: number;
    DOCKER_CONTAINER: number;
    AWS_EC2: number;
  };
  by_status: {
    ONLINE: number;
    WARNING: number;
    CRITICAL: number;
    OFFLINE: number;
  };
}

const TAB_META: Record<string, { filename: string; path: string }> = {
  dashboard: { filename: 'overview.md', path: 'opspilot > control-plane > overview.md' },
  inventory: { filename: 'inventory.json', path: 'opspilot > apps > inventory > inventory.json' },
  monitoring: { filename: 'metrics.prom', path: 'opspilot > monitoring > prometheus > metrics.prom' },
  alerts: { filename: 'alerts.log', path: 'opspilot > apps > alerts > alerts.log' },
  automation: { filename: 'playbooks.yml', path: 'opspilot > ansible > playbooks.yml' },
  settings: { filename: 'settings.env', path: 'opspilot > config > settings.env' },
};

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [openTabs, setOpenTabs] = useState<string[]>(['dashboard', 'inventory', 'monitoring', 'alerts']);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('opspilot_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  const [showExplorer, setShowExplorer] = useState(true);
  const [showBottomPanel, setShowBottomPanel] = useState(true);
  const [showCopilot, setShowCopilot] = useState(true);
  const [selectedMetricResourceId, setSelectedMetricResourceId] = useState<string>('');

  const [backendHealth, setBackendHealth] = useState<'checking' | 'ok' | 'offline'>('checking');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isRegisterResOpen, setIsRegisterResOpen] = useState(false);

  const [resources, setResources] = useState<InfrastructureResource[]>([]);
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [liveMetrics, setLiveMetrics] = useState<LiveMetricsResponse | null>(null);
  const [alertSummary, setAlertSummary] = useState<AlertSummary | null>(null);
  const [alertsList, setAlertsList] = useState<AlertItem[]>([]);
  const [consoleLogs, setConsoleLogs] = useState<ConsoleLogEntry[]>([
    {
      id: 'init-1',
      timestamp: new Date().toLocaleTimeString(),
      level: 'INFO',
      message: 'OpsPilot Workbench initialized (Control Plane v0.1.0).',
    },
  ]);

  const appendLog = useCallback((level: ConsoleLogEntry['level'], message: string) => {
    setConsoleLogs((prev) => [
      ...prev.slice(-80),
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toLocaleTimeString(),
        level,
        message,
      },
    ]);
  }, []);

  // Apply theme attribute to document root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('opspilot_theme', theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleOpenTab = (tabId: string) => {
    setOpenTabs((prev) => (prev.includes(tabId) ? prev : [...prev, tabId]));
    setActiveTab(tabId);
  };

  const handleCloseTab = (e: React.MouseEvent, tabId: string) => {
    e.stopPropagation();
    if (openTabs.length === 1) return;
    const next = openTabs.filter((t) => t !== tabId);
    setOpenTabs(next);
    if (activeTab === tabId) {
      setActiveTab(next[next.length - 1]);
    }
  };

  // Health & session restore
  useEffect(() => {
    api
      .get<{ status: string }>('/health/')
      .then((res) => {
        const ok = res.status === 'ok';
        setBackendHealth(ok ? 'ok' : 'offline');
        appendLog(ok ? 'OK' : 'WARN', `GET /api/v1/health/ -> ${res.status}`);
      })
      .catch(() => {
        setBackendHealth('offline');
        appendLog('ERR', 'GET /api/v1/health/ failed: backend unreachable');
      });

    const token = localStorage.getItem('opspilot_token');
    if (token) {
      api
        .get<User>('/auth/me/')
        .then((user) => {
          setCurrentUser(user);
          appendLog('INFO', `Restored JWT session for ${user.username} (${user.role})`);
        })
        .catch(() => {
          localStorage.removeItem('opspilot_token');
          localStorage.removeItem('opspilot_refresh');
        });
    }
  }, [appendLog]);

  // Fetch workspace telemetry & inventory
  const fetchWorkspaceData = useCallback(() => {
    const token = localStorage.getItem('opspilot_token');
    if (!token) return;

    api.get<InfrastructureResource[]>('/inventory/resources/').then(setResources).catch(() => {});
    api.get<SummaryData>('/inventory/resources/summary/').then(setSummary).catch(() => {});
    api.get<LiveMetricsResponse>('/monitoring/live/').then(setLiveMetrics).catch(() => {});
    api.get<AlertSummary>('/alerts/summary/').then(setAlertSummary).catch(() => {});
    api.get<AlertItem[]>('/alerts/').then(setAlertsList).catch(() => {});
  }, []);

  useEffect(() => {
    fetchWorkspaceData();
  }, [fetchWorkspaceData, currentUser]);

  const handleSignOut = () => {
    localStorage.removeItem('opspilot_token');
    localStorage.removeItem('opspilot_refresh');
    setCurrentUser(null);
    setResources([]);
    setSummary(null);
    setLiveMetrics(null);
    setAlertSummary(null);
    setAlertsList([]);
    appendLog('INFO', 'Signed out of control plane session.');
  };

  const handlePanelAck = async (id: string) => {
    try {
      await api.post(`/alerts/${id}/acknowledge/`, {});
      appendLog('OK', `Acknowledged alert ${id.slice(0, 8)}`);
      fetchWorkspaceData();
    } catch (err: unknown) {
      appendLog('ERR', err instanceof Error ? err.message : 'Acknowledge failed');
    }
  };

  const handlePanelResolve = async (id: string) => {
    try {
      await api.post(`/alerts/${id}/resolve/`, { notes: 'Resolved from Problems panel' });
      appendLog('OK', `Resolved alert ${id.slice(0, 8)}`);
      fetchWorkspaceData();
    } catch (err: unknown) {
      appendLog('ERR', err instanceof Error ? err.message : 'Resolve failed');
    }
  };

  const activeAlertCount = alertSummary ? alertSummary.active + alertSummary.acknowledged : 0;

  const stats = [
    {
      label: 'RESOURCES',
      value: summary ? String(summary.total_resources) : String(resources.length),
      icon: Server,
      note: `${summary?.by_status.ONLINE || 0} online`,
    },
    {
      label: 'HOST CPU',
      value: liveMetrics ? `${liveMetrics.cpu_utilization_pct.toFixed(1)}%` : '—',
      icon: Cpu,
      note: liveMetrics ? `RAM ${liveMetrics.memory_utilization_pct.toFixed(1)}% · Disk ${liveMetrics.disk_utilization_pct.toFixed(1)}%` : 'Auth required',
    },
    {
      label: 'CONTAINERS & CLOUD',
      value: summary ? String((summary.by_type.DOCKER_CONTAINER || 0) + (summary.by_type.AWS_EC2 || 0)) : '0',
      icon: Cloud,
      note: 'Docker & EC2',
    },
    {
      label: 'OPEN ALERTS',
      value: String(activeAlertCount),
      icon: Activity,
      note: alertSummary ? `${alertSummary.open_critical} critical · ${alertSummary.enabled_rules} rules` : 'Standing by',
      isAlert: Boolean(alertSummary && alertSummary.open_critical > 0),
    },
  ];

  const modules = [
    { id: 'auth', app: 'apps.accounts', phase: 'Phase 2', status: 'JWT + RBAC (ADMIN / OPERATOR / VIEWER)', done: true },
    { id: 'inventory', app: 'apps.inventory', phase: 'Phase 2', status: 'Hybrid Resource Registry + Ping API', done: true },
    { id: 'monitoring', app: 'apps.monitoring', phase: 'Phase 3', status: 'Prometheus + Node Exporter + cAdvisor', done: true },
    { id: 'alerts', app: 'apps.alerts', phase: 'Phase 3', status: 'Threshold Rules + Incident Lifecycle', done: true },
    { id: 'assistant', app: 'apps.assistant', phase: 'Phase 4', status: 'LLM Troubleshooting Assistant (Up Next)', done: false },
    { id: 'anomaly', app: 'apps.anomaly', phase: 'Phase 4', status: 'Scikit-learn Anomaly Detection (Up Next)', done: false },
    { id: 'automation', app: 'apps.automation', phase: 'Phase 5', status: 'Ansible Playbooks & Approval Gates', done: false },
  ];

  return (
    <div className="ide-shell">
      <Navbar
        activeTab={activeTab}
        currentUser={currentUser}
        theme={theme}
        showExplorer={showExplorer}
        showBottomPanel={showBottomPanel}
        showCopilot={showCopilot}
        onToggleTheme={handleToggleTheme}
        onToggleExplorer={() => setShowExplorer((v) => !v)}
        onToggleBottomPanel={() => setShowBottomPanel((v) => !v)}
        onToggleCopilot={() => setShowCopilot((v) => !v)}
        onOpenAuth={() => setIsAuthOpen(true)}
        onSignOut={handleSignOut}
      />

      <div className="ide-workbench">
        <Sidebar
          currentTab={activeTab}
          showExplorer={showExplorer}
          resources={resources}
          activeAlertCount={activeAlertCount}
          theme={theme}
          onTabChange={handleOpenTab}
          onSelectResourceForMetrics={(id) => {
            setSelectedMetricResourceId(id);
            handleOpenTab('monitoring');
          }}
          onToggleTheme={handleToggleTheme}
          onOpenAuth={() => setIsAuthOpen(true)}
        />

        {/* Center Editor Group + Bottom Panel */}
        <div className="ide-center-column">
          {/* Open Editor Tabs */}
          <div className="ide-tabbar">
            {openTabs.map((tabId) => {
              const meta = TAB_META[tabId] || { filename: tabId, path: tabId };
              return (
                <div
                  key={tabId}
                  className={`ide-tab ${activeTab === tabId ? 'active' : ''}`}
                  onClick={() => setActiveTab(tabId)}
                >
                  <FileCode2 size={13} className="tree-file-icon" />
                  <span>{meta.filename}</span>
                  {openTabs.length > 1 && (
                    <button
                      className="ide-tab-close"
                      onClick={(e) => handleCloseTab(e, tabId)}
                      title="Close Tab"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Breadcrumb Bar */}
          <div className="ide-breadcrumbs">
            <span className="breadcrumb-path">
              {(TAB_META[activeTab]?.path || activeTab).split(' > ').map((seg, idx, arr) => (
                <Fragment key={seg}>
                  <span>{seg}</span>
                  {idx < arr.length - 1 && <ChevronRight size={12} />}
                </Fragment>
              ))}
            </span>

            <div className="breadcrumb-actions">
              <button className="btn-xs" onClick={fetchWorkspaceData} title="Refresh Workspace">
                <RefreshCw size={11} /> Refresh
              </button>
              {(!currentUser || currentUser.role !== 'VIEWER') && (
                <button
                  className="btn-xs btn-xs-primary"
                  onClick={() => {
                    if (!currentUser) setIsAuthOpen(true);
                    else setIsRegisterResOpen(true);
                  }}
                >
                  <Plus size={11} /> Add Resource
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Editor Surface */}
          <main className="ide-editor-canvas">
            {activeTab === 'dashboard' && (
              <div className="workbench-stack">
                <div className="ide-section-bar">
                  <div>
                    <h2>Control Plane Overview</h2>
                    <small>Django REST + PostgreSQL + Redis/Celery + Prometheus Stack</small>
                  </div>
                  <span className={`ide-badge ${backendHealth === 'ok' ? 'badge-ok' : 'badge-warn'}`}>
                    BACKEND: {backendHealth.toUpperCase()}
                  </span>
                </div>

                <section className="grid">
                  {stats.map((s) => (
                    <StatCard key={s.label} {...s} />
                  ))}
                </section>

                <section className="panel">
                  <div className="panel-title">
                    <div>
                      <h2>Module Matrix</h2>
                      <p>Control plane capabilities and development status by phase.</p>
                    </div>
                  </div>

                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Module</th>
                          <th>Django App</th>
                          <th>Scope</th>
                          <th>Phase</th>
                          <th>State</th>
                        </tr>
                      </thead>
                      <tbody>
                        {modules.map((m) => (
                          <tr key={m.id}>
                            <td><strong>{m.id}</strong></td>
                            <td><code>{m.app}</code></td>
                            <td>{m.status}</td>
                            <td><code>{m.phase}</code></td>
                            <td>
                              <span className={`ide-badge ${m.done ? 'badge-ok' : 'badge-neutral'}`}>
                                {m.done ? 'ACTIVE' : 'PLANNED'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            )}

            {activeTab === 'inventory' && (
              <section className="panel">
                <div className="panel-title">
                  <div>
                    <h2>Infrastructure Inventory</h2>
                    <p>Linux servers, Proxmox VMs, Docker containers, and AWS EC2 instances.</p>
                  </div>
                  <Server size={18} />
                </div>

                <ResourceList
                  resources={resources}
                  currentUser={currentUser}
                  onRefresh={() => {
                    fetchWorkspaceData();
                    appendLog('INFO', 'Refreshed inventory resources');
                  }}
                  onOpenRegister={() => {
                    if (!currentUser) setIsAuthOpen(true);
                    else setIsRegisterResOpen(true);
                  }}
                />
              </section>
            )}

            {activeTab === 'monitoring' && (
              <MonitoringView
                currentUser={currentUser}
                resources={resources}
                initialResourceId={selectedMetricResourceId}
                onRequireAuth={() => setIsAuthOpen(true)}
              />
            )}

            {activeTab === 'alerts' && (
              <AlertsView
                currentUser={currentUser}
                onRequireAuth={() => setIsAuthOpen(true)}
                onSummaryChange={setAlertSummary}
              />
            )}

            {activeTab === 'automation' && (
              <section className="panel">
                <div className="panel-title">
                  <div>
                    <h2>Ansible Automation Playbooks</h2>
                    <p>Restricted playbook execution with human-in-the-loop approval gates.</p>
                  </div>
                  <Terminal size={18} />
                </div>
                <div className="empty-state">
                  <Terminal size={36} />
                  <h3>Automation Engine Scheduled for Phase 5</h3>
                  <p>Predefined health-check, disk cleanup, and service restart playbooks will be registered here.</p>
                </div>
              </section>
            )}

            {activeTab === 'settings' && (
              <section className="panel">
                <div className="panel-title">
                  <div>
                    <h2>Workspace Settings & Session</h2>
                    <p>UI appearance, authentication state, and environment endpoints.</p>
                  </div>
                  <Layers size={18} />
                </div>

                <div className="settings-list">
                  <div className="settings-row">
                    <div>
                      <strong>Color Theme</strong>
                      <small>Switch between VS Code Dark Modern and Light Modern</small>
                    </div>
                    <button className="btn-secondary" onClick={handleToggleTheme}>
                      Current: {theme === 'dark' ? 'Dark Modern' : 'Light Modern'} (Toggle)
                    </button>
                  </div>

                  <div className="settings-row">
                    <div>
                      <strong>Active Session</strong>
                      <small>JWT Bearer authentication & role privileges</small>
                    </div>
                    {currentUser ? (
                      <code>{currentUser.username} ({currentUser.role})</code>
                    ) : (
                      <button className="btn-primary" onClick={() => setIsAuthOpen(true)}>
                        Sign In
                      </button>
                    )}
                  </div>

                  <div className="settings-row">
                    <div>
                      <strong>API Documentation</strong>
                      <small>Interactive OpenAPI / Swagger UI</small>
                    </div>
                    <a
                      href="http://localhost:8000/api/docs/"
                      target="_blank"
                      rel="noreferrer"
                      className="ide-port-link"
                    >
                      http://localhost:8000/api/docs/
                    </a>
                  </div>
                </div>
              </section>
            )}
          </main>

          <BottomPanel
            isOpen={showBottomPanel}
            alerts={alertsList}
            logs={consoleLogs}
            currentUser={currentUser}
            onClose={() => setShowBottomPanel(false)}
            onAcknowledgeAlert={handlePanelAck}
            onResolveAlert={handlePanelResolve}
            onOpenAlertsTab={() => handleOpenTab('alerts')}
          />
        </div>

        <CopilotPane
          isOpen={showCopilot}
          liveMetrics={liveMetrics}
          alertSummary={alertSummary}
          resourceCount={resources.length}
          onClose={() => setShowCopilot(false)}
          onNavigate={handleOpenTab}
        />
      </div>

      <StatusBar
        backendHealth={backendHealth}
        prometheusUp={Boolean(liveMetrics?.prometheus_reachable)}
        alertSummary={alertSummary}
        currentUser={currentUser}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenAlerts={() => handleOpenTab('alerts')}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onAuthSuccess={(user) => {
          setCurrentUser(user);
          appendLog('OK', `Authenticated as ${user.username} (${user.role})`);
          fetchWorkspaceData();
        }}
      />

      <RegisterResourceModal
        isOpen={isRegisterResOpen}
        onClose={() => setIsRegisterResOpen(false)}
        onSuccess={(res) => {
          appendLog('OK', `Registered resource ${res.name}`);
          fetchWorkspaceData();
        }}
      />
    </div>
  );
}
