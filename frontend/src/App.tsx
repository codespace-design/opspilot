import { useState, useEffect, useCallback, Fragment } from 'react';
import {
  Server,
  Cpu,
  Activity,
  Cloud,
  Terminal,
  Layers,
  Plus,
  X,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { CopilotPane } from './components/layout/CopilotPane';
import { StatusBar } from './components/layout/StatusBar';
import { StatCard } from './components/common/StatCard';
import { LandingPage } from './components/landing/LandingPage';
import { AuthPage } from './components/auth/AuthPage';
import { RegisterResourceModal } from './components/inventory/RegisterResourceModal';
import { ResourceList } from './components/inventory/ResourceList';
import { MonitoringView } from './components/monitoring/MonitoringView';
import { AnomalyView } from './components/anomaly/AnomalyView';
import { AlertsView } from './components/alerts/AlertsView';
import { AutomationView } from './components/automation/AutomationView';
import { api } from './services/api';
import {
  User,
  InfrastructureResource,
  LiveMetricsResponse,
  AlertSummary,
  AnomalySummary,
  AutomationSummary,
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

const VALID_TABS = ['dashboard', 'inventory', 'monitoring', 'anomaly', 'alerts', 'automation', 'settings'] as const;
type AppTab = (typeof VALID_TABS)[number];

const TAB_META: Record<AppTab, { label: string; path: string }> = {
  dashboard: { label: 'Overview', path: 'opspilot > control-plane > overview' },
  inventory: { label: 'Infrastructure', path: 'opspilot > apps > inventory' },
  monitoring: { label: 'Live Metrics', path: 'opspilot > monitoring > prometheus' },
  anomaly: { label: 'ML Anomalies', path: 'opspilot > ml > isolation-forest' },
  alerts: { label: 'Alerts & Incidents', path: 'opspilot > apps > alerts' },
  automation: { label: 'Automation', path: 'opspilot > ansible > playbooks' },
  settings: { label: 'Settings', path: 'opspilot > config > settings' },
};

function extractTabFromPath(pathname: string): AppTab {
  const clean = pathname.replace(/\/+$/, '');
  if (clean === '/app' || clean === '') return 'dashboard';
  const parts = clean.split('/');
  const maybeTab = parts[2] as AppTab;
  return VALID_TABS.includes(maybeTab) ? maybeTab : 'dashboard';
}

function isProtectedPath(pathname: string): boolean {
  return pathname === '/app' || pathname.startsWith('/app/');
}

export default function App() {
  const [routePath, setRoutePath] = useState<string>(() => window.location.pathname || '/');
  const [routeSearch, setRouteSearch] = useState<string>(() => window.location.search || '');
  const [authChecking, setAuthChecking] = useState<boolean>(() => Boolean(localStorage.getItem('opspilot_token')));
  const [sessionMessage, setSessionMessage] = useState<string | null>(null);

  const [openTabs, setOpenTabs] = useState<AppTab[]>(['dashboard', 'inventory', 'monitoring', 'alerts']);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('opspilot_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  const [showCopilot, setShowCopilot] = useState(true);
  const [backendHealth, setBackendHealth] = useState<'checking' | 'ok' | 'offline'>('checking');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isRegisterResOpen, setIsRegisterResOpen] = useState(false);

  const [resources, setResources] = useState<InfrastructureResource[]>([]);
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [liveMetrics, setLiveMetrics] = useState<LiveMetricsResponse | null>(null);
  const [alertSummary, setAlertSummary] = useState<AlertSummary | null>(null);
  const [anomalySummary, setAnomalySummary] = useState<AnomalySummary | null>(null);
  const [automationSummary, setAutomationSummary] = useState<AutomationSummary | null>(null);
  const [copilotSeedPrompt, setCopilotSeedPrompt] = useState<{ text: string; seq: number } | null>(null);

  const activeTab: AppTab = extractTabFromPath(routePath);

  const navigate = useCallback((to: string, replace = false) => {
    const url = new URL(to, window.location.origin);
    if (replace) {
      window.history.replaceState({}, '', url.pathname + url.search);
    } else {
      window.history.pushState({}, '', url.pathname + url.search);
    }
    setRoutePath(url.pathname);
    setRouteSearch(url.search);
  }, []);

  // Sync browser back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      setRoutePath(window.location.pathname || '/');
      setRouteSearch(window.location.search || '');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Apply theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('opspilot_theme', theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Initial health & JWT session validation
  useEffect(() => {
    api
      .get<{ status: string }>('/health/')
      .then((res) => setBackendHealth(res.status === 'ok' ? 'ok' : 'offline'))
      .catch(() => setBackendHealth('offline'));

    const token = localStorage.getItem('opspilot_token');
    if (!token) {
      setAuthChecking(false);
      return;
    }

    api
      .get<User>('/auth/me/')
      .then((user) => {
        setCurrentUser(user);
      })
      .catch(() => {
        localStorage.removeItem('opspilot_token');
        localStorage.removeItem('opspilot_refresh');
        setCurrentUser(null);
      })
      .finally(() => {
        setAuthChecking(false);
      });
  }, []);

  // Handle global 401 session expiry events
  useEffect(() => {
    const onUnauthorized = () => {
      setCurrentUser(null);
      setResources([]);
      setSummary(null);
      setLiveMetrics(null);
      setAlertSummary(null);
      setAnomalySummary(null);
      setAutomationSummary(null);
      setSessionMessage('Your session expired. Please sign in again.');
      navigate(`/login?next=${encodeURIComponent(window.location.pathname)}`, true);
    };
    window.addEventListener('opspilot:unauthorized', onUnauthorized);
    return () => window.removeEventListener('opspilot:unauthorized', onUnauthorized);
  }, [navigate]);

  // Route Guards & Redirection
  useEffect(() => {
    if (authChecking) return;

    if (isProtectedPath(routePath) && !currentUser) {
      setSessionMessage('Sign in to access the OpsPilot Control Plane.');
      navigate(`/login?next=${encodeURIComponent(routePath)}`, true);
      return;
    }

    if ((routePath === '/login' || routePath === '/register') && currentUser) {
      const params = new URLSearchParams(routeSearch);
      const nextUrl = params.get('next');
      const target = nextUrl && nextUrl.startsWith('/app') ? nextUrl : '/app/dashboard';
      navigate(target, true);
      return;
    }

    if (routePath === '/app') {
      navigate('/app/dashboard', true);
    }
  }, [authChecking, currentUser, routePath, routeSearch, navigate]);

  const fetchWorkspaceData = useCallback(() => {
    const token = localStorage.getItem('opspilot_token');
    if (!token) return;

    api.get<InfrastructureResource[]>('/inventory/resources/').then(setResources).catch(() => {});
    api.get<SummaryData>('/inventory/resources/summary/').then(setSummary).catch(() => {});
    api.get<LiveMetricsResponse>('/monitoring/live/').then(setLiveMetrics).catch(() => {});
    api.get<AlertSummary>('/alerts/summary/').then(setAlertSummary).catch(() => {});
    api.get<AnomalySummary>('/anomaly/summary/').then(setAnomalySummary).catch(() => {});
    api.get<AutomationSummary>('/automation/summary/').then(setAutomationSummary).catch(() => {});
  }, []);

  useEffect(() => {
    if (currentUser) {
      fetchWorkspaceData();
    }
  }, [fetchWorkspaceData, currentUser]);

  const handleOpenTab = (tabId: string) => {
    const tab = (VALID_TABS.includes(tabId as AppTab) ? tabId : 'dashboard') as AppTab;
    setOpenTabs((prev) => (prev.includes(tab) ? prev : [...prev, tab]));
    navigate(`/app/${tab}`);
  };

  const handleCloseTab = (e: React.MouseEvent, tabId: AppTab) => {
    e.stopPropagation();
    if (openTabs.length === 1) return;
    const next = openTabs.filter((t) => t !== tabId);
    setOpenTabs(next);
    if (activeTab === tabId) {
      navigate(`/app/${next[next.length - 1]}`);
    }
  };

  const handleAuthSuccess = (user: User) => {
    setCurrentUser(user);
    setSessionMessage(null);
    const params = new URLSearchParams(routeSearch);
    const nextUrl = params.get('next');
    const target = nextUrl && nextUrl.startsWith('/app') ? nextUrl : '/app/dashboard';
    navigate(target, true);
  };

  const handleSignOut = () => {
    localStorage.removeItem('opspilot_token');
    localStorage.removeItem('opspilot_refresh');
    setCurrentUser(null);
    setResources([]);
    setSummary(null);
    setLiveMetrics(null);
    setAlertSummary(null);
    setAnomalySummary(null);
    setAutomationSummary(null);
    setSessionMessage(null);
    navigate('/');
  };

  // Hold briefly while verifying saved JWT on protected route reload
  if (authChecking && isProtectedPath(routePath)) {
    return (
      <div className="auth-checking-screen">
        <Activity size={24} className="spin" />
        <span>Verifying OpsPilot session...</span>
      </div>
    );
  }

  // Public Auth Routes (/login, /register)
  if (routePath === '/login' || routePath === '/register') {
    const params = new URLSearchParams(routeSearch);
    return (
      <AuthPage
        mode={routePath === '/register' ? 'register' : 'login'}
        theme={theme}
        selectedPlan={params.get('plan')}
        sessionMessage={sessionMessage}
        onToggleTheme={handleToggleTheme}
        onSwitchMode={(m) => {
          setSessionMessage(null);
          navigate(m === 'register' ? '/register' : '/login');
        }}
        onBackHome={() => {
          setSessionMessage(null);
          navigate('/');
        }}
        onAuthSuccess={handleAuthSuccess}
      />
    );
  }

  // Public Landing Page (/) or unknown non-/app route
  if (!isProtectedPath(routePath)) {
    return (
      <LandingPage
        theme={theme}
        backendHealth={backendHealth}
        currentUser={currentUser}
        onToggleTheme={handleToggleTheme}
        onNavigateLogin={() => {
          setSessionMessage(null);
          navigate('/login');
        }}
        onNavigateRegister={(plan) => {
          setSessionMessage(null);
          navigate(plan ? `/register?plan=${encodeURIComponent(plan)}` : '/register');
        }}
        onEnterConsole={() => navigate('/app/dashboard')}
        onSignOut={handleSignOut}
      />
    );
  }

  // Protected OpsPilot Workbench (/app/*)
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
      note: liveMetrics
        ? `RAM ${liveMetrics.memory_utilization_pct.toFixed(1)}% · Disk ${liveMetrics.disk_utilization_pct.toFixed(1)}%`
        : 'Auth required',
    },
    {
      label: 'CONTAINERS & CLOUD',
      value: summary
        ? String((summary.by_type.DOCKER_CONTAINER || 0) + (summary.by_type.AWS_EC2 || 0))
        : '0',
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
    { id: 'assistant', app: 'apps.assistant', phase: 'Phase 4', status: 'Raven Grounded AI Troubleshooting + Sessions', done: true },
    { id: 'anomaly', app: 'apps.anomaly', phase: 'Phase 4', status: 'Scikit-learn Isolation Forest Telemetry Scan', done: true },
    { id: 'automation', app: 'apps.automation', phase: 'Phase 5', status: 'Approval-Gated Ansible Runner + AuditLog', done: true },
  ];

  return (
    <div className="ide-shell">
      <Navbar
        activeTab={activeTab}
        currentUser={currentUser}
        theme={theme}
        showCopilot={showCopilot}
        onToggleTheme={handleToggleTheme}
        onToggleCopilot={() => setShowCopilot((v) => !v)}
        onGoHome={() => navigate('/')}
        onOpenAuth={() => navigate('/login')}
        onSignOut={handleSignOut}
      />

      <div className="ide-workbench">
        <Sidebar
          currentTab={activeTab}
          activeAlertCount={activeAlertCount}
          unackedAnomalyCount={anomalySummary?.unacknowledged || 0}
          pendingAutomationCount={automationSummary?.pending_approval || 0}
          theme={theme}
          onTabChange={handleOpenTab}
          onToggleTheme={handleToggleTheme}
          onOpenAuth={() => handleOpenTab('settings')}
        />

        <div className="ide-center-column">
          <div className="ide-tabbar">
            {openTabs.map((tabId) => {
              const meta = TAB_META[tabId] || { label: tabId, path: tabId };
              return (
                <div
                  key={tabId}
                  className={`ide-tab ${activeTab === tabId ? 'active' : ''}`}
                  onClick={() => handleOpenTab(tabId)}
                >
                  <span>{meta.label}</span>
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
              {currentUser?.role !== 'VIEWER' && (
                <button
                  className="btn-xs btn-xs-primary"
                  onClick={() => setIsRegisterResOpen(true)}
                >
                  <Plus size={11} /> Add Resource
                </button>
              )}
            </div>
          </div>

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
                  onRefresh={fetchWorkspaceData}
                  onOpenRegister={() => setIsRegisterResOpen(true)}
                />
              </section>
            )}

            {activeTab === 'monitoring' && (
              <MonitoringView
                currentUser={currentUser}
                resources={resources}
                onRequireAuth={() => navigate('/login')}
              />
            )}

            {activeTab === 'anomaly' && (
              <AnomalyView
                currentUser={currentUser}
                onRequireAuth={() => navigate('/login')}
                onSummaryChange={setAnomalySummary}
                onAskCopilot={(prompt) => {
                  setShowCopilot(true);
                  setCopilotSeedPrompt({ text: prompt, seq: Date.now() });
                }}
              />
            )}

            {activeTab === 'alerts' && (
              <AlertsView
                currentUser={currentUser}
                onRequireAuth={() => navigate('/login')}
                onSummaryChange={setAlertSummary}
              />
            )}

            {activeTab === 'automation' && (
              <AutomationView
                currentUser={currentUser}
                resources={resources}
                onRequireAuth={() => navigate('/login')}
                onSummaryChange={setAutomationSummary}
              />
            )}

            {activeTab === 'settings' && (
              <section className="panel">
                <div className="panel-title">
                  <div>
                    <h2>Workspace Settings &amp; Session</h2>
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
                      <small>JWT Bearer authentication &amp; role privileges</small>
                    </div>
                    <div className="res-actions">
                      <code>{currentUser?.username} ({currentUser?.role})</code>
                      <button className="btn-secondary" onClick={handleSignOut}>
                        Sign Out
                      </button>
                    </div>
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
        </div>

        <CopilotPane
          isOpen={showCopilot}
          currentUser={currentUser}
          liveMetrics={liveMetrics}
          alertSummary={alertSummary}
          anomalySummary={anomalySummary}
          resourceCount={resources.length}
          seedPrompt={copilotSeedPrompt}
          onClose={() => setShowCopilot(false)}
          onNavigate={handleOpenTab}
          onRequireAuth={() => navigate('/login')}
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

      <RegisterResourceModal
        isOpen={isRegisterResOpen}
        onClose={() => setIsRegisterResOpen(false)}
        onSuccess={() => fetchWorkspaceData()}
        onAskRaven={(prompt) => {
          setShowCopilot(true);
          setCopilotSeedPrompt({ text: prompt, seq: Date.now() });
        }}
      />
    </div>
  );
}
