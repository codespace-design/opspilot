import React, { useState, useEffect, useCallback } from 'react';
import {
  Activity,
  Bot,
  CheckCircle2,
  Cpu,
  Play,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { api } from '../../services/api';
import {
  AnomalyEventItem,
  AnomalyModelItem,
  AnomalySummary,
  User,
} from '../../types';

interface AnomalyViewProps {
  currentUser: User | null;
  onRequireAuth: () => void;
  onSummaryChange?: (summary: AnomalySummary) => void;
  onAskCopilot?: (prompt: string) => void;
}

const METRIC_LABELS: Record<string, string> = {
  cpu_utilization_pct: 'CPU Usage (%)',
  memory_utilization_pct: 'Memory Usage (%)',
  disk_utilization_pct: 'Disk Usage (%)',
  network_rx_bps: 'Network RX (B/s)',
  network_tx_bps: 'Network TX (B/s)',
};

export const AnomalyView: React.FC<AnomalyViewProps> = ({
  currentUser,
  onRequireAuth,
  onSummaryChange,
  onAskCopilot,
}) => {
  const [events, setEvents] = useState<AnomalyEventItem[]>([]);
  const [models, setModels] = useState<AnomalyModelItem[]>([]);
  const [summary, setSummary] = useState<AnomalySummary | null>(null);
  const [filterMode, setFilterMode] = useState<'UNACK' | 'ALL' | 'CRITICAL' | 'WARNING'>('UNACK');
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canOperate = currentUser?.role === 'ADMIN' || currentUser?.role === 'OPERATOR';

  const fetchAnomalyData = useCallback(async () => {
    if (!currentUser) return;
    setLoading(true);
    setError(null);
    try {
      const [eventsData, modelsData, summaryData] = await Promise.all([
        api.get<AnomalyEventItem[]>('/anomaly/events/'),
        api.get<AnomalyModelItem[]>('/anomaly/models/'),
        api.get<AnomalySummary>('/anomaly/summary/'),
      ]);
      setEvents(eventsData);
      setModels(modelsData);
      setSummary(summaryData);
      if (onSummaryChange) onSummaryChange(summaryData);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load anomaly telemetry');
    } finally {
      setLoading(false);
    }
  }, [currentUser, onSummaryChange]);

  useEffect(() => {
    fetchAnomalyData();
  }, [fetchAnomalyData]);

  const handleRunScan = async () => {
    setScanning(true);
    setScanMessage(null);
    setError(null);
    try {
      const res = await api.post<{
        scanned_sources: number;
        sample_count: number;
        events_created: number;
      }>('/anomaly/scan/', {});
      setScanMessage(
        `Scanned ${res.scanned_sources} source(s) across ${res.sample_count} snapshots · ${res.events_created} new anomaly event(s) flagged.`
      );
      await fetchAnomalyData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Anomaly scan failed');
    } finally {
      setScanning(false);
    }
  };

  const handleAcknowledge = async (id: string) => {
    try {
      await api.post(`/anomaly/events/${id}/acknowledge/`, {});
      await fetchAnomalyData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Acknowledge failed');
    }
  };

  if (!currentUser) {
    return (
      <section className="panel">
        <div className="empty-state">
          <Sparkles size={44} />
          <h3>Sign In to Access ML Anomaly Detection</h3>
          <p>Scikit-learn Isolation Forest baselines and anomaly events require an authenticated OpsPilot session.</p>
          <button className="btn-primary" style={{ marginTop: '16px' }} onClick={onRequireAuth}>
            Sign In
          </button>
        </div>
      </section>
    );
  }

  const activeModel = models[0] || null;
  const baselineEntries = Object.entries(
    activeModel?.parameters?.baseline_stats || summary?.latest_model?.baseline_stats || {}
  );

  const filteredEvents = events.filter((ev) => {
    if (filterMode === 'UNACK') return !ev.is_acknowledged;
    if (filterMode === 'CRITICAL') return ev.severity === 'CRITICAL';
    if (filterMode === 'WARNING') return ev.severity === 'WARNING';
    return true;
  });

  return (
    <div className="workbench-stack">
      <div className="ide-section-bar">
        <div>
          <h2>Isolation Forest Anomaly Detection</h2>
          <small>
            Multivariate baseline modeling across Prometheus &amp; PostgreSQL telemetry snapshots
          </small>
        </div>

        <div className="res-actions">
          <button className="btn-secondary" onClick={fetchAnomalyData} disabled={loading}>
            <RefreshCw size={13} /> {loading ? 'Refreshing...' : 'Refresh'}
          </button>
          {canOperate && (
            <button className="btn-primary" onClick={handleRunScan} disabled={scanning}>
              <Play size={13} /> {scanning ? 'Training & Scanning...' : 'Run ML Scan'}
            </button>
          )}
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}
      {scanMessage && (
        <div className="info-banner" style={{ padding: '10px 14px', borderRadius: 6, background: 'rgba(1,120,224,0.12)', border: '1px solid rgba(1,120,224,0.35)', fontSize: '12.5px' }}>
          {scanMessage}
        </div>
      )}

      {/* Summary Cards */}
      <section className="grid">
        <div className="panel stat-card">
          <div className="stat-header">
            <span className="stat-label">UNACKNOWLEDGED</span>
            <ShieldAlert size={16} />
          </div>
          <div className="stat-value">{summary ? summary.unacknowledged : 0}</div>
          <small className="stat-note">
            {summary ? `${summary.critical} critical · ${summary.warning} warning` : 'Awaiting scan'}
          </small>
        </div>

        <div className="panel stat-card">
          <div className="stat-header">
            <span className="stat-label">MODEL ENGINE</span>
            <Sparkles size={16} />
          </div>
          <div className="stat-value" style={{ fontSize: '18px' }}>
            {activeModel?.algorithm || 'IsolationForest'}
          </div>
          <small className="stat-note">
            {activeModel ? `${activeModel.sample_count} training samples` : 'Not trained yet'}
          </small>
        </div>

        <div className="panel stat-card">
          <div className="stat-header">
            <span className="stat-label">TOTAL FLAGGED</span>
            <Activity size={16} />
          </div>
          <div className="stat-value">{summary ? summary.total_events : events.length}</div>
          <small className="stat-note">
            {activeModel
              ? `Updated ${new Date(activeModel.trained_at).toLocaleTimeString()}`
              : 'Schedule: every 60s'}
          </small>
        </div>
      </section>

      {/* Trained Baseline Bounds */}
      <section className="panel">
        <div className="panel-title">
          <div>
            <h2>Learned Baseline Ranges</h2>
            <p>
              Expected operating bands computed from historical snapshots (n_estimators=
              {activeModel?.parameters?.n_estimators ?? 100}, contamination=
              {activeModel?.parameters?.contamination ?? 0.08}).
            </p>
          </div>
          <Cpu size={18} />
        </div>

        {baselineEntries.length === 0 ? (
          <div className="empty-state" style={{ padding: '24px' }}>
            <p>Run your first ML scan after telemetry snapshots accumulate to populate baseline bounds.</p>
          </div>
        ) : (
          <div className="anomaly-baseline-grid">
            {baselineEntries.map(([metricKey, st]) => (
              <div key={metricKey} className="anomaly-baseline-card">
                <div className="anomaly-baseline-head">
                  <strong>{METRIC_LABELS[metricKey] || metricKey}</strong>
                  <code>mean {st.mean}</code>
                </div>
                <div className="anomaly-baseline-meta">
                  <span>Expected: {st.expected_min} – {st.expected_max}</span>
                  <span>Observed: {st.min} – {st.max}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Anomaly Events Table */}
      <section className="panel">
        <div className="panel-title">
          <div>
            <h2>Detected Anomaly Events</h2>
            <p>Outliers scoring negative on Isolation Forest or exceeding 2σ expected bounds.</p>
          </div>

          <div className="res-actions">
            {(['UNACK', 'ALL', 'CRITICAL', 'WARNING'] as const).map((mode) => (
              <button
                key={mode}
                className={filterMode === mode ? 'btn-primary' : 'btn-secondary'}
                onClick={() => setFilterMode(mode)}
              >
                {mode === 'UNACK' ? 'Unacknowledged' : mode}
              </button>
            ))}
          </div>
        </div>

        {filteredEvents.length === 0 ? (
          <div className="empty-state" style={{ padding: '28px' }}>
            <CheckCircle2 size={32} />
            <h3>No Matching Anomalies</h3>
            <p>All monitored signals are within trained Isolation Forest baseline thresholds.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Severity</th>
                  <th>Source</th>
                  <th>Metric</th>
                  <th>Observed</th>
                  <th>Expected Band</th>
                  <th>Score</th>
                  <th>Detected</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredEvents.map((ev) => (
                  <tr key={ev.id}>
                    <td>
                      <span
                        className={`ide-badge ${
                          ev.severity === 'CRITICAL'
                            ? 'badge-crit'
                            : ev.severity === 'WARNING'
                              ? 'badge-warn'
                              : 'badge-ok'
                        }`}
                      >
                        {ev.severity}
                      </span>
                    </td>
                    <td><strong>{ev.resource_name || ev.source_label}</strong></td>
                    <td><code>{METRIC_LABELS[ev.metric_name] || ev.metric_name}</code></td>
                    <td><strong>{ev.detected_value}</strong></td>
                    <td><code>{ev.expected_range_min} – {ev.expected_range_max}</code></td>
                    <td><code>{ev.anomaly_score.toFixed(3)}</code></td>
                    <td><small>{new Date(ev.detected_at).toLocaleString()}</small></td>
                    <td>
                      <div className="res-actions">
                        {onAskCopilot && (
                          <button
                            className="btn-xs"
                            onClick={() =>
                              onAskCopilot(
                                `Explain ${ev.source_label} ${ev.metric_name} anomaly (observed ${ev.detected_value}, score ${ev.anomaly_score.toFixed(3)})`
                              )
                            }
                          >
                            <Bot size={11} /> Diagnose
                          </button>
                        )}
                        {!ev.is_acknowledged && canOperate && (
                          <button
                            className="btn-xs btn-xs-primary"
                            onClick={() => handleAcknowledge(ev.id)}
                          >
                            Acknowledge
                          </button>
                        )}
                        {ev.is_acknowledged && (
                          <span className="ide-badge badge-neutral">ACKED</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
