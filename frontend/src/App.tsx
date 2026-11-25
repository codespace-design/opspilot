import { useState, useEffect } from 'react';
import { 
  Server, 
  Cpu, 
  Activity, 
  Cloud, 
  ShieldCheck, 
  Database,
  Layers,
  Terminal,
  Bot
} from 'lucide-react';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { StatCard } from './components/common/StatCard';
import { api } from './services/api';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [backendHealth, setBackendHealth] = useState<'checking' | 'ok' | 'offline'>('checking');

  useEffect(() => {
    api.get<{ status: string }>('/health/')
      .then(res => {
        if (res.status === 'ok') setBackendHealth('ok');
        else setBackendHealth('offline');
      })
      .catch(() => setBackendHealth('offline'));
  }, []);

  const stats = [
    { label: 'Total Resources', value: '0', icon: Server, note: 'Ready for Phase 2 registration' },
    { label: 'CPU Usage', value: '—', icon: Cpu, note: 'Prometheus scraper connected' },
    { label: 'Active Alerts', value: '0', icon: Activity, note: 'Rule evaluation standing by' },
    { label: 'Cloud Resources', value: '—', icon: Cloud, note: 'AWS / Proxmox modules planned' },
  ];

  const modules = [
    { id: 'auth', name: 'Authentication & RBAC', phase: 'Phase 2', status: 'Ready to build', icon: ShieldCheck },
    { id: 'inventory', name: 'Infrastructure Inventory', phase: 'Phase 2', status: 'Ready to build', icon: Server },
    { id: 'monitoring', name: 'Prometheus Metrics', phase: 'Phase 3', status: 'Prometheus Scaffolded', icon: Activity },
    { id: 'assistant', name: 'AI Infrastructure Assistant', phase: 'Phase 4', status: 'Planned', icon: Bot },
    { id: 'automation', name: 'Ansible Automation Engine', phase: 'Phase 5', status: 'Planned', icon: Terminal },
  ];

  return (
    <div className="app-layout">
      <Sidebar currentTab={activeTab} onTabChange={setActiveTab} />
      
      <div className="main-viewport">
        <Navbar activeTab={activeTab} />

        <main className="shell">
          {activeTab === 'dashboard' && (
            <>
              <section className="hero">
                <p className="eyebrow">OPSPILOT HYBRID CONTROL PLANE</p>
                <h1>Infrastructure, <span>in focus.</span></h1>
                <p className="sub">
                  Phase 1 foundation established: Modular Django backend, React TypeScript frontend, PostgreSQL, Redis, Celery, and Prometheus.
                </p>
              </section>

              <section className="grid">
                {stats.map((s) => (
                  <StatCard key={s.label} {...s} />
                ))}
              </section>

              <section className="panel">
                <div className="panel-title">
                  <div>
                    <h2>Phase 1 Modular Architecture</h2>
                    <p>Clean domain separation across control plane and data plane services.</p>
                  </div>
                  <span className={`status-pill ${backendHealth === 'ok' ? 'status-ok' : 'status-pending'}`}>
                    Backend: {backendHealth.toUpperCase()}
                  </span>
                </div>

                <div className="module-list">
                  {modules.map((m) => {
                    const Icon = m.icon;
                    return (
                      <div className="module-row" key={m.id}>
                        <div className="module-icon">
                          <Icon size={18} />
                        </div>
                        <div className="module-details">
                          <strong>{m.name}</strong>
                          <small>{m.phase} · {m.status}</small>
                        </div>
                        <span className="badge-phase">{m.phase}</span>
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
                  <p>Register and manage Linux servers, Proxmox VMs, Docker containers, and AWS EC2 instances.</p>
                </div>
                <Server size={22} />
              </div>
              <div className="empty-state">
                <Server size={44} />
                <h3>No resources registered yet</h3>
                <p>Phase 2 will introduce the resource registration workflow and host API.</p>
              </div>
            </section>
          )}

          {activeTab === 'monitoring' && (
            <section className="panel">
              <div className="panel-title">
                <div>
                  <h2>Live Infrastructure Metrics</h2>
                  <p>Prometheus time-series metrics: Node Exporter and cAdvisor feeds.</p>
                </div>
                <Activity size={22} />
              </div>
              <div className="empty-state">
                <Activity size={44} />
                <h3>Prometheus Scraper Standing By</h3>
                <p>Port 9090 is configured. Metric streaming will activate in Phase 3.</p>
              </div>
            </section>
          )}

          {activeTab === 'alerts' && (
            <section className="panel">
              <div className="panel-title">
                <div>
                  <h2>Alerts & Incident Management</h2>
                  <p>Define monitoring thresholds, trigger severity alerts, and manage incident life cycles.</p>
                </div>
                <ShieldCheck size={22} />
              </div>
              <div className="empty-state">
                <ShieldCheck size={44} />
                <h3>All systems normal</h3>
                <p>Alert rules and incident tracking will be implemented in Phase 3.</p>
              </div>
            </section>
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
                <h3>Environment Configuration</h3>
                <p>PostgreSQL 16, Redis 7, Celery 5.5, and Prometheus 3.5.0 connected.</p>
              </div>
            </section>
          )}

          <footer>
            <Database size={15} /> OpsPilot Control Plane · Phase 1 Architecture Foundation Complete
          </footer>
        </main>
      </div>
    </div>
  );
}
