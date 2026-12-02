import React, { useState, useEffect, useCallback } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sliders,
  Play,
  Trash2,
} from 'lucide-react';
import { api } from '../../services/api';
import { AlertItem, AlertRuleItem, AlertSummary, User } from '../../types';

interface AlertsViewProps {
  currentUser: User | null;
  onRequireAuth: () => void;
  onSummaryChange?: (summary: AlertSummary) => void;
}

export const AlertsView: React.FC<AlertsViewProps> = ({
  currentUser,
  onRequireAuth,
  onSummaryChange,
}) => {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [rules, setRules] = useState<AlertRuleItem[]>([]);
  const [summary, setSummary] = useState<AlertSummary | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [showRuleForm, setShowRuleForm] = useState(false);

  // Rule form state
  const [ruleName, setRuleName] = useState('');
  const [metricName, setMetricName] = useState<AlertRuleItem['metric_name']>('cpu_utilization_pct');
  const [operator, setOperator] = useState<AlertRuleItem['operator']>('GT');
  const [threshold, setThreshold] = useState(80);
  const [severity, setSeverity] = useState<AlertRuleItem['severity']>('WARNING');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canOperate = currentUser?.role === 'ADMIN' || currentUser?.role === 'OPERATOR';
  const canDelete = currentUser?.role === 'ADMIN';

  const fetchAlertsData = useCallback(async () => {
    if (!currentUser) return;
    setLoading(true);
    setError(null);
    try {
      const [alertsData, rulesData, summaryData] = await Promise.all([
        api.get<AlertItem[]>('/alerts/'),
        api.get<AlertRuleItem[]>('/alerts/rules/'),
        api.get<AlertSummary>('/alerts/summary/'),
      ]);
      setAlerts(alertsData);
      setRules(rulesData);
      setSummary(summaryData);
      if (onSummaryChange) onSummaryChange(summaryData);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load alerts');
    } finally {
      setLoading(false);
    }
  }, [currentUser, onSummaryChange]);

  useEffect(() => {
    fetchAlertsData();
  }, [fetchAlertsData]);

  const handleAcknowledge = async (id: string) => {
    try {
      await api.post(`/alerts/${id}/acknowledge/`, {});
      await fetchAlertsData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Acknowledge failed');
    }
  };

  const handleResolve = async (id: string) => {
    try {
      await api.post(`/alerts/${id}/resolve/`, { notes: 'Resolved via OpsPilot console' });
      await fetchAlertsData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Resolve failed');
    }
  };

  const handleEvaluateNow = async () => {
    try {
      await api.post('/alerts/evaluate/', {});
      await fetchAlertsData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Evaluation failed');
    }
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/alerts/rules/', {
        name: ruleName,
        metric_name: metricName,
        operator,
        threshold: Number(threshold),
        severity,
        is_enabled: true,
      });
      setRuleName('');
      setShowRuleForm(false);
      await fetchAlertsData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create alert rule');
    }
  };

  const handleToggleRule = async (rule: AlertRuleItem) => {
    try {
      await api.patch(`/alerts/rules/${rule.id}/`, { is_enabled: !rule.is_enabled });
      await fetchAlertsData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to toggle rule');
    }
  };

  const handleDeleteRule = async (id: number) => {
    try {
      await api.delete(`/alerts/rules/${id}/`);
      await fetchAlertsData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to delete rule');
    }
  };

  if (!currentUser) {
    return (
      <section className="panel">
        <div className="empty-state">
          <AlertTriangle size={44} />
          <h3>Sign In to Manage Alerts & Incidents</h3>
          <p>Threshold rules, alert acknowledgement, and incident resolution require an authenticated session.</p>
          <button className="btn-primary" style={{ marginTop: '16px' }} onClick={onRequireAuth}>
            Sign In / Register
          </button>
        </div>
      </section>
    );
  }

  const filteredAlerts = alerts.filter((a) => statusFilter === 'ALL' || a.status === statusFilter);

  return (
    <div className="alerts-view">
      {/* Summary Strip */}
      <section className="grid">
        <article className="card">
          <div className="card-head">
            <span>Active Alerts</span>
            <ShieldAlert size={18} />
          </div>
          <strong>{summary?.active ?? 0}</strong>
          <small>{summary?.open_critical ?? 0} critical · {summary?.open_warning ?? 0} warning</small>
        </article>
        <article className="card">
          <div className="card-head">
            <span>Acknowledged</span>
            <AlertTriangle size={18} />
          </div>
          <strong>{summary?.acknowledged ?? 0}</strong>
          <small>Under active investigation</small>
        </article>
        <article className="card">
          <div className="card-head">
            <span>Resolved</span>
            <CheckCircle2 size={18} />
          </div>
          <strong>{summary?.resolved ?? 0}</strong>
          <small>Closed incidents</small>
        </article>
        <article className="card">
          <div className="card-head">
            <span>Enabled Rules</span>
            <Sliders size={18} />
          </div>
          <strong>{summary?.enabled_rules ?? rules.filter((r) => r.is_enabled).length}</strong>
          <small>Evaluated every 30s by Celery</small>
        </article>
      </section>

      {error && <div className="modal-alert-error">{error}</div>}

      {/* Alerts Console */}
      <section className="panel">
        <div className="panel-title">
          <div>
            <h2>Alerts & Incident Feed</h2>
            <p>Threshold breaches detected from Prometheus metrics and host availability.</p>
          </div>
          <div className="actions-cluster">
            <div className="filter-pills">
              {['ALL', 'ACTIVE', 'ACKNOWLEDGED', 'RESOLVED'].map((s) => (
                <button
                  key={s}
                  className={`filter-btn ${statusFilter === s ? 'active' : ''}`}
                  onClick={() => setStatusFilter(s)}
                >
                  {s}
                </button>
              ))}
            </div>
            <button className="btn-refresh" onClick={fetchAlertsData} title="Refresh Alerts">
              <RefreshCw size={15} className={loading ? 'spin' : ''} />
            </button>
            {canOperate && (
              <button className="btn-primary" onClick={handleEvaluateNow}>
                <Play size={15} /> Evaluate Rules Now
              </button>
            )}
          </div>
        </div>

        {filteredAlerts.length === 0 ? (
          <div className="empty-state" style={{ padding: '36px 16px' }}>
            <CheckCircle2 size={40} />
            <h3>No {statusFilter === 'ALL' ? '' : statusFilter.toLowerCase()} alerts</h3>
            <p>All monitored infrastructure is operating within configured threshold rules.</p>
          </div>
        ) : (
          <div className="module-list">
            {filteredAlerts.map((alert) => (
              <div className="alert-row" key={alert.id}>
                <div className="alert-main">
                  <div className="alert-badges">
                    <span
                      className={`badge-status ${
                        alert.severity === 'CRITICAL'
                          ? 'badge-status-critical'
                          : alert.severity === 'WARNING'
                          ? 'badge-status-warning'
                          : 'badge-status-online'
                      }`}
                    >
                      {alert.severity}
                    </span>
                    <span className="badge-phase">{alert.status}</span>
                    <small className="res-os">
                      {alert.source_label} · {new Date(alert.triggered_at).toLocaleString()}
                    </small>
                  </div>
                  <strong>{alert.title}</strong>
                  <small className="res-os">{alert.description}</small>
                </div>

                {canOperate && alert.status !== 'RESOLVED' && (
                  <div className="res-actions">
                    {alert.status === 'ACTIVE' && (
                      <button className="btn-secondary" onClick={() => handleAcknowledge(alert.id)}>
                        Acknowledge
                      </button>
                    )}
                    <button className="btn-primary" onClick={() => handleResolve(alert.id)}>
                      Resolve
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Alert Rules */}
      <section className="panel">
        <div className="panel-title">
          <div>
            <h2>Monitoring Threshold Rules</h2>
            <p>Configure automated alert thresholds evaluated against live Prometheus metrics.</p>
          </div>
          {canOperate && (
            <button className="btn-primary" onClick={() => setShowRuleForm(!showRuleForm)}>
              <Plus size={15} /> {showRuleForm ? 'Close Form' : 'New Threshold Rule'}
            </button>
          )}
        </div>

        {showRuleForm && canOperate && (
          <form onSubmit={handleCreateRule} className="rule-form">
            <div className="form-row">
              <div className="form-group">
                <label>Rule Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Elevated CPU Warning"
                  value={ruleName}
                  onChange={(e) => setRuleName(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Metric</label>
                <select
                  value={metricName}
                  onChange={(e) => setMetricName(e.target.value as AlertRuleItem['metric_name'])}
                >
                  <option value="cpu_utilization_pct">CPU Utilization (%)</option>
                  <option value="memory_utilization_pct">Memory Utilization (%)</option>
                  <option value="disk_utilization_pct">Disk Utilization (%)</option>
                  <option value="is_up">Host Availability (1=Up, 0=Down)</option>
                </select>
              </div>
            </div>

            <div className="form-row-3">
              <div className="form-group">
                <label>Operator</label>
                <select
                  value={operator}
                  onChange={(e) => setOperator(e.target.value as AlertRuleItem['operator'])}
                >
                  <option value="GT">Greater Than (&gt;)</option>
                  <option value="GTE">Greater or Equal (&gt;=)</option>
                  <option value="LT">Less Than (&lt;)</option>
                  <option value="LTE">Less or Equal (&lt;=)</option>
                  <option value="EQ">Equal (==)</option>
                </select>
              </div>
              <div className="form-group">
                <label>Threshold</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={threshold}
                  onChange={(e) => setThreshold(Number(e.target.value))}
                />
              </div>
              <div className="form-group">
                <label>Severity</label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as AlertRuleItem['severity'])}
                >
                  <option value="CRITICAL">CRITICAL</option>
                  <option value="WARNING">WARNING</option>
                  <option value="INFO">INFO</option>
                </select>
              </div>
            </div>

            <div className="modal-actions">
              <button type="submit" className="btn-primary">
                Save Rule
              </button>
            </div>
          </form>
        )}

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Rule</th>
                <th>Metric</th>
                <th>Condition</th>
                <th>Severity</th>
                <th>State</th>
                {canOperate && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {rules.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.name}</strong></td>
                  <td><code>{r.metric_name}</code></td>
                  <td>{r.operator} {r.threshold}</td>
                  <td>
                    <span
                      className={`badge-status ${
                        r.severity === 'CRITICAL'
                          ? 'badge-status-critical'
                          : r.severity === 'WARNING'
                          ? 'badge-status-warning'
                          : 'badge-status-online'
                      }`}
                    >
                      {r.severity}
                    </span>
                  </td>
                  <td>
                    <span className={`badge-status ${r.is_enabled ? 'badge-status-online' : 'badge-status-offline'}`}>
                      {r.is_enabled ? 'ENABLED' : 'DISABLED'}
                    </span>
                  </td>
                  {canOperate && (
                    <td>
                      <div className="res-actions">
                        <button className="btn-secondary" onClick={() => handleToggleRule(r)}>
                          {r.is_enabled ? 'Disable' : 'Enable'}
                        </button>
                        {canDelete && (
                          <button
                            className="btn-icon btn-danger"
                            onClick={() => handleDeleteRule(r.id)}
                            title="Delete Rule"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
