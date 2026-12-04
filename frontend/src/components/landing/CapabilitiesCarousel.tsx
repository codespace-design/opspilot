import React, { useEffect, useState } from 'react';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react';
import {
  AwsLogo,
  DockerLogo,
  LinuxLogo,
  ProxmoxLogo,
} from './TechBrandLogos';

interface CapabilityCardSpec {
  id: string;
  tabLabel: string;
  eyebrow: string;
  title: string;
  description: string;
  accent: string;
  tech: string[];
  capabilities: string[];
  renderLogo: (size?: number) => React.ReactNode;
  visualNote: string;
}

const CAPABILITY_CARDS: CapabilityCardSpec[] = [
  {
    id: 'linux',
    tabLabel: 'Linux',
    eyebrow: 'LINUX INFRASTRUCTURE',
    title: 'Your Physical Infrastructure, Under Control.',
    description:
      'Gain centralized visibility into Linux servers with real-time CPU, memory, disk, and network telemetry.',
    accent: '#0178e0',
    tech: ['Linux', 'Node Exporter', 'Prometheus'],
    capabilities: ['Host monitoring', 'Resource utilization', 'Network monitoring', 'Alerting'],
    renderLogo: (size = 28) => <LinuxLogo size={size} />,
    visualNote: 'Physical Nodes → Node Exporter :9100 → Prometheus',
  },
  {
    id: 'proxmox',
    tabLabel: 'Proxmox VE',
    eyebrow: 'PROXMOX VIRTUALIZATION',
    title: 'Every Virtual Machine. Accounted For.',
    description:
      'Discover hypervisors and guest VMs, track allocation state, and map host-to-VM relationships in one place.',
    accent: '#e57000',
    tech: ['Proxmox VE API', 'Django Integration'],
    capabilities: ['VM discovery', 'VM status', 'Resource monitoring', 'Host-to-VM mapping'],
    renderLogo: (size = 28) => <ProxmoxLogo size={size} />,
    visualNote: 'Proxmox VE Host → Guest VMs → Control Plane',
  },
  {
    id: 'docker',
    tabLabel: 'Docker',
    eyebrow: 'DOCKER INFRASTRUCTURE',
    title: 'Containers Without Blind Spots.',
    description:
      'Track container health, workload resource consumption, and isolated microservice performance cleanly.',
    accent: '#1d63ed',
    tech: ['Docker', 'cAdvisor', 'Prometheus'],
    capabilities: ['Container monitoring', 'CPU & memory tracking', 'Container health', 'Workload visibility'],
    renderLogo: (size = 28) => <DockerLogo size={size} />,
    visualNote: 'Containers → cAdvisor :8080 → Prometheus',
  },
  {
    id: 'aws',
    tabLabel: 'AWS EC2',
    eyebrow: 'AWS EC2 CLOUD',
    title: 'Cloud Infrastructure, Connected.',
    description:
      'Discover AWS compute instances, inspect state and metadata, and manage cloud targets alongside on-prem.',
    accent: '#ff9900',
    tech: ['AWS', 'EC2', 'Boto3'],
    capabilities: ['Instance discovery', 'State monitoring', 'Instance metadata', 'Hybrid cloud view'],
    renderLogo: (size = 28) => <AwsLogo size={size} />,
    visualNote: 'AWS Region / AZ → Boto3 SDK → OpsPilot Inventory',
  },
  {
    id: 'ai',
    tabLabel: 'AI Intelligence',
    eyebrow: 'AI INFRASTRUCTURE INTELLIGENCE',
    title: "Don't Just Monitor. Understand.",
    description:
      'Unite telemetry streams, Scikit-learn Isolation Forest anomaly detection, and contextual AI troubleshooting.',
    accent: '#0178e0',
    tech: ['Raven AI', 'Isolation Forest', 'Threshold Rules'],
    capabilities: ['AI troubleshooting', 'Anomaly detection', 'Threshold alerts', 'Guided remediation'],
    renderLogo: (size = 28) => <Sparkles size={size - 4} />,
    visualNote: 'Metrics + Alerts → Isolation Forest & Raven AI',
  },
];

export const CapabilitiesCarousel: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState(1);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [isInteracting, setIsInteracting] = useState(false);

  const total = CAPABILITY_CARDS.length;

  useEffect(() => {
    if (!isAutoPlaying || isInteracting) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [isAutoPlaying, isInteracting, total]);

  const goTo = (nextIdx: number) => {
    setActiveIndex((nextIdx + total) % total);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goTo(activeIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goTo(activeIndex - 1);
    }
  };

  const prevIdx = (activeIndex - 1 + total) % total;
  const nextIdx = (activeIndex + 1) % total;

  const getSlotClass = (idx: number): 'is-center' | 'is-left' | 'is-right' | 'is-hidden' => {
    if (idx === activeIndex) return 'is-center';
    if (idx === prevIdx) return 'is-left';
    if (idx === nextIdx) return 'is-right';
    return 'is-hidden';
  };

  return (
    <section id="capabilities" className="opsp-section">
      <div className="opsp-container">
        <div className="opsp-section-header centered">
          <span className="opsp-eyebrow">CAPABILITIES</span>
          <h2>Every Environment. One Unified View.</h2>
        </div>

        {/* Clean Horizontal Tabs */}
        <div className="cap-tabs-row" role="tablist" aria-label="Infrastructure capabilities">
          {CAPABILITY_CARDS.map((card, idx) => (
            <button
              key={card.id}
              type="button"
              role="tab"
              aria-selected={activeIndex === idx}
              className={`cap-tab-btn ${activeIndex === idx ? 'active' : ''}`}
              onClick={() => goTo(idx)}
            >
              {card.tabLabel}
              {activeIndex === idx && (
                <span className="cap-tab-underline" style={{ backgroundColor: '#0178e0' }} />
              )}
            </button>
          ))}
        </div>

        {/* Stacked Coverflow Deck: Highlighted Center Card + Half-Blurred Shorter Left/Right Stack */}
        <div
          className="cap-coverflow-viewport"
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
          <div className="cap-coverflow-stage">
            {CAPABILITY_CARDS.map((card, idx) => {
              const slot = getSlotClass(idx);
              if (slot === 'is-hidden') return null;

              const isSide = slot === 'is-left' || slot === 'is-right';

              return (
                <article
                  key={card.id}
                  className={`cap-stack-card ${slot}`}
                  onClick={isSide ? () => goTo(idx) : undefined}
                  aria-hidden={isSide}
                >
                  <div className="clean-card-layout">
                    <div className="clean-card-main">
                      <span className="opsp-eyebrow" style={{ color: card.accent }}>
                        {card.eyebrow}
                      </span>
                      <h3>{card.title}</h3>
                      <p>{card.description}</p>

                      <div className="clean-card-pills">
                        {card.tech.map((t) => (
                          <span key={t} className="spec-pill">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="clean-card-aside">
                      <div className="clean-card-icon-badge">{card.renderLogo(28)}</div>
                      <div className="clean-card-route">
                        <Activity size={13} style={{ color: '#0178e0' }} />
                        <span>{card.visualNote}</span>
                      </div>
                      <div className="clean-card-cap-list">
                        {card.capabilities.map((c) => (
                          <span key={c}>{c}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="single-carousel-controls">
            <button
              type="button"
              className="apple-circle-btn"
              onClick={() => goTo(activeIndex - 1)}
              aria-label="Previous capability"
            >
              <ChevronLeft size={16} />
            </button>

            <div className="single-carousel-dots">
              {CAPABILITY_CARDS.map((card, idx) => (
                <button
                  key={card.id}
                  type="button"
                  aria-label={card.tabLabel}
                  className={`carousel-dot ${activeIndex === idx ? 'active' : ''}`}
                  onClick={() => goTo(idx)}
                />
              ))}
            </div>

            <button
              type="button"
              className="apple-circle-btn"
              onClick={() => goTo(activeIndex + 1)}
              aria-label="Next capability"
            >
              <ChevronRight size={16} />
            </button>

            <button
              type="button"
              className="apple-circle-btn"
              onClick={() => setIsAutoPlaying((v) => !v)}
              aria-label={isAutoPlaying ? 'Pause' : 'Play'}
            >
              {isAutoPlaying ? <Pause size={14} /> : <Play size={14} />}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
