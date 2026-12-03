import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Cloud,
  Cpu,
  Layers,
  RotateCcw,
  Send,
  Server,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { NLP_SUGGESTED_PROMPTS, NlpResponse, runNlpQuery } from '../../utils/nlpAssistant';

const ARCH_LAYERS = [
  {
    num: '01',
    plane: 'CONTROL PLANE',
    title: 'Unified Interface, API & RBAC',
    tech: ['React', 'TypeScript', 'Django REST', 'JWT Auth', 'RBAC'],
    accent: '#0071e3',
  },
  {
    num: '02',
    plane: 'TELEMETRY PIPELINE',
    title: 'Real-Time Scraping & Snapshot Storage',
    tech: ['Prometheus', 'Node Exporter', 'cAdvisor', 'PostgreSQL 16', 'Redis', 'Celery Beat'],
    accent: '#38bdf8',
  },
  {
    num: '03',
    plane: 'INTELLIGENCE ENGINE',
    title: 'Anomaly Detection, Rules & NLP Copilot',
    tech: ['Scikit-learn Isolation Forest', 'Threshold Engine', 'NLP / AI Copilot'],
    accent: '#a78bfa',
  },
  {
    num: '04',
    plane: 'EXECUTION PLANE',
    title: 'Hybrid Compute & Controlled Playbooks',
    tech: ['Linux', 'Proxmox VE', 'Docker', 'AWS EC2', 'Ansible'],
    accent: '#22c55e',
  },
];

const AUTOMATION_STEPS = [
  'Issue',
  'AI Brief',
  'Review',
  'Approve',
  'Ansible',
  'Audit',
];

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  meta?: NlpResponse;
}

interface IntelligenceAutomationProps {
  externalPrompt?: { text: string; seq: number } | null;
  onNavigateSection?: (id: string) => void;
  onOpenPlatform?: () => void;
  isAuthenticated?: boolean;
}

export const IntelligenceAutomationSections: React.FC<IntelligenceAutomationProps> = ({
  externalPrompt,
  onNavigateSection,
  onOpenPlatform,
  isAuthenticated,
}) => {
  const [approvalStage, setApprovalStage] = useState<0 | 1 | 2>(0);
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: 'Ask about Proxmox VMs, Docker, Isolation Forest anomalies, or approval-gated Ansible.',
      meta: runNlpQuery('ai roadmap'),
    },
  ]);

  const prefersReducedMotion = useReducedMotion();

  const submitNlpQuestion = (questionText: string) => {
    const clean = questionText.trim();
    if (!clean) return;
    const response = runNlpQuery(clean);
    setMessages((prev) => [
      ...prev.slice(-2),
      { role: 'user', text: clean },
      { role: 'assistant', text: response.answer, meta: response },
    ]);
    setChatInput('');
  };

  useEffect(() => {
    if (externalPrompt && externalPrompt.text.trim()) {
      submitNlpQuestion(externalPrompt.text);
    }
  }, [externalPrompt]);

  const handleRunApprovalDemo = () => {
    if (approvalStage === 0) {
      setApprovalStage(1);
      window.setTimeout(() => setApprovalStage(2), 550);
    } else {
      setApprovalStage(0);
    }
  };

  const activeAutoIndex = approvalStage === 0 ? 2 : approvalStage === 1 ? 4 : 5;

  return (
    <>
      {/* Zig-Zag Grafana Feature Showcase: "See clearly. Act faster. Automate safely." */}
      <section id="intelligence" className="opsp-section">
        <div className="opsp-container">
          <motion.div
            className="opsp-section-header centered"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4 }}
          >
            <h2>See clearly. Act faster. Automate safely.</h2>
          </motion.div>

          {/* Row 1 (Copy Left, Violet-Framed AI Assistant UI Right — like Grafana Screenshot 4) */}
          <div className="gf-zigzag-row">
            <div className="gf-zigzag-copy">
              <div className="gf-icon-square violet">
                <Sparkles size={18} />
              </div>
              <h3>AI for modern operations</h3>
              <p>
                Combine live infrastructure telemetry, Scikit-learn Isolation Forest anomaly
                detection, and contextual diagnostics. Test natural-language troubleshooting right
                now with our client-side NLP assistant while the full Core AI engine joins next
                phase.
              </p>
              <button
                type="button"
                className="apple-text-link"
                onClick={() => submitNlpQuestion('How does Isolation Forest anomaly detection work?')}
              >
                Ask about anomaly detection <ArrowRight size={14} />
              </button>
            </div>

            <div className="gf-tint-frame tint-violet">
              <div className="gf-dark-window">
                <div className="gf-window-bar">
                  <span className="gf-crumb">OpsPilot &gt; Assistant · NLP Module</span>
                  <span className="nlp-phase-badge">Core AI Next Phase</span>
                </div>

                <div className="nlp-chat-log compact-log" aria-live="polite">
                  {messages.map((msg, idx) => (
                    <div key={idx} className={`nlp-msg ${msg.role}`}>
                      {msg.role === 'user' ? (
                        <div className="nlp-user-bubble">{msg.text}</div>
                      ) : (
                        <div className="nlp-bot-bubble dark-inner">
                          {msg.meta && (
                            <div className="nlp-meta-strip">
                              <span className="nlp-intent-tag">
                                <Sparkles size={11} /> {msg.meta.intent}
                              </span>
                              <span className="nlp-conf-tag">{msg.meta.confidence}</span>
                            </div>
                          )}
                          <p>{msg.text}</p>
                          {msg.meta?.targetSection && onNavigateSection && (
                            <div className="nlp-entities-row">
                              {msg.meta.entities.slice(0, 2).map((ent) => (
                                <span key={ent} className="spec-pill dark-pill">
                                  {ent}
                                </span>
                              ))}
                              <button
                                type="button"
                                className="nlp-jump-btn"
                                onClick={() => onNavigateSection(msg.meta!.targetSection!)}
                              >
                                {msg.meta.targetLabel} <ArrowRight size={11} />
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="nlp-prompts-row">
                  {NLP_SUGGESTED_PROMPTS.slice(0, 2).map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="nlp-prompt-chip dark-chip"
                      onClick={() => submitNlpQuestion(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>

                <form
                  className="nlp-input-glow-bar dark-input"
                  onSubmit={(e) => {
                    e.preventDefault();
                    submitNlpQuestion(chatInput);
                  }}
                >
                  <Terminal size={14} className="nlp-input-icon" />
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask OpsPilot AI..."
                    aria-label="Ask OpsPilot NLP assistant"
                  />
                  <button type="submit" className="apple-pill-cta nlp-send-btn">
                    <Send size={12} /> Ask AI
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* Row 2 (Sky-Framed UI Left, Copy Right — like Grafana Screenshot 2) */}
          <div className="gf-zigzag-row reverse">
            <div className="gf-tint-frame tint-sky">
              <div className="gf-dark-window">
                <div className="gf-window-bar">
                  <span className="gf-crumb">Hybrid Telemetry Collectors</span>
                  <span className="gf-pill-status">Unified Stream</span>
                </div>

                <div className="gf-collector-grid">
                  {[
                    { icon: Server, name: 'Linux Servers', path: 'Node Exporter → Prometheus' },
                    { icon: Cpu, name: 'Proxmox VE', path: 'VE API → Guest VMs' },
                    { icon: Layers, name: 'Docker Containers', path: 'cAdvisor → Prometheus' },
                    { icon: Cloud, name: 'AWS EC2', path: 'Boto3 → Region State' },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.name} className="gf-collector-tile">
                        <Icon size={15} />
                        <strong>{item.name}</strong>
                        <small>{item.path}</small>
                      </div>
                    );
                  })}
                </div>

                <div className="gf-svg-wave-strip" aria-hidden="true">
                  <svg viewBox="0 0 420 72" preserveAspectRatio="none">
                    <polyline
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="2"
                      points="0,52 55,44 110,48 165,24 220,34 275,18 330,28 385,16 420,22"
                    />
                    <polyline
                      fill="none"
                      stroke="#a78bfa"
                      strokeWidth="1.8"
                      points="0,60 65,54 125,58 185,42 250,48 310,36 370,40 420,30"
                    />
                  </svg>
                </div>
              </div>
            </div>

            <div className="gf-zigzag-copy">
              <div className="gf-icon-square sky">
                <Activity size={18} />
              </div>
              <h3>Unify metrics across every layer.</h3>
              <p>
                Scrape bare-metal Linux and Docker workloads via Node Exporter and cAdvisor, poll
                Proxmox VE and AWS EC2 via dedicated Django connectors, and retain periodic
                snapshots in PostgreSQL 16.
              </p>
              <button
                type="button"
                className="apple-text-link"
                onClick={() => onNavigateSection && onNavigateSection('capabilities')}
              >
                Explore capabilities <ArrowRight size={14} />
              </button>
            </div>
          </div>

          {/* Row 3 (Copy Left, Peach-Framed Approval Workbench Right — like Grafana Screenshot 3) */}
          <div id="automation" className="gf-zigzag-row">
            <div className="gf-zigzag-copy">
              <div className="gf-icon-square peach">
                <ShieldCheck size={18} />
              </div>
              <h3>Automation with control. Not blind execution.</h3>
              <p>
                AI surfaces recommendations—operators stay in command. Every playbook run requires
                RBAC-verified human approval before Ansible executes and writes an immutable audit
                record.
              </p>
              <button
                type="button"
                className="apple-text-link"
                onClick={handleRunApprovalDemo}
              >
                {approvalStage === 0 ? 'Test operator approval flow' : 'Reset approval demo'}{' '}
                <ArrowRight size={14} />
              </button>
            </div>

            <div className="gf-tint-frame tint-peach">
              <div className="gf-dark-window">
                <div className="gf-window-bar">
                  <span className="gf-crumb">Remediation Workbench · RBAC Gate</span>
                  <button
                    type="button"
                    className="gf-mini-approve-btn"
                    onClick={handleRunApprovalDemo}
                  >
                    {approvalStage === 0 ? (
                      <>
                        <ClipboardCheck size={12} /> Approve Playbook
                      </>
                    ) : approvalStage === 1 ? (
                      'Running...'
                    ) : (
                      <>
                        <RotateCcw size={12} /> Reset
                      </>
                    )}
                  </button>
                </div>

                <div className="gf-auto-steps-mini">
                  {AUTOMATION_STEPS.map((step, idx) => (
                    <div
                      key={step}
                      className={`gf-step-pill ${idx <= activeAutoIndex ? 'done' : ''} ${
                        idx === activeAutoIndex ? 'active' : ''
                      }`}
                    >
                      {step}
                    </div>
                  ))}
                </div>

                <div className="gf-terminal-preview">
                  <div>$ ansible-playbook remediate-service.yml --check-gate</div>
                  {approvalStage >= 1 && (
                    <div className="term-blue">[RBAC] Operator approval verified</div>
                  )}
                  {approvalStage === 2 && (
                    <div className="term-green">
                      <CheckCircle2 size={12} /> Verified complete · Saved to AuditLog
                    </div>
                  )}
                  {approvalStage === 0 && (
                    <div className="term-muted">Waiting for human operator approval...</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dark Telemetry Demo Banner (Grafana Screenshot 7: "Demo time") */}
      <section className="opsp-section gf-demo-band-wrap">
        <div className="opsp-container">
          <div className="gf-demo-banner">
            <svg className="gf-banner-bg-chart" viewBox="0 0 900 260" preserveAspectRatio="none" aria-hidden="true">
              <polyline
                fill="none"
                stroke="rgba(251, 146, 60, 0.35)"
                strokeWidth="2"
                points="0,210 90,150 180,175 270,95 360,130 450,80 540,140 630,90 720,115 810,60 900,95"
              />
              <polyline
                fill="none"
                stroke="rgba(56, 189, 248, 0.32)"
                strokeWidth="2"
                points="0,235 120,195 240,215 360,160 480,185 600,135 720,165 840,120 900,145"
              />
            </svg>
            <div className="gf-demo-banner-copy">
              <h3>Live workbench: Launch OpsPilot</h3>
              <p>Jump straight into the interactive hybrid control plane.</p>
              <button type="button" className="gf-banner-link" onClick={onOpenPlatform}>
                {isAuthenticated ? 'Open Control Plane' : 'Start Free Account'} <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Technical Architecture — Clean 4 Horizontal Layer Stack */}
      <section id="architecture" className="opsp-section opsp-alt-surface">
        <div className="opsp-container">
          <div className="opsp-section-header centered">
            <span className="opsp-eyebrow">TECHNICAL ARCHITECTURE</span>
            <h2>Engineered for Hybrid Infrastructure.</h2>
          </div>

          <div className="clean-arch-grid">
            {ARCH_LAYERS.map((layer) => (
              <div key={layer.num} className="clean-arch-bar">
                <div className="clean-arch-left">
                  <span className="arch-plane-tag" style={{ color: layer.accent }}>
                    {layer.num} · {layer.plane}
                  </span>
                  <strong>{layer.title}</strong>
                </div>
                <div className="arch-layer-tech">
                  {layer.tech.map((t) => (
                    <span key={t} className="arch-tech-chip">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};
