import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  Check,
  Copy,
  RotateCcw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { NlpResponse, runNlpQuery } from '../../utils/nlpAssistant';
import { OpsPilotLogo } from '../common/OpsPilotLogo';

interface RavenTurn {
  id: number;
  question: string;
  response: NlpResponse;
}

interface GrotAskAiPanelProps {
  queryText: string;
  querySeq: number;
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
  onClose: () => void;
  onAskNew: (question: string) => void;
  onNavigateSection: (sectionId: string) => void;
}

type AgentPhase = 'thinking' | 'searching' | 'streaming' | 'done';

function buildTokens(res: NlpResponse): string[] {
  const lines: string[] = [];
  if (res.title) lines.push(`## ${res.title}`);
  if (res.intro) lines.push(res.intro);
  if (res.bullets.length > 0) {
    lines.push('### Key capabilities');
    res.bullets.forEach((b) => lines.push(`- **${b.lead}** — ${b.text}`));
  }
  if (res.closingNote) lines.push(res.closingNote);

  const tokens: string[] = [];
  lines.forEach((line, idx) => {
    line.split(' ').forEach((w) => {
      if (w.length > 0) tokens.push(w);
    });
    if (idx < lines.length - 1) tokens.push('\n');
  });
  return tokens;
}

export const GrotAskAiPanel: React.FC<GrotAskAiPanelProps> = ({
  queryText,
  querySeq,
  onClose,
  onAskNew,
  onNavigateSection,
}) => {
  const [turns, setTurns] = useState<RavenTurn[]>([]);
  const [phase, setPhase] = useState<AgentPhase>('thinking');
  const [tokenCount, setTokenCount] = useState<number>(0);
  const [composerInput, setComposerInput] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<Record<number, 'up' | 'down'>>({});

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!queryText.trim()) return;
    if (timerRef.current) window.clearTimeout(timerRef.current);

    const response = runNlpQuery(queryText);
    const id = Date.now();
    const tokens = buildTokens(response);

    setTurns((prev) => [...prev, { id, question: queryText.trim(), response }]);
    setPhase('thinking');
    setTokenCount(0);

    // Deliberate, natural thinking pause (~2.5 seconds before streaming begins)
    const tSearch = window.setTimeout(() => {
      setPhase('searching');
    }, 1250);

    let stepTimeout: number | null = null;
    const tStream = window.setTimeout(() => {
      setPhase('streaming');
      let current = 0;

      const tickNextToken = () => {
        current += 1;
        setTokenCount(current);
        if (current >= tokens.length) {
          setPhase('done');
          return;
        }
        const tok = tokens[current - 1] || '';
        // Slight natural pause on punctuation & line breaks
        const delay =
          tok === '\n'
            ? 95
            : tok.endsWith('.') || tok.endsWith('?') || tok.endsWith(':')
            ? 72
            : 30;
        stepTimeout = window.setTimeout(tickNextToken, delay);
        timerRef.current = stepTimeout;
      };

      stepTimeout = window.setTimeout(tickNextToken, 40);
      timerRef.current = stepTimeout;
    }, 2500);

    return () => {
      window.clearTimeout(tSearch);
      window.clearTimeout(tStream);
      if (stepTimeout) window.clearTimeout(stepTimeout);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [queryText, querySeq]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [turns.length, phase, tokenCount]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = composerInput.trim();
    if (!clean) return;
    setComposerInput('');
    onAskNew(clean);
  };

  const handleCopy = (turn: RavenTurn) => {
    const text = [
      turn.response.title,
      turn.response.intro,
      ...turn.response.bullets.map((b) => `- ${b.lead}: ${b.text}`),
      turn.response.closingNote,
    ]
      .filter(Boolean)
      .join('\n');
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(turn.id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const renderBody = (turn: RavenTurn, isLatest: boolean) => {
    const allTokens = buildTokens(turn.response);
    const activeTokens = isLatest ? allTokens.slice(0, tokenCount) : allTokens;
    const isTyping = isLatest && phase === 'streaming';
    const text = activeTokens.join(' ').replace(/ \n /g, '\n').replace(/ \n/g, '\n');
    const lines = text.split('\n').filter((l) => l.length > 0);

    return (
      <div className="raven-stream-body">
        {lines.map((line, i) => {
          const caret = i === lines.length - 1 && isTyping ? <span className="cgpt-caret" /> : null;
          if (line.startsWith('## ')) {
            return (
              <h4 key={i}>
                {line.slice(3)}
                {caret}
              </h4>
            );
          }
          if (line.startsWith('### ')) {
            return (
              <h5 key={i}>
                {line.slice(4)}
                {caret}
              </h5>
            );
          }
          if (line.startsWith('- ')) {
            const content = line.slice(2);
            const match = content.match(/^\*\*(.+?)\*\*\s*(.*)$/);
            return (
              <div key={i} className="raven-bullet-row">
                <span className="raven-bullet-dot" />
                <span>
                  {match ? (
                    <>
                      <strong>{match[1]}</strong> {match[2]}
                    </>
                  ) : (
                    content
                  )}
                  {caret}
                </span>
              </div>
            );
          }
          return (
            <p key={i}>
              {line}
              {caret}
            </p>
          );
        })}

        {(!isLatest || phase === 'done') && turn.response.table && (
          <div className="grot-table-wrap">
            <table className="grot-table">
              <thead>
                <tr>
                  <th>{turn.response.table.headers[0]}</th>
                  <th>{turn.response.table.headers[1]}</th>
                </tr>
              </thead>
              <tbody>
                {turn.response.table.rows.map(([c1, c2]) => (
                  <tr key={c1}>
                    <td>{c1}</td>
                    <td>{c2}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {(!isLatest || phase === 'done') && turn.response.linkChip && (
          <div className="raven-link-row">
            <button
              type="button"
              className="grot-inline-link"
              onClick={() => onNavigateSection(turn.response.linkChip!.sectionId)}
            >
              {turn.response.linkChip.label} &rarr;
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="raven-stage">
      {/* Subtle Top Atmospheric Gradient Strip matching Grafana Ask AI Screen */}
      <div className="raven-top-wash" aria-hidden="true" />

      <div className="raven-center-col">
        <div className="raven-top-actions">
          <button type="button" className="grot-back-btn" onClick={onClose}>
            <ArrowLeft size={13} /> Back to Overview
          </button>
        </div>

        <div className="raven-thread">
          {turns.map((turn, idx) => {
            const isLatest = idx === turns.length - 1;
            const activePhase: AgentPhase = isLatest ? phase : 'done';
            const isBusy = activePhase !== 'done';

            return (
              <div key={turn.id} className="raven-turn">
                {/* Right-Aligned Dark Question Bubble */}
                <div className="raven-user-row">
                  <div className="raven-user-pill">{turn.question}</div>
                </div>

                {/* Single Clean Centered Card matching Grafana Grot Screenshot */}
                <div className={`raven-card ${isBusy ? 'is-active' : ''}`}>
                  <div className="raven-card-header">
                    <div className={`raven-portrait-ring ${isBusy ? 'pulsing' : ''}`}>
                      <img src="/raven-avatar.jpg" alt="Raven" className="raven-portrait-img" />
                    </div>
                    <strong>Raven</strong>
                    <div className="raven-header-right">
                      <OpsPilotLogo size={22} showText={false} animated={isBusy} />
                    </div>
                  </div>

                  {(activePhase === 'thinking' || activePhase === 'searching') && (
                    <div className="raven-thinking-row">
                      <span className="grot-dots" aria-hidden="true">
                        <span />
                        <span />
                        <span />
                      </span>
                      <span className="raven-thinking-text">
                        {activePhase === 'thinking'
                          ? 'Raven is thinking...'
                          : 'Raven is analyzing OpsPilot architecture...'}
                      </span>
                    </div>
                  )}

                  {(activePhase === 'streaming' || activePhase === 'done') && renderBody(turn, isLatest)}

                  {activePhase === 'done' && (
                    <div className="raven-card-actions">
                      <button
                        type="button"
                        className="grot-icon-act"
                        onClick={() => handleCopy(turn)}
                        title="Copy"
                      >
                        {copiedId === turn.id ? <Check size={13} /> : <Copy size={13} />}
                      </button>
                      <button
                        type="button"
                        className={`grot-icon-act ${feedback[turn.id] === 'up' ? 'active' : ''}`}
                        onClick={() => setFeedback((f) => ({ ...f, [turn.id]: 'up' }))}
                        title="Helpful"
                      >
                        <ThumbsUp size={13} />
                      </button>
                      <button
                        type="button"
                        className={`grot-icon-act ${feedback[turn.id] === 'down' ? 'active' : ''}`}
                        onClick={() => setFeedback((f) => ({ ...f, [turn.id]: 'down' }))}
                        title="Not helpful"
                      >
                        <ThumbsDown size={13} />
                      </button>
                      <button
                        type="button"
                        className="grot-icon-act"
                        onClick={() => onAskNew(turn.question)}
                        title="Ask again"
                      >
                        <RotateCcw size={13} />
                      </button>

                      {turn.response.suggestedFollowups.length > 0 && (
                        <div className="raven-followups">
                          {turn.response.suggestedFollowups.slice(0, 2).map((q) => (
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
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Pinned Clean Bottom Input Bar matching Image 1 ("What do you want to know?") */}
      <div className="raven-bottom-bar-wrap">
        <form className="raven-bottom-pill" onSubmit={handleSubmit}>
          <span className="gf-ask-label">
            <Sparkles size={14} />
          </span>
          <input
            type="text"
            value={composerInput}
            onChange={(e) => setComposerInput(e.target.value)}
            placeholder="What do you want to know?"
            aria-label="Ask Raven"
          />
          <button
            type="submit"
            className="raven-send-circle"
            disabled={!composerInput.trim()}
            aria-label="Send to Raven"
          >
            <ArrowUp size={15} />
          </button>
        </form>
      </div>
    </section>
  );
};
