import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Cloud,
  Cpu,
  Database,
  Layers,
  Menu,
  Moon,
  Send,
  Server,
  ShieldCheck,
  Sparkles,
  Sun,
  Terminal,
  X,
} from 'lucide-react';
import { User } from '../../types';
import { CapabilitiesCarousel } from './CapabilitiesCarousel';
import { IntelligenceAutomationSections } from './IntelligenceAutomationSections';
import { GrotAskAiPanel } from './GrotAskAiPanel';
import { OpsPilotLogo } from '../common/OpsPilotLogo';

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

const ORBITAL_MEDALLIONS = [
  { label: 'Linux', posClass: 'orb-w1', icon: Server },
  { label: 'Proxmox VE', posClass: 'orb-w2', icon: Cpu },
  { label: 'Docker', posClass: 'orb-w3', icon: Layers },
  { label: 'AWS EC2', posClass: 'orb-w4', icon: Cloud },
  { label: 'Prometheus', posClass: 'orb-w5', icon: Activity },
  { label: 'Ansible', posClass: 'orb-w6', icon: Terminal },
  { label: 'PostgreSQL', posClass: 'orb-w7', icon: Database },
  { label: 'Node Exporter', posClass: 'orb-w8', icon: ShieldCheck },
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
                <span>Linux</span>
                <span>Proxmox VE</span>
                <span>Docker</span>
                <span>AWS EC2</span>
                <span>Prometheus</span>
                <span>Ansible</span>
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

        {/* 04. Concentric Orbital Integrations & Workflow ("Connect, don't fragment") */}
        <section id="problem" className="opsp-section">
          <div className="opsp-container">
            <div className="wide-orbital-canvas">
              <div className="wide-orbital-ring r1" />
              <div className="wide-orbital-ring r2" />
              <div className="wide-orbital-ring r3" />

              {ORBITAL_MEDALLIONS.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className={`orbital-medallion wide-orb ${item.posClass}`}>
                    <Icon size={14} />
                    <span>{item.label}</span>
                  </div>
                );
              })}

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

            <div className="gf-layered-mockups">
              <div className="gf-side-mockup left">
                <div className="gf-mock-head">Infrastructure</div>
                <div className="gf-mock-line" />
                <div className="gf-mock-line short" />
                <div className="gf-mock-tags">
                  <span>Linux</span>
                  <span>Proxmox</span>
                </div>
              </div>

              <div className="gf-center-mockup">
                <div className="gf-mock-head">
                  <span>OpsPilot Control Plane</span>
                  <small>Unified Telemetry &amp; Incidents</small>
                </div>
                <div className="gf-mock-chart-row">
                  <div className="gf-mini-chart-box" />
                  <div className="gf-mini-chart-box" />
                  <div className="gf-mini-chart-box" />
                </div>
              </div>

              <div className="gf-side-mockup right">
                <div className="gf-mock-head">Automation</div>
                <div className="gf-mock-line" />
                <div className="gf-mock-line short" />
                <div className="gf-mock-tags">
                  <span>Ansible Gate</span>
                  <span>AuditLog</span>
                </div>
              </div>
            </div>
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
