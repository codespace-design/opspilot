import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Activity,
  ChevronRight,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

export type FinishId = 'titanium' | 'glacier' | 'cobalt' | 'emerald';

export interface WorkflowStageSpec {
  id: string;
  step: string;
  label: string;
  shortLabel: string;
  layer: string;
  summary: string;
  meaning: string;
  metrics: string[];
  accent: string;
  /** World-space hotspot anchor */
  anchor: [number, number, number];
  /** Ideal camera position & look-at target for inspecting this workflow stage */
  camPos: [number, number, number];
  camTarget: [number, number, number];
}

export const WORKFLOW_STAGES: WorkflowStageSpec[] = [
  {
    id: 'inventory',
    step: '01',
    label: 'Discover Hybrid Compute & VMs',
    shortLabel: '01 · Servers & VMs',
    layer: 'Rack 01 Linux · Rack 02 Proxmox VMs · Rack 03 Docker + AWS EC2',
    summary:
      'OpsPilot maintains one live hardware & virtualization catalog across physical Linux blades, Proxmox guest VMs (VM-101..103), Docker containers, and AWS EC2 nodes.',
    meaning: 'Green heartbeat pulses register host specs, IPs, and online state.',
    metrics: ['Linux Bare-Metal', 'Proxmox 3 VMs', 'Docker + AWS EC2'],
    accent: '#22c55e',
    anchor: [-1.45, 1.55, 0.25],
    camPos: [-3.3, 2.7, 5.2],
    camTarget: [-0.95, 1.1, -0.2],
  },
  {
    id: 'telemetry',
    step: '02',
    label: 'Stream 15s Prometheus Telemetry',
    shortLabel: '02 · 15s Scrape',
    layer: 'Node Exporter :9100 + cAdvisor :8080 → Overhead Fiber → Prometheus',
    summary:
      'Metrics flow continuously from server blades, hypervisor VMs, and container pods up through the overhead fiber ladder into Prometheus TSDB and live NOC displays.',
    meaning: 'Cyan data packets travel from compute racks into Rack 03/04.',
    metrics: ['15s Scrape Cadence', '30s Celery Snapshots', 'PromQL TSDB'],
    accent: '#38bdf8',
    anchor: [0.75, 2.55, -0.35],
    camPos: [0.3, 3.1, 5.5],
    camTarget: [0.25, 1.45, -0.25],
  },
  {
    id: 'incident',
    step: '03',
    label: 'Detect Threshold Breach & Alert',
    shortLabel: '03 · Incident Alert',
    layer: 'VM-101 CPU Spike (92%) → Celery Rules Engine → Critical Incident',
    summary:
      'When VM-101 crosses a configured threshold rule (CPU > 85%), Celery Beat/Worker immediately creates a CRITICAL incident and alerts the NOC control plane.',
    meaning: 'VM-101 flashes crimson while alert beacons fire on Rack 04 & NOC desk.',
    metrics: ['CPU 92% > 85%', 'Celery Rules Eval', 'CRITICAL Incident'],
    accent: '#ef4444',
    anchor: [-0.75, 1.45, 0.35],
    camPos: [-0.5, 2.25, 4.4],
    camTarget: [-0.35, 1.15, -0.1],
  },
  {
    id: 'copilot',
    step: '04',
    label: 'AI Copilot Root-Cause Diagnosis',
    shortLabel: '04 · AI Diagnosis',
    layer: 'OpsPilot AI Blade ↔ Prometheus Trends & Host Logs',
    summary:
      'OpsPilot AI correlates Prometheus time-series metrics, container saturation, and host state to pinpoint the exact failing VM/service before remediation.',
    meaning: 'Violet diagnostic signals link Rack 04 AI Core to VM-101 & NOC screens.',
    metrics: ['Root-Cause Correlation', 'Container & VM Context', 'Action Plan Ready'],
    accent: '#a78bfa',
    anchor: [2.15, 1.55, 0.2],
    camPos: [3.2, 2.45, 4.8],
    camTarget: [0.9, 1.15, 0.15],
  },
  {
    id: 'ansible',
    step: '05',
    label: 'Approval-Gated Ansible Healing',
    shortLabel: '05 · Ansible Heal',
    layer: 'Human Operator Approval → Ansible Playbook → Safe Audit Log',
    summary:
      'An operator approves the predefined Ansible playbook at the NOC console. OpsPilot heals VM-101 safely and writes full stdout/stderr to the immutable audit trail.',
    meaning: 'Emerald remediation packets return from NOC Console into VM-101.',
    metrics: ['Human-in-the-Loop Gate', 'Ansible Runner', 'Zero Arbitrary Shell'],
    accent: '#10b981',
    anchor: [1.55, 1.15, 1.85],
    camPos: [2.6, 2.35, 5.1],
    camTarget: [0.45, 1.0, 0.45],
  },
];

// Keep HOTSPOTS alias for any consumers expecting it
export const HOTSPOTS = WORKFLOW_STAGES;

const FINISH_PALETTES: Record<
  FinishId,
  { name: string; swatch: string; accent: string; rackTrim: number }
> = {
  titanium: {
    name: 'Titanium Dark',
    swatch: '#52525b',
    accent: '#38bdf8',
    rackTrim: 0x3f4756,
  },
  glacier: {
    name: 'Glacier White',
    swatch: '#cbd5e1',
    accent: '#0071e3',
    rackTrim: 0x94a3b8,
  },
  cobalt: {
    name: 'Cobalt Ops',
    swatch: '#2563eb',
    accent: '#60a5fa',
    rackTrim: 0x2563eb,
  },
  emerald: {
    name: 'Emerald Lab',
    swatch: '#10b981',
    accent: '#34d399',
    rackTrim: 0x10b981,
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

/** Raised anti-static datacenter floor tile grid texture */
function createFloorTileTexture(isDark: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isDark ? '#0e141f' : '#dbe3ee';
  ctx.fillRect(0, 0, 512, 512);

  // Inner brushed tile gradient
  const tileGrad = ctx.createLinearGradient(0, 0, 512, 512);
  tileGrad.addColorStop(0, isDark ? '#141c2b' : '#e5ebf4');
  tileGrad.addColorStop(1, isDark ? '#0b1019' : '#cfd9e6');
  ctx.fillStyle = tileGrad;
  ctx.fillRect(6, 6, 500, 500);

  // Subtle corner anti-static studs
  ctx.fillStyle = isDark ? '#273247' : '#94a3b8';
  [22, 490].forEach((x) => {
    [22, 490].forEach((y) => {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  // Crisp bevel seams
  ctx.strokeStyle = isDark ? '#05080f' : '#9aa8ba';
  ctx.lineWidth = 6;
  ctx.strokeRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Perforated cold-aisle floor airflow tile texture */
function createVentTileTexture(isDark: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = isDark ? '#101826' : '#cbd5e1';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = isDark ? '#04070d' : '#475569';
  for (let x = 20; x < 236; x += 18) {
    for (let y = 20; y < 236; y += 18) {
      ctx.fillRect(x, y, 10, 10);
    }
  }
  ctx.strokeStyle = isDark ? '#1e293b' : '#94a3b8';
  ctx.lineWidth = 6;
  ctx.strokeRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Top-of-rack or VM faceplate label texture */
function createLabelTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  isDark = true
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isDark ? '#0f172a' : '#f8fafc';
  ctx.fillRect(0, 0, 512, 128);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 14, 128);

  ctx.strokeStyle = isDark ? '#334155' : '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 508, 124);

  ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
  ctx.font = '700 34px "Cascadia Code", Consolas, monospace';
  ctx.fillText(title, 34, 58);

  ctx.fillStyle = accentHex;
  ctx.font = '600 22px "Cascadia Code", Consolas, monospace';
  ctx.fillText(subtitle, 34, 98);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Realistic 2U Server Front Bezel with NVMe drive sleds & status LEDs */
function createServerFaceTexture(
  label: string,
  ledHex: string,
  bays = 6
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  // Matte anodized chassis
  ctx.fillStyle = '#111622';
  ctx.fillRect(0, 0, 512, 96);

  ctx.strokeStyle = '#2d3748';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 508, 92);

  // Left rack ear + power indicator
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(6, 6, 36, 84);
  ctx.fillStyle = ledHex;
  ctx.beginPath();
  ctx.arc(24, 28, 6, 0, Math.PI * 2);
  ctx.fill();

  // Drive sleds / mesh ventilation bays
  const startX = 54;
  const bayW = Math.floor(300 / bays) - 6;
  for (let i = 0; i < bays; i++) {
    const bx = startX + i * (bayW + 6);
    ctx.fillStyle = '#070a10';
    ctx.fillRect(bx, 16, bayW, 64);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, 16, bayW, 64);

    // Tiny NVMe activity LED
    ctx.fillStyle = i % 2 === 0 ? ledHex : '#38bdf8';
    ctx.fillRect(bx + 5, 22, 6, 4);
  }

  // Right telemetry LCD mini-display
  ctx.fillStyle = '#06121e';
  ctx.fillRect(366, 16, 134, 64);
  ctx.strokeStyle = ledHex;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(366, 16, 134, 64);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 15px "Cascadia Code", Consolas, monospace';
  ctx.fillText(label, 376, 42);
  ctx.fillStyle = ledHex;
  ctx.font = '600 13px "Cascadia Code", Consolas, monospace';
  ctx.fillText('ONLINE · SCRAPED', 376, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Dynamic OLED Console Screen Texture for Rack 04 / NOC Monitors */
function drawConsoleCanvas(
  canvas: HTMLCanvasElement,
  title: string,
  stageIndex: number,
  stressLevel: number
) {
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#070d18';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Header bar
  const stage = WORKFLOW_STAGES[stageIndex] || WORKFLOW_STAGES[1];
  const isHot = stageIndex === 2 || stressLevel >= 85;
  const color = isHot ? '#ef4444' : stage.accent;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, canvas.width, 54);
  ctx.fillStyle = color;
  ctx.fillRect(0, 50, canvas.width, 4);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 24px "Cascadia Code", Consolas, monospace';
  ctx.fillText(title, 20, 34);

  ctx.fillStyle = color;
  ctx.font = '700 20px "Cascadia Code", Consolas, monospace';
  ctx.fillText(`STAGE ${stage.step}: ${stage.shortLabel.toUpperCase()}`, 20, 92);

  // Simulated Prometheus bars
  const bars = [
    { name: 'linux-01', val: Math.min(98, Math.round(stressLevel * 0.72)) },
    { name: 'VM-101  ', val: isHot ? Math.max(91, stressLevel) : Math.max(28, stressLevel) },
    { name: 'VM-102  ', val: 42 },
    { name: 'docker  ', val: Math.round(stressLevel * 0.6) },
  ];

  bars.forEach((b, idx) => {
    const y = 122 + idx * 42;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 18px "Cascadia Code", Consolas, monospace';
    ctx.fillText(b.name, 20, y + 18);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(135, y, 270, 22);

    const barColor = b.val >= 85 ? '#ef4444' : b.val >= 65 ? '#f59e0b' : color;
    ctx.fillStyle = barColor;
    ctx.fillRect(135, y, Math.max(14, (270 * b.val) / 100), 22);

    ctx.fillStyle = '#f8fafc';
    ctx.fillText(`${b.val}%`, 420, y + 18);
  });

  // Footer action banner
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(16, 294, canvas.width - 32, 48);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 294, canvas.width - 32, 48);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 17px "Cascadia Code", Consolas, monospace';
  const footerMsg =
    stageIndex === 0
      ? 'INVENTORY SYNC: LINUX + PROXMOX + DOCKER + EC2'
      : stageIndex === 1
      ? 'PROMETHEUS SCRAPE: 15s TELEMETRY ACTIVE'
      : stageIndex === 2
      ? 'ALERT FIRING: VM-101 CPU > 85% THRESHOLD'
      : stageIndex === 3
      ? 'AI COPILOT: WORKER THREAD LEAK ON VM-101'
      : 'ANSIBLE GATE APPROVED -> PLAYBOOK [OK]';
  ctx.fillText(footerMsg, 30, 324);
}

interface PacketInstance {
  mesh: THREE.Mesh;
  curve: THREE.CatmullRomCurve3;
  offset: number;
  speed: number;
  channel: 'telemetry' | 'alert' | 'ai' | 'ansible';
}

export const OpsPilot3DStage: React.FC<OpsPilot3DStageProps> = ({
  finish,
  onChangeFinish,
  exploded = false,
  onToggleExploded,
  stressLevel = 28,
  compact = false,
  theme,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hotspotElsRef = useRef<Record<string, HTMLButtonElement | null>>({});

  const [stageIdx, setStageIdx] = useState<number>(1); // Default Stage 02 (Telemetry flow)
  const [tourPlaying, setTourPlaying] = useState<boolean>(false);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Live reactive refs read directly inside the Three.js rAF loop (avoids rebuilding WebGL!)
  const stateRef = useRef({
    stageIdx: 1,
    exploded,
    stressLevel,
    theme,
    finish,
    slideProgress: exploded ? 1 : 0,
    camTweenActive: false,
    camTargetPos: new THREE.Vector3(3.1, 2.75, 5.75),
    camTargetLook: new THREE.Vector3(0, 1.1, 0),
  });

  stateRef.current.stageIdx = stageIdx;
  stateRef.current.exploded = exploded;
  stateRef.current.stressLevel = stressLevel;
  stateRef.current.theme = theme;
  stateRef.current.finish = finish;

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  // Scene dynamic handles for instant theme / status / texture updates
  const sceneHandlesRef = useRef<{
    scene: THREE.Scene;
    floorMat: THREE.MeshStandardMaterial;
    wallMat: THREE.MeshStandardMaterial;
    rackFrameMat: THREE.MeshStandardMaterial;
    aisleGlowMat: THREE.MeshStandardMaterial;
    vm101LedMat: THREE.MeshStandardMaterial;
    beaconMat: THREE.MeshStandardMaterial;
    beaconLight: THREE.PointLight;
    keyLight: THREE.DirectionalLight;
    ambientLight: THREE.AmbientLight;
    oledCanvas: HTMLCanvasElement;
    oledTex: THREE.CanvasTexture;
    nocCanvas: HTMLCanvasElement;
    nocTex: THREE.CanvasTexture;
  } | null>(null);

  // Auto-advance interactive workflow tour when enabled
  useEffect(() => {
    if (!tourPlaying || compact) return;
    const timer = window.setInterval(() => {
      setStageIdx((prev) => {
        const next = (prev + 1) % WORKFLOW_STAGES.length;
        const spec = WORKFLOW_STAGES[next];
        stateRef.current.camTargetPos.set(...spec.camPos);
        stateRef.current.camTargetLook.set(...spec.camTarget);
        stateRef.current.camTweenActive = true;
        return next;
      });
    }, 4500);
    return () => window.clearInterval(timer);
  }, [tourPlaying, compact]);

  // Update dynamic room theme, accent, & OLED console screens immediately when props/stage change
  useEffect(() => {
    const h = sceneHandlesRef.current;
    if (!h) return;
    const isDark = theme === 'dark';
    const pal = FINISH_PALETTES[finish];
    const isAlert = stageIdx === 2 || stressLevel >= 85;

    h.scene.background = new THREE.Color(isDark ? '#070b14' : '#e8eef6');
    h.scene.fog = new THREE.Fog(isDark ? '#070b14' : '#e8eef6', 9, 21);

    h.floorMat.map = createFloorTileTexture(isDark);
    h.floorMat.needsUpdate = true;

    h.wallMat.color.set(isDark ? '#0e1524' : '#d5dfec');
    h.rackFrameMat.color.set(isDark ? '#1c2433' : '#64748b');

    h.ambientLight.intensity = isDark ? 0.72 : 1.18;
    h.keyLight.intensity = isDark ? 1.55 : 2.1;

    const beaconHex = isAlert
      ? '#ef4444'
      : stageIdx === 3
      ? '#a78bfa'
      : stageIdx === 4 || stageIdx === 0
      ? '#22c55e'
      : pal.accent;

    h.aisleGlowMat.color.set(beaconHex);
    h.aisleGlowMat.emissive.set(beaconHex);
    h.vm101LedMat.color.set(isAlert ? '#ef4444' : '#38bdf8');
    h.vm101LedMat.emissive.set(isAlert ? '#ef4444' : '#38bdf8');
    h.beaconMat.color.set(beaconHex);
    h.beaconMat.emissive.set(beaconHex);
    h.beaconLight.color.set(beaconHex);

    drawConsoleCanvas(h.oledCanvas, 'OPSPILOT CONTROL PLANE', stageIdx, stressLevel);
    h.oledTex.needsUpdate = true;
    drawConsoleCanvas(h.nocCanvas, 'NOC OPERATOR CONSOLE', stageIdx, stressLevel);
    h.nocTex.needsUpdate = true;
  }, [theme, finish, stageIdx, stressLevel]);

  // Initialize Three.js Real 3D Server Room Scene
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setWebglError('WebGL 3D rendering is unavailable in this browser.');
      return;
    }

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.insertBefore(renderer.domElement, container.firstChild);

    const isDarkInit = stateRef.current.theme === 'dark';
    const palInit = FINISH_PALETTES[stateRef.current.finish];

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isDarkInit ? '#070b14' : '#e8eef6');
    scene.fog = new THREE.Fog(isDarkInit ? '#070b14' : '#e8eef6', 9, 21);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 40);
    // Crisp stationary 3/4 wide server-room vantage point
    camera.position.set(compact ? 3.5 : 3.1, compact ? 2.55 : 2.75, compact ? 5.65 : 5.75);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.1, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.autoRotate = false; // Stationary unless user interacts!
    controls.minDistance = 2.6;
    controls.maxDistance = 10.5;
    controls.maxPolarAngle = Math.PI * 0.48; // Prevent going under the raised floor
    controls.minPolarAngle = 0.2;
    controls.update();
    controlsRef.current = controls;

    // Immediately yield control to the user on drag/wheel
    const stopTween = () => {
      stateRef.current.camTweenActive = false;
      setTourPlaying(false);
    };
    controls.addEventListener('start', stopTween);

    // Lighting Setup (Datacenter ceiling lighting + aisle glow)
    const ambientLight = new THREE.AmbientLight(0xdbeafe, isDarkInit ? 0.72 : 1.18);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, isDarkInit ? 1.55 : 2.1);
    keyLight.position.set(4.5, 7.5, 5.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -5;
    keyLight.shadow.camera.right = 5;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -5;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
    rimLight.position.set(-4.5, 4.0, -3.5);
    scene.add(rimLight);

    // 1. REAL SERVER ROOM ARCHITECTURE
    // Raised Anti-Static Tile Floor
    const floorMat = new THREE.MeshStandardMaterial({
      map: createFloorTileTexture(isDarkInit),
      roughness: 0.45,
      metalness: 0.22,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 8.2), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Perforated Cold-Aisle Airflow Vent Grates in front of the 4 racks
    const ventMat = new THREE.MeshStandardMaterial({
      map: createVentTileTexture(isDarkInit),
      roughness: 0.55,
      metalness: 0.5,
    });
    const ventStrip = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 0.9), ventMat);
    ventStrip.rotation.x = -Math.PI / 2;
    ventStrip.position.set(0, 0.004, 0.85);
    ventStrip.receiveShadow = true;
    scene.add(ventStrip);

    // Glowing Cold-Aisle LED Strip
    const aisleGlowMat = new THREE.MeshStandardMaterial({
      color: palInit.accent,
      emissive: palInit.accent,
      emissiveIntensity: 1.4,
    });
    const aisleLed = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.015, 0.06), aisleGlowMat);
    aisleLed.position.set(0, 0.01, 0.34);
    scene.add(aisleLed);

    // Architectural Back Wall + Left Wall + Vertical Acoustic Panels
    const wallMat = new THREE.MeshStandardMaterial({
      color: isDarkInit ? '#0e1524' : '#d5dfec',
      roughness: 0.8,
      metalness: 0.15,
    });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(11.5, 3.6, 0.16), wallMat);
    backWall.position.set(0, 1.8, -1.95);
    backWall.receiveShadow = true;
    scene.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.6, 8.2), wallMat);
    leftWall.position.set(-4.95, 1.8, 0);
    leftWall.receiveShadow = true;
    scene.add(leftWall);

    const ribMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.35 });
    for (let x = -4.2; x <= 4.2; x += 1.4) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.4, 0.06), ribMat);
      rib.position.set(x, 1.75, -1.85);
      scene.add(rib);
    }

    // Wall Signage ("HYBRID PROD · AISLE A")
    const signTex = createLabelTexture('DATACENTER AISLE A', 'OPSPILOT HYBRID INFRASTRUCTURE ROOM', '#38bdf8', true);
    const signMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 0.48),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    signMesh.position.set(0, 3.12, -1.85);
    scene.add(signMesh);

    // Overhead Suspended Ceiling LED Fixtures
    const fixtureMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xe0f2fe,
      emissiveIntensity: 0.9,
    });
    [-1.4, 1.4].forEach((fx) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.05, 0.18), fixtureMat);
      bar.position.set(fx, 3.35, 0.7);
      scene.add(bar);
    });

    // Overhead Steel Cable Ladder Tray spanning all 4 racks
    const trayGroup = new THREE.Group();
    const trayRailMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.25 });
    [-0.18, 0.18].forEach((tz) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.06, 0.04), trayRailMat);
      rail.position.set(0, 2.66, -0.35 + tz);
      trayGroup.add(rail);
    });
    for (let rx = -2.6; rx <= 2.6; rx += 0.32) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.025, 0.38), trayRailMat);
      rung.position.set(rx, 2.65, -0.35);
      trayGroup.add(rung);
    }
    scene.add(trayGroup);

    // CRAC Precision Cooling Unit on the Left Wall
    const cracGroup = new THREE.Group();
    cracGroup.position.set(-3.95, 0, -0.35);
    const cracBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 2.38, 1.05),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.45, roughness: 0.4 })
    );
    cracBody.position.y = 1.19;
    cracBody.castShadow = true;
    cracBody.receiveShadow = true;
    cracGroup.add(cracBody);

    const cracLabel = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 0.22),
      new THREE.MeshBasicMaterial({
        map: createLabelTexture('CRAC-01 COOLING', 'CHILLED AISLE 18.4°C', '#38bdf8', true),
      })
    );
    cracLabel.position.set(0, 2.15, 0.53);
    cracGroup.add(cracLabel);

    const cracFans: THREE.Group[] = [];
    [0.75, 1.45].forEach((fy) => {
      const fanHousing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.05, 24),
        new THREE.MeshStandardMaterial({ color: 0x090d16, metalness: 0.7, roughness: 0.3 })
      );
      fanHousing.rotation.x = Math.PI / 2;
      fanHousing.position.set(0, fy, 0.52);
      cracGroup.add(fanHousing);

      const rotor = new THREE.Group();
      rotor.position.set(0, fy, 0.55);
      for (let b = 0; b < 4; b++) {
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.06, 0.015),
          new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6 })
        );
        blade.rotation.z = (b * Math.PI) / 4;
        rotor.add(blade);
      }
      cracGroup.add(rotor);
      cracFans.push(rotor);
    });
    scene.add(cracGroup);

    // 2. FOUR 42U SERVER RACKS (Physical Infrastructure -> VMs -> Containers -> Control Plane)
    const rackXs = [-2.15, -0.75, 0.75, 2.15];
    const rackZ = -0.35;
    const rackFrameMat = new THREE.MeshStandardMaterial({
      color: isDarkInit ? '#1c2433' : '#64748b',
      metalness: 0.65,
      roughness: 0.35,
    });
    const innerMat = new THREE.MeshStandardMaterial({
      color: 0x090d16,
      metalness: 0.5,
      roughness: 0.55,
    });
    const glassDoorMat = new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.14,
      roughness: 0.1,
      metalness: 0.1,
      transmission: 0.3,
    });

    const rackSpecs = [
      { title: 'RACK 01 · LINUX', sub: 'BARE METAL + NODE :9100', color: '#22c55e' },
      { title: 'RACK 02 · PROXMOX', sub: 'HYPERVISOR + 3 GUEST VMs', color: '#38bdf8' },
      { title: 'RACK 03 · DOCKER', sub: 'CADVISOR + AWS EC2 LINK', color: '#60a5fa' },
      { title: 'RACK 04 · OPSPILOT', sub: 'PROMETHEUS + AI + ANSIBLE', color: '#a78bfa' },
    ];

    rackXs.forEach((rx, rIdx) => {
      const cabinet = new THREE.Group();
      cabinet.position.set(rx, 0, rackZ);

      // Base plinth & leveling feet
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 1.06), rackFrameMat);
      plinth.position.y = 0.04;
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      cabinet.add(plinth);

      // Back panel & side walls
      const backP = new THREE.Mesh(new THREE.BoxGeometry(1.04, 2.22, 0.04), rackFrameMat);
      backP.position.set(0, 1.19, -0.5);
      backP.castShadow = true;
      cabinet.add(backP);

      [-0.5, 0.5].forEach((sx) => {
        const sideP = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.22, 1.02), rackFrameMat);
        sideP.position.set(sx, 1.19, 0);
        sideP.castShadow = true;
        sideP.receiveShadow = true;
        cabinet.add(sideP);
      });

      // Top roof + cable entry port
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.07, 1.06), rackFrameMat);
      roof.position.y = 2.32;
      roof.castShadow = true;
      cabinet.add(roof);

      // Dark equipment bay backing
      const cavity = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.12, 0.88), innerMat);
      cavity.position.set(0, 1.18, -0.04);
      cabinet.add(cavity);

      // Front glass trim frame (recessed slightly for hardware visibility)
      const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 2.12), glassDoorMat);
      doorGlass.position.set(0, 1.18, 0.51);
      cabinet.add(doorGlass);

      // Overhead Signboard per rack
      const hdr = new THREE.Mesh(
        new THREE.PlaneGeometry(0.98, 0.24),
        new THREE.MeshBasicMaterial({
          map: createLabelTexture(rackSpecs[rIdx].title, rackSpecs[rIdx].sub, rackSpecs[rIdx].color, true),
        })
      );
      hdr.position.set(0, 2.48, 0.42);
      cabinet.add(hdr);

      scene.add(cabinet);
    });

    // Rack 01 Internals: 6 Horizontal 2U Linux Server Blades + Top-of-Rack Switch
    const linuxHostNames = ['EDGE-RTR-01', 'API-HOST-02', 'DB-REPL-03', 'NGINX-LB-04', 'STORAGE-05', 'TOR-SWITCH'];
    linuxHostNames.forEach((host, idx) => {
      const y = 0.35 + idx * 0.31;
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.86, 0.22, 0.78),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.35 })
      );
      blade.position.set(rackXs[0], y, rackZ + 0.06);
      blade.castShadow = true;
      scene.add(blade);

      const face = new THREE.Mesh(
        new THREE.PlaneGeometry(0.84, 0.2),
        new THREE.MeshBasicMaterial({
          map: createServerFaceTexture(host, idx === 5 ? '#38bdf8' : '#22c55e', 6),
        })
      );
      face.position.set(rackXs[0], y, rackZ + 0.455);
      scene.add(face);
    });

    // Rack 02 Internals: Proxmox VE Hypervisor + 3 Telescoping Guest VM Blades!
    const pveBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.22, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.3 })
    );
    pveBase.position.set(rackXs[1], 0.3, rackZ + 0.06);
    scene.add(pveBase);

    const pveFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.84, 0.2),
      new THREE.MeshBasicMaterial({ map: createServerFaceTexture('PROXMOX-VE', '#38bdf8', 5) })
    );
    pveFace.position.set(rackXs[1], 0.3, rackZ + 0.465);
    scene.add(pveFace);

    const vmSpecs = [
      { name: 'VM-101 · API PROD', spec: '4 vCPU · 16GB RAM · KVM', color: '#38bdf8', y: 1.78 },
      { name: 'VM-102 · AUTH SVC', spec: '2 vCPU · 8GB RAM · KVM', color: '#a78bfa', y: 1.28 },
      { name: 'VM-103 · ML WORKER', spec: '8 vCPU · 32GB RAM · KVM', color: '#34d399', y: 0.78 },
    ];
    const vm101LedMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#38bdf8',
      emissiveIntensity: 1.6,
    });

    const vmGroups: THREE.Group[] = [];
    vmSpecs.forEach((vm, idx) => {
      const vmGroup = new THREE.Group();
      vmGroup.position.set(rackXs[1], vm.y, rackZ + 0.08);

      const chassis = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.36, 0.82),
        new THREE.MeshStandardMaterial({ color: 0x162033, metalness: 0.65, roughness: 0.3 })
      );
      chassis.castShadow = true;
      vmGroup.add(chassis);

      // Chrome telescoping rails visible when pulled out
      const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 });
      [-0.43, 0.43].forEach((sx) => {
        const slideRail = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.06, 0.85), railMat);
        slideRail.position.set(sx, 0, -0.05);
        vmGroup.add(slideRail);
      });

      // Top & Front VM Identity Plate
      const topLabel = new THREE.Mesh(
        new THREE.PlaneGeometry(0.76, 0.24),
        new THREE.MeshBasicMaterial({ map: createLabelTexture(vm.name, vm.spec, vm.color, true) })
      );
      topLabel.rotation.x = -Math.PI / 2;
      topLabel.position.set(0, 0.183, 0.12);
      vmGroup.add(topLabel);

      const frontPlate = new THREE.Mesh(
        new THREE.PlaneGeometry(0.8, 0.28),
        new THREE.MeshBasicMaterial({ map: createLabelTexture(vm.name, vm.spec, vm.color, true) })
      );
      frontPlate.position.set(0, 0, 0.415);
      vmGroup.add(frontPlate);

      // Glowing status strip on VM front
      const ledMat =
        idx === 0
          ? vm101LedMat
          : new THREE.MeshStandardMaterial({
              color: vm.color,
              emissive: vm.color,
              emissiveIntensity: 1.3,
            });
      const ledBar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.03, 0.02), ledMat);
      ledBar.position.set(0, -0.15, 0.42);
      vmGroup.add(ledBar);

      scene.add(vmGroup);
      vmGroups.push(vmGroup);
    });

    // Rack 03 Internals: 6 Docker Container Cartridges + Floating AWS EC2 Cloud Gateway
    const dockerPods = [
      'backend',
      'redis',
      'postgres',
      'celery',
      'beat',
      'cadvisor',
    ];
    dockerPods.forEach((pod, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const px = rackXs[2] + (col === 0 ? -0.21 : 0.21);
      const py = 0.55 + row * 0.52;

      const podBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.38, 0.72),
        new THREE.MeshStandardMaterial({ color: 0x0f2544, metalness: 0.55, roughness: 0.28 })
      );
      podBox.position.set(px, py, rackZ + 0.08);
      podBox.castShadow = true;
      scene.add(podBox);

      const podFace = new THREE.Mesh(
        new THREE.PlaneGeometry(0.34, 0.16),
        new THREE.MeshBasicMaterial({ map: createLabelTexture(pod.toUpperCase(), 'CONTAINER · :8080', '#60a5fa', true) })
      );
      podFace.position.set(px, py + 0.04, rackZ + 0.445);
      scene.add(podFace);
    });

    // AWS EC2 Cloud Gateway Pod above Rack 03
    const ec2Group = new THREE.Group();
    ec2Group.position.set(rackXs[2], 3.12, rackZ);
    const ec2Box = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.32, 0.62),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.25 })
    );
    ec2Group.add(ec2Box);
    const ec2Face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.78, 0.24),
      new THREE.MeshBasicMaterial({ map: createLabelTexture('AWS EC2 CLOUD', 'BOTO3 ap-south-1', '#f59e0b', true) })
    );
    ec2Face.position.set(0, 0, 0.315);
    ec2Group.add(ec2Face);
    scene.add(ec2Group);

    // Rack 04 Internals: OpsPilot Control Plane (OLED Telemetry Screen + Prometheus + AI + Ansible)
    const oledCanvas = document.createElement('canvas');
    oledCanvas.width = 512;
    oledCanvas.height = 360;
    drawConsoleCanvas(oledCanvas, 'OPSPILOT CONTROL PLANE', 1, stateRef.current.stressLevel);
    const oledTex = new THREE.CanvasTexture(oledCanvas);
    oledTex.colorSpace = THREE.SRGBColorSpace;

    const oledScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.84, 0.62),
      new THREE.MeshBasicMaterial({ map: oledTex })
    );
    oledScreen.position.set(rackXs[3], 1.72, rackZ + 0.46);
    scene.add(oledScreen);

    ['PROMETHEUS TSDB', 'CELERY RULES', 'ANSIBLE RUNNER'].forEach((mod, idx) => {
      const y = 0.42 + idx * 0.34;
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.24, 0.78),
        new THREE.MeshStandardMaterial({ color: 0x131c2e, metalness: 0.6, roughness: 0.32 })
      );
      box.position.set(rackXs[3], y, rackZ + 0.06);
      scene.add(box);
      const face = new THREE.Mesh(
        new THREE.PlaneGeometry(0.82, 0.22),
        new THREE.MeshBasicMaterial({ map: createServerFaceTexture(mod, '#a78bfa', 4) })
      );
      face.position.set(rackXs[3], y, rackZ + 0.455);
      scene.add(face);
    });

    // Status Beacon Dome atop Rack 04
    const beaconMat = new THREE.MeshStandardMaterial({
      color: palInit.accent,
      emissive: palInit.accent,
      emissiveIntensity: 1.8,
    });
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.18, 20), beaconMat);
    beacon.position.set(rackXs[3], 2.46, rackZ);
    scene.add(beacon);

    const beaconLight = new THREE.PointLight(palInit.accent, 1.4, 4.5);
    beaconLight.position.set(rackXs[3], 2.6, rackZ + 0.3);
    scene.add(beaconLight);

    // 3. NOC OPERATOR CONSOLE DESK INSIDE THE ROOM (Front-Right)
    const nocGroup = new THREE.Group();
    nocGroup.position.set(1.55, 0, 1.85);
    nocGroup.rotation.y = -0.35;

    const deskTop = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.06, 0.68),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.35 })
    );
    deskTop.position.y = 0.78;
    deskTop.castShadow = true;
    nocGroup.add(deskTop);

    [
      [-0.62, -0.26],
      [0.62, -0.26],
      [-0.62, 0.26],
      [0.62, 0.26],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.78, 0.05), trayRailMat);
      leg.position.set(lx, 0.39, lz);
      leg.castShadow = true;
      nocGroup.add(leg);
    });

    const nocCanvas = document.createElement('canvas');
    nocCanvas.width = 512;
    nocCanvas.height = 360;
    drawConsoleCanvas(nocCanvas, 'NOC OPERATOR CONSOLE', 1, stateRef.current.stressLevel);
    const nocTex = new THREE.CanvasTexture(nocCanvas);
    nocTex.colorSpace = THREE.SRGBColorSpace;

    // Dual Monitors on the NOC Crash Cart
    [-0.32, 0.32].forEach((mx, mIdx) => {
      const bezel = new THREE.Mesh(
        new THREE.BoxGeometry(0.58, 0.38, 0.03),
        new THREE.MeshStandardMaterial({ color: 0x090d16, metalness: 0.6 })
      );
      bezel.position.set(mx, 1.06, -0.1);
      bezel.rotation.y = mIdx === 0 ? 0.14 : -0.14;
      nocGroup.add(bezel);

      const scr = new THREE.Mesh(
        new THREE.PlaneGeometry(0.54, 0.34),
        new THREE.MeshBasicMaterial({ map: mIdx === 0 ? oledTex : nocTex })
      );
      scr.position.set(mx, 1.06, -0.082);
      scr.rotation.y = mIdx === 0 ? 0.14 : -0.14;
      nocGroup.add(scr);
    });

    const kbd = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.02, 0.15),
      new THREE.MeshStandardMaterial({ color: 0x0f172a })
    );
    kbd.position.set(0, 0.82, 0.14);
    nocGroup.add(kbd);

    scene.add(nocGroup);

    // 4. 3D CURVED FIBER OPTIC TRUNKS & ANIMATED WORKFLOW PACKETS
    const packetList: PacketInstance[] = [];

    const addFiberRoute = (
      pts: THREE.Vector3[],
      colorHex: string,
      channel: PacketInstance['channel'],
      count: number,
      speed: number
    ) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 36, 0.022, 8, false),
        new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: colorHex,
          emissiveIntensity: 0.45,
          roughness: 0.25,
        })
      );
      scene.add(tube);

      const pktGeo = new THREE.SphereGeometry(0.052, 12, 12);
      const pktMat = new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: colorHex,
        emissiveIntensity: 2.2,
      });

      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(pktGeo, pktMat);
        scene.add(mesh);
        packetList.push({
          mesh,
          curve,
          offset: i / count,
          speed,
          channel,
        });
      }
    };

    // Telemetry Paths: Rack 01/02/03 & EC2 -> Overhead Tray -> Rack 04 Prometheus/Control
    addFiberRoute(
      [
        new THREE.Vector3(rackXs[0], 2.25, rackZ),
        new THREE.Vector3(rackXs[0], 2.66, rackZ - 0.08),
        new THREE.Vector3(rackXs[1], 2.66, rackZ - 0.08),
        new THREE.Vector3(rackXs[2], 2.66, rackZ - 0.08),
        new THREE.Vector3(rackXs[3], 2.66, rackZ - 0.08),
        new THREE.Vector3(rackXs[3], 2.15, rackZ),
      ],
      '#38bdf8',
      'telemetry',
      4,
      0.26
    );

    // Proxmox VMs -> Prometheus/Control path
    addFiberRoute(
      [
        new THREE.Vector3(rackXs[1], 2.25, rackZ + 0.08),
        new THREE.Vector3(rackXs[1], 2.64, rackZ + 0.08),
        new THREE.Vector3(rackXs[3], 2.64, rackZ + 0.08),
        new THREE.Vector3(rackXs[3], 1.75, rackZ + 0.2),
      ],
      '#22c55e',
      'telemetry',
      3,
      0.32
    );

    // AWS EC2 Uplink Fiber into Overhead Tray
    addFiberRoute(
      [
        new THREE.Vector3(rackXs[2], 2.95, rackZ),
        new THREE.Vector3(rackXs[2], 2.66, rackZ),
        new THREE.Vector3(rackXs[3], 2.66, rackZ),
      ],
      '#f59e0b',
      'telemetry',
      2,
      0.35
    );

    // Alert Path (VM-101 -> Rack 04 Control Plane -> NOC Desk)
    addFiberRoute(
      [
        new THREE.Vector3(rackXs[1], 1.85, rackZ + 0.2),
        new THREE.Vector3(rackXs[1], 2.58, rackZ + 0.14),
        new THREE.Vector3(rackXs[3], 2.58, rackZ + 0.14),
        new THREE.Vector3(1.55, 1.05, 1.75),
      ],
      '#ef4444',
      'alert',
      3,
      0.42
    );

    // AI Copilot Diagnostic Beam (Rack 04 <-> VM-101)
    addFiberRoute(
      [
        new THREE.Vector3(rackXs[3], 1.5, rackZ + 0.35),
        new THREE.Vector3(0.7, 2.05, 0.55),
        new THREE.Vector3(rackXs[1], 1.78, rackZ + 0.38),
      ],
      '#a78bfa',
      'ai',
      3,
      0.38
    );

    // Ansible Remediation Return Path (NOC Desk -> Rack 04 Ansible Runner -> VM-101)
    addFiberRoute(
      [
        new THREE.Vector3(1.55, 0.9, 1.75),
        new THREE.Vector3(rackXs[3], 0.95, rackZ + 0.32),
        new THREE.Vector3(rackXs[3], 2.72, rackZ),
        new THREE.Vector3(rackXs[1], 2.72, rackZ),
        new THREE.Vector3(rackXs[1], 1.82, rackZ + 0.18),
      ],
      '#10b981',
      'ansible',
      4,
      0.36
    );

    sceneHandlesRef.current = {
      scene,
      floorMat,
      wallMat,
      rackFrameMat,
      aisleGlowMat,
      vm101LedMat,
      beaconMat,
      beaconLight,
      keyLight,
      ambientLight,
      oledCanvas,
      oledTex,
      nocCanvas,
      nocTex,
    };

    // ResizeObserver for seamless responsive viewport
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    // Animation Loop
    let rafId = 0;
    const clock = new THREE.Clock();
    const tmpVec = new THREE.Vector3();

    const animate = () => {
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const st = stateRef.current;

      // Smoothly tween camera ONLY when user clicked a workflow hotspot or Reset
      if (st.camTweenActive) {
        camera.position.lerp(st.camTargetPos, 0.08);
        controls.target.lerp(st.camTargetLook, 0.08);
        if (camera.position.distanceTo(st.camTargetPos) < 0.04) {
          st.camTweenActive = false;
        }
      }
      controls.update();

      // Spin CRAC cooling fans gently
      cracFans.forEach((rotor, idx) => {
        rotor.rotation.z += dt * (idx === 0 ? 5.2 : -4.8);
      });

      // Slide VM blades out smoothly when "Pull Out VMs" is toggled (or slightly in Stage 1/3)
      const targetSlide = st.exploded ? 1 : 0;
      st.slideProgress += (targetSlide - st.slideProgress) * 0.1;
      vmGroups.forEach((vg, i) => {
        vg.position.z = rackZ + 0.08 + st.slideProgress * (0.72 - i * 0.06);
      });

      // Gently float AWS EC2 node
      ec2Group.position.y = 3.12 + Math.sin(elapsed * 1.6) * 0.035;

      // Animate workflow fiber-optic packets based on active OpsPilot workflow stage
      const isAlertActive = st.stageIdx === 2 || st.stressLevel >= 85;
      packetList.forEach((p) => {
        let visible = false;
        if (st.stageIdx === 0 || st.stageIdx === 1) {
          visible = p.channel === 'telemetry';
        } else if (st.stageIdx === 2) {
          visible = p.channel === 'alert' || p.channel === 'telemetry';
        } else if (st.stageIdx === 3) {
          visible = p.channel === 'ai' || (isAlertActive && p.channel === 'alert');
        } else if (st.stageIdx === 4) {
          visible = p.channel === 'ansible' || p.channel === 'telemetry';
        }
        p.mesh.visible = visible;
        if (visible) {
          const t = (elapsed * p.speed + p.offset) % 1;
          p.curve.getPointAt(t, tmpVec);
          p.mesh.position.copy(tmpVec);
        }
      });

      // Project 3D Hotspot Buttons cleanly via DOM transforms (no React re-render per frame!)
      if (!compact) {
        const w = container.clientWidth;
        const h = container.clientHeight;
        WORKFLOW_STAGES.forEach((spec) => {
          const el = hotspotElsRef.current[spec.id];
          if (!el) return;
          tmpVec.set(...spec.anchor);
          tmpVec.project(camera);
          const x = (tmpVec.x * 0.5 + 0.5) * w;
          const y = (-tmpVec.y * 0.5 + 0.5) * h;
          const inFront = tmpVec.z < 1;
          el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
          el.style.opacity = inFront ? '1' : '0';
          el.style.pointerEvents = inFront ? 'auto' : 'none';
        });
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', stopTween);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneHandlesRef.current = null;
      controlsRef.current = null;
      cameraRef.current = null;
    };
  }, [compact]);

  const selectWorkflowStage = (idx: number) => {
    setStageIdx(idx);
    const spec = WORKFLOW_STAGES[idx];
    if (!spec) return;
    stateRef.current.camTargetPos.set(...spec.camPos);
    stateRef.current.camTargetLook.set(...spec.camTarget);
    stateRef.current.camTweenActive = true;
  };

  const adjustZoom = (factor: number) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    stateRef.current.camTweenActive = false;
    const offset = cam.position.clone().sub(ctrl.target);
    const nextLen = THREE.MathUtils.clamp(offset.length() * factor, 2.7, 10.2);
    offset.setLength(nextLen);
    cam.position.copy(ctrl.target).add(offset);
    ctrl.update();
  };

  const resetRoomView = () => {
    setTourPlaying(false);
    stateRef.current.camTargetPos.set(compact ? 3.5 : 3.1, compact ? 2.55 : 2.75, compact ? 5.65 : 5.75);
    stateRef.current.camTargetLook.set(0, 1.1, 0);
    stateRef.current.camTweenActive = true;
  };

  const activeStage = WORKFLOW_STAGES[stageIdx] || WORKFLOW_STAGES[1];
  const palette = FINISH_PALETTES[finish];

  return (
    <div className={`stage-3d-shell ${compact ? 'stage-compact' : ''}`}>
      <div ref={containerRef} className="stage-3d-canvas-wrap">
        {webglError && (
          <div className="empty-state" style={{ height: '100%' }}>
            <h3>3D Server Room</h3>
            <p>{webglError}</p>
          </div>
        )}

        {/* Top Workflow Tour Stepper inside the 3D Server Room */}
        {!compact && (
          <div className="stage-workflow-bar" onPointerDown={(e) => e.stopPropagation()}>
            <button
              type="button"
              className={`stage-pill-btn ${tourPlaying ? 'active' : ''}`}
              onClick={() => setTourPlaying((v) => !v)}
              title={tourPlaying ? 'Pause workflow tour' : 'Auto-play 5-step OpsPilot workflow'}
            >
              {tourPlaying ? <Pause size={12} /> : <Play size={12} />}
              {tourPlaying ? 'Pause Tour' : 'Play Workflow'}
            </button>
            <div className="workflow-step-pills">
              {WORKFLOW_STAGES.map((st, idx) => (
                <button
                  key={st.id}
                  type="button"
                  className={`workflow-step-pill ${stageIdx === idx ? 'active' : ''}`}
                  onClick={() => {
                    setTourPlaying(false);
                    selectWorkflowStage(idx);
                  }}
                >
                  <span className="wf-dot" style={{ backgroundColor: st.accent }} />
                  {st.shortLabel}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Projected 3D Rack & Workflow Hotspots */}
        {!compact &&
          WORKFLOW_STAGES.map((spec, idx) => (
            <button
              key={spec.id}
              ref={(el) => {
                hotspotElsRef.current[spec.id] = el;
              }}
              type="button"
              className={`hotspot-pin hotspot-pin-gpu ${stageIdx === idx ? 'active' : ''}`}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => {
                setTourPlaying(false);
                selectWorkflowStage(idx);
              }}
              title={spec.label}
            >
              <span className="hotspot-dot" style={{ backgroundColor: spec.accent }} />
              <span className="hotspot-label">{spec.shortLabel}</span>
            </button>
          ))}

        {/* Bottom-left Camera & VM Inspection Controls */}
        <div className="stage-overlay-controls" onPointerDown={(e) => e.stopPropagation()}>
          <span className="stage-drag-pill">
            {compact ? 'Drag to orbit server room' : 'Drag: Orbit · Scroll: Zoom · Right-Drag: Pan'}
          </span>
          {onToggleExploded && (
            <button type="button" className="stage-pill-btn" onClick={onToggleExploded}>
              <Layers size={13} />
              {exploded ? 'Dock VMs' : 'Pull Out VMs'}
            </button>
          )}
          <button type="button" className="stage-pill-btn" onClick={() => adjustZoom(0.84)} title="Zoom In">
            <ZoomIn size={13} />
          </button>
          <button type="button" className="stage-pill-btn" onClick={() => adjustZoom(1.18)} title="Zoom Out">
            <ZoomOut size={13} />
          </button>
          <button type="button" className="stage-pill-btn" onClick={resetRoomView} title="Reset Server Room View">
            <RotateCcw size={13} />
          </button>
        </div>
      </div>

      {/* Finish Swatches & End-to-End OpsPilot Workflow Inspector */}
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
              <Sparkles size={14} style={{ color: activeStage.accent }} />
              <strong>
                Step {activeStage.step}: {activeStage.label}
              </strong>
              <code>{activeStage.layer}</code>
              <button
                type="button"
                className="stage-next-step-btn"
                onClick={() => {
                  setTourPlaying(false);
                  selectWorkflowStage((stageIdx + 1) % WORKFLOW_STAGES.length);
                }}
              >
                Next Step <ChevronRight size={13} />
              </button>
            </div>
            <p>{activeStage.summary}</p>
            <div className="hotspot-meaning-row">
              <Activity size={13} style={{ color: activeStage.accent }} />
              <span>{activeStage.meaning}</span>
            </div>
            <div className="hotspot-metrics-row">
              {activeStage.metrics.map((m) => (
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
