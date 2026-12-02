import React, { useState, useEffect, useCallback } from 'react';
import {
  Activity,
  Cpu,
  HardDrive,
  Network,
  RefreshCw,
  Server,
  Box,
  Radio,
  Database,
} from 'lucide-react';
import { api } from '../../services/api';
import {
  ContainerMetric,
  InfrastructureResource,
  LiveMetricsResponse,
  MetricHistoryPoint,
  ScrapeTarget,
  User,
} from '../../types';
import { MetricChart } from './MetricChart';

interface MonitoringViewProps {
  currentUser: User | null;
  resources: InfrastructureResource[];
  initialResourceId?: string;
  onRequireAuth: () => void;
}

const formatBytesPerSec = (bps: number) => {
  if (bps >= 1024 * 1024) return `${(bps / (1024 * 1024)).toFixed(2)} MB/s`;
  if (bps >= 1024) return `${(bps / 1024).toFixed(1)} KB/s`;
  return `${bps} B/s`;
};

const formatUptime = (seconds: number | null) => {
  if (!seconds) return '—';
  const days = Math.floor(seconds / 86400);
  const hrs = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  return days > 0 ? `${days}d ${hrs}h` : `${hrs}h ${mins}m`;
};

export const MonitoringView: React.FC<MonitoringViewProps> = ({
  currentUser,
  resources,
  initialResourceId = '',
  onRequireAuth,
}) => {
  const [selectedResourceId, setSelectedResourceId] = useState<string>(initialResourceId);

  useEffect(() => {
    if (initialResourceId) {
      setSelectedResourceId(initialResourceId);
    }
  }, [initialResourceId]);
  const [range, setRange] = useState<'15m' | '1h' | '6h' | '24h'>('1h');
  const [live, setLive] = useState<LiveMetricsResponse | null>(null);
  const [history, setHistory] = useState<MetricHistoryPoint[]>([]);
  const [containers, setContainers] = useState<ContainerMetric[]>([]);
  const [targets, setTargets] = useState<ScrapeTarget[]>([]);
  const [loading, setLoading] = useState(false);
  const [collecting, setCollecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canCollect = currentUser?.role === 'ADMIN' || currentUser?.role === 'OPERATOR';

  const fetchAll = useCallback(async () => {
    if (!currentUser) return;
    setLoading(true);
    setError(null);
    const resQuery = selectedResourceId ? `resource_id=${selectedResourceId}` : '';
    const historyQuery = `range=${range}${resQuery ? `&${resQuery}` : ''}`;

    try {
      const [liveData, histData, ctrData, tgtData] = await Promise.all([
        api.get<LiveMetricsResponse>(`/monitoring/live/${resQuery ? `?${resQuery}` : ''}`),
        api.get<{ points: MetricHistoryPoint[] }>(`/monitoring/history/?${historyQuery}`),
        api.get<{ containers: ContainerMetric[] }>('/monitoring/containers/'),
        api.get<{ targets: ScrapeTarget[] }>('/monitoring/targets/'),
      ]);
      setLive(liveData);
      setHistory(histData.points || []);
      setContainers(ctrData.containers || []);
      setTargets(tgtData.targets || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load monitoring metrics');
    } finally {
      setLoading(false);
    }
  }, [currentUser, selectedResourceId, range]);

  useEffect(() => {
    fetchAll();
    if (!currentUser) return;
    const timer = setInterval(fetchAll, 15000);
    return () => clearInterval(timer);
  }, [fetchAll, currentUser]);

  const handleManualCollect = async () => {
    setCollecting(true);
    try {
      await api.post('/monitoring/collect/', {});
      await fetchAll();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Snapshot collection failed');
    } finally {
      setCollecting(false);
    }
  };

  if (!currentUser) {
    return (
      <section className="panel">
        <div className="empty-state">
          <Activity size={44} />
          <h3>Sign In to View Live Infrastructure Metrics</h3>
          <p>Prometheus time-series metrics and container telemetry require an authenticated OpsPilot session.</p>
          <button className="btn-primary" style={{ marginTop: '16px' }} onClick={onRequireAuth}>
            Sign In / Register
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="monitoring-view">
      {/* Toolbar */}
      <section className="panel" style={{ marginTop: 0 }}>
        <div className="panel-title" style={{ marginBottom: 0, paddingBottom: 0, borderBottom: 'none' }}>
          <div>
            <h2>Live Infrastructure Metrics</h2>
            <p>
              Prometheus + Node Exporter + cAdvisor ·{' '}
              <span className={live?.prometheus_reachable ? 'text-ok' : 'text-warn'}>
                {live?.prometheus_reachable ? 'Scraper Connected' : 'Fallback Snapshot Mode'}
              </span>
            </p>
          </div>

          <div className="actions-cluster">
            <select
              className="control-select"
              value={selectedResourceId}
              onChange={(e) => setSelectedResourceId(e.target.value)}
            >
              <option value="">Local Host (node-exporter)</option>
              {resources.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>

            <div className="filter-pills">
              {(['15m', '1h', '6h', '24h'] as const).map((r) => (
                <button
                  key={r}
                  className={`filter-btn ${range === r ? 'active' : ''}`}
                  onClick={() => setRange(r)}
                >
                  {r}
                </button>
              ))}
            </div>

            <button className="btn-refresh" onClick={fetchAll} title="Refresh Now">
              <RefreshCw size={15} className={loading ? 'spin' : ''} />
            </button>

            {canCollect && (
              <button className="btn-primary" onClick={handleManualCollect} disabled={collecting}>
                <Database size={15} />
                {collecting ? 'Collecting...' : 'Collect Snapshot'}
              </button>
            )}
          </div>
        </div>
      </section>

      {error && <div className="modal-alert-error">{error}</div>}

      {/* Real-time KPI Row */}
      <section className="grid">
        <article className="card">
          <div className="card-head">
            <span>CPU Utilization</span>
            <Cpu size={18} />
          </div>
          <strong>{live ? `${live.cpu_utilization_pct.toFixed(1)}%` : '—'}</strong>
          <div className="meter-track">
            <div
              className="meter-fill"
              style={{ width: `${Math.min(100, live?.cpu_utilization_pct || 0)}%`, background: '#38bdf8' }}
            />
          </div>
          <small style={{ marginTop: '6px' }}>
            Load (1m): {live?.load_1m !== null && live?.load_1m !== undefined ? live.load_1m : '—'}
          </small>
        </article>

        <article className="card">
          <div className="card-head">
            <span>Memory Usage</span>
            <Activity size={18} />
          </div>
          <strong>{live ? `${live.memory_utilization_pct.toFixed(1)}%` : '—'}</strong>
          <div className="meter-track">
            <div
              className="meter-fill"
              style={{ width: `${Math.min(100, live?.memory_utilization_pct || 0)}%`, background: '#a78bfa' }}
            />
          </div>
          <small style={{ marginTop: '6px' }}>RAM pressure across host</small>
        </article>

        <article className="card">
          <div className="card-head">
            <span>Disk Utilization</span>
            <HardDrive size={18} />
          </div>
          <strong>{live ? `${live.disk_utilization_pct.toFixed(1)}%` : '—'}</strong>
          <div className="meter-track">
            <div
              className="meter-fill"
              style={{ width: `${Math.min(100, live?.disk_utilization_pct || 0)}%`, background: '#34d399' }}
            />
          </div>
          <small style={{ marginTop: '6px' }}>Root filesystem capacity</small>
        </article>

        <article className="card">
          <div className="card-head">
            <span>Network & Uptime</span>
            <Network size={18} />
          </div>
          <strong style={{ fontSize: '20px' }}>
            {live ? `↓ ${formatBytesPerSec(live.network_rx_bps)}` : '—'}
          </strong>
          <small>
            ↑ {live ? formatBytesPerSec(live.network_tx_bps) : '—'} · Up {formatUptime(live?.uptime_seconds ?? null)}
          </small>
          <span
            className={`badge-status ${live?.is_up ? 'badge-status-online' : 'badge-status-offline'}`}
            style={{ alignSelf: 'flex-start', marginTop: '8px' }}
          >
            {live?.is_up ? 'TARGET UP' : 'UNREACHABLE'}
          </span>
        </article>
      </section>

      {/* Historical Charts */}
      <section className="charts-grid">
        <MetricChart
          title="CPU, Memory & Disk Trend"
          subtitle={`Historical utilization (${range})`}
          points={history}
          unit="%"
          fixedMax={100}
          series={[
            { key: 'cpu_utilization_pct', label: 'CPU', color: '#38bdf8' },
            { key: 'memory_utilization_pct', label: 'RAM', color: '#a78bfa' },
            { key: 'disk_utilization_pct', label: 'Disk', color: '#34d399' },
          ]}
        />

        <MetricChart
          title="Network I/O Throughput"
          subtitle={`Receive vs Transmit (${range})`}
          points={history}
          unit="B/s"
          series={[
            { key: 'network_rx_bps', label: 'RX', color: '#38bdf8' },
            { key: 'network_tx_bps', label: 'TX', color: '#f59e0b' },
          ]}
        />
      </section>

      {/* Docker Containers (cAdvisor) */}
      <section className="panel">
        <div className="panel-title">
          <div>
            <h2>Docker Container Telemetry (cAdvisor)</h2>
            <p>Live container CPU, working-set memory, and network rate scraped by Prometheus.</p>
          </div>
          <Box size={20} />
        </div>

        {containers.length === 0 ? (
          <div className="empty-state" style={{ padding: '30px 16px' }}>
            <Box size={32} />
            <h3>No container metrics reported yet</h3>
            <p>Ensure cAdvisor is running and scraped by Prometheus.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Container</th>
                  <th>ID</th>
                  <th>CPU %</th>
                  <th>Memory (MB)</th>
                  <th>Net RX</th>
                  <th>Net TX</th>
                </tr>
              </thead>
              <tbody>
                {containers.map((c) => (
                  <tr key={c.name}>
                    <td><strong>{c.name}</strong></td>
                    <td><code>{c.container_id}</code></td>
                    <td>{c.cpu_pct.toFixed(2)}%</td>
                    <td>{c.memory_mb.toFixed(1)} MB</td>
                    <td>{formatBytesPerSec(c.network_rx_bps)}</td>
                    <td>{formatBytesPerSec(c.network_tx_bps)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Prometheus Scrape Targets */}
      <section className="panel">
        <div className="panel-title">
          <div>
            <h2>Prometheus Scrape Targets</h2>
            <p>Live exporter health reported by Prometheus /api/v1/targets.</p>
          </div>
          <Radio size={20} />
        </div>

        <div className="target-grid">
          {targets.length === 0 ? (
            <small className="res-os">No active Prometheus targets detected.</small>
          ) : (
            targets.map((t) => (
              <div className="target-card" key={`${t.job}-${t.instance}`}>
                <div className="res-card-top">
                  <div className="res-badge-type">
                    <Server size={15} />
                    <span>{t.job}</span>
                  </div>
                  <span className={`badge-status ${t.health === 'up' ? 'badge-status-online' : 'badge-status-critical'}`}>
                    {t.health}
                  </span>
                </div>
                <div className="res-title-group">
                  <h4>{t.instance}</h4>
                  <small>{t.scrape_url} · {t.last_scrape_duration_ms} ms</small>
                </div>
                {t.last_error && <small className="text-err">{t.last_error}</small>}
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
