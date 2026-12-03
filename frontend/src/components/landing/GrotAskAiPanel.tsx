import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { NlpResponse, runNlpQuery } from '../../utils/nlpAssistant';

export interface AskAiEntry {
  id: number;
  question: string;
  response: NlpResponse;
}

interface GrotAskAiPanelProps {
  queryText: string;
  querySeq: number;
  onClose: () => void;
  onAskNew: (question: string) => void;
  onNavigateSection: (sectionId: string) => void;
}

type AgentPhase = 'thinking' | 'searching' | 'streaming' | 'done';

export const GrotAskAiPanel: React.FC<GrotAskAiPanelProps> = ({
  queryText,
  querySeq,
  onClose,
  onAskNew,
  onNavigateSection,
}) => {
  const [entries, setEntries] = useState<AskAiEntry[]>([]);
  const [phase, setPhase] = useState<AgentPhase>('thinking');
  const [visibleBullets, setVisibleBullets] = useState<number>(0);
  const [followUpInput, setFollowUpInput] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<Record<number, 'up' | 'down'>>({});

  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!queryText.trim()) return;
    const response = runNlpQuery(queryText);
    const id = Date.now();

    setEntries((prev) => [...prev.slice(-2), { id, question: queryText.trim(), response }]);

    if (prefersReducedMotion) {
      setPhase('done');
      setVisibleBullets(response.bullets.length + 2);
      return;
    }

    setPhase('thinking');
    setVisibleBullets(0);

    const t1 = window.setTimeout(() => setPhase('searching'), 450);
    const t2 = window.setTimeout(() => setPhase('streaming'), 1050);

    const streamTimers: number[] = [];
    const totalSteps = response.bullets.length + 2;
    for (let s = 1; s <= totalSteps; s++) {
      streamTimers.push(
        window.setTimeout(() => {
          setVisibleBullets(s);
          if (s === totalSteps) setPhase('done');
        }, 1150 + s * 160)
      );
    }

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      streamTimers.forEach((t) => window.clearTimeout(t));
    };
  }, [queryText, querySeq, prefersReducedMotion]);

  const handleCopy = (entry: AskAiEntry) => {
    const text = [
      entry.response.title,
      entry.response.intro,
      ...entry.response.bullets.map((b) => `- ${b.lead}: ${b.text}`),
      entry.response.closingNote,
    ].join('\n');
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(entry.id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const handleFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = followUpInput.trim();
    if (!clean) return;
    setFollowUpInput('');
    onAskNew(clean);
  };

  return (
    <div className="grot-session-wrap">
      <div className="grot-top-bar">
        <button type="button" className="grot-back-btn" onClick={onClose}>
          <ArrowLeft size={14} /> Back to Overview
        </button>
        <span className="nlp-phase-badge">Client-Side NLP · Core AI Next Phase</span>
      </div>

      <div className="grot-thread">
        {entries.map((entry, idx) => {
          const isLatest = idx === entries.length - 1;
          const activePhase: AgentPhase = isLatest ? phase : 'done';
          const bulletsShown = isLatest
            ? visibleBullets
            : entry.response.bullets.length + 2;

          return (
            <div key={entry.id} className="grot-turn">
              {/* Right-Aligned Dark User Question Bubble (like Grafana Grot video) */}
              <div className="grot-user-row">
                <div className="grot-user-pill">{entry.question}</div>
              </div>

              {/* Left-Aligned Glowing Aura Response Card */}
              <motion.div
                className="grot-answer-card"
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
              >
                <div className="grot-agent-header">
                  <div className="grot-avatar">
                    <Activity size={14} />
                  </div>
                  <strong>OpsPilot Assistant</strong>
                  <span className="grot-intent-pill">{entry.response.intent}</span>
                </div>

                {/* Phase 1 & 2: Thinking / Searching Status Shimmer */}
                {(activePhase === 'thinking' || activePhase === 'searching') && (
                  <div className="grot-thinking-line">
                    <span className="grot-dots" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                    </span>
                    <span className="grot-status-text">
                      {activePhase === 'thinking'
                        ? 'Thinking...'
                        : 'Analyzing NLP intent & searching OpsPilot architecture...'}
                    </span>
                  </div>
                )}

                {/* Phase 3 & 4: Streamed Structured Markdown Response */}
                {(activePhase === 'streaming' || activePhase === 'done') && (
                  <div className="grot-body">
                    <h4>{entry.response.title}</h4>
                    <p>
                      {entry.response.intro}{' '}
                      {entry.response.linkChip && (
                        <button
                          type="button"
                          className="grot-inline-link"
                          onClick={() => onNavigateSection(entry.response.linkChip!.sectionId)}
                        >
                          {entry.response.linkChip.label} <ArrowRight size={11} />
                        </button>
                      )}
                    </p>

                    {bulletsShown >= 1 && (
                      <>
                        <h5>Key capabilities</h5>
                        <ul className="grot-bullets">
                          {entry.response.bullets.map((b, bIdx) =>
                            bulletsShown > bIdx ? (
                              <li key={b.lead}>
                                <strong>{b.lead}</strong> — {b.text}
                              </li>
                            ) : null
                          )}
                        </ul>
                      </>
                    )}

                    {entry.response.table &&
                      bulletsShown > entry.response.bullets.length && (
                        <div className="grot-table-wrap">
                          <table className="grot-table">
                            <thead>
                              <tr>
                                <th>{entry.response.table.headers[0]}</th>
                                <th>{entry.response.table.headers[1]}</th>
                              </tr>
                            </thead>
                            <tbody>
                              {entry.response.table.rows.map(([col1, col2]) => (
                                <tr key={col1}>
                                  <td>{col1}</td>
                                  <td>{col2}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                    {activePhase === 'done' && (
                      <>
                        <p className="grot-closing-note">{entry.response.closingNote}</p>

                        <div className="grot-action-row">
                          <button
                            type="button"
                            className="grot-icon-act"
                            onClick={() => handleCopy(entry)}
                            title="Copy response"
                          >
                            {copiedId === entry.id ? <Check size={13} /> : <Copy size={13} />}
                          </button>
                          <button
                            type="button"
                            className={`grot-icon-act ${feedback[entry.id] === 'up' ? 'active' : ''}`}
                            onClick={() => setFeedback((f) => ({ ...f, [entry.id]: 'up' }))}
                            title="Helpful"
                          >
                            <ThumbsUp size={13} />
                          </button>
                          <button
                            type="button"
                            className={`grot-icon-act ${feedback[entry.id] === 'down' ? 'active' : ''}`}
                            onClick={() => setFeedback((f) => ({ ...f, [entry.id]: 'down' }))}
                            title="Not helpful"
                          >
                            <ThumbsDown size={13} />
                          </button>

                          <div className="grot-followup-chips">
                            {entry.response.suggestedFollowups.slice(0, 2).map((q) => (
                              <button
                                key={q}
                                type="button"
                                className="grot-chip-btn"
                                onClick={() => onAskNew(q)}
                              >
                                {q}
                              </button>
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </motion.div>
            </div>
          );
        })}
      </div>

      {/* Follow-up Ask AI Input Pill */}
      <form className="gf-ask-ai-pill grot-followup-form" onSubmit={handleFollowUp}>
        <span className="gf-ask-label">
          <Sparkles size={14} /> Ask AI
        </span>
        <input
          type="text"
          value={followUpInput}
          onChange={(e) => setFollowUpInput(e.target.value)}
          placeholder="Ask a follow-up question..."
          aria-label="Ask a follow-up question"
        />
        <button type="submit" className="gf-ask-submit" aria-label="Send follow-up">
          <ArrowRight size={14} />
        </button>
      </form>
    </div>
  );
};
