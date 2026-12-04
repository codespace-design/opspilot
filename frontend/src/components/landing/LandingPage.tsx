import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Menu,
  Moon,
  Send,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { User } from '../../types';
import { CapabilitiesCarousel } from './CapabilitiesCarousel';
import { IntelligenceAutomationSections } from './IntelligenceAutomationSections';
import { GrotAskAiPanel } from './GrotAskAiPanel';
import { OpsPilotLogo } from '../common/OpsPilotLogo';
import {
  AnsibleLogo,
  AwsLogo,
  DockerLogo,
  LinuxLogo,
  NodeExporterLogo,
  PostgresLogo,
  PrometheusLogo,
  ProxmoxLogo,
} from './TechBrandLogos';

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
  { id: 'problem', label: 'Workflow' },
  { id: 'capabilities', label: 'Capabilities' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'intelligence', label: 'AI Intelligence' },
];

const OUTER_ORBIT_TOOLS = [
  { label: 'Linux', angle: 0, Logo: LinuxLogo },
  { label: 'Docker', angle: 72, Logo: DockerLogo },
  { label: 'Prometheus', angle: 144, Logo: PrometheusLogo },
  { label: 'AWS EC2', angle: 216, Logo: AwsLogo },
  { label: 'Ansible', angle: 288, Logo: AnsibleLogo },
];

const INNER_ORBIT_TOOLS = [
  { label: 'Proxmox VE', angle: 30, Logo: ProxmoxLogo },
  { label: 'PostgreSQL', angle: 150, Logo: PostgresLogo },
  { label: 'Node Exporter', angle: 270, Logo: NodeExporterLogo },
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
  const [heroAiInput, setHeroAiInput] = useState('');
  const [footerAiInput, setFooterAiInput] = useState('');
  const [chatSession, setChatSession] = useState<{ text: string; seq: number } | null>(null);

  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (chatSession) return;
    const sectionIds = ['overview', 'problem', 'intelligence', 'capabilities', 'architecture'];
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveNav(entry.target.id);
        });
      },
      { rootMargin: '-35% 0px -50% 0px', threshold: 0.01 }
    );

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [chatSession]);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    if (chatSession) {
      setChatSession(null);
      window.setTimeout(() => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      }, 60);
      return;
    }
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  };

  const launchAiChat = (question: string) => {
    const clean = question.trim() || 'What is OpsPilot?';
    setChatSession({ text: clean, seq: Date.now() });
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleHeroAskAi = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroAiInput.trim() || 'What is OpsPilot?';
    setHeroAiInput('');
    launchAiChat(q);
  };

  const handleFooterAskAi = (e: React.FormEvent) => {
    e.preventDefault();
    const q = footerAiInput.trim() || 'What is OpsPilot?';
    setFooterAiInput('');
    launchAiChat(q);
  };

  return (
    <div className="opsp-landing" data-theme={theme}>
      {/* Sticky Navbar kept visible cleanly above both Landing & Raven AI View */}
      <header className={`opsp-navbar ${scrolled || chatSession ? 'scrolled' : ''}`}>
        <div className="opsp-container opsp-navbar-inner">
          <button
            type="button"
            className="apple-brand-lockup"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="OpsPilot Home"
          >
            <OpsPilotLogo size={36} showText />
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
                  Sign in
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
                Sign in
              </button>
            )}
          </div>
        )}
      </header>

      <main>
        {chatSession ? (
          <GrotAskAiPanel
            queryText={chatSession.text}
            querySeq={chatSession.seq}
            theme={theme}
            onToggleTheme={onToggleTheme}
            onClose={() => setChatSession(null)}
            onAskNew={launchAiChat}
            onNavigateSection={scrollToSection}
          />
        ) : (
          <>
        {/* 01. Grafana-Style Hero (Panoramic Pastel Wash, Dual CTAs, Ask AI) */}
        <section id="overview" className="gf-hero-band">
          <div className="opsp-container gf-hero-inner">
            <motion.div
              className="gf-hero-stack"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="gf-hero-brand-lockup">
                <OpsPilotLogo size={64} />
                <span className="gf-hero-brand-divider" aria-hidden="true" />
                <span className="gf-hero-brand-text">OpsPilot</span>
              </div>

              <h1 className="gf-hero-h1">
                Your Entire Infrastructure. One Intelligent Control Plane.
              </h1>
              <p className="gf-hero-sub">
                Full-stack hybrid control across Linux servers, Proxmox VMs, Docker containers,
                and AWS EC2
              </p>

              <div className="gf-hero-cta-row">
                <button
                  type="button"
                  className="gf-btn-primary"
                  onClick={() => (currentUser ? onEnterConsole() : onNavigateRegister())}
                >
                  {currentUser ? 'Open Control Plane' : 'Try for Free'}
                </button>
                <button
                  type="button"
                  className="gf-btn-secondary"
                  onClick={() => scrollToSection('intelligence')}
                >
                  Explore OpsPilot
                </button>
              </div>

              <form className="gf-ask-ai-pill" onSubmit={handleHeroAskAi}>
                <span className="gf-ask-label">
                  <Sparkles size={14} /> Ask AI
                </span>
                <input
                  type="text"
                  value={heroAiInput}
                  onChange={(e) => setHeroAiInput(e.target.value)}
                  placeholder="Ask OpsPilot AI (what is opspilot, proxmox vms, ansible approval)..."
                  aria-label="Ask OpsPilot AI"
                />
                <button type="submit" className="gf-ask-submit" aria-label="Submit question">
                  <ArrowRight size={14} />
                </button>
              </form>

              <p className="gf-stack-label">Built on open infrastructure standards</p>
              <div className="gf-stack-logos">
                <span><LinuxLogo size={16} /> Linux</span>
                <span><ProxmoxLogo size={16} /> Proxmox VE</span>
                <span><DockerLogo size={16} /> Docker</span>
                <span><AwsLogo size={16} /> AWS EC2</span>
                <span><PrometheusLogo size={16} /> Prometheus</span>
                <span><AnsibleLogo size={16} /> Ansible</span>
              </div>
            </motion.div>
          </div>
        </section>

        {/* 02. Zig-Zag Feature Showcase + Dark Telemetry Banner + Architecture */}
        <IntelligenceAutomationSections
          onNavigateSection={scrollToSection}
          onOpenAiChat={launchAiChat}
          onOpenPlatform={() => (currentUser ? onEnterConsole() : onNavigateRegister())}
          isAuthenticated={Boolean(currentUser)}
        />

        {/* 03. Single-Card Enlarged Capability Switcher */}
        <CapabilitiesCarousel />

        {/* 04. Seamless Revolving Concentric Orbit ("Connect, don't fragment") */}
        <section id="problem" className="opsp-section">
          <div className="opsp-container">
            <div className="wide-orbital-canvas seamless-orbit">
              <div className="wide-orbital-ring r-inner-guide" />

              {/* Inner Counter-Rotating Ring (3 Tools) */}
              <div className="orbit-rotator orbit-mid">
                {INNER_ORBIT_TOOLS.map(({ label, angle, Logo }) => (
                  <div
                    key={label}
                    className="orbit-slot"
                    style={{ transform: `rotate(${angle}deg) translateY(-235px)` }}
                  >
                    <div
                      className="orbit-upright orbit-counter-ccw"
                      style={{ ['--slot-angle' as string]: `${-angle}deg` }}
                    >
                      <div className="orbital-medallion">
                        <Logo size={18} />
                        <span>{label}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Outer Rotating Ring (5 Tools) */}
              <div className="orbit-rotator orbit-outer">
                {OUTER_ORBIT_TOOLS.map(({ label, angle, Logo }) => (
                  <div
                    key={label}
                    className="orbit-slot"
                    style={{ transform: `rotate(${angle}deg) translateY(-335px)` }}
                  >
                    <div
                      className="orbit-upright orbit-counter-cw"
                      style={{ ['--slot-angle' as string]: `${-angle}deg` }}
                    >
                      <div className="orbital-medallion">
                        <Logo size={18} />
                        <span>{label}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="wide-orbital-center-copy">
                <h2>Connect, don&apos;t fragment</h2>
                <p>
                  Connect Linux servers, Proxmox VMs, Docker containers, and AWS EC2 in one workflow:
                  Connect → Observe → Understand → Act → Improve.
                </p>
                <button
                  type="button"
                  className="apple-text-link"
                  onClick={() => scrollToSection('architecture')}
                >
                  See architecture layers <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 05. Closing Panoramic CTA + Overlapping Light UI Cards */}
        <section id="get-started" className="gf-closing-band">
          <div className="opsp-container gf-closing-inner">
            <span className="gf-welcome-eyebrow">Welcome to</span>
            <h2>Take Control of Your Infrastructure.</h2>
            <p className="gf-closing-sub">
              One platform. Complete visibility. Intelligent operations.
            </p>

            <div className="gf-hero-cta-row">
              <button
                type="button"
                className="gf-btn-primary"
                onClick={() => (currentUser ? onEnterConsole() : onNavigateRegister())}
              >
                {currentUser ? 'Open OpsPilot Console' : 'Try OpsPilot for Free'}
              </button>
              <button
                type="button"
                className="gf-btn-secondary light-card-btn"
                onClick={() => (currentUser ? onEnterConsole() : onNavigateLogin())}
              >
                Explore the Platform
              </button>
            </div>

            <motion.div
              className="gf-layered-mockups"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* Left Card: Hybrid Infrastructure Inventory */}
              <motion.div
                className="gf-side-mockup left og-card-elevated"
                initial={prefersReducedMotion ? false : { opacity: 0, x: -16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: 0.08 }}
              >
                <div className="gf-mock-head">
                  <span>Infrastructure</span>
                  <span className="og-live-chip">
                    <span className="og-live-dot" /> Synced
                  </span>
                </div>
                <div className="og-inv-list">
                  <div className="og-inv-row">
                    <LinuxLogo size={14} />
                    <span>Linux Host</span>
                    <span className="og-state-dot ok" />
                  </div>
                  <div className="og-inv-row">
                    <ProxmoxLogo size={14} />
                    <span>Proxmox VM</span>
                    <span className="og-state-dot ok d1" />
                  </div>
                  <div className="og-inv-row">
                    <DockerLogo size={14} />
                    <span>Docker Pod</span>
                    <span className="og-state-dot ok d2" />
                  </div>
                  <div className="og-inv-row">
                    <AwsLogo size={14} />
                    <span>AWS EC2</span>
                    <span className="og-state-dot ok d3" />
                  </div>
                </div>
              </motion.div>

              {/* Center Hero Card: OpsPilot Control Plane Telemetry & Intelligence */}
              <div className="gf-center-mockup og-card-elevated">
                <div className="gf-mock-head og-center-head">
                  <div className="og-center-title-wrap">
                    <span className="og-window-dots" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                    <span>OpsPilot Control Plane</span>
                  </div>
                  <span className="og-live-chip">
                    <span className="og-live-dot" /> Prometheus · 15s
                  </span>
                </div>
                <div className="gf-mock-chart-row">
                  {/* Panel 1: Animated Time-Series Waveforms */}
                  <div className="gf-mini-chart-box og-panel">
                    <div className="og-panel-title">
                      <PrometheusLogo size={14} />
                      <span>Telemetry Stream</span>
                    </div>
                    <svg className="og-wave-svg" viewBox="0 0 160 66" aria-hidden="true">
                      <defs>
                        <linearGradient id="ogWaveGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#0178e0" stopOpacity="0.28" />
                          <stop offset="100%" stopColor="#0178e0" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <line x1="0" y1="22" x2="160" y2="22" stroke="rgba(1,120,224,0.12)" strokeDasharray="3 3" />
                      <line x1="0" y1="44" x2="160" y2="44" stroke="rgba(1,120,224,0.12)" strokeDasharray="3 3" />
                      <polygon
                        fill="url(#ogWaveGrad)"
                        points="0,54 22,42 45,46 70,24 96,32 122,16 144,26 160,18 160,66 0,66"
                      />
                      <polyline
                        className="og-wave-path"
                        fill="none"
                        stroke="#0178e0"
                        strokeWidth="2.2"
                        points="0,54 22,42 45,46 70,24 96,32 122,16 144,26 160,18"
                      />
                      <polyline
                        className="og-wave-path secondary"
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth="1.6"
                        points="0,58 28,50 54,53 82,38 112,42 136,31 160,36"
                      />
                    </svg>
                    <small className="og-panel-foot">Host &amp; Container Signals</small>
                  </div>

                  {/* Panel 2: Scikit-learn Isolation Forest Anomaly Scan */}
                  <div className="gf-mini-chart-box og-panel">
                    <div className="og-panel-title">
                      <Sparkles size={13} className="og-blue-ico" />
                      <span>Isolation Forest</span>
                    </div>
                    <div className="og-anomaly-plot">
                      <span className="og-scatter-scan" />
                      <span className="og-pt p1" />
                      <span className="og-pt p2" />
                      <span className="og-pt p3" />
                      <span className="og-pt p4" />
                      <span className="og-pt p5" />
                      <span className="og-pt outlier" />
                    </div>
                    <small className="og-panel-foot">Scikit-learn Baseline</small>
                  </div>

                  {/* Panel 3: Threshold Rule Lifecycle */}
                  <div className="gf-mini-chart-box og-panel">
                    <div className="og-panel-title">
                      <span className="og-live-dot amber" />
                      <span>Incident Lifecycle</span>
                    </div>
                    <div className="og-lifecycle-rows">
                      <div className="og-lc-row active">
                        <span>Rule Eval</span>
                        <code>ACTIVE</code>
                      </div>
                      <div className="og-lc-row ack">
                        <span>Operator</span>
                        <code>ACK</code>
                      </div>
                      <div className="og-lc-row ok">
                        <span>Verified</span>
                        <code>RESOLVED</code>
                      </div>
                    </div>
                    <small className="og-panel-foot">State Machine Audit</small>
                  </div>
                </div>

                <div className="og-center-strip">
                  <div className="og-strip-item">
                    <span>Ingestion</span>
                    <strong>Prometheus Collector</strong>
                  </div>
                  <div className="og-strip-item">
                    <span>AI Engine</span>
                    <strong>Raven Root Cause</strong>
                  </div>
                  <div className="og-strip-item">
                    <span>Audit Trail</span>
                    <strong>PostgreSQL AuditLog</strong>
                  </div>
                </div>
              </div>

              {/* Right Card: Approval-Gated Ansible Automation */}
              <motion.div
                className="gf-side-mockup right og-card-elevated"
                initial={prefersReducedMotion ? false : { opacity: 0, x: 16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: 0.14 }}
              >
                <div className="gf-mock-head">
                  <span>Automation</span>
                  <span className="og-gate-chip">RBAC Gate</span>
                </div>
                <div className="og-ansible-console">
                  <div className="og-cmd-line">
                    <AnsibleLogo size={13} />
                    <code>ansible-playbook --check</code>
                  </div>
                  <div className="og-gate-steps">
                    <div className="og-gate-step done">Operator Approved</div>
                    <div className="og-gate-step running">
                      <span>Executing Playbook</span>
                      <span className="og-progress-track">
                        <span className="og-progress-fill" />
                      </span>
                    </div>
                    <div className="og-gate-step verified">AuditLog Saved (rc=0)</div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </section>

        {/* 06. Bottom "Still have questions?" + Ask AI Launch */}
        <section className="gf-questions-band">
          <div className="opsp-container gf-questions-grid">
            <div className="gf-questions-left">
              <h3>Still have questions?</h3>
              <p>Open our interactive OpsPilot AI chat. Core AI engine joins next phase.</p>
              <form className="gf-ask-ai-pill compact" onSubmit={handleFooterAskAi}>
                <span className="gf-ask-label">
                  <Sparkles size={13} /> Ask AI
                </span>
                <input
                  type="text"
                  value={footerAiInput}
                  onChange={(e) => setFooterAiInput(e.target.value)}
                  placeholder="How do I get started with OpsPilot?"
                  aria-label="Ask footer NLP assistant"
                />
                <button type="submit" className="gf-ask-submit" aria-label="Send footer question">
                  <Send size={13} />
                </button>
              </form>
            </div>

            <div className="gf-questions-right">
              <h3>Ready to manage hybrid infra?</h3>
              <p>Create an operator workspace and connect your nodes.</p>
                <button type="button" className="gf-btn-primary" onClick={() => (currentUser ? onEnterConsole() : onNavigateRegister())}>
                Create Free Account <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </section>
          </>
        )}
      </main>

      {/* Multi-Column Grafana-Style Footer (Hidden when Raven Ask AI is open, matching Screenshot) */}
      {!chatSession && (
      <footer className="gf-footer">
        <div className="opsp-container">
          <div className="gf-footer-cols">
            <div>
              <h4>OpsPilot</h4>
              <button type="button" onClick={() => scrollToSection('overview')}>
                Overview
              </button>
              <button type="button" onClick={() => launchAiChat('What is OpsPilot?')}>
                AI Assistant
              </button>
              <button type="button" onClick={() => scrollToSection('automation')}>
                Ansible Gate
              </button>
            </div>
            <div>
              <h4>Environments</h4>
              <button type="button" onClick={() => scrollToSection('capabilities')}>
                Linux Servers
              </button>
              <button type="button" onClick={() => scrollToSection('capabilities')}>
                Proxmox VE
              </button>
              <button type="button" onClick={() => scrollToSection('capabilities')}>
                Docker &amp; AWS EC2
              </button>
            </div>
            <div>
              <h4>Architecture</h4>
              <button type="button" onClick={() => scrollToSection('architecture')}>
                Control Plane
              </button>
              <button type="button" onClick={() => scrollToSection('architecture')}>
                Telemetry Pipeline
              </button>
              <button type="button" onClick={() => scrollToSection('architecture')}>
                Intelligence Engine
              </button>
            </div>
            <div>
              <h4>Resources</h4>
              <a
                href="https://github.com/codespace-design/opspilot"
                target="_blank"
                rel="noreferrer"
              >
                GitHub Repository
              </a>
              <button type="button" onClick={onNavigateLogin}>
                Sign in
              </button>
              <button type="button" onClick={() => onNavigateRegister()}>
                Register
              </button>
            </div>
          </div>

          <div className="gf-footer-bottom">
            <OpsPilotLogo size={40} showText />
            <small>
              © {new Date().getFullYear()} OpsPilot. Hybrid Infrastructure Control Plane.
            </small>
          </div>
        </div>
      </footer>
      )}
    </div>
  );
};
