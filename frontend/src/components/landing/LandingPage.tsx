import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  Box,
  Check,
  CheckCircle2,
  Cloud,
  Cpu,
  Database,
  HardDrive,
  Lock,
  Moon,
  Play,
  Server,
  ShieldCheck,
  Sun,
  Terminal,
  Zap,
} from 'lucide-react';
import { User } from '../../types';

interface LandingPageProps {
  theme: 'dark' | 'light';
  backendHealth: 'checking' | 'ok' | 'offline';
  currentUser: User | null;
  onToggleTheme: () => void;
  onNavigateLogin: () => void;
  onNavigateRegister: (plan?: string) => void;
  onEnterConsole: () => void;
  onSignOut: () => void;
}

interface DemoNode {
  id: string;
  name: string;
  type: 'LINUX_SERVER' | 'DOCKER_CONTAINER' | 'PROXMOX_VM' | 'AWS_EC2';
  ip: string;
  region: string;
  cpu: number;
  ram: number;
  disk: number;
  status: 'ONLINE' | 'WARNING';
}

const DEMO_NODES: DemoNode[] = [
  {
    id: 'n1',
    name: 'prod-edge-router-01',
    type: 'LINUX_SERVER',
    ip: '192.168.10.1',
    region: 'Datacenter-Alpha',
    cpu: 14.2,
    ram: 48.6,
    disk: 62.0,
    status: 'ONLINE',
  },
  {
    id: 'n2',
    name: 'opspilot-redis',
    type: 'DOCKER_CONTAINER',
    ip: '172.20.0.4',
    region: 'Local Docker',
    cpu: 3.4,
    ram: 21.5,
    disk: 38.0,
    status: 'ONLINE',
  },
  {
    id: 'n3',
    name: 'pve-compute-vm-101',
    type: 'PROXMOX_VM',
    ip: '192.168.50.101',
    region: 'PVE-Cluster-01',
    cpu: 41.8,
    ram: 69.2,
    disk: 71.4,
    status: 'ONLINE',
  },
  {
    id: 'n4',
    name: 'aws-ec2-worker-04',
    type: 'AWS_EC2',
    ip: '10.0.12.44',
    region: 'ap-south-1',
    cpu: 28.5,
    ram: 54.0,
    disk: 44.1,
    status: 'ONLINE',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  theme,
  backendHealth,
  currentUser,
  onToggleTheme,
  onNavigateLogin,
  onNavigateRegister,
  onEnterConsole,
  onSignOut,
}) => {
  const [demoTab, setDemoTab] = useState<'telemetry' | 'inventory' | 'alerts' | 'automation'>('telemetry');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('n1');
  const [spikeActive, setSpikeActive] = useState(false);
  const [demoAlertState, setDemoAlertState] = useState<'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED'>('ACTIVE');
  const [demoFilter, setDemoFilter] = useState<string>('ALL');
  const [playbookRan, setPlaybookRan] = useState(false);
  const [annualBilling, setAnnualBilling] = useState(true);
  const [demoEmail, setDemoEmail] = useState('');
  const [demoSubmitted, setDemoSubmitted] = useState(false);

  const selectedNode = DEMO_NODES.find((n) => n.id === selectedNodeId) || DEMO_NODES[0];
  const displayedCpu = spikeActive && selectedNode.id === 'n1' ? 94.3 : selectedNode.cpu;
  const displayedStatus = spikeActive && selectedNode.id === 'n1' ? 'CRITICAL' : selectedNode.status;

  const filteredDemoNodes = DEMO_NODES.filter(
    (n) => demoFilter === 'ALL' || n.type === demoFilter
  );

  const handleTriggerSpike = () => {
    setSelectedNodeId('n1');
    setSpikeActive((prev) => {
      const next = !prev;
      if (next) setDemoAlertState('ACTIVE');
      return next;
    });
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const pricingPlans = [
    {
      id: 'community',
      name: 'Community Self-Hosted',
      tagline: 'Open-source control plane for homelabs & small teams',
      monthlyPrice: '$0',
      annualPrice: '$0',
      period: 'forever',
      highlighted: false,
      cta: 'Deploy Free',
      features: [
        'Up to 10 hybrid hosts & containers',
        'Prometheus + Node Exporter + cAdvisor stack',
        'JWT Auth & 3-role RBAC (Admin, Operator, Viewer)',
        'Custom threshold rules & alert feed',
        'Docker Compose single-command setup',
      ],
    },
    {
      id: 'team',
      name: 'Team Pro',
      tagline: 'Full AI troubleshooting & anomaly detection for DevOps teams',
      monthlyPrice: '$29',
      annualPrice: '$23',
      period: 'per month',
      highlighted: true,
      cta: 'Start 14-Day Trial',
      features: [
        'Up to 100 Linux, Proxmox, Docker & EC2 nodes',
        '30s Celery Beat telemetry snapshots & 90d retention',
        'AI Infrastructure Copilot with live metric context',
        'Scikit-learn Isolation Forest anomaly scoring',
        'Approval-gated Ansible remediation playbooks',
      ],
    },
    {
      id: 'enterprise',
      name: 'Enterprise Hybrid',
      tagline: 'Multi-cluster governance, SSO & dedicated audit compliance',
      monthlyPrice: 'Custom',
      annualPrice: 'Custom',
      period: 'annual license',
      highlighted: false,
      cta: 'Book Architecture Demo',
      features: [
        'Unlimited hybrid & multi-region infrastructure',
        'Multi-tenant organizations & SSO / SAML',
        'Immutable Ansible execution & compliance audit log',
        'Dedicated Prometheus federation & HA workers',
        '24/7 engineering SLA & onboarding',
      ],
    },
  ];

  return (
    <div className="landing-page">
      {/* Top Navigation */}
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <div className="landing-nav-left">
            <button className="landing-brand-btn" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
              <Activity size={18} />
              <span>OpsPilot</span>
              <span className="ide-badge badge-neutral">v0.1</span>
            </button>

            <nav className="landing-links">
              <button onClick={() => scrollToSection('features')}>Capabilities</button>
              <button onClick={() => scrollToSection('demo')}>Interactive Demo</button>
              <button onClick={() => scrollToSection('architecture')}>Architecture</button>
              <button onClick={() => scrollToSection('pricing')}>Pricing</button>
            </nav>
          </div>

          <div className="landing-nav-actions">
            <span className={`ide-badge ${backendHealth === 'ok' ? 'badge-ok' : 'badge-neutral'}`}>
              API: {backendHealth.toUpperCase()}
            </span>

            <button
              className="ide-theme-btn"
              onClick={onToggleTheme}
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>

            {currentUser ? (
              <>
                <button className="btn-primary" onClick={onEnterConsole}>
                  Open Console ({currentUser.username}) <ArrowRight size={14} />
                </button>
                <button className="btn-secondary" onClick={onSignOut}>
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <button className="btn-secondary" onClick={onNavigateLogin}>
                  Sign In
                </button>
                <button className="btn-primary" onClick={() => onNavigateRegister('community')}>
                  Get Started <ArrowRight size={14} />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="landing-hero">
        <div className="landing-container">
          <div className="hero-badge-row">
            <span className="ide-badge badge-ok">HYBRID CONTROL PLANE</span>
            <span className="hero-stack-note">Django · React · Prometheus · Celery · Ansible</span>
          </div>

          <h1 className="landing-title">
            Unified monitoring, AI diagnostics &amp; safe automation for hybrid infrastructure.
          </h1>
          <p className="landing-subtitle">
            <strong>OpsPilot</strong> brings bare-metal Linux servers, Proxmox VMs, Docker containers,
            and AWS EC2 instances into one developer-first workbench. Scrape live Prometheus metrics,
            detect anomalies, investigate incidents, and execute approval-gated Ansible playbooks.
          </p>

          <div className="landing-cta-row">
            {currentUser ? (
              <button className="btn-primary btn-lg" onClick={onEnterConsole}>
                Launch Workbench Console <ArrowRight size={16} />
              </button>
            ) : (
              <>
                <button className="btn-primary btn-lg" onClick={() => onNavigateRegister('community')}>
                  Create Free Account <ArrowRight size={16} />
                </button>
                <button className="btn-secondary btn-lg" onClick={onNavigateLogin}>
                  Sign In to Console
                </button>
              </>
            )}
            <button className="btn-secondary btn-lg" onClick={() => scrollToSection('demo')}>
              <Play size={14} /> Try Interactive Demo
            </button>
          </div>
        </div>
      </section>

      {/* Interactive Live Demo Sandbox */}
      <section id="demo" className="landing-section">
        <div className="landing-container">
          <div className="section-head">
            <div>
              <small className="section-eyebrow">INTERACTIVE SANDBOX</small>
              <h2>Test the OpsPilot Workflow Before Signing In</h2>
              <p>Switch tabs, inspect nodes, simulate a CPU threshold breach, or dry-run an Ansible playbook.</p>
            </div>

            <div className="filter-pills">
              <button
                className={`filter-btn ${demoTab === 'telemetry' ? 'active' : ''}`}
                onClick={() => setDemoTab('telemetry')}
              >
                Live Telemetry
              </button>
              <button
                className={`filter-btn ${demoTab === 'inventory' ? 'active' : ''}`}
                onClick={() => setDemoTab('inventory')}
              >
                Hybrid Inventory
              </button>
              <button
                className={`filter-btn ${demoTab === 'alerts' ? 'active' : ''}`}
                onClick={() => setDemoTab('alerts')}
              >
                Alert Flow {spikeActive && demoAlertState !== 'RESOLVED' ? '(1)' : ''}
              </button>
              <button
                className={`filter-btn ${demoTab === 'automation' ? 'active' : ''}`}
                onClick={() => setDemoTab('automation')}
              >
                Ansible Gate
              </button>
            </div>
          </div>

          <div className="demo-workbench">
            {demoTab === 'telemetry' && (
              <div className="demo-grid-2">
                <div className="demo-node-list">
                  <div className="demo-subhead">
                    <span>SELECT TARGET NODE</span>
                    <button
                      className={`btn-xs ${spikeActive ? 'btn-xs-primary' : ''}`}
                      onClick={handleTriggerSpike}
                    >
                      <Zap size={11} />
                      {spikeActive ? 'Reset CPU Spike' : 'Simulate CPU Spike (94%)'}
                    </button>
                  </div>

                  {DEMO_NODES.map((node) => (
                    <button
                      key={node.id}
                      className={`demo-node-item ${selectedNodeId === node.id ? 'active' : ''}`}
                      onClick={() => setSelectedNodeId(node.id)}
                    >
                      <div>
                        <strong>{node.name}</strong>
                        <small>{node.type} · {node.ip}</small>
                      </div>
                      <span
                        className={`ide-badge ${
                          spikeActive && node.id === 'n1' ? 'badge-status-critical' : 'badge-ok'
                        }`}
                      >
                        {spikeActive && node.id === 'n1' ? '94.3%' : `${node.cpu}%`}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="demo-telemetry-panel">
                  <div className="demo-subhead">
                    <span>NODE TELEMETRY: <code>{selectedNode.name}</code></span>
                    <span
                      className={`ide-badge ${
                        displayedStatus === 'CRITICAL' ? 'badge-status-critical' : 'badge-ok'
                      }`}
                    >
                      {displayedStatus}
                    </span>
                  </div>

                  <div className="demo-kpis">
                    <div className="card">
                      <div className="card-head"><span>CPU</span><Cpu size={14} /></div>
                      <strong>{displayedCpu.toFixed(1)}%</strong>
                      <div className="meter-track">
                        <div
                          className="meter-fill"
                          style={{
                            width: `${displayedCpu}%`,
                            background: displayedCpu > 85 ? 'var(--status-err)' : 'var(--accent)',
                          }}
                        />
                      </div>
                    </div>
                    <div className="card">
                      <div className="card-head"><span>RAM</span><Activity size={14} /></div>
                      <strong>{selectedNode.ram.toFixed(1)}%</strong>
                      <div className="meter-track">
                        <div className="meter-fill" style={{ width: `${selectedNode.ram}%`, background: '#a78bfa' }} />
                      </div>
                    </div>
                    <div className="card">
                      <div className="card-head"><span>DISK</span><HardDrive size={14} /></div>
                      <strong>{selectedNode.disk.toFixed(1)}%</strong>
                      <div className="meter-track">
                        <div className="meter-fill" style={{ width: `${selectedNode.disk}%`, background: 'var(--status-ok)' }} />
                      </div>
                    </div>
                  </div>

                  <div className="demo-promql-box">
                    <small>PROMQL QUERY</small>
                    <code>
                      100 - (avg(rate(node_cpu_seconds_total{'{'}instance="{selectedNode.ip}:9100",mode="idle"{'}'}[1m])) * 100)
                    </code>
                  </div>
                </div>
              </div>
            )}

            {demoTab === 'inventory' && (
              <div className="demo-stack">
                <div className="filter-pills">
                  {['ALL', 'LINUX_SERVER', 'DOCKER_CONTAINER', 'PROXMOX_VM', 'AWS_EC2'].map((t) => (
                    <button
                      key={t}
                      className={`filter-btn ${demoFilter === t ? 'active' : ''}`}
                      onClick={() => setDemoFilter(t)}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Resource</th>
                        <th>Platform</th>
                        <th>IP Address</th>
                        <th>Region / Cluster</th>
                        <th>CPU</th>
                        <th>Memory</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredDemoNodes.map((n) => (
                        <tr key={n.id}>
                          <td><strong>{n.name}</strong></td>
                          <td><code>{n.type}</code></td>
                          <td><code>{n.ip}</code></td>
                          <td>{n.region}</td>
                          <td><code>{n.cpu}%</code></td>
                          <td><code>{n.ram}%</code></td>
                          <td><span className="ide-badge badge-ok">{n.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {demoTab === 'alerts' && (
              <div className="demo-stack">
                <div className="alert-row">
                  <div className="alert-main">
                    <div className="alert-badges">
                      <span className="badge-status badge-status-critical">CRITICAL</span>
                      <span className="badge-phase">{demoAlertState}</span>
                      <small className="res-os">prod-edge-router-01 · Rule: High CPU Utilization (&gt; 85%)</small>
                    </div>
                    <strong>High CPU Utilization on prod-edge-router-01</strong>
                    <small className="res-os">
                      Metric cpu_utilization_pct reported 94.3% (threshold: GT 85.0).
                    </small>
                  </div>
                  <div className="res-actions">
                    {demoAlertState === 'ACTIVE' && (
                      <button className="btn-secondary" onClick={() => setDemoAlertState('ACKNOWLEDGED')}>
                        Acknowledge
                      </button>
                    )}
                    {demoAlertState !== 'RESOLVED' ? (
                      <button className="btn-primary" onClick={() => setDemoAlertState('RESOLVED')}>
                        Resolve Incident
                      </button>
                    ) : (
                      <button className="btn-secondary" onClick={() => setDemoAlertState('ACTIVE')}>
                        Re-open Demo Alert
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {demoTab === 'automation' && (
              <div className="demo-stack">
                <div className="demo-subhead">
                  <span>PLAYBOOK: <code>playbooks/check_disk_and_service.yml</code> (Approval Required)</span>
                  <button className="btn-primary" onClick={() => setPlaybookRan(true)}>
                    <Play size={13} /> Approve &amp; Execute Dry-Run
                  </button>
                </div>
                <pre className="demo-code-block">
{playbookRan
  ? `[APPROVAL] Operator -> Approved by admin (JWT verified)
[ANSIBLE]  ansible-playbook playbooks/check_disk_and_service.yml -i prod-edge-router-01
PLAY [Verify service health and clear rotated logs] ****************************
TASK [Gathering Facts] *********************************************************
ok: [192.168.10.1]
TASK [Check nginx & node_exporter systemd units] *******************************
ok: [192.168.10.1] => {"status": "active", "uptime": "13h 06m"}
PLAY RECAP *********************************************************************
192.168.10.1 : ok=2 changed=0 unreachable=0 failed=0
[AUDIT] Recorded execution #4092 in PostgreSQL audit log.`
  : `# Click "Approve & Execute Dry-Run" to simulate a restricted Ansible action.
- name: Verify service health and clear rotated logs
  hosts: "{{ target_host }}"
  become: yes
  tasks:
    - name: Check systemd unit status
      ansible.builtin.systemd:
        name: node_exporter
        state: started`}
                </pre>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section id="features" className="landing-section">
        <div className="landing-container">
          <div className="section-head">
            <div>
              <small className="section-eyebrow">CORE MODULES</small>
              <h2>Everything Required for Hybrid Infrastructure Ops</h2>
            </div>
          </div>

          <div className="landing-features-grid">
            <article className="feature-card">
              <Server size={18} />
              <h3>Unified Hybrid Inventory</h3>
              <p>Register and probe Linux servers, Proxmox VMs, Docker containers, and AWS EC2 instances with credential mapping.</p>
            </article>
            <article className="feature-card">
              <Activity size={18} />
              <h3>Prometheus + Exporters</h3>
              <p>Real-time CPU, RAM, disk, and network I/O feeds from Node Exporter and cAdvisor, backed by 30s Celery snapshots.</p>
            </article>
            <article className="feature-card">
              <AlertTriangle size={18} />
              <h3>Threshold Alerts &amp; Incidents</h3>
              <p>Configurable severity rules that open trackable incidents with role-guarded Acknowledge &amp; Resolve workflows.</p>
            </article>
            <article className="feature-card">
              <Bot size={18} />
              <h3>AI Troubleshooting Copilot</h3>
              <p>Context-grounded assistant querying real authorized metrics, alert history, and host specs before suggesting fixes.</p>
            </article>
            <article className="feature-card">
              <ShieldCheck size={18} />
              <h3>JWT &amp; 3-Tier RBAC</h3>
              <p>Dedicated ADMIN, OPERATOR, and VIEWER access controls enforced across every REST endpoint and UI action.</p>
            </article>
            <article className="feature-card">
              <Terminal size={18} />
              <h3>Approval-Gated Ansible</h3>
              <p>No arbitrary LLM shell commands—only curated, human-approved Ansible playbooks with full stdout/stderr audit trails.</p>
            </article>
          </div>
        </div>
      </section>

      {/* Architecture Section */}
      <section id="architecture" className="landing-section">
        <div className="landing-container">
          <div className="section-head">
            <div>
              <small className="section-eyebrow">SYSTEM ARCHITECTURE</small>
              <h2>Control Plane &amp; Data Plane Separation</h2>
            </div>
          </div>

          <div className="arch-grid">
            <div className="panel">
              <div className="panel-title">
                <div>
                  <h2>Control Plane</h2>
                  <p>Central governance, persistence, alerting, and orchestration</p>
                </div>
                <Database size={18} />
              </div>
              <ul className="arch-list">
                <li><strong>React + TypeScript Workbench:</strong> Light/Dark developer UI on port <code>5173</code></li>
                <li><strong>Django REST Framework:</strong> JWT auth, RBAC &amp; OpenAPI docs on port <code>8000</code></li>
                <li><strong>PostgreSQL 16 &amp; Redis 7:</strong> Persistent inventory, alerts, and Celery broker</li>
                <li><strong>Celery Worker &amp; Beat:</strong> Periodic metric snapshots &amp; rule evaluation</li>
              </ul>
            </div>

            <div className="panel">
              <div className="panel-title">
                <div>
                  <h2>Data Plane</h2>
                  <p>Monitored hybrid compute &amp; restricted execution targets</p>
                </div>
                <Box size={18} />
              </div>
              <ul className="arch-list">
                <li><strong>Prometheus TSDB (:9090):</strong> Scrapes targets every <code>15s</code></li>
                <li><strong>Node Exporter (:9100):</strong> Host CPU, memory, disk &amp; network telemetry</li>
                <li><strong>cAdvisor (:8080):</strong> Per-container CPU, working-set RAM &amp; network I/O</li>
                <li><strong>Hybrid Integrations:</strong> Proxmox VE, AWS Boto3, Docker API &amp; Ansible</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="landing-section">
        <div className="landing-container">
          <div className="section-head">
            <div>
              <small className="section-eyebrow">DEPLOYMENT TIERS</small>
              <h2>Simple Licensing for Self-Hosted &amp; Teams</h2>
              <p>Start free with Docker Compose or scale across multi-cloud teams.</p>
            </div>

            <div className="billing-toggle">
              <button
                className={`filter-btn ${!annualBilling ? 'active' : ''}`}
                onClick={() => setAnnualBilling(false)}
              >
                Monthly
              </button>
              <button
                className={`filter-btn ${annualBilling ? 'active' : ''}`}
                onClick={() => setAnnualBilling(true)}
              >
                Annual (Save 20%)
              </button>
            </div>
          </div>

          <div className="pricing-grid">
            {pricingPlans.map((plan) => {
              const price = annualBilling ? plan.annualPrice : plan.monthlyPrice;
              return (
                <article
                  key={plan.id}
                  className={`pricing-card ${plan.highlighted ? 'pricing-highlighted' : ''}`}
                >
                  <div className="pricing-head">
                    <div className="pricing-title-row">
                      <h3>{plan.name}</h3>
                      {plan.highlighted && <span className="ide-badge badge-ok">POPULAR</span>}
                    </div>
                    <p>{plan.tagline}</p>
                  </div>

                  <div className="pricing-price">
                    <strong>{price}</strong>
                    <span>{plan.period}</span>
                  </div>

                  <ul className="pricing-features">
                    {plan.features.map((feat) => (
                      <li key={feat}>
                        <Check size={14} className="text-ok" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    className={plan.highlighted ? 'btn-primary pricing-btn' : 'btn-secondary pricing-btn'}
                    onClick={() => (currentUser ? onEnterConsole() : onNavigateRegister(plan.id))}
                  >
                    {currentUser ? 'Open Console' : plan.cta}
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Demo / Walkthrough Request */}
      <section className="landing-section">
        <div className="landing-container">
          <div className="demo-cta-banner">
            <div>
              <h3>Ready to monitor your own infrastructure?</h3>
              <p>Register an account to access the live console, or request a guided walkthrough.</p>
            </div>

            {demoSubmitted ? (
              <div className="demo-submitted-pill">
                <CheckCircle2 size={16} className="text-ok" />
                <span>Demo request logged for <strong>{demoEmail}</strong>. Create an account to test immediately!</span>
              </div>
            ) : (
              <form
                className="demo-request-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (demoEmail.trim()) setDemoSubmitted(true);
                }}
              >
                <input
                  type="email"
                  required
                  value={demoEmail}
                  onChange={(e) => setDemoEmail(e.target.value)}
                  placeholder="you@company.com"
                />
                <button type="submit" className="btn-secondary">
                  Request Demo
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => (currentUser ? onEnterConsole() : onNavigateRegister('team'))}
                >
                  {currentUser ? 'Open Console' : 'Register Now'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="landing-container landing-footer-inner">
          <span>
            <Lock size={12} /> OpsPilot — AI-Powered Hybrid Infrastructure Monitoring &amp; Automation
          </span>
          <span>
            <Cloud size={12} /> GitHub: codespace-design/opspilot
          </span>
        </div>
      </footer>
    </div>
  );
};
