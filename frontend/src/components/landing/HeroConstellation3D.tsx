import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Cloud, Cpu, Layers, Server } from 'lucide-react';

interface HeroConstellation3DProps {
  theme: 'dark' | 'light';
}

function createModuleLabel(text: string, sub: string, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c1220';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 12, 128);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, 509, 125);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 32px "Cascadia Code", Consolas, monospace';
  ctx.fillText(text, 30, 58);

  ctx.fillStyle = accent;
  ctx.font = '600 21px "Cascadia Code", Consolas, monospace';
  ctx.fillText(sub, 30, 96);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const HeroConstellation3D: React.FC<HeroConstellation3DProps> = ({ theme }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const pointerRef = useRef({ nx: 0, ny: 0 });
  const handlesRef = useRef<{
    scene: THREE.Scene;
    ambient: THREE.AmbientLight;
    key: THREE.DirectionalLight;
    metalMat: THREE.MeshStandardMaterial;
    glassMat: THREE.MeshPhysicalMaterial;
  } | null>(null);

  useEffect(() => {
    const h = handlesRef.current;
    if (!h) return;
    const isDark = theme === 'dark';
    h.ambient.intensity = isDark ? 0.8 : 1.35;
    h.key.intensity = isDark ? 1.85 : 2.3;
    h.metalMat.color.set(isDark ? '#1e293b' : '#cbd5e1');
    h.glassMat.color.set(isDark ? '#38bdf8' : '#0284c7');
  }, [theme]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const w = container.clientWidth || 560;
    const h = container.clientHeight || 480;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.insertBefore(renderer.domElement, container.firstChild);

    const isDark = theme === 'dark';
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 30);
    camera.position.set(0, 0.35, 8.2);

    const ambient = new THREE.AmbientLight(0xdbeafe, isDark ? 0.8 : 1.35);
    scene.add(ambient);

    const key = new THREE.DirectionalLight(0xffffff, isDark ? 1.85 : 2.3);
    key.position.set(4.5, 6, 6);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x38bdf8, 0.9);
    rim.position.set(-5, -2, -4);
    scene.add(rim);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const metalMat = new THREE.MeshStandardMaterial({
      color: isDark ? '#1e293b' : '#cbd5e1',
      metalness: 0.72,
      roughness: 0.28,
    });
    const darkCoreMat = new THREE.MeshStandardMaterial({
      color: '#0b1120',
      metalness: 0.78,
      roughness: 0.24,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: '#64748b',
      metalness: 0.85,
      roughness: 0.2,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: isDark ? '#38bdf8' : '#0284c7',
      transparent: true,
      opacity: 0.22,
      roughness: 0.12,
      metalness: 0.15,
    });

    // 1. Central OpsPilot Intelligent Hub (Core Node at Origin)
    const centerHub = new THREE.Group();
    const coreCylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.28, 8), darkCoreMat);
    coreCylinder.rotation.x = Math.PI / 2;
    centerHub.add(coreCylinder);

    const coreRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.035, 16, 48),
      new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#0284c7',
        emissiveIntensity: 1.1,
        metalness: 0.6,
        roughness: 0.2,
      })
    );
    centerHub.add(coreRing);

    const corePlate = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 0.28),
      new THREE.MeshBasicMaterial({
        map: createModuleLabel('OPSPILOT CORE', 'CONTROL PLANE', '#38bdf8'),
      })
    );
    corePlate.position.z = 0.16;
    centerHub.add(corePlate);
    rootGroup.add(centerHub);

    // 2. Layered Floating Infrastructure Objects
    const floatNodes: Array<{
      group: THREE.Group;
      basePos: [number, number, number];
      phase: number;
      amp: number;
    }> = [];

    // Top-Left: Metallic Rack + Linux Server Representation
    const linuxGroup = new THREE.Group();
    const linuxPos: [number, number, number] = [-1.85, 1.02, -0.45];
    linuxGroup.position.set(...linuxPos);
    const rackOuter = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.86, 0.62), metalMat);
    linuxGroup.add(rackOuter);
    [-0.22, 0, 0.22].forEach((by, idx) => {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.14, 0.66), darkCoreMat);
      blade.position.y = by;
      linuxGroup.add(blade);
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.03, 0.02),
        new THREE.MeshBasicMaterial({ color: idx === 0 ? '#22c55e' : '#38bdf8' })
      );
      led.position.set(-0.36, by, 0.34);
      linuxGroup.add(led);
    });
    const linuxFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.98, 0.24),
      new THREE.MeshBasicMaterial({ map: createModuleLabel('LINUX HOSTS', 'NODE EXPORTER', '#22c55e') })
    );
    linuxFace.position.set(0, 0.56, 0.1);
    linuxGroup.add(linuxFace);
    rootGroup.add(linuxGroup);
    floatNodes.push({ group: linuxGroup, basePos: linuxPos, phase: 0.2, amp: 0.07 });

    // Bottom-Left: Proxmox Virtual Machine Modules (stacked translucent plates)
    const vmGroup = new THREE.Group();
    const vmPos: [number, number, number] = [-1.7, -1.0, 0.4];
    vmGroup.position.set(...vmPos);
    const hostBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 0.72), metalMat);
    hostBase.position.y = -0.3;
    vmGroup.add(hostBase);
    [-0.08, 0.14, 0.36].forEach((vy, idx) => {
      const slice = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.56), darkCoreMat);
      slice.position.set(0, vy, 0);
      vmGroup.add(slice);
      const edge = new THREE.Mesh(
        new THREE.BoxGeometry(0.94, 0.03, 0.58),
        new THREE.MeshBasicMaterial({ color: idx === 0 ? '#a78bfa' : '#38bdf8' })
      );
      edge.position.set(0, vy + 0.06, 0);
      vmGroup.add(edge);
    });
    const vmFace = new THREE.Mesh(
      new THREE.PlaneGeometry(1.0, 0.24),
      new THREE.MeshBasicMaterial({ map: createModuleLabel('PROXMOX VE', 'GUEST VM NODES', '#a78bfa') })
    );
    vmFace.position.set(0, 0.62, 0.12);
    vmGroup.add(vmFace);
    rootGroup.add(vmGroup);
    floatNodes.push({ group: vmGroup, basePos: vmPos, phase: 1.4, amp: 0.08 });

    // Top-Right: Docker Container Blocks
    const dockerGroup = new THREE.Group();
    const dockerPos: [number, number, number] = [1.8, 0.98, 0.32];
    dockerGroup.position.set(...dockerPos);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.86, 0.58), glassMat);
    dockerGroup.add(frame);
    [
      [-0.24, 0.18],
      [0.24, 0.18],
      [-0.24, -0.18],
      [0.24, -0.18],
    ].forEach(([cx, cy]) => {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.44), darkCoreMat);
      pod.position.set(cx, cy, 0);
      dockerGroup.add(pod);
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(0.39, 0.04, 0.45),
        new THREE.MeshBasicMaterial({ color: '#60a5fa' })
      );
      cap.position.set(cx, cy + 0.14, 0);
      dockerGroup.add(cap);
    });
    const dockerFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.98, 0.24),
      new THREE.MeshBasicMaterial({ map: createModuleLabel('DOCKER PODS', 'CADVISOR STREAM', '#60a5fa') })
    );
    dockerFace.position.set(0, 0.6, 0.1);
    dockerGroup.add(dockerFace);
    rootGroup.add(dockerGroup);
    floatNodes.push({ group: dockerGroup, basePos: dockerPos, phase: 2.3, amp: 0.07 });

    // Bottom-Right: AWS EC2 Cloud Infrastructure Representation
    const awsGroup = new THREE.Group();
    const awsPos: [number, number, number] = [1.75, -0.96, -0.35];
    awsGroup.position.set(...awsPos);
    const awsPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.74, 0.16, 6), metalMat);
    awsGroup.add(awsPlate);
    [-0.24, 0, 0.24].forEach((ax, idx) => {
      const inst = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.22), darkCoreMat);
      inst.position.set(ax, 0.24, 0);
      awsGroup.add(inst);
      const amber = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.035, 0.23),
        new THREE.MeshBasicMaterial({ color: idx === 1 ? '#38bdf8' : '#f59e0b' })
      );
      amber.position.set(ax, 0.42, 0);
      awsGroup.add(amber);
    });
    const awsFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.98, 0.24),
      new THREE.MeshBasicMaterial({ map: createModuleLabel('AWS EC2', 'BOTO3 REGION API', '#f59e0b') })
    );
    awsFace.position.set(0, -0.36, 0.22);
    awsGroup.add(awsFace);
    rootGroup.add(awsGroup);
    floatNodes.push({ group: awsGroup, basePos: awsPos, phase: 3.1, amp: 0.065 });

    // 3. Telemetry Connection Paths & Signal Pulses converging into Core
    const curves: Array<{ curve: THREE.CatmullRomCurve3; pulse: THREE.Mesh; offset: number }> = [];
    const endpoints: Array<{ pt: [number, number, number]; color: string }> = [
      { pt: linuxPos, color: '#22c55e' },
      { pt: vmPos, color: '#a78bfa' },
      { pt: dockerPos, color: '#60a5fa' },
      { pt: awsPos, color: '#f59e0b' },
    ];

    endpoints.forEach((ep, idx) => {
      const start = new THREE.Vector3(...ep.pt);
      const mid = new THREE.Vector3(ep.pt[0] * 0.45, ep.pt[1] * 0.55, ep.pt[2] * 0.5 + 0.35);
      const end = new THREE.Vector3(0, 0, 0);
      const curve = new THREE.CatmullRomCurve3([start, mid, end]);

      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 28, 0.018, 8, false),
        new THREE.MeshStandardMaterial({
          color: ep.color,
          emissive: ep.color,
          emissiveIntensity: 0.45,
          roughness: 0.3,
          transparent: true,
          opacity: 0.72,
        })
      );
      rootGroup.add(tube);

      const pulse = new THREE.Mesh(
        new THREE.SphereGeometry(0.048, 12, 12),
        new THREE.MeshStandardMaterial({
          color: '#ffffff',
          emissive: ep.color,
          emissiveIntensity: 2.0,
        })
      );
      rootGroup.add(pulse);
      curves.push({ curve, pulse, offset: idx * 0.25 });
    });

    // Subtle structural ring linking outer layer in depth
    const outerOrbit = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.008, 8, 96), trimMat);
    outerOrbit.rotation.x = 0.22;
    rootGroup.add(outerOrbit);

    handlesRef.current = { scene, ambient, key, metalMat, glassMat };

    const ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        const cw = e.contentRect.width;
        const ch = e.contentRect.height;
        if (cw > 0 && ch > 0) {
          camera.aspect = cw / ch;
          camera.updateProjectionMatrix();
          renderer.setSize(cw, ch);
        }
      }
    });
    ro.observe(container);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clock = new THREE.Clock();
    const vec = new THREE.Vector3();
    let rafId = 0;

    const animate = () => {
      const t = clock.getElapsedTime();

      // Restrained parallax following pointer
      const targetRotY = pointerRef.current.nx * 0.16 - 0.08;
      const targetRotX = pointerRef.current.ny * 0.09 + 0.06;
      rootGroup.rotation.y += (targetRotY - rootGroup.rotation.y) * 0.05;
      rootGroup.rotation.x += (targetRotX - rootGroup.rotation.x) * 0.05;

      if (!reducedMotion) {
        centerHub.position.y = Math.sin(t * 0.9) * 0.04;
        floatNodes.forEach((n) => {
          n.group.position.y = n.basePos[1] + Math.sin(t * 1.15 + n.phase) * n.amp;
        });
        curves.forEach((c) => {
          const prog = (t * 0.28 + c.offset) % 1;
          c.curve.getPointAt(prog, vec);
          c.pulse.position.copy(vec);
        });
      } else {
        curves.forEach((c) => {
          c.curve.getPointAt(0.5, vec);
          c.pulse.position.copy(vec);
        });
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      handlesRef.current = null;
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current.nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    pointerRef.current.ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
  };

  const handlePointerLeave = () => {
    pointerRef.current.nx = 0;
    pointerRef.current.ny = 0;
  };

  return (
    <div
      ref={mountRef}
      className="hero-constellation-wrap"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {webglUnavailable && (
        <div className="hero-constellation-fallback">
          <Server size={36} />
          <span>Hybrid Infrastructure Core</span>
        </div>
      )}

      {/* Clean Floating Resource Layer Indicators */}
      <div className="hero-float-chip chip-tl">
        <Server size={13} />
        <span>Linux · Node Exporter</span>
      </div>
      <div className="hero-float-chip chip-bl">
        <Cpu size={13} />
        <span>Proxmox VE · Virtual Machines</span>
      </div>
      <div className="hero-float-chip chip-tr">
        <Layers size={13} />
        <span>Docker · cAdvisor</span>
      </div>
      <div className="hero-float-chip chip-br">
        <Cloud size={13} />
        <span>AWS EC2 · Boto3</span>
      </div>
    </div>
  );
};
