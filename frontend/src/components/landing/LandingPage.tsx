import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Bot,
  Cloud,
  Cpu,
  Database,
  ExternalLink,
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

const WORKFLOW_STAGES = [
  {
    num: '01',
    title: 'Connect',
    summary: 'Linux, Proxmox VMs, Docker & AWS EC2.',
    accent: '#22c55e',
  },
  {
    num: '02',
    title: 'Observe',
    summary: 'Prometheus, Node Exporter & cAdvisor.',
    accent: '#38bdf8',
  },
  {
    num: '03',
    title: 'Understand',
    summary: 'Isolation Forest, rules & AI Copilot.',
    accent: '#a78bfa',
  },
  {
    num: '04',
    title: 'Act',
    summary: 'Operator-approved Ansible playbooks.',
    accent: '#f59e0b',
  },
  {
    num: '05',
    title: 'Improve',
    summary: 'Track results, incidents & audit logs.',
    accent: '#10b981',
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
  const [heroAiInput, setHeroAiInput] = useState('');
  const [externalAiPrompt, setExternalAiPrompt] = useState<{ text: string; seq: number } | null>(
    null
  );

  const prefersReducedMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const heroParallaxY = useTransform(scrollY, [0, 600], [0, prefersReducedMotion ? 0 : 20]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const sectionIds = ['overview', 'workflow', 'capabilities', 'intelligence', 'architecture'];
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
  }, []);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  };

  const handleHeroAskAi = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroAiInput.trim() || 'How does OpsPilot monitor Proxmox VMs and Docker?';
    setExternalAiPrompt({ text: q, seq: Date.now() });
    setHeroAiInput('');
    scrollToSection('intelligence');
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
        {/* 01. Centered Grafana-Style Hero + Ask AI Bar + PBR 3D Showcase */}
        <section id="overview" className="opsp-hero opsp-hero-atmosphere">
          <div className="opsp-container grafana-hero-center">
            <motion.div
              className="grafana-hero-copy"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            >
              <h1 className="opsp-hero-title">
                Your Entire Infrastructure. <span>One Intelligent Control Plane.</span>
              </h1>
              <p className="opsp-hero-desc centered">
                Unify Linux servers, Proxmox virtual machines, Docker containers, and AWS EC2 in
                one intelligent workspace.
              </p>

              <div className="opsp-hero-actions centered">
                <button
                  type="button"
                  className="apple-pill-cta apple-pill-lg"
                  onClick={() => (currentUser ? onEnterConsole() : onNavigateRegister())}
                >
                  {currentUser ? 'Open Control Plane' : 'Try for Free'} <ArrowRight size={15} />
                </button>
                <button
                  type="button"
                  className="apple-pill-secondary apple-pill-lg"
                  onClick={() => scrollToSection('workflow')}
                >
                  Explore OpsPilot
                </button>
              </div>

              <form className="hero-ask-ai-bar centered" onSubmit={handleHeroAskAi}>
                <Sparkles size={15} className="hero-ask-icon" />
                <input
                  type="text"
                  value={heroAiInput}
                  onChange={(e) => setHeroAiInput(e.target.value)}
                  placeholder="Ask OpsPilot AI (e.g. How are Proxmox VMs & Ansible gates connected?)"
                  aria-label="Ask OpsPilot AI"
                />
                <button type="submit" className="hero-ask-btn">
                  <span>Ask AI</span>
                  <Send size={12} />
                </button>
              </form>
            </motion.div>

            <motion.div className="grafana-hero-stage" style={{ y: heroParallaxY }}>
              <HeroConstellation3D theme={theme} />
            </motion.div>
          </div>
        </section>

        {/* 02. Full-Width Grafana Orbital Section ("Plug in, not siloed") */}
        <section id="problem" className="opsp-section opsp-alt-surface">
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
                <span className="opsp-eyebrow">PLUG IN, NOT SILOED</span>
                <h2>Too Many Systems. One Unified Plane.</h2>
                <p>
                  Stop juggling disconnected dashboards across VMs, containers, bare-metal Linux,
                  and cloud instances. Bring everything together in OpsPilot.
                </p>
                <button
                  type="button"
                  className="apple-text-link"
                  onClick={() => scrollToSection('workflow')}
                >
                  See how it works <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 03. High-Contrast Obsidian Workflow Strip ("From Infrastructure to Action") */}
        <section id="workflow" className="opsp-section opsp-obsidian-band">
          <div className="opsp-container">
            <div className="opsp-section-header centered">
              <span className="opsp-eyebrow">HOW OPSPILOT WORKS</span>
              <h2>From Infrastructure to Intelligence to Action.</h2>
            </div>

            <div className="clean-workflow-strip">
              {WORKFLOW_STAGES.map((stage) => (
                <div key={stage.num} className="clean-wf-card">
                  <span className="wf-stage-num" style={{ color: stage.accent }}>
                    {stage.num}
                  </span>
                  <h3>{stage.title}</h3>
                  <p>{stage.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 04. Single Enlarged Card Capabilities Showcase */}
        <CapabilitiesCarousel />

        {/* 05. Ask OpsPilot AI + 06. Architecture + 07. Controlled Automation */}
        <IntelligenceAutomationSections
          externalPrompt={externalAiPrompt}
          onNavigateSection={scrollToSection}
        />

        {/* 08. Final CTA — Clean Open Canvas */}
        <section id="get-started" className="opsp-section">
          <div className="opsp-container">
            <div className="closing-stage-card opsp-closing-atmosphere">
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
            </div>
          </div>
        </section>
      </main>

      {/* Clean Minimal Footer */}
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
            <button type="button" onClick={() => scrollToSection('intelligence')}>
              <Bot size={13} /> Ask AI
            </button>
            <button type="button" onClick={() => scrollToSection('get-started')}>
              <Terminal size={13} /> Contact
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
