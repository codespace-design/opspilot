import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Database,
  Lock,
  Moon,
  Pause,
  Play,
  Server,
  ShieldCheck,
  Sliders,
  Sun,
  Terminal,
} from 'lucide-react';
import { User } from '../../types';
import { FinishId, OpsPilot3DStage } from './OpsPilot3DStage';

interface LandingPageProps {
  theme: 'dark' | 'light';
  backendHealth?: 'checking' | 'ok' | 'offline';
  currentUser: User | null;
  onToggleTheme: () => void;
  onNavigateLogin: () => void;
  onNavigateRegister: (plan?: string) => void;
  onEnterConsole: () => void;
  onSignOut: () => void;
}

const HIGHLIGHTS = [
  {
    id: 'h1',
    eyebrow: '01 · UNIFIED INVENTORY',
    title: 'Every compute layer. One source of truth.',
    body: 'Register bare-metal Linux hosts, Proxmox VMs, Docker containers, and AWS EC2 instances with live heartbeat probing and hardware specs.',
    tags: ['LINUX_SERVER', 'PROXMOX_VM', 'DOCKER_CONTAINER', 'AWS_EC2'],
    accent: '#38bdf8',
  },
  {
    id: 'h2',
    eyebrow: '02 · REAL-TIME TELEMETRY',
    title: 'Prometheus + Node Exporter + cAdvisor at 15s cadence.',
    body: 'Stream live CPU, RAM, disk, and per-container network throughput directly into interactive trend charts and 30-second Celery snapshots.',
    tags: ['PromQL', '15s Scrape', 'cAdvisor', 'Node Exporter'],
    accent: '#34d399',
  },
  {
    id: 'h3',
    eyebrow: '03 · THRESHOLD ALERTING',
    title: 'Catch breaches early. Track every incident.',
    body: 'Define custom comparison rules across CPU, memory, disk, and host availability with role-guarded Acknowledge and Resolve lifecycles.',
    tags: ['CRITICAL / WARNING', 'Incident Tracking', 'Auto-Eval'],
    accent: '#f59e0b',
  },
  {
    id: 'h4',
    eyebrow: '04 · AI COPILOT & ANOMALY ML',
    title: 'Evidence-backed troubleshooting, never guesswork.',
    body: 'Grounds AI diagnostics in authorized metrics and alerts while Scikit-learn Isolation Forest flags abnormal utilization patterns.',
    tags: ['Context RAG', 'Isolation Forest', 'Root Cause'],
    accent: '#a78bfa',
  },
  {
    id: 'h5',
    eyebrow: '05 · CONTROLLED AUTOMATION',
    title: 'Approval-gated Ansible. Zero arbitrary shell risk.',
    body: 'Operators approve predefined remediation playbooks before execution, recording full stdout, stderr, and return codes in immutable audit logs.',
    tags: ['Ansible Runner', 'Human-in-the-Loop', 'Audit Trail'],
    accent: '#0071e3',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  theme,
  currentUser,
  onToggleTheme,
  onNavigateLogin,
  onNavigateRegister,
  onEnterConsole,
  onSignOut,
}) => {
  const [finish, setFinish] = useState<FinishId>(theme === 'light' ? 'glacier' : 'titanium');
  const [exploded, setExploded] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const [stressLoad, setStressLoad] = useState(34);
  const [labPlaybookApproved, setLabPlaybookApproved] = useState(false);
  const [annualBilling, setAnnualBilling] = useState(true);

  // Draggable horizontal carousel state
  const trackRef = useRef<HTMLDivElement | null>(null);
  const dragState = useRef({ active: false, startX: 0, scrollLeft: 0 });
  const [carouselDragging, setCarouselDragging] = useState(false);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleFinishChange = (nextFinish: FinishId) => {
    setFinish(nextFinish);
    if (nextFinish === 'glacier' && theme === 'dark') onToggleTheme();
    if (nextFinish === 'titanium' && theme === 'light') onToggleTheme();
  };

  // Carousel drag handlers
  const onTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    if (!el) return;
    dragState.current = {
      active: true,
      startX: e.clientX,
      scrollLeft: el.scrollLeft,
    };
    setCarouselDragging(true);
  };

  const onTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = trackRef.current;
    if (!el || !dragState.current.active) return;
    const dx = e.clientX - dragState.current.startX;
    el.scrollLeft = dragState.current.scrollLeft - dx;
  };

  const onTrackPointerUp = () => {
    dragState.current.active = false;
    setCarouselDragging(false);
    const el = trackRef.current;
    if (!el) return;
    const cardWidth = 390;
    const idx = Math.max(0, Math.min(HIGHLIGHTS.length - 1, Math.round(el.scrollLeft / cardWidth)));
    setActiveSlide(idx);
  };

  const stepCarousel = (dir: -1 | 1) => {
    const next = (activeSlide + dir + HIGHLIGHTS.length) % HIGHLIGHTS.length;
    setActiveSlide(next);
    if (trackRef.current) {
      trackRef.current.scrollTo({ left: next * 390, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    if (!autoPlay || carouselPaused || carouselDragging) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => {
        const next = (prev + 1) % HIGHLIGHTS.length;
        if (trackRef.current) {
          trackRef.current.scrollTo({ left: next * 390, behavior: 'smooth' });
        }
        return next;
      });
    }, 3500);
    return () => window.clearInterval(timer);
  }, [autoPlay, carouselPaused, carouselDragging]);

  const stressState =
    stressLoad >= 85 ? 'CRITICAL' : stressLoad >= 65 ? 'WARNING' : 'ONLINE';

  const pricingPlans = [
    {
      id: 'community',
      name: 'Community OSS',
      subtitle: 'Self-hosted Docker Compose stack for homelabs & small teams.',
      monthly: '$0',
      annual: '$0',
      cadence: 'forever',
      featured: false,
      cta: 'Deploy Free',
      items: [
        'Up to 10 Linux, Docker, Proxmox & EC2 targets',
        'Prometheus + Node Exporter + cAdvisor scraping',
        'JWT Auth + 3-Role RBAC (Admin, Operator, Viewer)',
        'Threshold rules & incident lifecycle tracking',
      ],
    },
    {
      id: 'team',
      name: 'Team Pro',
      subtitle: 'AI diagnostics, anomaly detection & team automation workflows.',
      monthly: '$29',
      annual: '$23',
      cadence: 'per month',
      featured: true,
      cta: 'Start 14-Day Trial',
      items: [
        'Up to 100 hybrid compute nodes & containers',
        '30s Celery Beat telemetry snapshots & 90d retention',
        'AI Infrastructure Copilot grounded in live metrics',
        'Scikit-learn Isolation Forest anomaly scoring',
        'Approval-gated Ansible remediation playbooks',
      ],
    },
    {
      id: 'enterprise',
      name: 'Enterprise Hybrid',
      subtitle: 'Multi-cluster governance, SSO/SAML & immutable compliance logs.',
      monthly: 'Custom',
      annual: 'Custom',
      cadence: 'annual license',
      featured: false,
      cta: 'Book Architecture Demo',
      items: [
        'Unlimited multi-region & on-prem infrastructure',
        'Multi-organization RBAC & SSO / SAML integration',
        'Federated Prometheus & high-availability workers',
        'Full Ansible stdout/stderr compliance audit export',
      ],
    },
  ];

  return (
    <div className="apple-landing">
      {/* Sticky Frosted Local Sub-Navigation */}
      <header className="apple-subnav">
        <div className="apple-subnav-inner">
          <button
            className="apple-brand"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <Activity size={18} />
            <span>OpsPilot</span>
            <span className="apple-pro-pill">PRO</span>
          </button>

          <nav className="apple-nav-links">
            <button onClick={() => scrollTo('highlights')}>Highlights</button>
            <button onClick={() => scrollTo('closer-look')}>3D Server Room</button>
            <button onClick={() => scrollTo('threshold-lab')}>Threshold Lab</button>
            <button onClick={() => scrollTo('specs')}>Tech Specs</button>
            <button onClick={() => scrollTo('pricing')}>Pricing</button>
          </nav>

          <div className="apple-nav-actions">
            <button
              className="apple-ghost-btn"
              onClick={onToggleTheme}
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>

            {currentUser ? (
              <>
                <button className="apple-pill-cta" onClick={onEnterConsole}>
                  Console ({currentUser.username})
                </button>
                <button className="apple-ghost-btn" onClick={onSignOut}>
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <button className="apple-ghost-btn" onClick={onNavigateLogin}>
                  Sign In
                </button>
                <button
                  className="apple-pill-cta"
                  onClick={() => onNavigateRegister('community')}
                >
                  Get Started
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* 1. Product Hero + Interactive 3D Stage */}
      <section className="apple-hero">
        <div className="apple-container apple-hero-grid">
          <div className="apple-hero-copy">
            <p className="apple-eyebrow">HYBRID INFRASTRUCTURE CONTROL PLANE</p>
            <h1 className="apple-display-title">
              OpsPilot.
              <span>Total infrastructure clarity.</span>
            </h1>
            <p className="apple-hero-sub">
              Built to unify bare-metal Linux servers, Proxmox VMs, Docker containers, and AWS EC2
              into one bright, responsive workbench—backed by Prometheus telemetry, AI diagnostics,
              and approval-gated Ansible automation.
            </p>

            <div className="apple-cta-group">
              {currentUser ? (
                <button className="apple-pill-cta apple-pill-lg" onClick={onEnterConsole}>
                  Open Control Plane <ArrowRight size={15} />
                </button>
              ) : (
                <>
                  <button
                    className="apple-pill-cta apple-pill-lg"
                    onClick={() => onNavigateRegister('community')}
                  >
                    Create Free Account <ArrowRight size={15} />
                  </button>
                  <button className="apple-pill-secondary apple-pill-lg" onClick={onNavigateLogin}>
                    Sign In
                  </button>
                </>
              )}
              <button
                className="apple-text-link"
                onClick={() => scrollTo('closer-look')}
              >
                Explore 3D server room →
              </button>
            </div>
          </div>

          <div className="apple-hero-3d">
            <OpsPilot3DStage
              finish={finish}
              exploded={false}
              stressLevel={stressLoad}
              compact
              theme={theme}
            />
          </div>
        </div>
      </section>

      {/* 2. Draggable "Get the highlights." Story Carousel */}
      <section id="highlights" className="apple-section">
        <div className="apple-container">
          <div className="apple-section-head">
            <div>
              <p className="apple-eyebrow">CAPABILITIES</p>
              <h2>Get the highlights.</h2>
              <p className="apple-muted">
                Cards advance automatically — drag horizontally or step through every OpsPilot module.
              </p>
            </div>

            <div className="carousel-controls">
              <button
                className="apple-circle-btn"
                onClick={() => setAutoPlay((v) => !v)}
                title={autoPlay ? 'Pause auto-slide' : 'Resume auto-slide'}
                aria-label={autoPlay ? 'Pause auto-slide' : 'Resume auto-slide'}
              >
                {autoPlay ? <Pause size={14} /> : <Play size={14} />}
              </button>
              <button
                className="apple-circle-btn"
                onClick={() => stepCarousel(-1)}
                title="Previous Highlight"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                className="apple-circle-btn"
                onClick={() => stepCarousel(1)}
                title="Next Highlight"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>

        <div
          ref={trackRef}
          className={`apple-carousel-track ${carouselDragging ? 'grabbing' : ''}`}
          onMouseEnter={() => setCarouselPaused(true)}
          onMouseLeave={() => setCarouselPaused(false)}
          onPointerDown={onTrackPointerDown}
          onPointerMove={onTrackPointerMove}
          onPointerUp={onTrackPointerUp}
          onPointerLeave={onTrackPointerUp}
        >
          {HIGHLIGHTS.map((item, idx) => (
            <article
              key={item.id}
              className={`apple-highlight-card ${activeSlide === idx ? 'active' : ''}`}
              onClick={() => {
                setActiveSlide(idx);
                if (trackRef.current) {
                  trackRef.current.scrollTo({ left: idx * 390, behavior: 'smooth' });
                }
              }}
            >
              <span className="highlight-eyebrow" style={{ color: item.accent }}>
                {item.eyebrow}
              </span>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
              <div className="highlight-tags">
                {item.tags.map((t) => (
                  <span key={t} className="spec-pill">
                    {t}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>

        <div className="apple-container">
          <div className="carousel-dots">
            {HIGHLIGHTS.map((h, i) => (
              <button
                key={h.id}
                className={`carousel-dot ${activeSlide === i ? 'active' : ''}`}
                onClick={() => {
                  setActiveSlide(i);
                  if (trackRef.current) {
                    trackRef.current.scrollTo({ left: i * 390, behavior: 'smooth' });
                  }
                }}
                aria-label={`Slide ${i + 1}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 3. Interactive 3D Server Room & VM Cluster Inspector */}
      <section id="closer-look" className="apple-section apple-alt-surface">
        <div className="apple-container">
          <div className="apple-section-head">
            <div>
              <p className="apple-eyebrow">INTERACTIVE 3D SERVER ROOM &amp; WORKFLOW</p>
              <h2>See how OpsPilot runs inside a real server room.</h2>
              <p className="apple-muted">
                Step through all 5 live operations stages—Inventory Discovery, 15s Prometheus
                Scraping, Threshold Alerts, AI Diagnosis, and Approval-Gated Ansible—or drag to
                explore Linux racks, slide-out Proxmox VMs, Docker pods, and the NOC console.
              </p>
            </div>
          </div>

          <OpsPilot3DStage
            finish={finish}
            onChangeFinish={handleFinishChange}
            exploded={exploded}
            onToggleExploded={() => setExploded((v) => !v)}
            stressLevel={stressLoad}
            theme={theme}
          />
        </div>
      </section>

      {/* 4. Interactive "Threshold & Remediation Lab" (Slider Scrubber) */}
      <section id="threshold-lab" className="apple-section">
        <div className="apple-container">
          <div className="apple-section-head">
            <div>
              <p className="apple-eyebrow">LIVE TELEMETRY SIMULATION</p>
              <h2>Drag the load. Watch OpsPilot react.</h2>
              <p className="apple-muted">
                Scrub CPU utilization from idle to critical overload to see real-time rule evaluation,
                incident creation, and approval-gated Ansible remediation.
              </p>
            </div>
          </div>

          <div className="lab-card">
            <div className="lab-slider-pane">
              <div className="lab-slider-head">
                <span className="lab-label">
                  <Sliders size={15} /> Simulated Host Load
                </span>
                <span
                  className={`ide-badge ${
                    stressState === 'CRITICAL'
                      ? 'badge-status-critical'
                      : stressState === 'WARNING'
                      ? 'badge-status-warning'
                      : 'badge-ok'
                  }`}
                >
                  {stressState} · {stressLoad}%
                </span>
              </div>

              <input
                type="range"
                min={10}
                max={98}
                value={stressLoad}
                onChange={(e) => {
                  setStressLoad(Number(e.target.value));
                  setLabPlaybookApproved(false);
                }}
                className="apple-range-slider"
              />

              <div className="lab-scale-ticks">
                <span>10% Idle</span>
                <span>65% Warning</span>
                <span>85% Critical Breach</span>
                <span>98% Peak</span>
              </div>

              <div className="lab-promql-preview">
                <small>PROMETHEUS RULE EVALUATION</small>
                <code>
                  {stressLoad >= 85
                    ? `ALERT: High CPU Utilization -> ${stressLoad}.0% > 85.0% (INCIDENT OPEN)`
                    : stressLoad >= 65
                    ? `ELEVATED: CPU approaching threshold (${stressLoad}.0% / 85.0%)`
                    : `HEALTHY: CPU at ${stressLoad}.0% — within baseline envelope`}
                </code>
              </div>
            </div>

            <div className="lab-reaction-pane">
              {stressLoad >= 85 ? (
                <div className="lab-incident-box">
                  <div className="lab-incident-head">
                    <AlertTriangle size={18} className="text-err" />
                    <div>
                      <strong>Incident #OP-4092 Triggered</strong>
                      <small>prod-edge-router-01 · cpu_utilization_pct = {stressLoad}%</small>
                    </div>
                  </div>
                  <p>
                    AI Copilot diagnoses elevated worker threads and proposes a pre-approved
                    Ansible health &amp; service check playbook.
                  </p>

                  {labPlaybookApproved ? (
                    <div className="lab-audit-ok">
                      <CheckCircle2 size={16} className="text-ok" />
                      <span>
                        Playbook <code>check_and_stabilize.yml</code> executed &amp; logged to audit history.
                      </span>
                    </div>
                  ) : (
                    <button
                      className="apple-pill-cta"
                      onClick={() => setLabPlaybookApproved(true)}
                    >
                      <Play size={13} /> Approve &amp; Run Ansible Playbook
                    </button>
                  )}
                </div>
              ) : (
                <div className="lab-healthy-box">
                  <CheckCircle2 size={24} className="text-ok" />
                  <strong>All systems operating normally</strong>
                  <p>
                    Drag the slider above <strong>85%</strong> to trigger a live threshold violation
                    and test the Incident + Ansible approval workflow.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Technical Specifications Matrix */}
      <section id="specs" className="apple-section apple-alt-surface">
        <div className="apple-container">
          <div className="apple-section-head">
            <div>
              <p className="apple-eyebrow">ARCHITECTURE SPECS</p>
              <h2>Engineered with proven open infrastructure tools.</h2>
            </div>
          </div>

          <div className="specs-grid-4">
            <div className="spec-card">
              <Server size={18} />
              <h3>Control Plane</h3>
              <ul>
                <li>React 19 + TypeScript + Vite (:5173)</li>
                <li>Django 5.2 + DRF + OpenAPI (:8000)</li>
                <li>PostgreSQL 16 + Redis 7 + Celery Beat</li>
              </ul>
            </div>
            <div className="spec-card">
              <Cpu size={18} />
              <h3>Telemetry Stack</h3>
              <ul>
                <li>Prometheus v3.5.0 TSDB (:9090)</li>
                <li>Node Exporter Host Metrics (:9100)</li>
                <li>cAdvisor Container Metrics (:8080)</li>
              </ul>
            </div>
            <div className="spec-card">
              <Bot size={18} />
              <h3>Intelligence &amp; ML</h3>
              <ul>
                <li>Context-grounded AI Troubleshooting</li>
                <li>Scikit-learn Isolation Forest scoring</li>
                <li>Automated Alert &amp; Incident correlation</li>
              </ul>
            </div>
            <div className="spec-card">
              <ShieldCheck size={18} />
              <h3>Security &amp; Automation</h3>
              <ul>
                <li>JWT Bearer Auth + Token Rotation</li>
                <li>3-Tier RBAC (Admin / Operator / Viewer)</li>
                <li>Approval-gated Ansible Playbooks</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Pricing & Deployment Plans */}
      <section id="pricing" className="apple-section">
        <div className="apple-container">
          <div className="apple-section-head">
            <div>
              <p className="apple-eyebrow">DEPLOYMENT &amp; PRICING</p>
              <h2>Start free. Scale across hybrid infrastructure.</h2>
            </div>

            <div className="apple-segmented">
              <button
                className={!annualBilling ? 'active' : ''}
                onClick={() => setAnnualBilling(false)}
              >
                Monthly
              </button>
              <button
                className={annualBilling ? 'active' : ''}
                onClick={() => setAnnualBilling(true)}
              >
                Annual (Save 20%)
              </button>
            </div>
          </div>

          <div className="pricing-grid">
            {pricingPlans.map((plan) => (
              <article
                key={plan.id}
                className={`apple-price-card ${plan.featured ? 'featured' : ''}`}
              >
                <div className="pricing-head">
                  <div className="pricing-title-row">
                    <h3>{plan.name}</h3>
                    {plan.featured && <span className="ide-badge badge-ok">RECOMMENDED</span>}
                  </div>
                  <p>{plan.subtitle}</p>
                </div>

                <div className="pricing-price">
                  <strong>{annualBilling ? plan.annual : plan.monthly}</strong>
                  <span>{plan.cadence}</span>
                </div>

                <ul className="pricing-features">
                  {plan.items.map((feat) => (
                    <li key={feat}>
                      <Check size={14} className="text-ok" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <button
                  className={
                    plan.featured ? 'apple-pill-cta pricing-btn' : 'apple-pill-secondary pricing-btn'
                  }
                  onClick={() => (currentUser ? onEnterConsole() : onNavigateRegister(plan.id))}
                >
                  {currentUser ? 'Open Console' : plan.cta}
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Product Footer */}
      <footer className="apple-footer">
        <div className="apple-container apple-footer-inner">
          <div className="footer-brand-col">
            <span className="footer-logo">
              <Activity size={15} /> OpsPilot
            </span>
            <small>
              <Lock size={11} /> Hybrid Infrastructure Monitoring, AI Diagnostics &amp; Ansible Automation
            </small>
          </div>

          <div className="footer-links-row">
            <button onClick={onNavigateLogin}>Sign In</button>
            <button onClick={() => onNavigateRegister('community')}>Register</button>
            <a href="http://localhost:8000/api/docs/" target="_blank" rel="noreferrer">
              <Database size={12} /> API Docs
            </a>
            <a href="https://github.com/codespace-design/opspilot" target="_blank" rel="noreferrer">
              <Terminal size={12} /> GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
