import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Cpu,
  Layers,
  Pause,
  Play,
  Server,
  Sparkles,
} from 'lucide-react';

interface CapabilityCardSpec {
  id: string;
  tabLabel: string;
  eyebrow: string;
  title: string;
  description: string;
  accent: string;
  washTint: string;
  tech: string[];
  capabilities: string[];
  renderVisual: () => React.ReactNode;
}

const CAPABILITY_CARDS: CapabilityCardSpec[] = [
  {
    id: 'linux',
    tabLabel: 'Linux',
    eyebrow: '01 · LINUX INFRASTRUCTURE',
    title: 'Your Physical Infrastructure, Under Control.',
    description:
      'Gain centralized visibility into your Linux servers with real-time infrastructure telemetry.',
    accent: '#22c55e',
    washTint: 'rgba(34, 197, 94, 0.08)',
    tech: ['Linux', 'Node Exporter', 'Prometheus'],
    capabilities: [
      'Host monitoring',
      'Resource utilization',
      'Network monitoring',
      'Server health',
      'Alerting',
    ],
    renderVisual: () => (
      <div className="cap-visual-stage">
        <div className="cap-chassis-stack">
          {['Physical Compute Node', 'Kernel & Disk I/O Bus', 'Network Interface Telemetry'].map(
            (slot, idx) => (
              <div key={slot} className="cap-metal-blade">
                <div className="cap-blade-left">
                  <span className="cap-status-dot ok" />
                  <strong>{slot}</strong>
                </div>
                <div className="cap-signal-bars" aria-hidden="true">
                  <span className="sig-bar active" />
                  <span className="sig-bar active" />
                  <span className={`sig-bar ${idx < 2 ? 'active' : ''}`} />
                  <span className="sig-bar" />
                </div>
              </div>
            )
          )}
        </div>
        <div className="cap-telemetry-pills">
          <span>CPU · Memory · Disk · Network</span>
          <span>Scrape Target :9100</span>
        </div>
      </div>
    ),
  },
  {
    id: 'proxmox',
    tabLabel: 'Proxmox VE',
    eyebrow: '02 · PROXMOX VIRTUALIZATION',
    title: 'Every Virtual Machine. Accounted For.',
    description:
      'Monitor and manage your Proxmox virtualization environment from a centralized control plane.',
    accent: '#a78bfa',
    washTint: 'rgba(167, 139, 250, 0.09)',
    tech: ['Proxmox VE API', 'Django integration'],
    capabilities: [
      'VM discovery',
      'VM status',
      'Resource monitoring',
      'Host-to-VM relationships',
    ],
    renderVisual: () => (
      <div className="cap-visual-stage">
        <div className="cap-vm-topology">
          <div className="cap-host-node">
            <Cpu size={16} />
            <div>
              <strong>Proxmox VE Hypervisor</strong>
              <small>Physical Virtualization Host</small>
            </div>
          </div>
          <div className="cap-tree-connector" />
          <div className="cap-vm-row">
            {['Guest VM · API Tier', 'Guest VM · Auth Service', 'Guest VM · Background Worker'].map(
              (vm) => (
                <div key={vm} className="cap-floating-vm">
                  <span className="cap-status-dot purple" />
                  <strong>{vm}</strong>
                  <small>Allocated vCPU / Memory</small>
                </div>
              )
            )}
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'docker',
    tabLabel: 'Docker',
    eyebrow: '03 · DOCKER INFRASTRUCTURE',
    title: 'Containers Without Blind Spots.',
    description: 'Understand container health, resource consumption, and workload performance.',
    accent: '#38bdf8',
    washTint: 'rgba(56, 189, 248, 0.09)',
    tech: ['Docker', 'cAdvisor', 'Prometheus'],
    capabilities: [
      'Container monitoring',
      'CPU and memory utilization',
      'Container health',
      'Workload visibility',
    ],
    renderVisual: () => (
      <div className="cap-visual-stage">
        <div className="cap-docker-grid">
          {[
            { name: 'Application API', layer: 'Workload Container' },
            { name: 'Celery Worker', layer: 'Async Queue Container' },
            { name: 'Redis Broker', layer: 'Cache & Messaging' },
            { name: 'PostgreSQL 16', layer: 'Relational Store' },
          ].map((c) => (
            <div key={c.name} className="cap-container-block">
              <Layers size={15} />
              <div>
                <strong>{c.name}</strong>
                <small>{c.layer}</small>
              </div>
              <span className="cap-status-dot cyan" />
            </div>
          ))}
        </div>
        <div className="cap-telemetry-pills">
          <span>cAdvisor Per-Container Metrics</span>
          <span>Port :8080</span>
        </div>
      </div>
    ),
  },
  {
    id: 'aws',
    tabLabel: 'AWS EC2',
    eyebrow: '04 · AWS EC2',
    title: 'Cloud Infrastructure, Connected.',
    description:
      'Bring your AWS compute resources into the same infrastructure management experience.',
    accent: '#f59e0b',
    washTint: 'rgba(245, 158, 11, 0.09)',
    tech: ['AWS', 'EC2', 'Boto3'],
    capabilities: [
      'Instance discovery',
      'Instance state monitoring',
      'Instance metadata',
      'Cloud resource visibility',
    ],
    renderVisual: () => (
      <div className="cap-visual-stage">
        <div className="cap-cloud-topology">
          <div className="cap-cloud-region">
            <Cloud size={16} />
            <strong>AWS Regional VPC &amp; Availability Zones</strong>
          </div>
          <div className="cap-az-grid">
            {['Availability Zone A · EC2 Instance', 'Availability Zone B · EC2 Instance'].map(
              (az) => (
                <div key={az} className="cap-az-card">
                  <Server size={14} />
                  <div>
                    <strong>{az}</strong>
                    <small>State, IP, Region &amp; Instance Metadata via Boto3</small>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'ai',
    tabLabel: 'AI Intelligence',
    eyebrow: '05 · AI INFRASTRUCTURE INTELLIGENCE',
    title: "Don't Just Monitor. Understand.",
    description:
      'Combine infrastructure telemetry, anomaly detection, and contextual AI troubleshooting.',
    accent: '#10b981',
    washTint: 'rgba(16, 185, 129, 0.09)',
    tech: ['AI Copilot', 'Scikit-learn Isolation Forest', 'Threshold Engine'],
    capabilities: [
      'AI troubleshooting',
      'Isolation Forest anomaly detection',
      'Threshold-based alerts',
      'Incident context',
      'Suggested remediation',
    ],
    renderVisual: () => (
      <div className="cap-visual-stage">
        <div className="cap-ai-diagram">
          <div className="cap-ai-inputs">
            <span>Telemetry Streams</span>
            <span>Anomaly Window</span>
            <span>Alert Rules</span>
          </div>
          <div className="cap-ai-hub">
            <Sparkles size={18} />
            <strong>OpsPilot Intelligence</strong>
            <small>Isolation Forest + Context Synthesis</small>
          </div>
          <div className="cap-ai-output">
            <Activity size={14} />
            <div>
              <strong>Contextual Recommendation</strong>
              <small>Root cause correlated with incident history &amp; remediation playbook</small>
            </div>
          </div>
        </div>
      </div>
    ),
  },
];

export const CapabilitiesCarousel: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [isInteracting, setIsInteracting] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const total = CAPABILITY_CARDS.length;

  useEffect(() => {
    if (!isAutoPlaying || isInteracting) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setActiveIndex((prev) => (prev + 1) % total);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [isAutoPlaying, isInteracting, total]);

  const goTo = (nextIdx: number, dir: 1 | -1) => {
    setDirection(dir);
    setActiveIndex((nextIdx + total) % total);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goTo(activeIndex + 1, 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goTo(activeIndex - 1, -1);
    }
  };

  const activeCard = CAPABILITY_CARDS[activeIndex];

  return (
    <section id="capabilities" className="opsp-section opsp-alt-surface">
      <div className="opsp-container">
        <div className="opsp-section-header centered">
          <span className="opsp-eyebrow">INFRASTRUCTURE CAPABILITIES</span>
          <h2>Every Environment. One Unified View.</h2>
          <p className="opsp-lead-muted">
            Switch environments or let the showcase cycle cleanly through each compute &amp;
            intelligence layer.
          </p>
        </div>

        {/* Grafana-inspired Top Environment Tab Bar */}
        <div className="cap-tabs-row" role="tablist" aria-label="Infrastructure capabilities">
          {CAPABILITY_CARDS.map((card, idx) => (
            <button
              key={card.id}
              type="button"
              role="tab"
              aria-selected={activeIndex === idx}
              className={`cap-tab-btn ${activeIndex === idx ? 'active' : ''}`}
              onClick={() => goTo(idx, idx >= activeIndex ? 1 : -1)}
            >
              {card.tabLabel}
              {activeIndex === idx && (
                <span className="cap-tab-underline" style={{ backgroundColor: card.accent }} />
              )}
            </button>
          ))}
        </div>

        {/* Single Enlarged Feature Card Presentation (Only 1 card mounted & visible at any moment) */}
        <div
          className="single-carousel-viewport"
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label="OpsPilot Infrastructure Capabilities"
          onKeyDown={handleKeyDown}
          onMouseEnter={() => setIsInteracting(true)}
          onMouseLeave={() => setIsInteracting(false)}
          onFocus={() => setIsInteracting(true)}
          onBlur={() => setIsInteracting(false)}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.article
              key={activeCard.id}
              className="single-feature-card"
              style={{
                backgroundImage: `radial-gradient(circle at 85% 18%, ${activeCard.washTint}, transparent 58%)`,
              }}
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: direction * 36, scale: 0.975 }
              }
              animate={
                prefersReducedMotion ? { opacity: 1 } : { opacity: 1, x: 0, scale: 1.0 }
              }
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: -direction * 36, scale: 0.975 }
              }
              transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="single-card-grid">
                <div className="single-card-copy">
                  <span className="opsp-eyebrow" style={{ color: activeCard.accent }}>
                    {activeCard.eyebrow}
                  </span>
                  <h3>{activeCard.title}</h3>
                  <p>{activeCard.description}</p>

                  <div className="cap-meta-group">
                    <small>TECHNOLOGY</small>
                    <div className="cap-pill-list">
                      {activeCard.tech.map((t) => (
                        <span key={t} className="spec-pill">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="cap-meta-group">
                    <small>CAPABILITIES</small>
                    <ul className="cap-check-grid">
                      {activeCard.capabilities.map((c) => (
                        <li key={c}>
                          <span
                            className="cap-bullet"
                            style={{ backgroundColor: activeCard.accent }}
                          />
                          {c}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="single-card-visual">{activeCard.renderVisual()}</div>
              </div>
            </motion.article>
          </AnimatePresence>

          {/* Navigation Controls & Pagination Indicators */}
          <div className="single-carousel-controls">
            <button
              type="button"
              className="apple-circle-btn"
              onClick={() => goTo(activeIndex - 1, -1)}
              aria-label="Previous capability"
              title="Previous capability"
            >
              <ChevronLeft size={16} />
            </button>

            <div className="single-carousel-dots" aria-label="Capability pagination">
              {CAPABILITY_CARDS.map((card, idx) => (
                <button
                  key={card.id}
                  type="button"
                  aria-label={card.eyebrow}
                  className={`carousel-dot ${activeIndex === idx ? 'active' : ''}`}
                  onClick={() => goTo(idx, idx >= activeIndex ? 1 : -1)}
                />
              ))}
            </div>

            <button
              type="button"
              className="apple-circle-btn"
              onClick={() => goTo(activeIndex + 1, 1)}
              aria-label="Next capability"
              title="Next capability"
            >
              <ChevronRight size={16} />
            </button>

            <button
              type="button"
              className="apple-circle-btn"
              onClick={() => setIsAutoPlaying((v) => !v)}
              aria-label={isAutoPlaying ? 'Pause auto-advance' : 'Resume auto-advance'}
              title={isAutoPlaying ? 'Pause auto-advance' : 'Resume auto-advance'}
            >
              {isAutoPlaying ? <Pause size={14} /> : <Play size={14} />}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
