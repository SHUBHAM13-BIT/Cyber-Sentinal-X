import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { WebGLErrorBoundary } from '../ui/WebGLErrorBoundary';
import { SeverityBadge } from '../ui/SeverityBadge';

export interface TopologyNode {
  id: string;
  label: string;
  role: 'core' | 'service' | 'risk';
  port?: number;
}

export function NetworkTopology3D({ nodes }: { nodes: TopologyNode[] }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(nodes[0]?.id || null);
  const [webglFailed, setWebglFailed] = useState(false);

  const active = nodes.find((n) => n.id === selectedId) ?? nodes[0] ?? null;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 320;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x0a0a0c, 1);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 2.0, 5.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.minDistance = 3.0;
    controls.maxDistance = 8.5;

    scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const light = new THREE.PointLight(0xe08a4a, 1.6, 25);
    light.position.set(5, 5, 5);
    scene.add(light);

    const disposables: Array<{ dispose: () => void }> = [];
    const group = new THREE.Group();
    scene.add(group);

    // Segmentation rings
    [
      { r1: 1.93, r2: 1.96, color: 0xc96a3a, op: 0.25 },
      { r1: 2.53, r2: 2.56, color: 0xef4444, op: 0.2 },
    ].forEach((ring) => {
      const rGeo = new THREE.RingGeometry(ring.r1, ring.r2, 64);
      const rMat = new THREE.MeshBasicMaterial({ color: ring.color, side: THREE.DoubleSide, transparent: true, opacity: ring.op });
      const rMesh = new THREE.Mesh(rGeo, rMat);
      rMesh.rotation.x = Math.PI / 2;
      group.add(rMesh);
      disposables.push(rGeo, rMat);
    });

    const clickableMeshes: THREE.Mesh[] = [];
    const coreNode = nodes.find((n) => n.role === 'core');
    if (coreNode) {
      const cGeo = new THREE.OctahedronGeometry(0.42, 1);
      const cMat = new THREE.MeshStandardMaterial({ color: 0xe08a4a, emissive: 0xc96a3a, emissiveIntensity: 0.65 });
      const cMesh = new THREE.Mesh(cGeo, cMat);
      cMesh.userData = { nodeId: coreNode.id };
      group.add(cMesh);
      clickableMeshes.push(cMesh);
      disposables.push(cGeo, cMat);
    }

    const satellites = nodes.filter((n) => n.role !== 'core');
    const origin = new THREE.Vector3(0, 0, 0);
    satellites.forEach((node, idx) => {
      const angle = (idx / Math.max(1, satellites.length)) * Math.PI * 2;
      const radius = node.role === 'risk' ? 2.55 : 1.95;
      const elevation = (idx % 2 === 0 ? 1 : -1) * 0.55;
      const pos = new THREE.Vector3(Math.cos(angle) * radius, elevation, Math.sin(angle) * radius);
      const color = node.role === 'risk' ? 0xef4444 : 0xf0a36b;

      const lGeo = new THREE.BufferGeometry().setFromPoints([origin, pos]);
      const lMat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.65 });
      group.add(new THREE.Line(lGeo, lMat));
      disposables.push(lGeo, lMat);

      const sGeo = new THREE.SphereGeometry(0.18, 18, 18);
      const sMat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.5 });
      const sMesh = new THREE.Mesh(sGeo, sMat);
      sMesh.position.copy(pos);
      sMesh.userData = { nodeId: node.id };
      group.add(sMesh);
      clickableMeshes.push(sMesh);
      disposables.push(sGeo, sMat);
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const handleClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0 && hits[0].object.userData?.nodeId) {
        setSelectedId(hits[0].object.userData.nodeId);
      }
    };
    renderer.domElement.addEventListener('click', handleClick);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 320;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let animId = 0;
    let lastTime = performance.now();
    const animate = (now: number) => {
      const delta = (now - lastTime) / 1000;
      lastTime = now;
      if (!reducedMotion) {
        group.rotation.y += delta * 0.18;
      }
      controls.update();
      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };
    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('click', handleClick);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, [nodes]);

  if (webglFailed) {
    return (
      <div className="flex h-[320px] items-center justify-center rounded-xl border border-white/[0.08] bg-[#111113] p-6 text-xs text-[#A6A19D]">
        WebGL context unavailable — network topology table remains active.
      </div>
    );
  }

  return (
    <WebGLErrorBoundary title="3D Network Topology">
      <div className="relative h-[320px] w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#0A0A0C]">
        <div className="pointer-events-none absolute left-4 top-3 z-10 flex items-center gap-2">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#22C55E]" />
          <span className="font-mono text-xs uppercase tracking-wider text-[#22C55E]">
            3D Network Segmentation & Topology
          </span>
        </div>

        <div className="absolute bottom-3 left-4 z-10 flex max-w-[65%] flex-wrap gap-1.5">
          {nodes.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => setSelectedId(n.id)}
              className={`rounded-md border px-2 py-1 font-mono text-[10px] transition ${
                active?.id === n.id
                  ? 'border-[#C96A3A] bg-[#C96A3A]/20 text-[#F5F2EF]'
                  : 'border-white/[0.08] bg-[#111113]/90 text-[#A6A19D] hover:text-[#F5F2EF]'
              }`}
            >
              {n.label}
            </button>
          ))}
        </div>

        {active && (
          <div className="absolute right-4 top-12 z-10 w-56 rounded-xl border border-white/[0.08] bg-[#151517]/95 p-3 backdrop-blur-md">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase text-slate-400">Node Inspector</span>
              <SeverityBadge
                value={active.role === 'risk' ? 'high' : active.role === 'core' ? 'medium' : 'low'}
              />
            </div>
            <div className="mt-1.5 font-display text-sm font-semibold text-white">
              {active.label}
            </div>
            <div className="mt-1 font-mono text-[11px] text-slate-400">
              Segment: {active.role.toUpperCase()}
              {active.port ? ` • Port ${active.port}` : ''}
            </div>
          </div>
        )}

        <div ref={mountRef} className="h-full w-full" />
      </div>
    </WebGLErrorBoundary>
  );
}
