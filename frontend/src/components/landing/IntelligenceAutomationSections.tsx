import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { NLP_SUGGESTED_PROMPTS, NlpResponse, runNlpQuery } from '../../utils/nlpAssistant';

const ARCH_LAYERS = [
  {
    num: '01',
    plane: 'CONTROL PLANE',
    title: 'Unified UI, REST API & RBAC',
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
    title: 'Anomalies, Threshold Rules & AI Context',
    tech: ['Scikit-learn Isolation Forest', 'Threshold Engine', 'NLP / AI Copilot'],
    accent: '#a78bfa',
  },
  {
    num: '04',
    plane: 'EXECUTION PLANE',
    title: 'Hybrid Targets & Approval-Gated Playbooks',
    tech: ['Linux', 'Proxmox VE', 'Docker', 'AWS EC2', 'Ansible'],
    accent: '#22c55e',
  },
];

const AUTOMATION_STEPS = [
  'Issue Detected',
  'AI Recommendation',
  'Operator Review',
  'RBAC Approval',
  'Ansible Run',
  'Verified Audit',
];

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  meta?: NlpResponse;
}

interface IntelligenceAutomationProps {
  externalPrompt?: { text: string; seq: number } | null;
  onNavigateSection?: (id: string) => void;
}

export const IntelligenceAutomationSections: React.FC<IntelligenceAutomationProps> = ({
  externalPrompt,
  onNavigateSection,
}) => {
  const [approvalStage, setApprovalStage] = useState<0 | 1 | 2>(0);
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: 'Ask about Linux, Proxmox VMs, Docker, AWS EC2, Isolation Forest anomalies, or approval-gated Ansible.',
      meta: runNlpQuery('ai roadmap'),
    },
  ]);

  const prefersReducedMotion = useReducedMotion();

  const submitNlpQuestion = (questionText: string) => {
    const clean = questionText.trim();
    if (!clean) return;
    const response = runNlpQuery(clean);
    setMessages((prev) => [
      ...prev.slice(-3),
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
      window.setTimeout(() => setApprovalStage(2), 600);
    } else {
      setApprovalStage(0);
    }
  };

  const activeAutoIndex = approvalStage === 0 ? 2 : approvalStage === 1 ? 4 : 5;

  return (
    <>
      {/* 05. Intelligence Layer — Clean Grafana Ask AI + 3 Core Pillars */}
      <section id="intelligence" className="opsp-section">
        <div className="opsp-container">
          <motion.div
            className="opsp-section-header centered"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.42 }}
          >
            <span className="opsp-eyebrow">INTELLIGENCE</span>
            <h2>From Raw Metrics to Actionable Intelligence.</h2>
          </motion.div>

          {/* Compact 3 Intelligence Pillars Strip */}
          <div className="clean-intel-pillars">
            <div className="clean-pillar-item">
              <Bot size={16} />
              <div>
                <strong>AI Troubleshooting Copilot</strong>
                <small>Correlates metrics, alerts, and infrastructure context.</small>
              </div>
            </div>
            <div className="clean-pillar-item">
              <Activity size={16} />
              <div>
                <strong>Anomaly Detection</strong>
                <small>Scikit-learn Isolation Forest spots unusual patterns early.</small>
              </div>
            </div>
            <div className="clean-pillar-item">
              <AlertTriangle size={16} />
              <div>
                <strong>Intelligent Alerts</strong>
                <small>Configurable threshold rules surface actionable incidents.</small>
              </div>
            </div>
          </div>

          {/* Centered Clean Ask OpsPilot NLP Chatbot Workbench */}
          <div className="intel-console-panel clean-nlp-card">
            <div className="intel-stream-header">
              <span>ASK OPSPILOT · CLIENT-SIDE NLP MODULE</span>
              <span className="nlp-phase-badge">Core AI in Next Phase</span>
            </div>

            <div className="nlp-chat-log" aria-live="polite">
              {messages.map((msg, idx) => (
                <div key={idx} className={`nlp-msg ${msg.role}`}>
                  {msg.role === 'user' ? (
                    <div className="nlp-user-bubble">{msg.text}</div>
                  ) : (
                    <div className="nlp-bot-bubble">
                      {msg.meta && (
                        <div className="nlp-meta-strip">
                          <span className="nlp-intent-tag">
                            <Sparkles size={11} /> {msg.meta.intent}
                          </span>
                          <span className="nlp-conf-tag">{msg.meta.confidence}</span>
                        </div>
                      )}
                      <p>{msg.text}</p>
                      {msg.meta && (
                        <div className="nlp-entities-row">
                          {msg.meta.entities.map((ent) => (
                            <span key={ent} className="spec-pill">
                              {ent}
                            </span>
                          ))}
                          {msg.meta.targetSection && onNavigateSection && (
                            <button
                              type="button"
                              className="nlp-jump-btn"
                              onClick={() => onNavigateSection(msg.meta!.targetSection!)}
                            >
                              {msg.meta.targetLabel || 'View'} <ArrowRight size={11} />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="nlp-prompts-row">
              {NLP_SUGGESTED_PROMPTS.slice(0, 3).map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="nlp-prompt-chip"
                  onClick={() => submitNlpQuestion(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>

            <form
              className="nlp-input-glow-bar"
              onSubmit={(e) => {
                e.preventDefault();
                submitNlpQuestion(chatInput);
              }}
            >
              <Terminal size={15} className="nlp-input-icon" />
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask OpsPilot AI (Proxmox VMs, Isolation Forest, Ansible approval)..."
                aria-label="Ask OpsPilot AI"
              />
              <button type="submit" className="apple-pill-cta nlp-send-btn">
                <Send size={13} /> Ask AI
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* 06. Architecture & 07. Controlled Automation — Clean Compact Stack */}
      <section id="architecture" className="opsp-section opsp-alt-surface">
        <div className="opsp-container">
          <motion.div
            className="opsp-section-header centered"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.42 }}
          >
            <span className="opsp-eyebrow">ARCHITECTURE</span>
            <h2>Engineered for Hybrid Infrastructure.</h2>
          </motion.div>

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

          {/* 07. Controlled Automation Strip */}
          <div id="automation" className="clean-automation-wrap">
            <div className="clean-auto-header">
              <div>
                <span className="opsp-eyebrow">CONTROLLED AUTOMATION</span>
                <h3>Automation With Control. Not Blind Execution.</h3>
              </div>
              <button type="button" className="apple-pill-cta" onClick={handleRunApprovalDemo}>
                {approvalStage === 0 ? (
                  <>
                    <ClipboardCheck size={14} /> Approve Playbook
                  </>
                ) : approvalStage === 1 ? (
                  'Executing...'
                ) : (
                  <>
                    <RotateCcw size={14} /> Reset Gate
                  </>
                )}
              </button>
            </div>

            <div className="auto-pipeline-row">
              {AUTOMATION_STEPS.map((step, idx) => (
                <div
                  key={step}
                  className={`auto-step-node ${idx <= activeAutoIndex ? 'reached' : ''} ${
                    idx === activeAutoIndex ? 'current' : ''
                  }`}
                >
                  <span className="auto-step-num">0{idx + 1}</span>
                  <strong>{step}</strong>
                </div>
              ))}
            </div>

            <div className="clean-auto-status">
              {approvalStage === 2 ? (
                <span className="text-ok">
                  <CheckCircle2 size={14} /> RBAC approval verified · Ansible completed (`rc=0`) and
                  logged to AuditLog.
                </span>
              ) : (
                <span>
                  <ShieldCheck size={14} /> Human operator approval and RBAC role check required
                  before Ansible executes any playbook.
                </span>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
