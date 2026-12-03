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
  icon: React.FC<{ size?: number }>;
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
    accent: '#22c55e',
    washTint: 'rgba(34, 197, 94, 0.09)',
    tech: ['Linux', 'Node Exporter', 'Prometheus'],
    capabilities: ['Host monitoring', 'Resource utilization', 'Network monitoring', 'Alerting'],
    icon: Server,
    visualNote: 'Physical Nodes → Node Exporter :9100 → Prometheus',
  },
  {
    id: 'proxmox',
    tabLabel: 'Proxmox VE',
    eyebrow: 'PROXMOX VIRTUALIZATION',
    title: 'Every Virtual Machine. Accounted For.',
    description:
      'Discover hypervisors and guest VMs, track allocation state, and map host-to-VM relationships in one place.',
    accent: '#a78bfa',
    washTint: 'rgba(167, 139, 250, 0.1)',
    tech: ['Proxmox VE API', 'Django Integration'],
    capabilities: ['VM discovery', 'VM status', 'Resource monitoring', 'Host-to-VM mapping'],
    icon: Cpu,
    visualNote: 'Proxmox VE Host → Guest VMs → Control Plane',
  },
  {
    id: 'docker',
    tabLabel: 'Docker',
    eyebrow: 'DOCKER INFRASTRUCTURE',
    title: 'Containers Without Blind Spots.',
    description:
      'Track container health, workload resource consumption, and isolated microservice performance cleanly.',
    accent: '#38bdf8',
    washTint: 'rgba(56, 189, 248, 0.1)',
    tech: ['Docker', 'cAdvisor', 'Prometheus'],
    capabilities: ['Container monitoring', 'CPU & memory tracking', 'Container health', 'Workload visibility'],
    icon: Layers,
    visualNote: 'Containers → cAdvisor :8080 → Prometheus',
  },
  {
    id: 'aws',
    tabLabel: 'AWS EC2',
    eyebrow: 'AWS EC2 CLOUD',
    title: 'Cloud Infrastructure, Connected.',
    description:
      'Discover AWS compute instances, inspect state and metadata, and manage cloud targets alongside on-prem.',
    accent: '#f59e0b',
    washTint: 'rgba(245, 158, 11, 0.1)',
    tech: ['AWS', 'EC2', 'Boto3'],
    capabilities: ['Instance discovery', 'State monitoring', 'Instance metadata', 'Hybrid cloud view'],
    icon: Cloud,
    visualNote: 'AWS Region / AZ → Boto3 SDK → OpsPilot Inventory',
  },
  {
    id: 'ai',
    tabLabel: 'AI Intelligence',
    eyebrow: 'AI INFRASTRUCTURE INTELLIGENCE',
    title: "Don't Just Monitor. Understand.",
    description:
      'Unite telemetry streams, Scikit-learn Isolation Forest anomaly detection, and contextual AI troubleshooting.',
    accent: '#10b981',
    washTint: 'rgba(16, 185, 129, 0.1)',
    tech: ['AI Copilot', 'Isolation Forest', 'Threshold Rules'],
    capabilities: ['AI troubleshooting', 'Anomaly detection', 'Threshold alerts', 'Guided remediation'],
    icon: Sparkles,
    visualNote: 'Metrics + Alerts → Isolation Forest & AI Context',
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
  const CardIcon = activeCard.icon;

  return (
    <section id="capabilities" className="opsp-section opsp-alt-surface">
      <div className="opsp-container">
        <div className="opsp-section-header centered">
          <span className="opsp-eyebrow">CAPABILITIES</span>
          <h2>Every Environment. One Unified View.</h2>
        </div>

        {/* Clean Horizontal Tabs (Grafana Customer/Product Switcher Style) */}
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

        {/* Single Enlarged Feature Card (Only ONE card visible at any time) */}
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
              className="single-feature-card clean-single-card"
              style={{
                backgroundImage: `radial-gradient(circle at 88% 16%, ${activeCard.washTint}, transparent 55%)`,
              }}
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: direction * 28, scale: 0.98 }
              }
              animate={
                prefersReducedMotion ? { opacity: 1 } : { opacity: 1, x: 0, scale: 1.0 }
              }
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: -direction * 28, scale: 0.98 }
              }
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="clean-card-layout">
                <div className="clean-card-main">
                  <span className="opsp-eyebrow" style={{ color: activeCard.accent }}>
                    {activeCard.eyebrow}
                  </span>
                  <h3>{activeCard.title}</h3>
                  <p>{activeCard.description}</p>

                  <div className="clean-card-pills">
                    {activeCard.tech.map((t) => (
                      <span key={t} className="spec-pill">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="clean-card-aside">
                  <div className="clean-card-icon-badge" style={{ borderColor: activeCard.accent }}>
                    <CardIcon size={24} />
                  </div>
                  <div className="clean-card-route">
                    <Activity size={13} style={{ color: activeCard.accent }} />
                    <span>{activeCard.visualNote}</span>
                  </div>
                  <div className="clean-card-cap-list">
                    {activeCard.capabilities.map((c) => (
                      <span key={c}>{c}</span>
                    ))}
                  </div>
                </div>
              </div>
            </motion.article>
          </AnimatePresence>

          <div className="single-carousel-controls">
            <button
              type="button"
              className="apple-circle-btn"
              onClick={() => goTo(activeIndex - 1, -1)}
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
                  onClick={() => goTo(idx, idx >= activeIndex ? 1 : -1)}
                />
              ))}
            </div>

            <button
              type="button"
              className="apple-circle-btn"
              onClick={() => goTo(activeIndex + 1, 1)}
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
