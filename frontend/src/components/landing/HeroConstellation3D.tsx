import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Cloud, Cpu, Layers, Server } from 'lucide-react';

interface HeroConstellation3DProps {
  theme: 'dark' | 'light';
}

/** High-DPI perforated chassis grille + brushed aluminum normal/color detail texture */
function createPerforatedVentTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#182030';
  ctx.fillRect(0, 0, 512, 192);

  // Subtle horizontal brushed-metal striations
  for (let y = 0; y < 192; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, y, 512, 1.5);
  }

  // Left handle & drive bay dividers
  ctx.fillStyle = '#090d16';
  for (let i = 0; i < 6; i++) {
    const bx = 26 + i * 74;
    ctx.fillRect(bx, 28, 62, 136);
    ctx.strokeStyle = '#3b4963';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, 28, 62, 136);

    // Fine micro-mesh holes inside each drive carrier
    ctx.fillStyle = '#03050a';
    for (let hx = bx + 10; hx < bx + 54; hx += 10) {
      for (let hy = 46; hy < 146; hy += 12) {
        ctx.fillRect(hx, hy, 5, 5);
      }
    }
    ctx.fillStyle = '#090d16';

    // Drive latch metallic tab
    ctx.fillStyle = '#64748b';
    ctx.fillRect(bx + 8, 148, 22, 6);
    ctx.fillStyle = '#090d16';
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Subtle radial ground contact shadow texture */
function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 120);
  g.addColorStop(0, 'rgba(2, 6, 23, 0.34)');
  g.addColorStop(0.55, 'rgba(2, 6, 23, 0.12)');
  g.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

export const HeroConstellation3D: React.FC<HeroConstellation3DProps> = ({ theme }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const pointerRef = useRef({ nx: 0, ny: 0 });
  const handlesRef = useRef<{
    ambient: THREE.AmbientLight;
    key: THREE.DirectionalLight;
    fillLight: THREE.DirectionalLight;
    chassisMat: THREE.MeshStandardMaterial;
    darkTrimMat: THREE.MeshStandardMaterial;
    brushedSilverMat: THREE.MeshStandardMaterial;
    glassShellMat: THREE.MeshPhysicalMaterial;
  } | null>(null);

  useEffect(() => {
    const h = handlesRef.current;
    if (!h) return;
    const isDark = theme === 'dark';
    h.ambient.intensity = isDark ? 0.55 : 0.85;
    h.key.intensity = isDark ? 2.1 : 2.5;
    h.fillLight.intensity = isDark ? 0.9 : 1.15;
    h.chassisMat.color.set(isDark ? '#273246' : '#cfd8e6');
    h.darkTrimMat.color.set(isDark ? '#182234' : '#475569');
    h.brushedSilverMat.color.set(isDark ? '#94a3b8' : '#e2e8f0');
    h.glassShellMat.color.set(isDark ? '#7dd3fc' : '#38bdf8');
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
    const h = container.clientHeight || 490;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.insertBefore(renderer.domElement, container.firstChild);

    const isDark = theme === 'dark';
    const scene = new THREE.Scene();

    // Real Studio Environment Reflections (makes aluminum/glass look genuinely physical!)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Three-quarter architectural hero angle for true 3D depth & volume
    const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 35);
    camera.position.set(1.65, 2.15, 7.35);
    camera.lookAt(0, 0.05, 0);

    // Three-point Studio Lighting
    const ambient = new THREE.AmbientLight(0xe2e8f0, isDark ? 0.55 : 0.85);
    scene.add(ambient);

    const key = new THREE.DirectionalLight(0xffffff, isDark ? 2.1 : 2.5);
    key.position.set(5, 7.5, 5.5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 18;
    key.shadow.camera.left = -4.5;
    key.shadow.camera.right = 4.5;
    key.shadow.camera.top = 4.5;
    key.shadow.camera.bottom = -4.5;
    key.shadow.bias = -0.0005;
    scene.add(key);

    const fillLight = new THREE.DirectionalLight(0x7dd3fc, isDark ? 0.9 : 1.15);
    fillLight.position.set(-5.5, 3.0, -3.5);
    scene.add(fillLight);

    const rootGroup = new THREE.Group();
    rootGroup.rotation.y = -0.22;
    scene.add(rootGroup);

    // Machined PBR Materials
    const chassisMat = new THREE.MeshStandardMaterial({
      color: isDark ? '#273246' : '#cfd8e6',
      metalness: 0.78,
      roughness: 0.24,
      envMapIntensity: 1.25,
    });
    const darkTrimMat = new THREE.MeshStandardMaterial({
      color: isDark ? '#182234' : '#475569',
      metalness: 0.72,
      roughness: 0.32,
      envMapIntensity: 1.1,
    });
    const brushedSilverMat = new THREE.MeshStandardMaterial({
      color: isDark ? '#94a3b8' : '#e2e8f0',
      metalness: 0.9,
      roughness: 0.18,
      envMapIntensity: 1.4,
    });
    const glassShellMat = new THREE.MeshPhysicalMaterial({
      color: isDark ? '#7dd3fc' : '#38bdf8',
      transparent: true,
      opacity: 0.28,
      roughness: 0.08,
      metalness: 0.05,
      transmission: 0.55,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      ior: 1.48,
    });
    const ventTex = createPerforatedVentTexture();
    const ventMat = new THREE.MeshStandardMaterial({
      map: ventTex,
      metalness: 0.55,
      roughness: 0.42,
    });

    const shadowTex = createContactShadowTexture();
    const addContactShadow = (parent: THREE.Object3D, yOffset: number, size: number) => {
      const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(size, size * 0.7),
        new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
      );
      plane.rotation.x = -Math.PI / 2;
      plane.position.y = yOffset;
      parent.add(plane);
    };

    // Subtle Studio Reflection Base Plane
    const stageDisk = new THREE.Mesh(
      new THREE.CylinderGeometry(2.75, 2.82, 0.04, 64),
      new THREE.MeshStandardMaterial({
        color: isDark ? '#111827' : '#e8eef7',
        metalness: 0.35,
        roughness: 0.55,
        transparent: true,
        opacity: 0.35,
      })
    );
    stageDisk.position.y = -1.62;
    stageDisk.receiveShadow = true;
    rootGroup.add(stageDisk);

    // -----------------------------------------------------------------------
    // 1. CENTRAL OPSPILOT CONTROL CORE (Machined Unibody + Optical Glass Dome)
    // -----------------------------------------------------------------------
    const centerHub = new THREE.Group();
    const hubBase = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.82, 0.26, 36), chassisMat);
    hubBase.castShadow = true;
    hubBase.receiveShadow = true;
    centerHub.add(hubBase);

    // Precision aluminum top bevel collar
    const hubCollar = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.032, 16, 48), brushedSilverMat);
    hubCollar.rotation.x = Math.PI / 2;
    hubCollar.position.y = 0.13;
    centerHub.add(hubCollar);

    // Recessed cyan optical indicator ring
    const hubLightRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.6, 0.018, 12, 48),
      new THREE.MeshStandardMaterial({
        color: '#0071e3',
        emissive: '#38bdf8',
        emissiveIntensity: 1.5,
      })
    );
    hubLightRing.rotation.x = Math.PI / 2;
    hubLightRing.position.y = 0.14;
    centerHub.add(hubLightRing);

    // Machined copper-gold processor core beneath transmissive sapphire dome
    const innerCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.36, 0.12, 24),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', metalness: 0.85, roughness: 0.18 })
    );
    innerCore.position.y = 0.16;
    centerHub.add(innerCore);

    const opticalDome = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.58, 0.14, 32), glassShellMat);
    opticalDome.position.y = 0.21;
    centerHub.add(opticalDome);

    addContactShadow(centerHub, -0.35, 1.8);
    rootGroup.add(centerHub);

    // Helper for floating infrastructure hardware modules
    const floatNodes: Array<{
      group: THREE.Group;
      basePos: [number, number, number];
      phase: number;
      amp: number;
    }> = [];

    // -----------------------------------------------------------------------
    // 2. METALLIC LINUX SERVER RACK BLADE UNIT (Top-Left, angled in depth)
    // -----------------------------------------------------------------------
    const linuxGroup = new THREE.Group();
    const linuxPos: [number, number, number] = [-1.88, 0.92, -0.58];
    linuxGroup.position.set(...linuxPos);
    linuxGroup.rotation.y = 0.28;

    const rackFrame = new THREE.Mesh(new RoundedBoxGeometry(1.36, 0.96, 0.82, 4, 0.045), chassisMat);
    rackFrame.castShadow = true;
    rackFrame.receiveShadow = true;
    linuxGroup.add(rackFrame);

    // Vertical machined aluminum rack ears
    [-0.64, 0.64].forEach((rx) => {
      const rail = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.94, 0.84, 2, 0.015), brushedSilverMat);
      rail.position.x = rx;
      linuxGroup.add(rail);
    });

    // Three detailed 2U hot-swap NVMe server chassis bays
    [-0.27, 0, 0.27].forEach((by, idx) => {
      const blade = new THREE.Mesh(new RoundedBoxGeometry(1.16, 0.21, 0.85, 3, 0.02), darkTrimMat);
      blade.position.y = by;
      blade.castShadow = true;
      linuxGroup.add(blade);

      const facePlate = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.17), ventMat);
      facePlate.position.set(0, by, 0.43);
      linuxGroup.add(facePlate);

      const statusLed = new THREE.Mesh(
        new RoundedBoxGeometry(0.06, 0.025, 0.02, 2, 0.005),
        new THREE.MeshBasicMaterial({ color: idx === 0 ? '#22c55e' : '#38bdf8' })
      );
      statusLed.position.set(-0.48, by, 0.435);
      linuxGroup.add(statusLed);
    });
    rootGroup.add(linuxGroup);
    floatNodes.push({ group: linuxGroup, basePos: linuxPos, phase: 0.3, amp: 0.055 });

    // -----------------------------------------------------------------------
    // 3. PROXMOX VIRTUAL MACHINE MODULES (Front-Left stacked frosted glass & titanium)
    // -----------------------------------------------------------------------
    const vmGroup = new THREE.Group();
    const vmPos: [number, number, number] = [-1.72, -0.78, 0.58];
    vmGroup.position.set(...vmPos);
    vmGroup.rotation.y = 0.25;

    const hyperBase = new THREE.Mesh(new RoundedBoxGeometry(1.24, 0.18, 0.84, 4, 0.03), chassisMat);
    hyperBase.position.y = -0.34;
    hyperBase.castShadow = true;
    vmGroup.add(hyperBase);

    // Vertical optical backplane riser pins
    [-0.42, 0.42].forEach((px) => {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.72, 12), brushedSilverMat);
      pin.position.set(px, 0.04, -0.24);
      vmGroup.add(pin);
    });

    // 3 Translucent + Machined VM Compute Slices
    const vmAccents = ['#a78bfa', '#38bdf8', '#22c55e'];
    [-0.1, 0.13, 0.36].forEach((vy, idx) => {
      const vmSlice = new THREE.Mesh(new RoundedBoxGeometry(1.06, 0.11, 0.68, 4, 0.025), darkTrimMat);
      vmSlice.position.y = vy;
      vmSlice.castShadow = true;
      vmGroup.add(vmSlice);

      const vmGlassTop = new THREE.Mesh(new RoundedBoxGeometry(1.02, 0.04, 0.64, 3, 0.015), glassShellMat);
      vmGlassTop.position.y = vy + 0.065;
      vmGroup.add(vmGlassTop);

      const accentEdge = new THREE.Mesh(
        new RoundedBoxGeometry(0.28, 0.022, 0.02, 2, 0.005),
        new THREE.MeshBasicMaterial({ color: vmAccents[idx] })
      );
      accentEdge.position.set(-0.32, vy, 0.345);
      vmGroup.add(accentEdge);
    });
    addContactShadow(vmGroup, -0.58, 1.5);
    rootGroup.add(vmGroup);
    floatNodes.push({ group: vmGroup, basePos: vmPos, phase: 1.5, amp: 0.06 });

    // -----------------------------------------------------------------------
    // 4. DOCKER CONTAINER STACK (Top-Right open anodized aluminum cage + cubes)
    // -----------------------------------------------------------------------
    const dockerGroup = new THREE.Group();
    const dockerPos: [number, number, number] = [1.85, 0.88, -0.32];
    dockerGroup.position.set(...dockerPos);
    dockerGroup.rotation.y = -0.3;

    const cageBase = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.1, 0.78, 3, 0.025), brushedSilverMat);
    cageBase.position.y = -0.44;
    dockerGroup.add(cageBase);
    const cageTop = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.08, 0.78, 3, 0.025), brushedSilverMat);
    cageTop.position.y = 0.44;
    dockerGroup.add(cageTop);

    [
      [-0.54, -0.34],
      [0.54, -0.34],
      [-0.54, 0.34],
      [0.54, 0.34],
    ].forEach(([cx, cz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.88, 10), brushedSilverMat);
      post.position.set(cx, 0, cz);
      dockerGroup.add(post);
    });

    // 4 Machined Container Blocks
    [
      [-0.25, 0.19],
      [0.25, 0.19],
      [-0.25, -0.19],
      [0.25, -0.19],
    ].forEach(([bx, by]) => {
      const pod = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.3, 0.56, 4, 0.03), chassisMat);
      pod.position.set(bx, by, 0);
      pod.castShadow = true;
      dockerGroup.add(pod);

      const frontGlass = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.18, 0.03, 2, 0.01), glassShellMat);
      frontGlass.position.set(bx, by, 0.285);
      dockerGroup.add(frontGlass);

      const indicator = new THREE.Mesh(
        new THREE.SphereGeometry(0.022, 10, 10),
        new THREE.MeshBasicMaterial({ color: '#38bdf8' })
      );
      indicator.position.set(bx + 0.12, by + 0.08, 0.29);
      dockerGroup.add(indicator);
    });
    rootGroup.add(dockerGroup);
    floatNodes.push({ group: dockerGroup, basePos: dockerPos, phase: 2.2, amp: 0.05 });

    // -----------------------------------------------------------------------
    // 5. AWS CLOUD INFRASTRUCTURE NODE (Front-Right sculpted aluminum pedestal + EC2 towers)
    // -----------------------------------------------------------------------
    const awsGroup = new THREE.Group();
    const awsPos: [number, number, number] = [1.75, -0.76, 0.52];
    awsGroup.position.set(...awsPos);
    awsGroup.rotation.y = -0.25;

    const awsDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.74, 0.14, 32), brushedSilverMat);
    awsDeck.position.y = -0.22;
    awsDeck.castShadow = true;
    awsGroup.add(awsDeck);

    const awsTrimRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.015, 10, 40),
      new THREE.MeshBasicMaterial({ color: '#f59e0b' })
    );
    awsTrimRing.rotation.x = Math.PI / 2;
    awsTrimRing.position.y = -0.15;
    awsGroup.add(awsTrimRing);

    // 3 Chamfered EC2 Cloud Compute Towers
    [-0.24, 0, 0.24].forEach((tx, idx) => {
      const hTower = idx === 1 ? 0.52 : 0.4;
      const tower = new THREE.Mesh(new RoundedBoxGeometry(0.18, hTower, 0.28, 3, 0.025), darkTrimMat);
      tower.position.set(tx, -0.15 + hTower / 2, 0);
      tower.castShadow = true;
      awsGroup.add(tower);

      const cap = new THREE.Mesh(
        new RoundedBoxGeometry(0.16, 0.025, 0.26, 2, 0.008),
        new THREE.MeshBasicMaterial({ color: idx === 1 ? '#38bdf8' : '#f59e0b' })
      );
      cap.position.set(tx, -0.15 + hTower + 0.015, 0);
      awsGroup.add(cap);
    });
    addContactShadow(awsGroup, -0.58, 1.5);
    rootGroup.add(awsGroup);
    floatNodes.push({ group: awsGroup, basePos: awsPos, phase: 3.1, amp: 0.055 });

    // -----------------------------------------------------------------------
    // 6. CURVED OPTICAL FIBER PATHS + SUBTLE METALLIC FERRULES & SIGNALS
    // -----------------------------------------------------------------------
    const curves: Array<{ curve: THREE.CatmullRomCurve3; pulse: THREE.Mesh; offset: number }> = [];
    const routes: Array<{ pts: [number, number, number][]; color: string }> = [
      {
        pts: [
          [-1.32, 0.72, -0.42],
          [-0.75, 0.45, -0.22],
          [-0.35, 0.14, 0.0],
        ],
        color: '#22c55e',
      },
      {
        pts: [
          [-1.25, -0.64, 0.42],
          [-0.72, -0.35, 0.25],
          [-0.36, -0.06, 0.08],
        ],
        color: '#a78bfa',
      },
      {
        pts: [
          [1.32, 0.72, -0.2],
          [0.75, 0.44, -0.05],
          [0.35, 0.12, 0.02],
        ],
        color: '#38bdf8',
      },
      {
        pts: [
          [1.24, -0.64, 0.36],
          [0.72, -0.36, 0.2],
          [0.36, -0.06, 0.06],
        ],
        color: '#f59e0b',
      },
    ];

    routes.forEach((r, idx) => {
      const curve = new THREE.CatmullRomCurve3(r.pts.map((p) => new THREE.Vector3(...p)));
      const cable = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 32, 0.02, 10, false),
        new THREE.MeshStandardMaterial({
          color: r.color,
          emissive: r.color,
          emissiveIntensity: 0.35,
          metalness: 0.4,
          roughness: 0.22,
          transparent: true,
          opacity: 0.72,
        })
      );
      rootGroup.add(cable);

      const pulse = new THREE.Mesh(
        new THREE.SphereGeometry(0.044, 14, 14),
        new THREE.MeshStandardMaterial({
          color: '#ffffff',
          emissive: r.color,
          emissiveIntensity: 2.2,
        })
      );
      rootGroup.add(pulse);
      curves.push({ curve, pulse, offset: idx * 0.25 });
    });

    handlesRef.current = {
      ambient,
      key,
      fillLight,
      chassisMat,
      darkTrimMat,
      brushedSilverMat,
      glassShellMat,
    };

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

      // Subtle, restrained studio parallax from mouse cursor
      const targetRotY = -0.22 + pointerRef.current.nx * 0.14;
      const targetRotX = 0.04 + pointerRef.current.ny * 0.07;
      rootGroup.rotation.y += (targetRotY - rootGroup.rotation.y) * 0.045;
      rootGroup.rotation.x += (targetRotX - rootGroup.rotation.x) * 0.045;

      if (!reducedMotion) {
        centerHub.position.y = Math.sin(t * 0.85) * 0.035;
        floatNodes.forEach((n) => {
          n.group.position.y = n.basePos[1] + Math.sin(t * 1.05 + n.phase) * n.amp;
        });
        curves.forEach((c) => {
          const prog = (t * 0.26 + c.offset) % 1;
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
      envTarget.dispose();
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
