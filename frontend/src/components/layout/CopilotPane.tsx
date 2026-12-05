import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Send,
  X,
  Sparkles,
  Terminal,
  Plus,
  ArrowRight,
  Trash2,
  Copy,
  Check,
} from 'lucide-react';
import { api } from '../../services/api';
import {
  AlertSummary,
  AnomalySummary,
  AssistantMessageItem,
  ConversationSessionItem,
  LiveMetricsResponse,
  User,
} from '../../types';

interface CopilotPaneProps {
  isOpen: boolean;
  currentUser: User | null;
  liveMetrics: LiveMetricsResponse | null;
  alertSummary: AlertSummary | null;
  anomalySummary: AnomalySummary | null;
  resourceCount: number;
  seedPrompt?: { text: string; seq: number } | null;
  onClose: () => void;
  onNavigate: (tab: string) => void;
  onRequireAuth: () => void;
}

const renderInline = (line: string) => {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={idx}>{part.slice(1, -1)}</code>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
};

const CopilotRichContent: React.FC<{ content: string }> = ({ content }) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const segments = content.split(/(```[\s\S]*?```)/g);

  const handleCopy = (key: string, code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  return (
    <div className="copilot-msg-text">
      {segments.map((seg, sIdx) => {
        if (seg.startsWith('```') && seg.endsWith('```')) {
          const inner = seg.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, '').trim();
          const key = `code-${sIdx}`;
          return (
            <div key={key} className="copilot-code-block">
              <div className="copilot-code-bar">
                <span>Command / Snippet</span>
                <button type="button" onClick={() => handleCopy(key, inner)}>
                  {copiedKey === key ? <Check size={11} /> : <Copy size={11} />}
                  {copiedKey === key ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre><code>{inner}</code></pre>
            </div>
          );
        }

        return seg
          .split('\n')
          .filter((l) => l.trim().length > 0)
          .map((line, lIdx) => <p key={`${sIdx}-${lIdx}`}>{renderInline(line)}</p>);
      })}
    </div>
  );
};

export const CopilotPane: React.FC<CopilotPaneProps> = ({
  isOpen,
  currentUser,
  liveMetrics,
  alertSummary,
  anomalySummary,
  resourceCount,
  seedPrompt,
  onClose,
  onNavigate,
  onRequireAuth,
}) => {
  const [sessions, setSessions] = useState<ConversationSessionItem[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AssistantMessageItem[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastSeedSeq = useRef<number>(0);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  const loadSessions = useCallback(async () => {
    if (!currentUser) return;
    try {
      const list = await api.get<ConversationSessionItem[]>('/assistant/sessions/');
      setSessions(list);
      if (list.length > 0 && !activeSessionId) {
        const latest = await api.get<ConversationSessionItem>(`/assistant/sessions/${list[0].id}/`);
        setActiveSessionId(latest.id);
        setMessages(latest.messages || []);
      }
    } catch {
      // Keep pane usable even if initial session fetch fails
    }
  }, [currentUser, activeSessionId]);

  useEffect(() => {
    if (isOpen && currentUser) {
      loadSessions();
    }
  }, [isOpen, currentUser, loadSessions]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendQuery = useCallback(
    async (text: string) => {
      const clean = text.trim();
      if (!clean || !currentUser || sending) return;

      setSending(true);
      setError(null);
      setDraft('');

      try {
        const res = await api.post<{
          session_id: string;
          session_title: string;
          user_message: AssistantMessageItem;
          assistant_message: AssistantMessageItem;
        }>('/assistant/ask/', {
          content: clean,
          ...(activeSessionId ? { session_id: activeSessionId } : {}),
        });
        setActiveSessionId(res.session_id);
        setMessages((prev) => [...prev, res.user_message, res.assistant_message]);
        api.get<ConversationSessionItem[]>('/assistant/sessions/').then(setSessions).catch(() => {});
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Assistant request failed');
      } finally {
        setSending(false);
      }
    },
    [currentUser, sending, activeSessionId]
  );

  useEffect(() => {
    if (seedPrompt && seedPrompt.seq > lastSeedSeq.current && currentUser) {
      lastSeedSeq.current = seedPrompt.seq;
      sendQuery(seedPrompt.text);
    }
  }, [seedPrompt, currentUser, sendQuery]);

  const handleSelectSession = async (sessionId: string) => {
    setError(null);
    try {
      const detail = await api.get<ConversationSessionItem>(`/assistant/sessions/${sessionId}/`);
      setActiveSessionId(detail.id);
      setMessages(detail.messages || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load session');
    }
  };

  const handleNewSession = () => {
    setActiveSessionId(null);
    setMessages([]);
    setError(null);
  };

  const handleDeleteCurrent = async () => {
    if (!activeSessionId) return;
    try {
      await api.delete(`/assistant/sessions/${activeSessionId}/`);
      const next = sessions.filter((s) => s.id !== activeSessionId);
      setSessions(next);
      setActiveSessionId(null);
      setMessages([]);
    } catch {
      // ignore
    }
  };

  if (!isOpen) return null;

  const quickPrompts = [
    'How do I add a Rocky Linux / Ubuntu VM?',
    'What do I run externally for analytics & anomaly detection?',
    'Explain VirtualBox 10.0.2.15 NAT networking',
    'Summarize active infrastructure alerts and ML anomalies',
  ];

  const latestAssistantMsg = [...messages].reverse().find((m) => m.sender === 'ASSISTANT');

  return (
    <aside className="ide-copilot-pane">
      <div className="ide-copilot-header">
        <div className="ide-copilot-title">
          <img src="/raven-avatar.jpg" alt="Raven AI" className="raven-mini-avatar" />
          <span>RAVEN COPILOT</span>
        </div>
        <div className="res-actions" style={{ gap: 2 }}>
          {currentUser && (
            <button
              className="ide-icon-btn"
              onClick={handleNewSession}
              title="New Troubleshooting Session"
            >
              <Plus size={14} />
            </button>
          )}
          {activeSessionId && (
            <button
              className="ide-icon-btn"
              onClick={handleDeleteCurrent}
              title="Delete Current Session"
            >
              <Trash2 size={13} />
            </button>
          )}
          <button className="ide-icon-btn" onClick={onClose} title="Close Assistant Pane">
            <X size={14} />
          </button>
        </div>
      </div>

      <div className="ide-copilot-body">
        <div className="copilot-context-card">
          <div className="copilot-context-head">
            <Sparkles size={13} />
            <span>Live Telemetry Context</span>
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
                : 'offline'}
            </code>
          </div>
          <div className="copilot-kv">
            <span>Alerts / Anomalies</span>
            <code>
              {alertSummary ? alertSummary.active + alertSummary.acknowledged : 0} /{' '}
              {anomalySummary ? anomalySummary.unacknowledged : 0}
            </code>
          </div>
        </div>

        {sessions.length > 0 && (
          <div className="copilot-session-bar">
            <select
              value={activeSessionId || ''}
              onChange={(e) => {
                if (e.target.value) handleSelectSession(e.target.value);
                else handleNewSession();
              }}
              aria-label="Select conversation session"
            >
              <option value="">+ New Setup / Diagnostic Session</option>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>
        )}

        {error && <div className="error-banner" style={{ margin: 0 }}>{error}</div>}

        {!currentUser ? (
          <div className="copilot-notice">
            <strong>Authentication Required</strong>
            <p>Sign in to ask Raven for VM onboarding guides, Prometheus setup, and live diagnostics.</p>
            <button className="btn-primary" style={{ marginTop: 8, width: '100%' }} onClick={onRequireAuth}>
              Sign In
            </button>
          </div>
        ) : messages.length === 0 ? (
          <div className="copilot-prompts">
            <small>SETUP GUIDES &amp; DIAGNOSTICS</small>
            {quickPrompts.map((p) => (
              <button
                key={p}
                className="copilot-prompt-btn"
                onClick={() => sendQuery(p)}
                disabled={sending}
              >
                <Terminal size={12} />
                <span>{p}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="copilot-thread">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`copilot-msg ${msg.sender === 'USER' ? 'is-user' : 'is-assistant'}`}
              >
                <div className="copilot-msg-role">
                  {msg.sender === 'USER' ? 'You' : 'Raven'}
                </div>
                <CopilotRichContent content={msg.content} />
                {msg.sender === 'ASSISTANT' && msg.evidence_context?.metrics && (
                  <div className="copilot-evidence-row">
                    <span>CPU {msg.evidence_context.metrics.cpu_pct}%</span>
                    <span>RAM {msg.evidence_context.metrics.memory_pct}%</span>
                    <span>Disk {msg.evidence_context.metrics.disk_pct}%</span>
                  </div>
                )}
                {msg.sender === 'ASSISTANT' && msg.suggested_action && (
                  <button
                    type="button"
                    className="copilot-action-chip"
                    onClick={() => onNavigate(msg.suggested_action!.target_tab)}
                  >
                    <span>{msg.suggested_action.label}</span>
                    <ArrowRight size={12} />
                  </button>
                )}
              </div>
            ))}
            {!sending &&
              latestAssistantMsg?.evidence_context?.suggested_followups &&
              latestAssistantMsg.evidence_context.suggested_followups.length > 0 && (
                <div className="copilot-followups">
                  {latestAssistantMsg.evidence_context.suggested_followups.map((q) => (
                    <button
                      key={q}
                      type="button"
                      className="copilot-followup-pill"
                      onClick={() => sendQuery(q)}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
            {sending && (
              <div className="copilot-msg is-assistant">
                <div className="copilot-msg-role">Raven</div>
                <div className="copilot-msg-text">
                  <p>Analyzing infrastructure &amp; telemetry state...</p>
                </div>
              </div>
            )}
            <div ref={threadEndRef} />
          </div>
        )}

        <div className="copilot-links">
          <button className="btn-secondary" onClick={() => onNavigate('inventory')}>
            Inventory
          </button>
          <button className="btn-secondary" onClick={() => onNavigate('monitoring')}>
            Metrics
          </button>
          <button className="btn-secondary" onClick={() => onNavigate('anomaly')}>
            Anomalies
          </button>
          <button className="btn-secondary" onClick={() => onNavigate('automation')}>
            Automation
          </button>
        </div>
      </div>

      <form
        className="ide-copilot-input-box"
        onSubmit={(e) => {
          e.preventDefault();
          sendQuery(draft);
        }}
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={currentUser ? 'Ask Raven how to connect a VM, setup analytics...' : 'Sign in to ask...'}
          disabled={!currentUser || sending}
        />
        <button
          type="submit"
          className="ide-icon-btn"
          title="Ask Raven"
          disabled={!currentUser || sending || !draft.trim()}
        >
          <Send size={13} />
        </button>
      </form>
    </aside>
  );
};
