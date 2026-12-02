import React, { useState } from 'react';
import { Bot, Send, X, Sparkles, Terminal } from 'lucide-react';
import { AlertSummary, LiveMetricsResponse } from '../../types';

interface CopilotPaneProps {
  isOpen: boolean;
  liveMetrics: LiveMetricsResponse | null;
  alertSummary: AlertSummary | null;
  resourceCount: number;
  onClose: () => void;
  onNavigate: (tab: string) => void;
}

export const CopilotPane: React.FC<CopilotPaneProps> = ({
  isOpen,
  liveMetrics,
  alertSummary,
  resourceCount,
  onClose,
  onNavigate,
}) => {
  const [draft, setDraft] = useState('');

  if (!isOpen) return null;

  const quickPrompts = [
    'Why is host disk usage above 75%?',
    'Summarize active infrastructure alerts',
    'Inspect container memory consumers',
  ];

  return (
    <aside className="ide-copilot-pane">
      <div className="ide-copilot-header">
        <div className="ide-copilot-title">
          <Bot size={15} />
          <span>OPSPILOT COPILOT</span>
        </div>
        <button className="ide-icon-btn" onClick={onClose} title="Close Assistant Pane">
          <X size={14} />
        </button>
      </div>

      <div className="ide-copilot-body">
        <div className="copilot-context-card">
          <div className="copilot-context-head">
            <Sparkles size={13} />
            <span>Attached Telemetry Context</span>
          </div>
          <div className="copilot-kv">
            <span>Resources</span>
            <code>{resourceCount} registered</code>
          </div>
          <div className="copilot-kv">
            <span>Host CPU / RAM</span>
            <code>
              {liveMetrics
                ? `${liveMetrics.cpu_utilization_pct.toFixed(1)}% / ${liveMetrics.memory_utilization_pct.toFixed(1)}%`
                : 'unauthenticated'}
            </code>
          </div>
          <div className="copilot-kv">
            <span>Open Alerts</span>
            <code>{alertSummary ? alertSummary.active + alertSummary.acknowledged : 0} active</code>
          </div>
        </div>

        <div className="copilot-notice">
          <strong>Phase 4 Preview</strong>
          <p>
            Conversational diagnostics and grounded LLM tool-calling over Prometheus &amp; Alert logs will activate in Phase 4.
          </p>
        </div>

        <div className="copilot-prompts">
          <small>SUGGESTED QUERIES</small>
          {quickPrompts.map((p) => (
            <button
              key={p}
              className="copilot-prompt-btn"
              onClick={() => setDraft(p)}
            >
              <Terminal size={12} />
              <span>{p}</span>
            </button>
          ))}
        </div>

        <div className="copilot-links">
          <button className="btn-secondary" onClick={() => onNavigate('monitoring')}>
            Open Live Metrics
          </button>
          <button className="btn-secondary" onClick={() => onNavigate('alerts')}>
            Inspect Alerts
          </button>
        </div>
      </div>

      <form
        className="ide-copilot-input-box"
        onSubmit={(e) => {
          e.preventDefault();
          setDraft('');
        }}
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask OpsPilot Copilot (Phase 4)..."
        />
        <button type="submit" className="ide-icon-btn" title="Phase 4">
          <Send size={13} />
        </button>
      </form>
    </aside>
  );
};
