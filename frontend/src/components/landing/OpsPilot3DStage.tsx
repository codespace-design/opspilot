import React, { useEffect, useRef, useState } from 'react';
import { Layers, RotateCcw, Sparkles, ZoomIn, ZoomOut } from 'lucide-react';

export type FinishId = 'titanium' | 'glacier' | 'cobalt' | 'emerald';

export interface HotspotSpec {
  id: string;
  label: string;
  layer: string;
  summary: string;
  metrics: string[];
  /** 3D anchor position in server room space */
  pos: [number, number, number];
  /** Target camera angles when focused */
  targetYaw: number;
  targetPitch: number;
  targetZoom: number;
}

export const HOTSPOTS: HotspotSpec[] = [
  {
    id: 'linux-rack',
    label: 'Linux Bare-Metal Rack',
    layer: 'Rack 01 · Node Exporter :9100',
    summary:
      'Physical 42U server blades running Ubuntu/Debian. Streams real-time CPU, RAM, disk, and network interface telemetry via Node Exporter.',
    metrics: ['prod-edge-router-01', 'CPU / RAM / Disk', 'SSH + Ansible Ready'],
    pos: [-1.75, -0.55, 0.3],
    targetYaw: -0.35,
    targetPitch: 0.28,
    targetZoom: 1.25,
  },
  {
    id: 'proxmox-vms',
    label: 'Proxmox VE & VMs',
    layer: 'Rack 02 · Hypervisor + 3 VMs',
    summary:
      'Proxmox virtualization cluster hosting isolated guest VMs (VM-101 API, VM-102 Auth, VM-103 Worker). Click "Pull Out VMs" to slide out guest VM blades.',
    metrics: ['VM-101 · 4 vCPU', 'VM-102 · 8 GB RAM', 'VM-103 · 16 GB RAM'],
    pos: [-0.58, -0.2, 0.45],
    targetYaw: -0.15,
    targetPitch: 0.26,
    targetZoom: 1.32,
  },
  {
    id: 'docker-pods',
    label: 'Docker Container Host',
    layer: 'Rack 03 · cAdvisor :8080',
    summary:
      'Container engine rack running OpsPilot & workload microservices. cAdvisor reports per-container CPU %, working-set memory, and network I/O.',
    metrics: ['opspilot-backend', 'opspilot-redis', 'opspilot-db'],
    pos: [0.58, -0.2, 0.45],
    targetYaw: 0.18,
    targetPitch: 0.26,
    targetZoom: 1.32,
  },
  {
    id: 'control-plane',
    label: 'OpsPilot Control & EC2',
    layer: 'Rack 04 · Django + Prometheus + Boto3',
    summary:
      'Central OpsPilot command rack aggregating Prometheus TSDB scrapes, AI anomaly detection, AWS EC2 cloud sync, and approval-gated Ansible execution.',
    metrics: ['Prometheus :9090', 'AWS EC2 ap-south-1', 'Ansible Gate'],
    pos: [1.75, -0.55, 0.3],
    targetYaw: 0.42,
    targetPitch: 0.28,
    targetZoom: 1.25,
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
    glow: 'rgba(56, 189, 248, 0.20)',
  },
  glacier: {
    name: 'Glacier Silver',
    swatch: '#cbd5e1',
    primary: '#0071e3',
    secondary: '#64748b',
    glow: 'rgba(0, 113, 227, 0.18)',
  },
  cobalt: {
    name: 'Cobalt Ops',
    swatch: '#2563eb',
    primary: '#60a5fa',
    secondary: '#818cf8',
    glow: 'rgba(96, 165, 250, 0.24)',
  },
  emerald: {
    name: 'Emerald Telemetry',
    swatch: '#10b981',
    primary: '#34d399',
    secondary: '#2dd4bf',
    glow: 'rgba(52, 211, 153, 0.22)',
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

  const x1 = p.x * cy - p.z * sy;
  const z1 = p.x * sy + p.z * cy;
  const y1 = p.y;

  const y2 = y1 * cp - z1 * sp;
  const z2 = y1 * sp + z1 * cp;
  const x2 = x1;

  const camDist = 6.2;
  const factor = camDist / Math.max(1.5, camDist + z2);
  return {
    x: width / 2 + x2 * scale * factor,
    y: height / 2 + y2 * scale * factor,
    z: z2,
    s: factor,
  };
}

interface BoxFace {
  pts: Array<{ x: number; y: number }>;
  zAvg: number;
  fill: string;
  stroke: string;
  lineWidth?: number;
}

function addBoxFaces(
  faces: BoxFace[],
  cx: number,
  cy: number,
  cz: number,
  hw: number,
  hh: number,
  hd: number,
  yaw: number,
  pitch: number,
  width: number,
  height: number,
  scale: number,
  fillTop: string,
  fillFront: string,
  fillSide: string,
  strokeColor: string,
  lineWidth = 1
) {
  const corners: Vec3[] = [
    { x: cx - hw, y: cy - hh, z: cz - hd },
    { x: cx + hw, y: cy - hh, z: cz - hd },
    { x: cx + hw, y: cy - hh, z: cz + hd },
    { x: cx - hw, y: cy - hh, z: cz + hd },
    { x: cx - hw, y: cy + hh, z: cz - hd },
    { x: cx + hw, y: cy + hh, z: cz - hd },
    { x: cx + hw, y: cy + hh, z: cz + hd },
    { x: cx - hw, y: cy + hh, z: cz + hd },
  ];

  const proj = corners.map((c) => projectPoint(c, yaw, pitch, width, height, scale));
  const quads = [
    { idx: [0, 1, 2, 3], fill: fillTop },
    { idx: [4, 5, 6, 7], fill: fillSide },
    { idx: [3, 2, 6, 7], fill: fillFront }, // front (+z)
    { idx: [0, 1, 5, 4], fill: fillSide },
    { idx: [1, 2, 6, 5], fill: fillSide },
    { idx: [0, 3, 7, 4], fill: fillSide },
  ];

  quads.forEach((q) => {
    const qPts = q.idx.map((i) => proj[i]);
    const zAvg = qPts.reduce((acc, pt) => acc + pt.z, 0) / 4;
    faces.push({
      pts: qPts.map((pt) => ({ x: pt.x, y: pt.y })),
      zAvg,
      fill: q.fill,
      stroke: strokeColor,
      lineWidth,
    });
  });
}

export const OpsPilot3DStage: React.FC<OpsPilot3DStageProps> = ({
  finish,
  onChangeFinish,
  exploded = false,
  onToggleExploded,
  stressLevel = 24,
  compact = false,
  theme,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [activeHotspot, setActiveHotspot] = useState<HotspotSpec>(HOTSPOTS[1]);
  const [isDragging, setIsDragging] = useState(false);
  const [projectedHotspots, setProjectedHotspots] = useState<
    Array<{ spec: HotspotSpec; x: number; y: number; visible: boolean }>
  >([]);

  // Rock-steady camera (NO auto-spin); moves smoothly on mouse drag/parallax/focus
  const animRef = useRef({
    yaw: -0.44,
    pitch: 0.30,
    zoom: 1.0,
    hoverYawOffset: 0,
    hoverPitchOffset: 0,
    velYaw: 0,
    velPitch: 0,
    targetYaw: null as number | null,
    targetPitch: null as number | null,
    targetZoom: null as number | null,
    slideFactor: exploded ? 1 : 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    time: 0,
  });

  const palette = FINISH_PALETTES[finish];
  const isCritical = stressLevel >= 85;
  const isWarning = stressLevel >= 65 && stressLevel < 85;
  const activeAccent = isCritical ? '#ef4444' : isWarning ? '#f59e0b' : palette.primary;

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
      st.time += 0.025;

      // Smoothly slide VM / Container blades forward when "Pull Out VMs" is toggled
      const desiredSlide = exploded ? 1 : 0;
      st.slideFactor += (desiredSlide - st.slideFactor) * 0.12;

      if (!st.dragging) {
        if (st.targetYaw !== null && st.targetPitch !== null) {
          st.yaw += (st.targetYaw - st.yaw) * 0.1;
          st.pitch += (st.targetPitch - st.pitch) * 0.1;
          if (st.targetZoom !== null) {
            st.zoom += (st.targetZoom - st.zoom) * 0.1;
          }
          if (
            Math.abs(st.targetYaw - st.yaw) < 0.008 &&
            Math.abs(st.targetPitch - st.pitch) < 0.008
          ) {
            st.targetYaw = null;
            st.targetPitch = null;
            st.targetZoom = null;
          }
        } else {
          // Pure inertial damping to complete rest (still object when idle!)
          st.yaw += st.velYaw;
          st.pitch = Math.max(-0.25, Math.min(0.95, st.pitch + st.velPitch));
          st.velYaw *= 0.86;
          st.velPitch *= 0.86;
          if (Math.abs(st.velYaw) < 0.0002) st.velYaw = 0;
          if (Math.abs(st.velPitch) < 0.0002) st.velPitch = 0;
        }
      }

      const effectiveYaw = st.yaw + st.hoverYawOffset;
      const effectivePitch = st.pitch + st.hoverPitchOffset;
      const scale = Math.min(width, height) * (compact ? 0.24 : 0.25) * st.zoom;
      const isDark = theme === 'dark';

      // Ambient server room studio lighting backdrop
      const grad = ctx.createRadialGradient(
        width / 2,
        height / 2,
        20,
        width / 2,
        height / 2,
        scale * 2.9
      );
      grad.addColorStop(0, isCritical ? 'rgba(239, 68, 68, 0.18)' : palette.glow);
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // 1. Raised Datacenter Floor Grid (y = 1.15)
      const floorY = 1.15;
      ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(100, 116, 139, 0.18)';
      ctx.lineWidth = 1;
      for (let gx = -3.0; gx <= 3.0; gx += 0.6) {
        const p1 = projectPoint({ x: gx, y: floorY, z: -2.0 }, effectiveYaw, effectivePitch, width, height, scale);
        const p2 = projectPoint({ x: gx, y: floorY, z: 2.0 }, effectiveYaw, effectivePitch, width, height, scale);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      for (let gz = -2.0; gz <= 2.0; gz += 0.5) {
        const p1 = projectPoint({ x: -3.0, y: floorY, z: gz }, effectiveYaw, effectivePitch, width, height, scale);
        const p2 = projectPoint({ x: 3.0, y: floorY, z: gz }, effectiveYaw, effectivePitch, width, height, scale);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }

      // Cold aisle glowing strip in front of racks
      const aisleL = projectPoint({ x: -2.35, y: floorY, z: 0.72 }, effectiveYaw, effectivePitch, width, height, scale);
      const aisleR = projectPoint({ x: 2.35, y: floorY, z: 0.72 }, effectiveYaw, effectivePitch, width, height, scale);
      ctx.beginPath();
      ctx.moveTo(aisleL.x, aisleL.y);
      ctx.lineTo(aisleR.x, aisleR.y);
      ctx.strokeStyle = activeAccent;
      ctx.lineWidth = 2;
      ctx.stroke();

      // 2. Build 4 Server Room Racks + VMs + Container Pods + AWS Cloud Node
      const faces: BoxFace[] = [];
      const rackXs = [-1.75, -0.58, 0.58, 1.75];
      const rackZ = -0.3;
      const rackTopY = -1.05;
      const rackH = 1.1; // half-height -> spans y from -1.05 to +1.15

      const chassisTop = isDark ? '#272f3f' : '#e2e8f0';
      const chassisFront = isDark ? '#141a24' : '#cbd5e1';
      const chassisSide = isDark ? '#1c2331' : '#d5dde7';
      const chassisStroke = isDark ? 'rgba(148,163,184,0.34)' : 'rgba(71,85,105,0.42)';

      rackXs.forEach((rx) => {
        // Main 42U Cabinet
        addBoxFaces(
          faces,
          rx,
          0.05,
          rackZ,
          0.44,
          rackH,
          0.45,
          effectiveYaw,
          effectivePitch,
          width,
          height,
          scale,
          chassisTop,
          chassisFront,
          chassisSide,
          chassisStroke,
          1.1
        );
      });

      const vmSlideZ = st.slideFactor * 0.72;

      // Rack 01: Linux Bare-Metal Blades (5 horizontal 2U servers)
      [-0.75, -0.35, 0.05, 0.45, 0.85].forEach((by, idx) => {
        addBoxFaces(
          faces,
          rackXs[0],
          by,
          rackZ + 0.14 + (idx === 1 ? vmSlideZ * 0.35 : 0),
          0.37,
          0.11,
          0.38,
          effectiveYaw,
          effectivePitch,
          width,
          height,
          scale,
          isDark ? '#334155' : '#f1f5f9',
          isDark ? '#0f172a' : '#e2e8f0',
          isDark ? '#1e293b' : '#cbd5e1',
          idx === 1 ? activeAccent : chassisStroke,
          1
        );
      });

      // Rack 02: Proxmox Hypervisor + 3 Distinct Guest VM Blades (slide out on "Pull Out VMs")
      const vmColors = ['#38bdf8', '#a78bfa', '#34d399'];
      [-0.6, 0.0, 0.6].forEach((vy, i) => {
        const vmColor = isCritical && i === 0 ? '#ef4444' : vmColors[i];
        addBoxFaces(
          faces,
          rackXs[1],
          vy,
          rackZ + 0.18 + vmSlideZ,
          0.36,
          0.22,
          0.40,
          effectiveYaw,
          effectivePitch,
          width,
          height,
          scale,
          isDark ? 'rgba(30, 41, 59, 0.95)' : '#f8fafc',
          isDark ? 'rgba(15, 23, 42, 0.95)' : '#e2e8f0',
          isDark ? 'rgba(30, 41, 59, 0.9)' : '#cbd5e1',
          vmColor,
          1.5
        );
      });

      // Rack 03: Docker Container Host (3x2 Container Pods)
      [-0.55, 0.05, 0.65].forEach((cy) => {
        [-0.19, 0.19].forEach((cxOffset) => {
          addBoxFaces(
            faces,
            rackXs[2] + cxOffset,
            cy,
            rackZ + 0.18 + vmSlideZ * 0.85,
            0.16,
            0.20,
            0.36,
            effectiveYaw,
            effectivePitch,
            width,
            height,
            scale,
            isDark ? '#1e3a5f' : '#dbeafe',
            isDark ? '#0f172a' : '#eff6ff',
            isDark ? '#172554' : '#bfdbfe',
            activeAccent,
            1.2
          );
        });
      });

      // Rack 04: OpsPilot Control Plane + AWS EC2 Cloud Module
      addBoxFaces(
        faces,
        rackXs[3],
        -0.45,
        rackZ + 0.16,
        0.37,
        0.38,
        0.38,
        effectiveYaw,
        effectivePitch,
        width,
        height,
        scale,
        isDark ? '#0c4a6e' : '#dbeafe',
        isDark ? '#082f49' : '#eff6ff',
        isDark ? '#0f172a' : '#bfdbfe',
        activeAccent,
        1.6
      );
      // Floating AWS EC2 Cloud Gateway Pod above Rack 04
      addBoxFaces(
        faces,
        rackXs[3],
        -1.55,
        rackZ,
        0.34,
        0.16,
        0.34,
        effectiveYaw,
        effectivePitch,
        width,
        height,
        scale,
        isDark ? '#1e293b' : '#f1f5f9',
        isDark ? '#0f172a' : '#e2e8f0',
        isDark ? '#1e293b' : '#cbd5e1',
        '#f59e0b',
        1.4
      );

      // Sort & render all 3D faces back-to-front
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
        ctx.lineWidth = f.lineWidth || 1;
        ctx.stroke();
      });

      // 3. Overhead Fiber Telemetry Bus + Animated Metric Pulses
      const busY = rackTopY - 0.25;
      const busStart = projectPoint({ x: rackXs[0], y: busY, z: rackZ }, effectiveYaw, effectivePitch, width, height, scale);
      const busEnd = projectPoint({ x: rackXs[3], y: busY, z: rackZ }, effectiveYaw, effectivePitch, width, height, scale);
      ctx.beginPath();
      ctx.moveTo(busStart.x, busStart.y);
      ctx.lineTo(busEnd.x, busEnd.y);
      ctx.strokeStyle = activeAccent;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Vertical fiber drops from bus into each rack + AWS cloud uplink
      rackXs.forEach((rx) => {
        const top = projectPoint({ x: rx, y: busY, z: rackZ }, effectiveYaw, effectivePitch, width, height, scale);
        const rackTop = projectPoint({ x: rx, y: rackTopY, z: rackZ }, effectiveYaw, effectivePitch, width, height, scale);
        ctx.beginPath();
        ctx.moveTo(top.x, top.y);
        ctx.lineTo(rackTop.x, rackTop.y);
        ctx.strokeStyle = activeAccent;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      });

      // Cloud uplink beam on Rack 04
      const r4Top = projectPoint({ x: rackXs[3], y: busY, z: rackZ }, effectiveYaw, effectivePitch, width, height, scale);
      const ec2Pos = projectPoint({ x: rackXs[3], y: -1.39, z: rackZ }, effectiveYaw, effectivePitch, width, height, scale);
      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      ctx.moveTo(r4Top.x, r4Top.y);
      ctx.lineTo(ec2Pos.x, ec2Pos.y);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);

      // Subtle telemetry pulse dots flowing toward OpsPilot Control Plane
      [0, 0.33, 0.66].forEach((offset) => {
        const t = (st.time * 0.35 + offset) % 1;
        const px = rackXs[0] + (rackXs[3] - rackXs[0]) * t;
        const pulse = projectPoint({ x: px, y: busY, z: rackZ }, effectiveYaw, effectivePitch, width, height, scale);
        ctx.beginPath();
        ctx.arc(pulse.x, pulse.y, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = activeAccent;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });

      // Rack Front LED Status Indicators & VM Labels when pulled out
      const rackLabels = ['LINUX', 'PROXMOX VMs', 'DOCKER', 'CONTROL'];
      rackXs.forEach((rx, idx) => {
        const led = projectPoint(
          { x: rx + 0.32, y: -0.92, z: rackZ + 0.46 },
          effectiveYaw,
          effectivePitch,
          width,
          height,
          scale
        );
        ctx.beginPath();
        ctx.arc(led.x, led.y, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = idx === 1 && isCritical ? '#ef4444' : '#22c55e';
        ctx.fill();

        const lblPos = projectPoint(
          { x: rx, y: floorY + 0.16, z: rackZ + 0.55 },
          effectiveYaw,
          effectivePitch,
          width,
          height,
          scale
        );
        ctx.font = '700 10px "Cascadia Code", Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = isDark ? '#94a3b8' : '#475569';
        ctx.fillText(rackLabels[idx], lblPos.x, lblPos.y);
      });

      if (st.slideFactor > 0.35) {
        const vmNames = ['VM-101 · API', 'VM-102 · AUTH', 'VM-103 · ML'];
        [-0.6, 0.0, 0.6].forEach((vy, idx) => {
          const vp = projectPoint(
            { x: rackXs[1], y: vy, z: rackZ + 0.62 + vmSlideZ },
            effectiveYaw,
            effectivePitch,
            width,
            height,
            scale
          );
          ctx.font = '600 9.5px "Cascadia Code", Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
          ctx.fillText(vmNames[idx], vp.x, vp.y + 3);
        });
      }

      ctx.restore();

      // Update projected hotspot coordinates
      const nextHotspots = HOTSPOTS.map((spec) => {
        const p = projectPoint(
          { x: spec.pos[0], y: spec.pos[1], z: spec.pos[2] },
          effectiveYaw,
          effectivePitch,
          width,
          height,
          scale
        );
        return {
          spec,
          x: p.x,
          y: p.y,
          visible: p.z < 1.8,
        };
      });
      setProjectedHotspots(nextHotspots);

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [exploded, finish, palette, activeAccent, isCritical, compact, theme]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    animRef.current.dragging = true;
    animRef.current.targetYaw = null;
    animRef.current.targetPitch = null;
    animRef.current.targetZoom = null;
    animRef.current.lastX = e.clientX;
    animRef.current.lastY = e.clientY;
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (animRef.current.dragging) {
      const dx = e.clientX - animRef.current.lastX;
      const dy = e.clientY - animRef.current.lastY;
      animRef.current.lastX = e.clientX;
      animRef.current.lastY = e.clientY;

      animRef.current.velYaw = dx * 0.0075;
      animRef.current.velPitch = dy * 0.0055;
      animRef.current.yaw += animRef.current.velYaw;
      animRef.current.pitch = Math.max(-0.25, Math.min(0.95, animRef.current.pitch + animRef.current.velPitch));
      return;
    }

    // Gentle, responsive mouse-follow parallax without spinning the room
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    animRef.current.hoverYawOffset = nx * 0.06;
    animRef.current.hoverPitchOffset = ny * 0.04;
  };

  const handlePointerUp = () => {
    animRef.current.dragging = false;
    setIsDragging(false);
  };

  const handlePointerLeave = () => {
    animRef.current.dragging = false;
    animRef.current.hoverYawOffset = 0;
    animRef.current.hoverPitchOffset = 0;
    setIsDragging(false);
  };

  const focusHotspot = (spec: HotspotSpec) => {
    setActiveHotspot(spec);
    animRef.current.targetYaw = spec.targetYaw;
    animRef.current.targetPitch = spec.targetPitch;
    animRef.current.targetZoom = spec.targetZoom;
  };

  const adjustZoom = (delta: number) => {
    animRef.current.zoom = Math.max(0.75, Math.min(1.65, animRef.current.zoom + delta));
  };

  const resetOrbit = () => {
    animRef.current.targetYaw = -0.44;
    animRef.current.targetPitch = 0.30;
    animRef.current.targetZoom = 1.0;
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
        onPointerLeave={handlePointerLeave}
      >
        <canvas ref={canvasRef} className="stage-3d-canvas" />

        {/* Interactive Rack & VM Hotspots */}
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

        {/* Bottom-left Navigation & VM Inspection Controls */}
        <div className="stage-overlay-controls" onPointerDown={(e) => e.stopPropagation()}>
          <span className="stage-drag-pill">Drag to navigate server room</span>
          {onToggleExploded && (
            <button type="button" className="stage-pill-btn" onClick={onToggleExploded}>
              <Layers size={13} />
              {exploded ? 'Dock VMs' : 'Pull Out VMs'}
            </button>
          )}
          <button type="button" className="stage-pill-btn" onClick={() => adjustZoom(0.15)} title="Zoom In">
            <ZoomIn size={13} />
          </button>
          <button type="button" className="stage-pill-btn" onClick={() => adjustZoom(-0.15)} title="Zoom Out">
            <ZoomOut size={13} />
          </button>
          <button type="button" className="stage-pill-btn" onClick={resetOrbit} title="Reset Camera">
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      {/* Finish Swatches & Active Rack/VM Inspector */}
      {!compact && (
        <div className="stage-inspector-bar">
          <div className="finish-picker">
            <small>SERVER ROOM FINISH</small>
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
