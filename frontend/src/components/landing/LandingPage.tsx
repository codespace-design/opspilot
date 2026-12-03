import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  Cloud,
  Cpu,
  ExternalLink,
  Layers,
  Menu,
  Moon,
  Server,
  ShieldCheck,
  Sun,
  Terminal,
  X,
} from 'lucide-react';
import { User } from '../../types';
import { HeroConstellation3D } from './HeroConstellation3D';
import { CapabilitiesCarousel } from './CapabilitiesCarousel';
import { IntelligenceAutomationSections } from './IntelligenceAutomationSections';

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

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview' },
  { id: 'workflow', label: 'Workflow' },
  { id: 'capabilities', label: 'Capabilities' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'intelligence', label: 'AI Intelligence' },
];

const PROBLEM_POINTS = [
  'Infrastructure distributed across multiple environments',
  'Monitoring tools operating independently',
  'Limited visibility across virtual machines and containers',
  'Manual troubleshooting',
  'Repetitive infrastructure operations',
  'Difficulty correlating infrastructure metrics',
];

const WORKFLOW_STAGES = [
  {
    num: '01',
    title: 'Connect',
    description:
      'Connect Linux servers, Proxmox environments, Docker infrastructure, and AWS EC2.',
    tech: ['Linux', 'Proxmox VE API', 'Docker', 'AWS EC2'],
    accent: '#22c55e',
    visualTag: 'Unified Hybrid Inventory',
  },
  {
    num: '02',
    title: 'Observe',
    description:
      'Collect telemetry using Prometheus, Node Exporter, cAdvisor, and infrastructure APIs.',
    tech: ['Prometheus', 'Node Exporter', 'cAdvisor', 'Infrastructure APIs'],
    accent: '#38bdf8',
    visualTag: '15s Metrics + 30s Snapshots',
  },
  {
    num: '03',
    title: 'Understand',
    description:
      'Use AI troubleshooting, anomaly detection, and configurable threshold rules to identify issues.',
    tech: ['AI Copilot', 'Isolation Forest', 'Threshold Rules'],
    accent: '#a78bfa',
    visualTag: 'Signal Correlation',
  },
  {
    num: '04',
    title: 'Act',
    description:
      'Review recommendations, approve operations, and execute Ansible automation playbooks.',
    tech: ['Operator Approval', 'RBAC Gate', 'Ansible Runner'],
    accent: '#f59e0b',
    visualTag: 'Human-in-the-Loop Execution',
  },
  {
    num: '05',
    title: 'Improve',
    description:
      'Monitor execution results, track incidents, and maintain infrastructure visibility.',
    tech: ['Incident Lifecycle', 'Audit Trail', 'PostgreSQL 16'],
    accent: '#10b981',
    visualTag: 'Continuous Visibility',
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
  const [scrolled, setScrolled] = useState(false);
  const [activeNav, setActiveNav] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unifiedMode, setUnifiedMode] = useState(true);

  const prefersReducedMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const heroParallaxY = useTransform(scrollY, [0, 600], [0, prefersReducedMotion ? 0 : 28]);

  // Navbar scroll appearance + active section highlighting
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const sectionIds = ['overview', 'workflow', 'capabilities', 'intelligence', 'architecture'];
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveNav(entry.target.id);
          }
        });
      },
      { rootMargin: '-35% 0px -50% 0px', threshold: 0.01 }
    );

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
  };

  return (
    <div className="opsp-landing" data-theme={theme}>
      {/* Floating Sticky Navigation Bar (No API Status anywhere) */}
      <header className={`opsp-navbar ${scrolled ? 'scrolled' : ''}`}>
        <div className="opsp-container opsp-navbar-inner">
          <button
            type="button"
            className="apple-brand-lockup"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <Activity size={19} />
            <span>OpsPilot</span>
          </button>

          <nav className="opsp-nav-center" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`opsp-nav-link ${activeNav === item.id ? 'active' : ''}`}
                onClick={() => scrollToSection(item.id)}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="opsp-nav-right">
            <button
              type="button"
              className="apple-ghost-btn"
              onClick={onToggleTheme}
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
              <span className="hide-sm">{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>

            {currentUser ? (
              <>
                <button type="button" className="apple-pill-cta" onClick={onEnterConsole}>
                  Console ({currentUser.username})
                </button>
                <button type="button" className="apple-ghost-btn hide-sm" onClick={onSignOut}>
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="apple-ghost-btn hide-sm"
                  onClick={onNavigateLogin}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  className="apple-pill-cta"
                  onClick={() => onNavigateRegister()}
                >
                  Get Started
                </button>
              </>
            )}

            <button
              type="button"
              className="apple-ghost-btn show-mobile-only"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X size={16} /> : <Menu size={16} />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Drawer */}
        {mobileMenuOpen && (
          <div className="opsp-mobile-drawer">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`opsp-mobile-link ${activeNav === item.id ? 'active' : ''}`}
                onClick={() => scrollToSection(item.id)}
              >
                {item.label}
              </button>
            ))}
            {!currentUser && (
              <button type="button" className="opsp-mobile-link" onClick={onNavigateLogin}>
                Sign In
              </button>
            )}
          </div>
        )}
      </header>

      <main>
        {/* 01. Hero Section — Product Introduction */}
        <section id="overview" className="opsp-hero">
          <div className="opsp-container opsp-hero-grid">
            <motion.div
              className="opsp-hero-copy"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="opsp-eyebrow">HYBRID INFRASTRUCTURE CONTROL PLANE</span>
              <h1 className="opsp-hero-title">
                Your Entire Infrastructure. <span>One Intelligent Control Plane.</span>
              </h1>
              <p className="opsp-hero-desc">
                Monitor, understand, and manage your hybrid infrastructure through one unified
                platform. OpsPilot brings Linux servers, Proxmox virtual machines, Docker
                containers, and AWS EC2 into a single intelligent workspace.
              </p>

              <div className="opsp-hero-actions">
                <button
                  type="button"
                  className="apple-pill-cta apple-pill-lg"
                  onClick={() => scrollToSection('workflow')}
                >
                  Explore OpsPilot <ArrowRight size={15} />
                </button>
                <button
                  type="button"
                  className="apple-pill-secondary apple-pill-lg"
                  onClick={() => (currentUser ? onEnterConsole() : onNavigateRegister())}
                >
                  {currentUser ? 'Open Control Plane' : 'Try for Free'}
                </button>
              </div>
            </motion.div>

            <motion.div className="opsp-hero-visual" style={{ y: heroParallaxY }}>
              <HeroConstellation3D theme={theme} />
            </motion.div>
          </div>
        </section>

        {/* 02. The Problem — Hybrid Infrastructure Complexity */}
        <section id="problem" className="opsp-section opsp-alt-surface">
          <div className="opsp-container">
            <motion.div
              className="opsp-section-header centered"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.45 }}
            >
              <span className="opsp-eyebrow">THE CHALLENGE</span>
              <h2>Too Many Systems. Too Many Interfaces. One Growing Challenge.</h2>
            </motion.div>

            <div className="problem-split-grid">
              <ul className="problem-list">
                {PROBLEM_POINTS.map((point) => (
                  <li key={point}>
                    <span className="problem-dot" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="problem-interactive-box">
                <div className="problem-box-head">
                  <strong>{unifiedMode ? 'Unified with OpsPilot' : 'Disconnected Stack'}</strong>
                  <button
                    type="button"
                    className="apple-pill-secondary"
                    onClick={() => setUnifiedMode((v) => !v)}
                  >
                    {unifiedMode ? 'View Fragmented State' : 'Bring everything together'}
                  </button>
                </div>

                <div className={`problem-diagram ${unifiedMode ? 'unified' : 'fragmented'}`}>
                  <div className="prob-targets-row">
                    {[
                      { icon: Server, label: 'Linux' },
                      { icon: Cpu, label: 'Proxmox' },
                      { icon: Layers, label: 'Docker' },
                      { icon: Cloud, label: 'AWS EC2' },
                    ].map((node) => {
                      const Icon = node.icon;
                      return (
                        <div key={node.label} className="prob-env-node">
                          <Icon size={15} />
                          <span>{node.label}</span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="prob-convergence-lines" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                    <span />
                  </div>

                  <div className="prob-hub-node">
                    <Activity size={17} />
                    <div>
                      <strong>
                        {unifiedMode ? 'OpsPilot Control Plane' : 'Separate Terminals & Silos'}
                      </strong>
                      <small>
                        {unifiedMode
                          ? 'Inventory, telemetry, intelligence & approval-gated automation in one workspace.'
                          : 'Context switching between SSH sessions, hypervisor UIs & disjoint alert dashboards.'}
                      </small>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 03. How OpsPilot Works — Interactive Scroll-Driven Workflow */}
        <section id="workflow" className="opsp-section">
          <div className="opsp-container">
            <motion.div
              className="opsp-section-header centered"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.45 }}
            >
              <span className="opsp-eyebrow">HOW OPSPILOT WORKS</span>
              <h2>From Infrastructure to Intelligence to Action.</h2>
              <p className="opsp-lead-muted">
                Five clear operational stages carry raw infrastructure state safely to verified
                execution.
              </p>
            </motion.div>

            <div className="workflow-timeline">
              {WORKFLOW_STAGES.map((stage, idx) => (
                <React.Fragment key={stage.num}>
                  <motion.div
                    className="workflow-stage-card"
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 22 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.42, delay: idx * 0.05 }}
                  >
                    <div className="wf-stage-left">
                      <span className="wf-stage-num" style={{ color: stage.accent }}>
                        {stage.num} — {stage.title.toUpperCase()}
                      </span>
                      <h3>{stage.title}</h3>
                      <p>{stage.description}</p>
                      <div className="cap-pill-list">
                        {stage.tech.map((t) => (
                          <span key={t} className="spec-pill">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="wf-stage-visual">
                      <div
                        className="wf-visual-badge"
                        style={{ borderColor: stage.accent, color: stage.accent }}
                      >
                        <CheckCircle2 size={14} />
                        <span>{stage.visualTag}</span>
                      </div>
                      <div className="wf-visual-bars" aria-hidden="true">
                        <span style={{ backgroundColor: stage.accent, opacity: 0.9 }} />
                        <span style={{ backgroundColor: stage.accent, opacity: 0.55 }} />
                        <span style={{ backgroundColor: stage.accent, opacity: 0.3 }} />
                      </div>
                    </div>
                  </motion.div>

                  {idx < WORKFLOW_STAGES.length - 1 && (
                    <div className="wf-stage-connector" aria-hidden="true">
                      <span className="wf-connector-dot" style={{ backgroundColor: stage.accent }} />
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </section>

        {/* 04. Infrastructure Capabilities — Single-Card Enlarged Carousel */}
        <CapabilitiesCarousel />

        {/* 05. Intelligence Layer, 06. Technical Architecture, 07. Controlled Automation */}
        <IntelligenceAutomationSections />

        {/* 08. Final Section — Get Started */}
        <section id="get-started" className="opsp-section opsp-alt-surface">
          <div className="opsp-container">
            <motion.div
              className="closing-stage-card"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.45 }}
            >
              <div className="closing-converge-visual" aria-hidden="true">
                <div className="closing-ring">
                  <Server size={15} />
                </div>
                <div className="closing-ring">
                  <Cpu size={15} />
                </div>
                <div className="closing-hub">
                  <Activity size={20} />
                </div>
                <div className="closing-ring">
                  <Layers size={15} />
                </div>
                <div className="closing-ring">
                  <Cloud size={15} />
                </div>
              </div>

              <span className="opsp-eyebrow">GET STARTED</span>
              <h2>Take Control of Your Infrastructure.</h2>
              <p className="opsp-lead-muted">
                One platform. Complete visibility. Intelligent operations.
              </p>

              <div className="closing-cta-row">
                <button
                  type="button"
                  className="apple-pill-cta apple-pill-lg"
                  onClick={() => (currentUser ? onEnterConsole() : onNavigateRegister())}
                >
                  {currentUser ? 'Open OpsPilot Console' : 'Try OpsPilot for Free'}{' '}
                  <ArrowRight size={15} />
                </button>
                <button
                  type="button"
                  className="apple-pill-secondary apple-pill-lg"
                  onClick={() => (currentUser ? onEnterConsole() : onNavigateLogin())}
                >
                  Explore the Platform
                </button>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      {/* Clean Minimal Footer with Working Links Only */}
      <footer className="apple-footer">
        <div className="opsp-container apple-footer-inner">
          <div className="footer-brand-col">
            <span className="footer-logo">
              <Activity size={16} /> OpsPilot
            </span>
            <small>
              <ShieldCheck size={13} /> © {new Date().getFullYear()} OpsPilot. Hybrid Infrastructure
              Control Plane.
            </small>
          </div>

          <div className="footer-links-row">
            <button type="button" onClick={() => scrollToSection('overview')}>
              Product
            </button>
            <button type="button" onClick={() => scrollToSection('architecture')}>
              <BookOpen size={13} /> Documentation
            </button>
            <a
              href="https://github.com/codespace-design/opspilot"
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink size={13} /> GitHub
            </a>
            <button type="button" onClick={() => scrollToSection('get-started')}>
              <Bot size={13} /> Contact
            </button>
            <button type="button" onClick={() => scrollToSection('automation')}>
              <Terminal size={13} /> Automation
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
