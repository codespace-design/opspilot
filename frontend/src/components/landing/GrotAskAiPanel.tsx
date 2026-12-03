import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  MessageSquare,
  Moon,
  Plus,
  RotateCcw,
  Square,
  Sun,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { NLP_SUGGESTED_PROMPTS, NlpResponse, runNlpQuery } from '../../utils/nlpAssistant';
import { OpsPilotLogo } from '../common/OpsPilotLogo';

interface ChatThreadEntry {
  id: number;
  question: string;
  response: NlpResponse;
  thoughtSeconds: number;
}

interface GrotAskAiPanelProps {
  queryText: string;
  querySeq: number;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onClose: () => void;
  onAskNew: (question: string) => void;
  onNavigateSection: (sectionId: string) => void;
}

type AgentPhase = 'thinking' | 'streaming' | 'done';

/** Formats structured NLP output into clean Markdown-style lines for smooth token streaming */
function buildStreamableTokens(res: NlpResponse): string[] {
  const lines = [
    `## ${res.title}`,
    res.intro,
    `### Key capabilities`,
    ...res.bullets.map((b) => `- **${b.lead}** — ${b.text}`),
    res.closingNote,
  ];
  const tokens: string[] = [];
  lines.forEach((line, lIdx) => {
    const words = line.split(' ');
    words.forEach((w) => tokens.push(w));
    if (lIdx < lines.length - 1) tokens.push('\n');
  });
  return tokens;
}

export const GrotAskAiPanel: React.FC<GrotAskAiPanelProps> = ({
  queryText,
  querySeq,
  theme,
  onToggleTheme,
  onClose,
  onAskNew,
  onNavigateSection,
}) => {
  const [entries, setEntries] = useState<ChatThreadEntry[]>([]);
  const [phase, setPhase] = useState<AgentPhase>('thinking');
  const [reasoningStep, setReasoningStep] = useState<number>(1);
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [expandedReasoning, setExpandedReasoning] = useState<Record<number, boolean>>({});
  const [streamedTokenCount, setStreamedTokenCount] = useState<number>(0);
  const [totalTokens, setTotalTokens] = useState<number>(0);
  const [composerInput, setComposerInput] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<Record<number, 'up' | 'down'>>({});

  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearActiveTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    if (!queryText.trim()) return;
    clearActiveTimers();

    const response = runNlpQuery(queryText);
    const id = Date.now();
    const tokens = buildStreamableTokens(response);

    setEntries((prev) => [
      ...prev,
      { id, question: queryText.trim(), response, thoughtSeconds: 2.2 },
    ]);
    setExpandedReasoning((prev) => ({ ...prev, [id]: true }));
    setPhase('thinking');
    setReasoningStep(1);
    setElapsedMs(0);
    setStreamedTokenCount(0);
    setTotalTokens(tokens.length);

    // Live reasoning timer tick
    const startAt = Date.now();
    const clockInterval = window.setInterval(() => {
      setElapsedMs(Date.now() - startAt);
    }, 100);
    timersRef.current.push(clockInterval);

    // Multi-stage deliberate thinking sequence (2.2s total)
    const s2 = window.setTimeout(() => setReasoningStep(2), 550);
    const s3 = window.setTimeout(() => setReasoningStep(3), 1150);
    const s4 = window.setTimeout(() => setReasoningStep(4), 1750);
    timersRef.current.push(s2, s3, s4);

    // Begin ChatGPT token-by-token typing stream after reasoning completes
    const startStream = window.setTimeout(() => {
      window.clearInterval(clockInterval);
      setElapsedMs(2200);
      setPhase('streaming');
      setExpandedReasoning((prev) => ({ ...prev, [id]: false }));

      let count = 0;
      const tokenTimer = window.setInterval(() => {
        count += 1;
        setStreamedTokenCount(count);
        if (count >= tokens.length) {
          window.clearInterval(tokenTimer);
          setPhase('done');
        }
      }, 24);
      timersRef.current.push(tokenTimer);
    }, 2250);
    timersRef.current.push(startStream);

    return () => {
      window.clearInterval(clockInterval);
      clearActiveTimers();
    };
  }, [queryText, querySeq]);

  // Smooth auto-scroll during thinking & streaming
  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [entries.length, phase, reasoningStep, streamedTokenCount]);

  const handleStopGenerating = () => {
    clearActiveTimers();
    setStreamedTokenCount(totalTokens);
    setPhase('done');
  };

  const handleComposerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = composerInput.trim();
    if (!clean) return;
    setComposerInput('');
    onAskNew(clean);
  };

  const handleNewChat = () => {
    clearActiveTimers();
    setEntries([]);
    onAskNew('What is OpsPilot?');
  };

  const handleCopy = (entry: ChatThreadEntry) => {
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

  const renderStreamedLines = (entry: ChatThreadEntry, isLatest: boolean) => {
    const allTokens = buildStreamableTokens(entry.response);
    const activeTokens = isLatest ? allTokens.slice(0, streamedTokenCount) : allTokens;
    const isActivelyTyping = isLatest && phase === 'streaming';

    const joined = activeTokens.join(' ').replace(/ \n /g, '\n').replace(/ \n/g, '\n');
    const lines = joined.split('\n').filter((l) => l.length > 0);

    return (
      <div className="cgpt-markdown">
        {lines.map((line, idx) => {
          const isLastLine = idx === lines.length - 1;
          const caret = isLastLine && isActivelyTyping ? <span className="cgpt-caret" /> : null;

          if (line.startsWith('## ')) {
            return (
              <h3 key={idx}>
                {line.slice(3)}
                {caret}
              </h3>
            );
          }
          if (line.startsWith('### ')) {
            return (
              <h4 key={idx}>
                {line.slice(4)}
                {caret}
              </h4>
            );
          }
          if (line.startsWith('- ')) {
            const content = line.slice(2);
            const match = content.match(/^\*\*(.+?)\*\*\s*(.*)$/);
            return (
              <div key={idx} className="cgpt-bullet-line">
                <span className="cgpt-bullet-dot" />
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
            <p key={idx}>
              {line}
              {caret}
            </p>
          );
        })}

        {/* Structured Reference Table + Deep-Link after text stream completes */}
        {(!isLatest || phase === 'done') && (
          <>
            {entry.response.table && (
              <div className="grot-table-wrap">
                <table className="grot-table">
                  <thead>
                    <tr>
                      <th>{entry.response.table.headers[0]}</th>
                      <th>{entry.response.table.headers[1]}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entry.response.table.rows.map(([c1, c2]) => (
                      <tr key={c1}>
                        <td>{c1}</td>
                        <td>{c2}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {entry.response.linkChip && (
              <div className="cgpt-source-row">
                <button
                  type="button"
                  className="grot-inline-link"
                  onClick={() => onNavigateSection(entry.response.linkChip!.sectionId)}
                >
                  Open {entry.response.linkChip.label} &rarr;
                </button>
              </div>
            )}
          </>
        )}
      </div>
    );
  };

  return (
    <div className="cgpt-workspace" data-theme={theme}>
      {/* Left History & Suggested Prompts Sidebar (Desktop ChatGPT Layout) */}
      <aside className="cgpt-sidebar">
        <div className="cgpt-sidebar-brand">
          <OpsPilotLogo size={42} showText animated={phase !== 'done'} />
        </div>

        <button type="button" className="cgpt-new-chat-btn" onClick={handleNewChat}>
          <Plus size={14} /> New conversation
        </button>

        <div className="cgpt-sidebar-section">
          <small>CONVERSATION</small>
          {entries.map((ent) => (
            <div key={ent.id} className="cgpt-history-item">
              <MessageSquare size={13} />
              <span>{ent.question}</span>
            </div>
          ))}
        </div>

        <div className="cgpt-sidebar-section">
          <small>SUGGESTED PROMPTS</small>
          {NLP_SUGGESTED_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              className="cgpt-sidebar-prompt"
              onClick={() => onAskNew(q)}
            >
              {q}
            </button>
          ))}
        </div>

        <div className="cgpt-sidebar-foot">
          <button type="button" className="grot-back-btn" onClick={onClose}>
            <ArrowLeft size={13} /> Return to Landing
          </button>
        </div>
      </aside>

      {/* Main ChatGPT Conversation Column */}
      <div className="cgpt-main">
        <header className="cgpt-topbar">
          <div className="cgpt-topbar-left">
            <button type="button" className="grot-back-btn show-mobile-inline" onClick={onClose}>
              <ArrowLeft size={13} /> Back
            </button>
            <div className="cgpt-model-label">
              <strong>OpsPilot AI</strong>
              <span>NLP Preview · Core AI Next Phase</span>
            </div>
          </div>

          <button
            type="button"
            className="apple-ghost-btn"
            onClick={onToggleTheme}
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
          >
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
        </header>

        <div className="cgpt-feed">
          <div className="cgpt-feed-inner">
            {entries.map((entry, idx) => {
              const isLatest = idx === entries.length - 1;
              const isThinking = isLatest && phase === 'thinking';
              const isStreaming = isLatest && phase === 'streaming';
              const isBusy = isThinking || isStreaming;
              const isExpanded = Boolean(expandedReasoning[entry.id]);

              const reasoningSteps = [
                'Tokenizing query & removing natural-language stop words',
                `Expanding technical synonyms across hybrid compute taxonomy`,
                `Matched intent: ${entry.response.intent} (${entry.response.confidence})`,
                `Extracted entities: ${entry.response.entities.join(', ')}`,
              ];

              return (
                <div key={entry.id} className="cgpt-turn-pair">
                  {/* Right-Aligned User Message */}
                  <div className="cgpt-user-row">
                    <div className="cgpt-user-bubble">{entry.question}</div>
                  </div>

                  {/* Left-Aligned Assistant Response with Animated OpsPilot Logo */}
                  <div className="cgpt-assistant-row">
                    <div className="cgpt-avatar-col">
                      <OpsPilotLogo size={42} showText={false} animated={isBusy} />
                    </div>

                    <div className="cgpt-assistant-content">
                      {/* ChatGPT-Style Expandable "Thinking..." / "Thought for 2s" Accordion */}
                      <div className="cgpt-reasoning-block">
                        <button
                          type="button"
                          className={`cgpt-reasoning-toggle ${isThinking ? 'is-active' : ''}`}
                          onClick={() =>
                            setExpandedReasoning((p) => ({ ...p, [entry.id]: !p[entry.id] }))
                          }
                        >
                          <span>
                            {isThinking
                              ? `Thinking (${(elapsedMs / 1000).toFixed(1)}s)...`
                              : `Thought for ${entry.thoughtSeconds.toFixed(1)}s · ${entry.response.intent}`}
                          </span>
                          {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </button>

                        {isExpanded && (
                          <div className="cgpt-reasoning-steps">
                            {reasoningSteps.map((stepText, sIdx) => {
                              const visible = !isThinking || reasoningStep > sIdx;
                              return visible ? (
                                <div key={stepText} className="cgpt-reason-step">
                                  <span className="cgpt-reason-dot" />
                                  <span>{stepText}</span>
                                </div>
                              ) : null;
                            })}
                          </div>
                        )}
                      </div>

                      {/* Word-by-Word Streamed Response */}
                      {(!isThinking) && renderStreamedLines(entry, isLatest)}

                      {/* ChatGPT Bottom Toolbar once complete */}
                      {(!isLatest || phase === 'done') && (
                        <div className="cgpt-msg-actions">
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
                            className="grot-icon-act"
                            onClick={() => onAskNew(entry.question)}
                            title="Regenerate response"
                          >
                            <RotateCcw size={13} />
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
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={feedEndRef} />
          </div>
        </div>

        {/* Sticky ChatGPT-Style Composer Bar */}
        <div className="cgpt-composer-wrap">
          <form className="cgpt-composer" onSubmit={handleComposerSubmit}>
            <input
              type="text"
              value={composerInput}
              onChange={(e) => setComposerInput(e.target.value)}
              placeholder="Message OpsPilot AI (Proxmox VMs, Docker, Isolation Forest, Ansible)..."
              aria-label="Message OpsPilot AI"
            />
            {phase !== 'done' ? (
              <button
                type="button"
                className="cgpt-send-btn stop"
                onClick={handleStopGenerating}
                title="Stop generating"
              >
                <Square size={12} fill="currentColor" />
              </button>
            ) : (
              <button
                type="submit"
                className="cgpt-send-btn"
                disabled={!composerInput.trim()}
                title="Send message"
              >
                <ArrowUp size={15} />
              </button>
            )}
          </form>
          <small className="cgpt-disclaimer">
            Client-side NLP intent &amp; documentation assistant · Core AI telemetry engine joins
            next phase.
          </small>
        </div>
      </div>
    </div>
  );
};
