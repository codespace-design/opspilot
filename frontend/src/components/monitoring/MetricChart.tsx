import React from 'react';
import { MetricHistoryPoint } from '../../types';

interface SeriesConfig {
  key: keyof Pick<
    MetricHistoryPoint,
    'cpu_utilization_pct' | 'memory_utilization_pct' | 'disk_utilization_pct' | 'network_rx_bps' | 'network_tx_bps'
  >;
  label: string;
  color: string;
}

interface MetricChartProps {
  title: string;
  subtitle: string;
  points: MetricHistoryPoint[];
  series: SeriesConfig[];
  unit?: string;
  fixedMax?: number;
}

export const MetricChart: React.FC<MetricChartProps> = ({
  title,
  subtitle,
  points,
  series,
  unit = '%',
  fixedMax,
}) => {
  const width = 540;
  const height = 190;
  const padLeft = 40;
  const padRight = 12;
  const padTop = 14;
  const padBottom = 26;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const allValues = points.flatMap((p) => series.map((s) => Number(p[s.key]) || 0));
  const computedMax = fixedMax ?? Math.max(10, ...allValues) * 1.15;
  const yMax = computedMax <= 0 ? 100 : computedMax;

  const formatY = (val: number) => {
    if (unit === 'B/s') {
      if (val >= 1024 * 1024) return `${(val / (1024 * 1024)).toFixed(1)}M`;
      if (val >= 1024) return `${(val / 1024).toFixed(0)}K`;
      return `${val.toFixed(0)}`;
    }
    return `${val.toFixed(0)}%`;
  };

  const buildPath = (key: SeriesConfig['key']) => {
    if (points.length === 0) return '';
    return points
      .map((pt, idx) => {
        const x =
          points.length === 1
            ? padLeft + innerW / 2
            : padLeft + (idx / (points.length - 1)) * innerW;
        const val = Math.min(yMax, Math.max(0, Number(pt[key]) || 0));
        const y = padTop + innerH - (val / yMax) * innerH;
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const firstTime = points.length > 0 ? new Date(points[0].timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
  const lastTime = points.length > 1 ? new Date(points[points.length - 1].timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

  return (
    <div className="chart-card">
      <div className="chart-header">
        <div>
          <h4>{title}</h4>
          <small>{subtitle}</small>
        </div>
        <div className="chart-legend">
          {series.map((s) => {
            const latest = points.length > 0 ? Number(points[points.length - 1][s.key]) || 0 : 0;
            return (
              <span key={s.key} className="legend-item">
                <span className="legend-dot" style={{ background: s.color }} />
                {s.label}: <strong>{unit === 'B/s' ? `${formatY(latest)}/s` : `${latest.toFixed(1)}%`}</strong>
              </span>
            );
          })}
        </div>
      </div>

      {points.length === 0 ? (
        <div className="chart-empty">Collecting Prometheus time-series samples...</div>
      ) : (
        <svg viewBox={`0 0 ${width} ${height}`} className="chart-svg" preserveAspectRatio="none">
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = padTop + innerH - ratio * innerH;
            return (
              <g key={ratio}>
                <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="var(--border-subtle)" strokeDasharray="3 3" />
                <text x={padLeft - 6} y={y + 3} textAnchor="end" fill="var(--text-muted)" fontSize="10" fontFamily="var(--font-mono)">
                  {formatY(ratio * yMax)}
                </text>
              </g>
            );
          })}

          {series.map((s) => (
            <path
              key={s.key}
              d={buildPath(s.key)}
              fill="none"
              stroke={s.color}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}

          {firstTime && (
            <text x={padLeft} y={height - 6} fill="var(--text-muted)" fontSize="10" fontFamily="var(--font-mono)">
              {firstTime}
            </text>
          )}
          {lastTime && (
            <text x={width - padRight} y={height - 6} textAnchor="end" fill="var(--text-muted)" fontSize="10" fontFamily="var(--font-mono)">
              {lastTime}
            </text>
          )}
        </svg>
      )}
    </div>
  );
};
