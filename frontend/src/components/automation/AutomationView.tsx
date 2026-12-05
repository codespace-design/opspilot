import React, { useState, useEffect, useCallback } from 'react';
import {
  CheckCircle2,
  Clock,
  FileCode2,
  Play,
  RefreshCw,
  ShieldCheck,
  Terminal,
  X,
  XCircle,
} from 'lucide-react';
import { api } from '../../services/api';
import {
  AnsiblePlaybookItem,
  AutomationRequestItem,
  AutomationSummary,
  InfrastructureResource,
  User,
} from '../../types';

interface AutomationViewProps {
  currentUser: User | null;
  resources: InfrastructureResource[];
  onRequireAuth: () => void;
  onSummaryChange?: (summary: AutomationSummary) => void;
}

export const AutomationView: React.FC<AutomationViewProps> = ({
  currentUser,
  resources,
  onRequireAuth,
  onSummaryChange,
}) => {
  const [playbooks, setPlaybooks] = useState<AnsiblePlaybookItem[]>([]);
  const [requests, setRequests] = useState<AutomationRequestItem[]>([]);
  const [summary, setSummary] = useState<AutomationSummary | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // New request composer state
  const [selectedPlaybookId, setSelectedPlaybookId] = useState<number | ''>('');
  const [selectedResourceId, setSelectedResourceId] = useState<string>('');
  const [dryRun, setDryRun] = useState<boolean>(true);
  const [paramValues, setParamValues] = useState<Record<string, string>>({});
  const [reason, setReason] = useState<string>('');

  const [selectedAuditReq, setSelectedAuditReq] = useState<AutomationRequestItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canRequest = currentUser?.role === 'ADMIN' || currentUser?.role === 'OPERATOR';
  const canApprove = currentUser?.role === 'ADMIN';

  const fetchAll = useCallback(async () => {
    if (!currentUser) return;
    setLoading(true);
    setError(null);
    try {
      const [pbData, reqData, sumData] = await Promise.all([
        api.get<AnsiblePlaybookItem[]>('/automation/playbooks/'),
        api.get<AutomationRequestItem[]>('/automation/requests/'),
        api.get<AutomationSummary>('/automation/summary/'),
      ]);
      setPlaybooks(pbData);
      setRequests(reqData);
      setSummary(sumData);
      if (onSummaryChange) onSummaryChange(sumData);
      if (pbData.length > 0 && selectedPlaybookId === '') {
        setSelectedPlaybookId(pbData[0].id);
        setParamValues({ ...(pbData[0].default_parameters || {}) });
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load automation playbooks');
    } finally {
      setLoading(false);
    }
  }, [currentUser, onSummaryChange, selectedPlaybookId]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleSelectPlaybook = (pb: AnsiblePlaybookItem) => {
    setSelectedPlaybookId(pb.id);
    setParamValues({ ...(pb.default_parameters || {}) });
    setNotice(null);
    setError(null);
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlaybookId || !canRequest) return;
    setSubmitting(true);
    setNotice(null);
    setError(null);
    try {
      const res = await api.post<AutomationRequestItem>('/automation/requests/', {
        playbook: selectedPlaybookId,
        target_resource: selectedResourceId || null,
        parameters: paramValues,
        dry_run: dryRun,
        reason: reason.trim(),
      });
      setReason('');
      setNotice(
        `Submitted '${res.playbook_name}' for ${res.target_label} (${res.dry_run ? '--check dry-run' : 'live run'}) — awaiting Admin approval.`
      );
      await fetchAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create automation request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (reqId: string) => {
    setActingId(reqId);
    setNotice(null);
    setError(null);
    try {
      const updated = await api.post<AutomationRequestItem>(
        `/automation/requests/${reqId}/approve/`,
        {}
      );
      setNotice(
        `Playbook '${updated.playbook_name}' finished with status ${updated.status}` +
          (updated.audit ? ` (rc=${updated.audit.return_code}, ${updated.audit.duration_ms}ms)` : '')
      );
      await fetchAll();
      setSelectedAuditReq(updated);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Approval execution failed');
    } finally {
      setActingId(null);
    }
  };

  const handleReject = async (reqId: string) => {
    setActingId(reqId);
    setError(null);
    try {
      await api.post(`/automation/requests/${reqId}/reject/`, {
        reason: 'Rejected via OpsPilot RBAC Gate',
      });
      await fetchAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Reject failed');
    } finally {
      setActingId(null);
    }
  };

  if (!currentUser) {
    return (
      <section className="panel">
        <div className="empty-state">
          <Terminal size={44} />
          <h3>Sign In to Access Ansible Automation</h3>
          <p>Approval-gated playbook execution and AuditLog records require an authenticated OpsPilot session.</p>
          <button className="btn-primary" style={{ marginTop: 16 }} onClick={onRequireAuth}>
            Sign In
          </button>
        </div>
      </section>
    );
  }

  const activePlaybook = playbooks.find((p) => p.id === selectedPlaybookId) || null;
  const activeParamKeys = Object.keys(activePlaybook?.default_parameters || {});
  const selectedTarget = resources.find((r) => r.id === selectedResourceId) || null;
  const targetIncompatible = Boolean(
    selectedTarget &&
      activePlaybook &&
      activePlaybook.allowed_resource_types.length > 0 &&
      !activePlaybook.allowed_resource_types.includes(selectedTarget.resource_type)
  );

  const filteredRequests = requests.filter((r) => {
    if (statusFilter === 'ALL') return true;
    return r.status === statusFilter;
  });

  return (
    <div className="workbench-stack">
      <div className="ide-section-bar">
        <div>
          <h2>Ansible Automation &amp; RBAC Gate</h2>
          <small>
            Whitelisted YAML playbooks · Human-in-the-loop approval · Immutable execution AuditLog
          </small>
        </div>
        <button className="btn-secondary" onClick={fetchAll} disabled={loading}>
          <RefreshCw size={13} /> {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}
      {notice && (
        <div
          className="info-banner"
          style={{
            padding: '10px 14px',
            borderRadius: 6,
            background: 'rgba(1, 120, 224, 0.12)',
            border: '1px solid rgba(1, 120, 224, 0.35)',
            fontSize: '12.5px',
          }}
        >
          {notice}
        </div>
      )}

      {/* KPI Row */}
      <section className="grid">
        <div className="panel stat-card">
          <div className="stat-header">
            <span className="stat-label">WHITELISTED PLAYBOOKS</span>
            <FileCode2 size={16} />
          </div>
          <div className="stat-value">{summary ? summary.total_playbooks : playbooks.length}</div>
          <small className="stat-note">backend/playbooks/*.yml</small>
        </div>

        <div className="panel stat-card">
          <div className="stat-header">
            <span className="stat-label">PENDING APPROVAL</span>
            <Clock size={16} />
          </div>
          <div className="stat-value">{summary ? summary.pending_approval : 0}</div>
          <small className="stat-note">RBAC gate awaiting Admin</small>
        </div>

        <div className="panel stat-card">
          <div className="stat-header">
            <span className="stat-label">SUCCEEDED RUNS</span>
            <CheckCircle2 size={16} />
          </div>
          <div className="stat-value">{summary ? summary.succeeded : 0}</div>
          <small className="stat-note">{summary ? `${summary.failed} failed` : 'Audited'}</small>
        </div>
      </section>

      {/* Playbook Catalog + Request Composer */}
      <section className="panel">
        <div className="panel-title">
          <div>
            <h2>Whitelisted Playbook Catalog</h2>
            <p>Select a curated playbook to stage an execution request (--check dry-run enabled by default).</p>
          </div>
          <ShieldCheck size={18} />
        </div>

        <div className="auto-playbook-grid">
          {playbooks.map((pb) => (
            <div
              key={pb.id}
              className={`auto-playbook-card ${selectedPlaybookId === pb.id ? 'selected' : ''}`}
              onClick={() => handleSelectPlaybook(pb)}
            >
              <div className="auto-pb-head">
                <strong>{pb.name}</strong>
                <span
                  className={`ide-badge ${
                    pb.risk_level === 'HIGH'
                      ? 'badge-crit'
                      : pb.risk_level === 'MEDIUM'
                        ? 'badge-warn'
                        : 'badge-ok'
                  }`}
                >
                  {pb.risk_level}
                </span>
              </div>
              <p>{pb.description}</p>
              <div className="auto-pb-foot">
                <code>{pb.playbook_file}</code>
                <span>{pb.requires_approval ? 'RBAC Gate' : 'Direct'}</span>
              </div>
            </div>
          ))}
        </div>

        {canRequest ? (
          <form className="auto-request-form" onSubmit={handleCreateRequest}>
            <div className="auto-form-grid">
              <div className="form-group">
                <label>Selected Playbook</label>
                <select
                  value={selectedPlaybookId}
                  onChange={(e) => {
                    const id = Number(e.target.value);
                    const pb = playbooks.find((item) => item.id === id);
                    if (pb) handleSelectPlaybook(pb);
                  }}
                >
                  {playbooks.map((pb) => (
                    <option key={pb.id} value={pb.id}>
                      {pb.name} ({pb.playbook_file})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Target Resource</label>
                <select
                  value={selectedResourceId}
                  onChange={(e) => setSelectedResourceId(e.target.value)}
                >
                  <option value="">local-host (Control Plane Self-Check)</option>
                  {resources.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.resource_type} · {r.ip_address || 'local'})
                    </option>
                  ))}
                </select>
              </div>

              {activeParamKeys.map((k) => (
                <div className="form-group" key={k}>
                  <label>Param: {k}</label>
                  <input
                    type="text"
                    value={paramValues[k] || ''}
                    onChange={(e) =>
                      setParamValues((prev) => ({ ...prev, [k]: e.target.value }))
                    }
                    placeholder={activePlaybook?.default_parameters?.[k] || ''}
                  />
                </div>
              ))}

              <div className="form-group">
                <label>Change Justification</label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Optional ticket or incident note..."
                />
              </div>
            </div>

            <div className="auto-form-actions">
              <label className="auto-check-toggle">
                <input
                  type="checkbox"
                  checked={dryRun}
                  onChange={(e) => setDryRun(e.target.checked)}
                />
                <span>
                  Run with <code>--check</code> dry-run mode ·{' '}
                  {selectedTarget
                    ? selectedTarget.resource_type === 'DOCKER_CONTAINER'
                      ? 'Transport: Container cAdvisor + TCP Probe'
                      : `Transport: SSH (${selectedTarget.ip_address || selectedTarget.hostname || 'host'})`
                    : 'Transport: Local Control Plane'}
                </span>
              </label>

              <button
                type="submit"
                className="btn-primary"
                disabled={submitting || !selectedPlaybookId || targetIncompatible}
              >
                <Play size={13} />{' '}
                {targetIncompatible
                  ? `Requires ${activePlaybook?.allowed_resource_types.join(' / ')}`
                  : submitting
                    ? 'Submitting...'
                    : 'Submit Automation Request'}
              </button>
            </div>
          </form>
        ) : (
          <div className="empty-state" style={{ padding: '16px', marginTop: 14 }}>
            <small>VIEWER role has read-only visibility. Sign in as OPERATOR or ADMIN to request playbook runs.</small>
          </div>
        )}
      </section>

      {/* Requests & RBAC Approval Queue */}
      <section className="panel">
        <div className="panel-title">
          <div>
            <h2>Execution Queue &amp; AuditLog</h2>
            <p>Admin approval unlocks execution via ansible-playbook and writes an immutable audit trail.</p>
          </div>
          <div className="res-actions">
            {(['ALL', 'PENDING_APPROVAL', 'SUCCESS', 'FAILED', 'REJECTED'] as const).map((st) => (
              <button
                key={st}
                className={statusFilter === st ? 'btn-primary' : 'btn-secondary'}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {filteredRequests.length === 0 ? (
          <div className="empty-state" style={{ padding: '24px' }}>
            <Terminal size={32} />
            <h3>No Automation Requests Yet</h3>
            <p>Submit a playbook request above to test the approval-gated execution workflow.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Playbook</th>
                  <th>Target</th>
                  <th>Mode</th>
                  <th>Requested By</th>
                  <th>Status</th>
                  <th>Approved By</th>
                  <th>Audit / Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.map((req) => (
                  <tr key={req.id}>
                    <td>
                      <strong>{req.playbook_name}</strong>
                      <br />
                      <small><code>{req.playbook_file}</code></small>
                    </td>
                    <td>{req.target_resource_name || req.target_label}</td>
                    <td>
                      <code>{req.dry_run ? '--check' : 'APPLY'}</code>
                    </td>
                    <td>{req.requested_by_username}</td>
                    <td>
                      <span
                        className={`ide-badge ${
                          req.status === 'SUCCESS'
                            ? 'badge-ok'
                            : req.status === 'FAILED' || req.status === 'REJECTED'
                              ? 'badge-crit'
                              : req.status === 'PENDING_APPROVAL'
                                ? 'badge-warn'
                                : 'badge-neutral'
                        }`}
                      >
                        {req.status}
                      </span>
                    </td>
                    <td>{req.approved_by_username || '—'}</td>
                    <td>
                      <div className="res-actions">
                        {req.status === 'PENDING_APPROVAL' && canApprove && (
                          <>
                            <button
                              className="btn-xs btn-xs-primary"
                              disabled={actingId === req.id}
                              onClick={() => handleApprove(req.id)}
                            >
                              <CheckCircle2 size={11} />{' '}
                              {actingId === req.id ? 'Running...' : 'Approve & Run'}
                            </button>
                            <button
                              className="btn-xs"
                              disabled={actingId === req.id}
                              onClick={() => handleReject(req.id)}
                            >
                              <XCircle size={11} /> Reject
                            </button>
                          </>
                        )}
                        {req.status === 'PENDING_APPROVAL' && !canApprove && (
                          <small style={{ color: 'var(--text-muted)' }}>Admin required</small>
                        )}
                        {req.audit && (
                          <button
                            className="btn-xs"
                            onClick={() => setSelectedAuditReq(req)}
                          >
                            <Terminal size={11} /> AuditLog (rc={req.audit.return_code})
                          </button>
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

      {/* Immutable AuditLog Output Viewer Modal */}
      {selectedAuditReq?.audit && (
        <div className="modal-backdrop" onClick={() => setSelectedAuditReq(null)}>
          <div className="modal-card audit-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h3>Execution AuditLog — {selectedAuditReq.playbook_name}</h3>
                <small>
                  <code>{selectedAuditReq.audit.command_preview}</code> · rc=
                  {selectedAuditReq.audit.return_code} · {selectedAuditReq.audit.duration_ms}ms
                </small>
              </div>
              <button className="ide-icon-btn" onClick={() => setSelectedAuditReq(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="audit-terminal">
              <pre>{selectedAuditReq.audit.stdout || '(no stdout output)'}</pre>
              {selectedAuditReq.audit.stderr && (
                <pre className="audit-stderr">{selectedAuditReq.audit.stderr}</pre>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
