import React, { useEffect, useRef, useState } from 'react';
import { Layers, RotateCcw, Sparkles } from 'lucide-react';

export type FinishId = 'titanium' | 'glacier' | 'cobalt' | 'emerald';

export interface HotspotSpec {
  id: string;
  label: string;
  layer: string;
  summary: string;
  metrics: string[];
  /** 3D anchor position in model space */
  pos: [number, number, number];
  /** Target camera angles when focused */
  targetYaw: number;
  targetPitch: number;
}

export const HOTSPOTS: HotspotSpec[] = [
  {
    id: 'control-plane',
    label: 'Control Plane',
    layer: 'React + Django REST + JWT',
    summary:
      'Central API and RBAC authority managing hybrid inventory, authentication tokens, approval gates, and audit records.',
    metrics: ['Port 8000 / 5173', 'JWT + 3 Roles', 'PostgreSQL 16'],
    pos: [0, -1.05, 0.95],
    targetYaw: 0.45,
    targetPitch: 0.42,
  },
  {
    id: 'telemetry',
    label: 'Prometheus TSDB',
    layer: 'Prometheus + Node Exporter + cAdvisor',
    summary:
      'Scrapes live CPU, memory, disk, and container telemetry every 15s and persists 30s Celery Beat snapshots.',
    metrics: ['15s Scrape', 'PromQL Range API', 'Ports 9090 / 9100 / 8080'],
    pos: [1.15, -0.3, -0.4],
    targetYaw: -0.75,
    targetPitch: 0.35,
  },
  {
    id: 'ai-ml',
    label: 'AI & Anomaly Engine',
    layer: 'LLM Copilot + Scikit-learn',
    summary:
      'Grounds troubleshooting conversations in live metrics and flags abnormal CPU, RAM, or disk patterns before outages.',
    metrics: ['Isolation Forest', 'Context RAG', 'Alert Correlation'],
    pos: [-1.15, 0.35, 0.35],
    targetYaw: 0.95,
    targetPitch: 0.25,
  },
  {
    id: 'ansible-gate',
    label: 'Ansible & Data Plane',
    layer: 'Linux · Proxmox · Docker · AWS EC2',
    summary:
      'Executes predefined, operator-approved Ansible playbooks across hybrid nodes with full stdout/stderr audit logging.',
    metrics: ['Zero Arbitrary Shell', 'Approval Workflow', 'Multi-Cloud Sync'],
    pos: [0.25, 1.1, 0.9],
    targetYaw: -0.25,
    targetPitch: 0.55,
  },
];

const FINISH_PALETTES: Record<
  FinishId,
  { name: string; swatch: string; primary: string; secondary: string; glow: string }
> = {
  titanium: {
    name: 'Titanium Dark',
    swatch: '#52525b',
    primary: '#38bdf8',
    secondary: '#94a3b8',
    glow: 'rgba(56, 189, 248, 0.28)',
  },
  glacier: {
    name: 'Glacier Silver',
    swatch: '#cbd5e1',
    primary: '#0071e3',
    secondary: '#64748b',
    glow: 'rgba(0, 113, 227, 0.24)',
  },
  cobalt: {
    name: 'Cobalt Ops',
    swatch: '#2563eb',
    primary: '#60a5fa',
    secondary: '#818cf8',
    glow: 'rgba(96, 165, 250, 0.32)',
  },
  emerald: {
    name: 'Emerald Telemetry',
    swatch: '#10b981',
    primary: '#34d399',
    secondary: '#2dd4bf',
    glow: 'rgba(52, 211, 153, 0.28)',
  },
};

interface OpsPilot3DStageProps {
  finish: FinishId;
  onChangeFinish?: (f: FinishId) => void;
  exploded?: boolean;
  onToggleExploded?: () => void;
  stressLevel?: number;
  compact?: boolean;
  theme: 'dark' | 'light';
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

function projectPoint(
  p: Vec3,
  yaw: number,
  pitch: number,
  width: number,
  height: number,
  scale: number
): { x: number; y: number; z: number; s: number } {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);

  // Rotate around Y (yaw)
  const x1 = p.x * cy - p.z * sy;
  const z1 = p.x * sy + p.z * cy;
  const y1 = p.y;

  // Rotate around X (pitch)
  const y2 = y1 * cp - z1 * sp;
  const z2 = y1 * sp + z1 * cp;
  const x2 = x1;

  const camDist = 5.4;
  const factor = camDist / (camDist + z2);
  return {
    x: width / 2 + x2 * scale * factor,
    y: height / 2 + y2 * scale * factor,
    z: z2,
    s: factor,
  };
}

export const OpsPilot3DStage: React.FC<OpsPilot3DStageProps> = ({
  finish,
  onChangeFinish,
  exploded = false,
  onToggleExploded,
  stressLevel = 22,
  compact = false,
  theme,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [activeHotspot, setActiveHotspot] = useState<HotspotSpec>(HOTSPOTS[0]);
  const [isDragging, setIsDragging] = useState(false);
  const [projectedHotspots, setProjectedHotspots] = useState<
    Array<{ spec: HotspotSpec; x: number; y: number; visible: boolean }>
  >([]);

  // Mutable animation state for 60fps smooth drag + inertia
  const animRef = useRef({
    yaw: 0.55,
    pitch: 0.42,
    velYaw: 0.0045,
    velPitch: 0,
    targetYaw: null as number | null,
    targetPitch: null as number | null,
    explodeFactor: exploded ? 1 : 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    time: 0,
  });

  useEffect(() => {
    animRef.current.explodeFactor = exploded ? 1 : animRef.current.explodeFactor;
  }, [exploded]);

  const palette = FINISH_PALETTES[finish];
  const isCritical = stressLevel >= 85;
  const accentColor = isCritical ? '#ef4444' : palette.primary;

  useEffect(() => {
    let rafId = 0;

    const render = () => {
      const canvas = canvasRef.current;
      const box = containerRef.current;
      if (!canvas || !box) {
        rafId = requestAnimationFrame(render);
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = box.clientWidth;
      const height = box.clientHeight;
      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const st = animRef.current;
      st.time += 0.02;

      // Smoothly approach exploded state
      const desiredExplode = exploded ? 1 : 0;
      st.explodeFactor += (desiredExplode - st.explodeFactor) * 0.1;

      if (!st.dragging) {
        if (st.targetYaw !== null && st.targetPitch !== null) {
          st.yaw += (st.targetYaw - st.yaw) * 0.1;
          st.pitch += (st.targetPitch - st.pitch) * 0.1;
          if (Math.abs(st.targetYaw - st.yaw) < 0.01) {
            st.targetYaw = null;
            st.targetPitch = null;
            st.velYaw = 0.003;
          }
        } else {
          st.yaw += st.velYaw;
          st.pitch += st.velPitch;
          st.velYaw = st.velYaw * 0.96 + 0.003 * 0.04;
          st.velPitch *= 0.92;
        }
      }

      const scale = Math.min(width, height) * (compact ? 0.25 : 0.27);

      // Subtle ambient radial halo behind 3D model
      const grad = ctx.createRadialGradient(
        width / 2,
        height / 2,
        10,
        width / 2,
        height / 2,
        scale * 2.4
      );
      grad.addColorStop(0, isCritical ? 'rgba(239, 68, 68, 0.22)' : palette.glow);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Build 4 stacked architectural slab layers
      const gap = 0.48 + st.explodeFactor * 0.42;
      const layers = [
        { y: -1.5 * gap, w: 1.25, h: 0.16, d: 1.25, label: 'UI & API', tint: accentColor },
        { y: -0.5 * gap, w: 1.35, h: 0.16, d: 1.35, label: 'PROMETHEUS', tint: palette.secondary },
        { y: 0.5 * gap, w: 1.35, h: 0.16, d: 1.35, label: 'AI & ANOMALY', tint: accentColor },
        { y: 1.5 * gap, w: 1.45, h: 0.18, d: 1.45, label: 'DATA PLANE', tint: palette.secondary },
      ];

      interface FaceToDraw {
        pts: Array<{ x: number; y: number }>;
        zAvg: number;
        fill: string;
        stroke: string;
      }

      const faces: FaceToDraw[] = [];

      layers.forEach((layer, idx) => {
        const hw = layer.w;
        const hh = layer.h;
        const hd = layer.d;
        const cy = layer.y;

        const corners: Vec3[] = [
          { x: -hw, y: cy - hh, z: -hd },
          { x: hw, y: cy - hh, z: -hd },
          { x: hw, y: cy - hh, z: hd },
          { x: -hw, y: cy - hh, z: hd },
          { x: -hw, y: cy + hh, z: -hd },
          { x: hw, y: cy + hh, z: -hd },
          { x: hw, y: cy + hh, z: hd },
          { x: -hw, y: cy + hh, z: hd },
        ];

        const proj = corners.map((c) => projectPoint(c, st.yaw, st.pitch, width, height, scale));

        const quads = [
          { idx: [0, 1, 2, 3], shade: 1.0 }, // top
          { idx: [4, 5, 6, 7], shade: 0.55 }, // bottom
          { idx: [0, 1, 5, 4], shade: 0.72 },
          { idx: [1, 2, 6, 5], shade: 0.85 },
          { idx: [2, 3, 7, 6], shade: 0.78 },
          { idx: [3, 0, 4, 7], shade: 0.65 },
        ];

        const isDark = theme === 'dark';
        quads.forEach((q) => {
          const qPts = q.idx.map((i) => proj[i]);
          const zAvg = qPts.reduce((acc, pt) => acc + pt.z, 0) / 4;
          const alpha = q.shade === 1.0 ? (isDark ? 0.24 : 0.82) : isDark ? 0.14 : 0.65;
          const baseRgb =
            idx % 2 === 0
              ? isDark
                ? '30, 41, 59'
                : '241, 245, 249'
              : isDark
              ? '15, 23, 42'
              : '226, 232, 240';

          faces.push({
            pts: qPts.map((pt) => ({ x: pt.x, y: pt.y })),
            zAvg,
            fill: `rgba(${baseRgb}, ${alpha})`,
            stroke: q.shade === 1.0 ? layer.tint : isDark ? 'rgba(148,163,184,0.28)' : 'rgba(100,116,139,0.35)',
          });
        });
      });

      // Orbiting hybrid compute nodes (Linux, Proxmox, Docker, EC2)
      const orbitNodes = [0, 1, 2, 3].map((i) => {
        const angle = st.time * 0.55 + (i * Math.PI) / 2;
        const r = 1.95;
        return {
          x: Math.cos(angle) * r,
          y: Math.sin(st.time + i) * 0.35,
          z: Math.sin(angle) * r,
        };
      });

      const projOrbits = orbitNodes.map((n) => projectPoint(n, st.yaw, st.pitch, width, height, scale));
      const centerProj = projectPoint({ x: 0, y: 0, z: 0 }, st.yaw, st.pitch, width, height, scale);

      // Draw orbital connections behind or in front based on depth
      projOrbits.forEach((o) => {
        ctx.beginPath();
        ctx.moveTo(centerProj.x, centerProj.y);
        ctx.lineTo(o.x, o.y);
        ctx.strokeStyle = isCritical ? 'rgba(239, 68, 68, 0.35)' : `${accentColor}44`;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.setLineDash([]);
      });

      // Sort faces back-to-front (painter's algorithm)
      faces.sort((a, b) => b.zAvg - a.zAvg);

      faces.forEach((f) => {
        ctx.beginPath();
        f.pts.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.closePath();
        ctx.fillStyle = f.fill;
        ctx.fill();
        ctx.strokeStyle = f.stroke;
        ctx.lineWidth = 1.15;
        ctx.stroke();
      });

      // Draw glowing core telemetry pulse inside center
      const coreProj = projectPoint({ x: 0, y: 0, z: 0 }, st.yaw, st.pitch, width, height, scale);
      ctx.beginPath();
      ctx.arc(coreProj.x, coreProj.y, 7 + Math.sin(st.time * 2.5) * 1.5, 0, Math.PI * 2);
      ctx.fillStyle = accentColor;
      ctx.fill();

      // Draw orbiting compute nodes
      const labels = ['LINUX', 'PVE', 'DOCKER', 'EC2'];
      projOrbits.forEach((o, i) => {
        ctx.beginPath();
        ctx.arc(o.x, o.y, 6 * o.s, 0, Math.PI * 2);
        ctx.fillStyle = accentColor;
        ctx.fill();
        ctx.strokeStyle = theme === 'dark' ? '#0f172a' : '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.font = '600 10px "Cascadia Code", Consolas, monospace';
        ctx.fillStyle = theme === 'dark' ? '#e2e8f0' : '#1e293b';
        ctx.fillText(labels[i], o.x + 9, o.y + 3);
      });

      ctx.restore();

      // Update projected hotspot coordinates
      const nextHotspots = HOTSPOTS.map((spec) => {
        const spreadY = spec.pos[1] * (1 + st.explodeFactor * 0.48);
        const p = projectPoint(
          { x: spec.pos[0], y: spreadY, z: spec.pos[2] },
          st.yaw,
          st.pitch,
          width,
          height,
          scale
        );
        return {
          spec,
          x: p.x,
          y: p.y,
          visible: p.z < 1.35,
        };
      });
      setProjectedHotspots(nextHotspots);

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [exploded, finish, palette, accentColor, isCritical, compact, theme]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    animRef.current.dragging = true;
    animRef.current.targetYaw = null;
    animRef.current.targetPitch = null;
    animRef.current.lastX = e.clientX;
    animRef.current.lastY = e.clientY;
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!animRef.current.dragging) return;
    const dx = e.clientX - animRef.current.lastX;
    const dy = e.clientY - animRef.current.lastY;
    animRef.current.lastX = e.clientX;
    animRef.current.lastY = e.clientY;

    animRef.current.velYaw = dx * 0.008;
    animRef.current.velPitch = dy * 0.006;
    animRef.current.yaw += animRef.current.velYaw;
    animRef.current.pitch = Math.max(-1.1, Math.min(1.1, animRef.current.pitch + animRef.current.velPitch));
  };

  const handlePointerUp = () => {
    animRef.current.dragging = false;
    setIsDragging(false);
  };

  const focusHotspot = (spec: HotspotSpec) => {
    setActiveHotspot(spec);
    animRef.current.targetYaw = spec.targetYaw;
    animRef.current.targetPitch = spec.targetPitch;
  };

  const resetOrbit = () => {
    animRef.current.targetYaw = 0.55;
    animRef.current.targetPitch = 0.42;
  };

  return (
    <div className={`stage-3d-shell ${compact ? 'stage-compact' : ''}`}>
      <div
        ref={containerRef}
        className={`stage-3d-canvas-wrap ${isDragging ? 'grabbing' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <canvas ref={canvasRef} className="stage-3d-canvas" />

        {/* Interactive 3D Hotspots */}
        {!compact &&
          projectedHotspots.map(({ spec, x, y, visible }) => (
            <button
              key={spec.id}
              type="button"
              className={`hotspot-pin ${activeHotspot.id === spec.id ? 'active' : ''}`}
              style={{
                left: `${x}px`,
                top: `${y}px`,
                opacity: visible ? 1 : 0.35,
              }}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => focusHotspot(spec)}
              title={`Inspect ${spec.label}`}
            >
              <span className="hotspot-dot" />
              <span className="hotspot-label">{spec.label}</span>
            </button>
          ))}

        {/* Bottom-left Drag Hint & Controls */}
        <div className="stage-overlay-controls" onPointerDown={(e) => e.stopPropagation()}>
          <span className="stage-drag-pill">Drag to rotate 360°</span>
          {onToggleExploded && (
            <button type="button" className="stage-pill-btn" onClick={onToggleExploded}>
              <Layers size={13} />
              {exploded ? 'Assemble Layers' : 'Explode Layers'}
            </button>
          )}
          <button type="button" className="stage-pill-btn" onClick={resetOrbit} title="Reset Camera">
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      {/* Finish Swatches & Active Hotspot Inspector */}
      {!compact && (
        <div className="stage-inspector-bar">
          <div className="finish-picker">
            <small>FINISH</small>
            <div className="finish-swatches">
              {(Object.keys(FINISH_PALETTES) as FinishId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`finish-swatch-btn ${finish === id ? 'active' : ''}`}
                  style={{ backgroundColor: FINISH_PALETTES[id].swatch }}
                  onClick={() => onChangeFinish && onChangeFinish(id)}
                  title={FINISH_PALETTES[id].name}
                />
              ))}
            </div>
            <span className="finish-name">{palette.name}</span>
          </div>

          <div className="hotspot-detail-card">
            <div className="hotspot-detail-head">
              <Sparkles size={14} />
              <strong>{activeHotspot.label}</strong>
              <code>{activeHotspot.layer}</code>
            </div>
            <p>{activeHotspot.summary}</p>
            <div className="hotspot-metrics-row">
              {activeHotspot.metrics.map((m) => (
                <span key={m} className="spec-pill">
                  {m}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
