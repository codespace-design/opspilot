import { useState, useEffect, useCallback } from 'react';
import { 
  Server, 
  Cpu, 
  Activity, 
  Cloud, 
  ShieldCheck, 
  Database,
  Layers,
  Terminal,
  Bot,
  Plus
} from 'lucide-react';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { StatCard } from './components/common/StatCard';
import { AuthModal } from './components/auth/AuthModal';
import { RegisterResourceModal } from './components/inventory/RegisterResourceModal';
import { ResourceList } from './components/inventory/ResourceList';
import { MonitoringView } from './components/monitoring/MonitoringView';
import { AlertsView } from './components/alerts/AlertsView';
import { api } from './services/api';
import { User, InfrastructureResource, LiveMetricsResponse, AlertSummary } from './types';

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

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [backendHealth, setBackendHealth] = useState<'checking' | 'ok' | 'offline'>('checking');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isRegisterResOpen, setIsRegisterResOpen] = useState(false);
  
  const [resources, setResources] = useState<InfrastructureResource[]>([]);
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [liveMetrics, setLiveMetrics] = useState<LiveMetricsResponse | null>(null);
  const [alertSummary, setAlertSummary] = useState<AlertSummary | null>(null);

  // Check backend health & auto-login if token is present
  useEffect(() => {
    api.get<{ status: string }>('/health/')
      .then(res => setBackendHealth(res.status === 'ok' ? 'ok' : 'offline'))
      .catch(() => setBackendHealth('offline'));

    const token = localStorage.getItem('opspilot_token');
    if (token) {
      api.get<User>('/auth/me/')
        .then(user => setCurrentUser(user))
        .catch(() => {
          localStorage.removeItem('opspilot_token');
          localStorage.removeItem('opspilot_refresh');
        });
    }
  }, []);

  // Fetch infrastructure resources and summary
  const fetchInventory = useCallback(() => {
    api.get<InfrastructureResource[]>('/inventory/resources/')
      .then(data => setResources(data))
      .catch(() => {
        // Unauthenticated or empty
      });

    api.get<SummaryData>('/inventory/resources/summary/')
      .then(data => setSummary(data))
      .catch(() => {});

    api.get<LiveMetricsResponse>('/monitoring/live/')
      .then(data => setLiveMetrics(data))
      .catch(() => {});

    api.get<AlertSummary>('/alerts/summary/')
      .then(data => setAlertSummary(data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory, currentUser]);

  const handleSignOut = () => {
    localStorage.removeItem('opspilot_token');
    localStorage.removeItem('opspilot_refresh');
    setCurrentUser(null);
    setResources([]);
    setSummary(null);
    setLiveMetrics(null);
    setAlertSummary(null);
  };

  const stats = [
    { 
      label: 'Total Resources', 
      value: summary ? String(summary.total_resources) : String(resources.length), 
      icon: Server, 
      note: `${summary?.by_status.ONLINE || 0} healthy online` 
    },
    { 
      label: 'Live Host CPU', 
      value: liveMetrics ? `${liveMetrics.cpu_utilization_pct.toFixed(1)}%` : '—', 
      icon: Cpu, 
      note: liveMetrics ? `RAM ${liveMetrics.memory_utilization_pct.toFixed(1)}% · Disk ${liveMetrics.disk_utilization_pct.toFixed(1)}%` : 'Sign in for Prometheus telemetry' 
    },
    { 
      label: 'Containers & Cloud', 
      value: summary ? String((summary.by_type.DOCKER_CONTAINER || 0) + (summary.by_type.AWS_EC2 || 0)) : '0', 
      icon: Cloud, 
      note: 'Containers & EC2 instances' 
    },
    { 
      label: 'Active Alerts', 
      value: alertSummary ? String(alertSummary.active + alertSummary.acknowledged) : '0', 
      icon: Activity, 
      note: alertSummary ? `${alertSummary.open_critical} critical · ${alertSummary.enabled_rules} rules` : 'All hosts reporting healthy',
      isAlert: Boolean(alertSummary && alertSummary.open_critical > 0),
    },
  ];

  const modules = [
    { id: 'auth', name: 'Authentication & RBAC', phase: 'Phase 2', status: 'Implemented (JWT + 3 Roles)', icon: ShieldCheck, done: true },
    { id: 'inventory', name: 'Infrastructure Inventory', phase: 'Phase 2', status: 'Implemented (Multi-Platform CRUD)', icon: Server, done: true },
    { id: 'monitoring', name: 'Prometheus Metrics & Exporters', phase: 'Phase 3', status: 'Implemented (Node Exporter + cAdvisor + Alerts)', icon: Activity, done: true },
    { id: 'assistant', name: 'AI Infrastructure Assistant', phase: 'Phase 4', status: 'Up Next', icon: Bot, done: false },
    { id: 'automation', name: 'Ansible Automation Engine', phase: 'Phase 5', status: 'Planned', icon: Terminal, done: false },
  ];

  return (
    <div className="app-layout">
      <Sidebar currentTab={activeTab} onTabChange={setActiveTab} />
      
      <div className="main-viewport">
        <Navbar 
          activeTab={activeTab} 
          currentUser={currentUser} 
          onOpenAuth={() => setIsAuthOpen(true)}
          onSignOut={handleSignOut}
        />

        <main className="shell">
          {activeTab === 'dashboard' && (
            <>
              <section className="hero">
                <div className="hero-content">
                  <div>
                    <p className="eyebrow">OPSPILOT HYBRID CONTROL PLANE</p>
                    <h1>Infrastructure, <span>in focus.</span></h1>
                    <p className="sub">
                      Phase 2 active: User authentication, role-based access control, and centralized infrastructure inventory management for hybrid compute.
                    </p>
                  </div>
                  {(!currentUser || currentUser.role !== 'VIEWER') && (
                    <button 
                      className="btn-primary hero-btn"
                      onClick={() => {
                        if (!currentUser) setIsAuthOpen(true);
                        else setIsRegisterResOpen(true);
                      }}
                    >
                      <Plus size={16} /> Register Infrastructure
                    </button>
                  )}
                </div>
              </section>

              <section className="grid">
                {stats.map((s) => (
                  <StatCard key={s.label} {...s} />
                ))}
              </section>

              <section className="panel">
                <div className="panel-title">
                  <div>
                    <h2>Phase 2 Progress & Module Execution</h2>
                    <p>Core application foundation: RBAC, Inventory Registry, and API integrations.</p>
                  </div>
                  <span className={`status-pill ${backendHealth === 'ok' ? 'status-ok' : 'status-pending'}`}>
                    Backend API: {backendHealth.toUpperCase()}
                  </span>
                </div>

                <div className="module-list">
                  {modules.map((m) => {
                    const Icon = m.icon;
                    return (
                      <div className="module-row" key={m.id}>
                        <div className={`module-icon ${m.done ? 'module-done' : ''}`}>
                          <Icon size={18} />
                        </div>
                        <div className="module-details">
                          <strong>{m.name}</strong>
                          <small>{m.phase} · {m.status}</small>
                        </div>
                        <span className={`badge-phase ${m.done ? 'badge-done' : ''}`}>
                          {m.done ? 'COMPLETED' : m.phase}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {activeTab === 'inventory' && (
            <section className="panel">
              <div className="panel-title">
                <div>
                  <h2>Infrastructure Inventory</h2>
                  <p>Register, monitor, and manage Linux servers, Proxmox VMs, Docker containers, and AWS EC2 instances.</p>
                </div>
                <Server size={22} />
              </div>

              <ResourceList
                resources={resources}
                currentUser={currentUser}
                onRefresh={fetchInventory}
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

          {activeTab === 'assistant' && (
            <section className="panel">
              <div className="panel-title">
                <div>
                  <h2>AI Infrastructure Assistant</h2>
                  <p>Context-aware troubleshooting assistant powered by LLM tool-calling.</p>
                </div>
                <Bot size={22} />
              </div>
              <div className="empty-state">
                <Bot size={44} />
                <h3>Assistant Offline</h3>
                <p>Context retrieval and LLM assistant integration will activate in Phase 4.</p>
              </div>
            </section>
          )}

          {activeTab === 'automation' && (
            <section className="panel">
              <div className="panel-title">
                <div>
                  <h2>Ansible Automation Engine</h2>
                  <p>Controlled, pre-approved playbook execution with human-in-the-loop approvals.</p>
                </div>
                <Terminal size={22} />
              </div>
              <div className="empty-state">
                <Terminal size={44} />
                <h3>Ansible Worker Ready</h3>
                <p>Playbook repository and execution audit logs will activate in Phase 5.</p>
              </div>
            </section>
          )}

          {activeTab === 'settings' && (
            <section className="panel">
              <div className="panel-title">
                <div>
                  <h2>System Configuration & Integrations</h2>
                  <p>Control plane settings, API tokens, and credentials.</p>
                </div>
                <Layers size={22} />
              </div>
              <div className="empty-state">
                <Layers size={44} />
                <h3>Active User Context</h3>
                <p>
                  {currentUser 
                    ? `Signed in as ${currentUser.username} (${currentUser.role})` 
                    : 'Not signed in. Please sign in to view role details.'}
                </p>
              </div>
            </section>
          )}

          <footer>
            <Database size={15} /> OpsPilot Control Plane · Phase 3 Monitoring & Alerts Active
          </footer>
        </main>
      </div>

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onAuthSuccess={(user) => {
          setCurrentUser(user);
          fetchInventory();
        }}
      />

      <RegisterResourceModal
        isOpen={isRegisterResOpen}
        onClose={() => setIsRegisterResOpen(false)}
        onSuccess={() => fetchInventory()}
      />
    </div>
  );
}
