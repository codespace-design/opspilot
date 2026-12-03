import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Database,
  FileCode2,
  GitCommitHorizontal,
  Layers,
  Lock,
  Play,
  RotateCcw,
  Server,
  ShieldCheck,
  Terminal,
} from 'lucide-react';

type IntelMode = 'copilot' | 'anomaly' | 'alerts';

const INTEL_MODULES: Record<
  IntelMode,
  {
    title: string;
    subtitle: string;
    description: string;
    pipeline: string[];
    panelTitle: string;
    panelRows: Array<{ key: string; val: string }>;
  }
> = {
  copilot: {
    title: 'AI Troubleshooting Copilot',
    subtitle: 'CONTEXTUAL DIAGNOSTICS',
    description:
      'Correlates active infrastructure context, service logs, and recent telemetry snapshots to surface structured root-cause guidance without modifying production state.',
    pipeline: ['Host & Container Context', 'Incident Timeline', 'Diagnostic Guidance'],
    panelTitle: 'Copilot Diagnostic Brief',
    panelRows: [
      { key: 'Context Scope', val: 'Host + Container Metadata + Alert State' },
      { key: 'Analysis', val: 'Correlates elevated workload activity with recent restart events' },
      { key: 'Recommendation', val: 'Propose scoped Ansible service-recovery playbook for operator review' },
    ],
  },
  anomaly: {
    title: 'Anomaly Detection',
    subtitle: 'SCIKIT-LEARN ISOLATION FOREST',
    description:
      'Applies Scikit-learn Isolation Forest across retained infrastructure snapshots to detect unusual behavioral shifts that static limits alone miss.',
    pipeline: ['Snapshot History', 'Isolation Forest Model', 'Deviation Flagged'],
    panelTitle: 'Isolation Forest Evaluation',
    panelRows: [
      { key: 'Algorithm', val: 'Scikit-learn IsolationForest' },
      { key: 'Signal Basis', val: 'Multi-feature metric snapshots stored in PostgreSQL 16' },
      { key: 'Outcome', val: 'Flags behavioral outliers for operator inspection & incident correlation' },
    ],
  },
  alerts: {
    title: 'Intelligent Alerts',
    subtitle: 'THRESHOLD RULE ENGINE',
    description:
      'Continuously evaluates user-configured threshold rules across compute resources to raise traceable WARNING and CRITICAL incidents when conditions need attention.',
    pipeline: ['Metric Evaluation', 'Threshold Rule Match', 'Incident Lifecycle'],
    panelTitle: 'Alert Rule Lifecycle',
    panelRows: [
      { key: 'Evaluation Cycle', val: 'Scheduled Celery Beat & Worker checks' },
      { key: 'States', val: 'ACTIVE → ACKNOWLEDGED → RESOLVED' },
      { key: 'Routing', val: 'Linked directly to affected inventory target & Copilot context' },
    ],
  },
};

const ARCH_LAYERS = [
  {
    num: 'LAYER 01',
    plane: 'CONTROL PLANE',
    title: 'Control Plane',
    description:
      'The unified interface and API through which users observe and manage infrastructure.',
    tech: [
      'React',
      'TypeScript',
      'Django REST Framework',
      'JWT Authentication',
      'Role-Based Access Control',
    ],
    accent: '#0071e3',
  },
  {
    num: 'LAYER 02',
    plane: 'DATA & TELEMETRY PIPELINE',
    title: 'Telemetry Pipeline',
    description:
      'Collect, process, and retain infrastructure metrics and periodic snapshots across Prometheus scrapes and hypervisor/cloud APIs.',
    tech: ['Prometheus', 'Node Exporter', 'cAdvisor', 'PostgreSQL 16', 'Redis', 'Celery Beat'],
    accent: '#38bdf8',
  },
  {
    num: 'LAYER 03',
    plane: 'INTELLIGENCE PLANE',
    title: 'Intelligence Engine',
    description:
      'Convert infrastructure telemetry into anomaly detection, diagnostics, and actionable recommendations.',
    tech: [
      'AI Troubleshooting Copilot',
      'Scikit-learn',
      'Isolation Forest',
      'Threshold Alert Engine',
    ],
    accent: '#a78bfa',
  },
  {
    num: 'LAYER 04',
    plane: 'DATA & EXECUTION PLANE',
    title: 'Execution Plane',
    description:
      'The hybrid compute environments and automation mechanisms through which infrastructure operations are performed.',
    tech: ['Linux', 'Proxmox', 'Docker', 'AWS EC2', 'Ansible'],
    accent: '#22c55e',
  },
];

const AUTOMATION_STEPS = [
  'Infrastructure issue',
  'AI recommendation',
  'Operator review',
  'Approval',
  'Ansible execution',
  'Result verification',
];

export const IntelligenceAutomationSections: React.FC = () => {
  const [intelMode, setIntelMode] = useState<IntelMode>('copilot');
  const [approvalStage, setApprovalStage] = useState<0 | 1 | 2>(0);
  const prefersReducedMotion = useReducedMotion();

  const currentIntel = INTEL_MODULES[intelMode];

  const handleRunApprovalDemo = () => {
    if (approvalStage === 0) {
      setApprovalStage(1);
      window.setTimeout(() => {
        setApprovalStage(2);
      }, 650);
    } else {
      setApprovalStage(0);
    }
  };

  const activeAutoIndex = approvalStage === 0 ? 2 : approvalStage === 1 ? 4 : 5;

  return (
    <>
      {/* 05. Intelligence Layer */}
      <section id="intelligence" className="opsp-section">
        <div className="opsp-container">
          <motion.div
            className="opsp-section-header centered"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45 }}
          >
            <span className="opsp-eyebrow">INTELLIGENCE LAYER</span>
            <h2>From Raw Metrics to Actionable Intelligence.</h2>
            <p className="opsp-lead-muted">
              Telemetry alone creates noise. OpsPilot synthesizes metrics, anomaly signals, and
              threshold rules into clear operational context.
            </p>
          </motion.div>

          <div className="intel-showcase-grid">
            {/* Three Capability Selectors */}
            <div className="intel-cards-col">
              {(['copilot', 'anomaly', 'alerts'] as IntelMode[]).map((key) => {
                const mod = INTEL_MODULES[key];
                const selected = intelMode === key;
                return (
                  <button
                    key={key}
                    type="button"
                    className={`intel-select-card ${selected ? 'active' : ''}`}
                    onClick={() => setIntelMode(key)}
                  >
                    <div className="intel-card-top">
                      <span className="opsp-eyebrow">{mod.subtitle}</span>
                      {key === 'copilot' ? (
                        <Bot size={16} />
                      ) : key === 'anomaly' ? (
                        <Activity size={16} />
                      ) : (
                        <AlertTriangle size={16} />
                      )}
                    </div>
                    <h3>{mod.title}</h3>
                    <p>{mod.description}</p>
                  </button>
                );
              })}
            </div>

            {/* Central Intelligence Stream & Diagnostic Panel */}
            <motion.div
              key={intelMode}
              className="intel-console-panel"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <div className="intel-stream-header">
                <span>TELEMETRY STREAM PIPELINE</span>
                <code>{currentIntel.subtitle}</code>
              </div>

              <div className="intel-stream-nodes">
                {currentIntel.pipeline.map((node, i) => (
                  <React.Fragment key={node}>
                    <div className="intel-node-pill">
                      <span className="intel-pulse-dot" />
                      {node}
                    </div>
                    {i < currentIntel.pipeline.length - 1 && (
                      <div className="intel-stream-line" aria-hidden="true">
                        <span className="intel-stream-packet" />
                      </div>
                    )}
                  </React.Fragment>
                ))}
              </div>

              <div className="intel-diagnostic-box">
                <div className="intel-diag-head">
                  <Terminal size={14} />
                  <strong>{currentIntel.panelTitle}</strong>
                </div>
                <div className="intel-diag-rows">
                  {currentIntel.panelRows.map((row) => (
                    <div key={row.key} className="intel-diag-row">
                      <span>{row.key}</span>
                      <strong>{row.val}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 06. Technical Architecture */}
      <section id="architecture" className="opsp-section opsp-alt-surface">
        <div className="opsp-container">
          <motion.div
            className="opsp-section-header centered"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45 }}
          >
            <span className="opsp-eyebrow">TECHNICAL ARCHITECTURE</span>
            <h2>Engineered for Hybrid Infrastructure.</h2>
            <p className="opsp-lead-muted">
              Clear separation between Control Plane orchestration and Data / Execution Plane
              collectors across Prometheus scrapes, hypervisor APIs, and cloud SDKs.
            </p>
          </motion.div>

          <div className="arch-layers-stack">
            {ARCH_LAYERS.map((layer, idx) => (
              <React.Fragment key={layer.num}>
                <motion.div
                  className="arch-layer-panel"
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.4, delay: idx * 0.06 }}
                >
                  <div className="arch-layer-meta">
                    <span className="arch-plane-tag" style={{ color: layer.accent }}>
                      {layer.num} · {layer.plane}
                    </span>
                    <h3>{layer.title}</h3>
                    <p>{layer.description}</p>
                  </div>

                  <div className="arch-layer-tech">
                    {layer.tech.map((t) => (
                      <span key={t} className="arch-tech-chip">
                        {t}
                      </span>
                    ))}
                  </div>
                </motion.div>

                {idx < ARCH_LAYERS.length - 1 && (
                  <div className="arch-layer-connector" aria-hidden="true">
                    <ArrowDown size={15} />
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>

          <div className="arch-boundary-note">
            <Layers size={15} />
            <span>
              <strong>Collector Architecture:</strong> Linux and Docker hosts expose time-series
              telemetry via Node Exporter and cAdvisor to Prometheus; Proxmox VE and AWS EC2
              integrate through dedicated Django API and Boto3 connectors.
            </span>
          </div>
        </div>
      </section>

      {/* 07. Controlled Automation */}
      <section id="automation" className="opsp-section">
        <div className="opsp-container">
          <motion.div
            className="opsp-section-header centered"
            initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45 }}
          >
            <span className="opsp-eyebrow">CONTROLLED AUTOMATION</span>
            <h2>Automation With Control. Not Blind Execution.</h2>
            <p className="opsp-lead-muted">
              AI assists with diagnosis and recommendations—never autonomous privileged changes.
              Every Ansible operation passes explicit human approval, RBAC authorization, and audit
              logging.
            </p>
          </motion.div>

          {/* Animated Step-by-Step Pipeline */}
          <div className="auto-pipeline-row">
            {AUTOMATION_STEPS.map((step, idx) => {
              const reached = idx <= activeAutoIndex;
              const current = idx === activeAutoIndex;
              return (
                <div
                  key={step}
                  className={`auto-step-node ${reached ? 'reached' : ''} ${
                    current ? 'current' : ''
                  }`}
                >
                  <span className="auto-step-num">0{idx + 1}</span>
                  <strong>{step}</strong>
                </div>
              );
            })}
          </div>

          {/* Interactive Approval-Gated Execution Panel */}
          <div className="auto-console-grid">
            <div className="auto-pillars-col">
              {[
                {
                  icon: ShieldCheck,
                  title: 'Human approval',
                  body: 'Operators explicitly inspect target hosts and playbook actions before execution starts.',
                },
                {
                  icon: Lock,
                  title: 'Role-based authorization',
                  body: 'Enforces Admin, Operator, and Viewer RBAC permissions before unlocking write playbooks.',
                },
                {
                  icon: GitCommitHorizontal,
                  title: 'Execution history & task status',
                  body: 'Tracks queued, running, completed, and failed playbook tasks end to end.',
                },
                {
                  icon: Database,
                  title: 'Auditability',
                  body: 'Preserves full operator identity, timestamps, stdout, stderr, and return status.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="auto-pillar-card">
                    <Icon size={17} />
                    <div>
                      <h4>{item.title}</h4>
                      <p>{item.body}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="auto-exec-panel">
              <div className="auto-exec-head">
                <div className="auto-exec-title">
                  <FileCode2 size={15} />
                  <span>Remediation Request · Ansible Playbook</span>
                </div>
                <span
                  className={`ide-badge ${
                    approvalStage === 2
                      ? 'badge-ok'
                      : approvalStage === 1
                      ? 'badge-neutral'
                      : 'badge-warn'
                  }`}
                >
                  {approvalStage === 0
                    ? 'AWAITING OPERATOR APPROVAL'
                    : approvalStage === 1
                    ? 'EXECUTING PLAYBOOK'
                    : 'VERIFIED · COMPLETED'}
                </span>
              </div>

              <div className="auto-exec-details">
                <div className="auto-detail-row">
                  <span>Playbook</span>
                  <code>restart-degraded-service.yml</code>
                </div>
                <div className="auto-detail-row">
                  <span>Authorization</span>
                  <strong>RBAC Role: Operator / Admin Required</strong>
                </div>
                <div className="auto-detail-row">
                  <span>Pre-flight Gate</span>
                  <strong>AI Recommendation Reviewed · No Autonomous Shell</strong>
                </div>
              </div>

              <div className="auto-exec-log">
                <div>$ ansible-playbook restart-degraded-service.yml --check-gate</div>
                {approvalStage >= 1 && (
                  <div className="log-accent">
                    [AUTH] Operator approval verified · RBAC token accepted
                  </div>
                )}
                {approvalStage === 1 && <div>[TASK] Running controlled service check...</div>}
                {approvalStage === 2 && (
                  <>
                    <div className="log-ok">
                      [TASK] Target state verified · Execution record saved to AuditLog
                    </div>
                    <div className="log-ok">[RESULT] Playbook completed safely (rc=0)</div>
                  </>
                )}
              </div>

              <div className="auto-exec-actions">
                <button
                  type="button"
                  className="apple-pill-cta"
                  onClick={handleRunApprovalDemo}
                >
                  {approvalStage === 0 ? (
                    <>
                      <ClipboardCheck size={15} /> Approve &amp; Execute Playbook
                    </>
                  ) : approvalStage === 1 ? (
                    <>
                      <Play size={15} /> Running Verification...
                    </>
                  ) : (
                    <>
                      <RotateCcw size={15} /> Reset Approval Demo
                    </>
                  )}
                </button>
                <span className="auto-audit-hint">
                  {approvalStage === 2 ? (
                    <>
                      <CheckCircle2 size={14} className="text-ok" /> Audit entry recorded
                    </>
                  ) : (
                    <>
                      <Server size={14} /> Execution blocked until operator approval
                    </>
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
