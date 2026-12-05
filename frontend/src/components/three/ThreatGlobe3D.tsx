import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { GlobeArc, Severity } from '../../types';
import { WebGLErrorBoundary } from '../ui/WebGLErrorBoundary';
import { SeverityBadge } from '../ui/SeverityBadge';

const SEVERITY_COLORS: Record<Severity, number> = {
  critical: 0xef4444,
  high: 0xe08a4a,
  medium: 0xc96a3a,
  low: 0xf0a36b,
};

function latLngToVec3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

export function ThreatGlobe3D({
  arcs,
  heightClass = 'h-[400px]',
}: {
  arcs: GlobeArc[];
  heightClass?: string;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const rotationYRef = useRef(0);
  const autoRotateRef = useRef(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(arcs[0]?.id || null);
  const [webglFailed, setWebglFailed] = useState(false);

  const activeArc = arcs.find((a) => a.id === selectedId) ?? arcs[0] ?? null;

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 400;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x0a0a0c, 1);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(0, 1.2, 5.4);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.minDistance = 3.5;
    controls.maxDistance = 8.5;

    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const keyLight = new THREE.PointLight(0xe08a4a, 2.0, 25);
    keyLight.position.set(6, 6, 6);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(0xc96a3a, 1.1, 25);
    rimLight.position.set(-6, -4, -6);
    scene.add(rimLight);

    const disposables: Array<{ dispose: () => void }> = [];

    // Orbital telemetry particles
    const starArr = new Float32Array(180 * 3);
    for (let i = 0; i < 180; i++) {
      const r = 4.2 + (i % 5) * 0.45;
      const theta = i * 2.39996;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 180);
      starArr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starArr[i * 3 + 1] = r * Math.cos(phi);
      starArr[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starArr, 3));
    const starMat = new THREE.PointsMaterial({ size: 0.03, color: 0xe08a4a, transparent: true, opacity: 0.4 });
    scene.add(new THREE.Points(starGeo, starMat));
    disposables.push(starGeo, starMat);

    const globeGroup = new THREE.Group();
    globeGroup.rotation.y = rotationYRef.current;
    scene.add(globeGroup);

    const radius = 2.15;
    const earthGeo = new THREE.SphereGeometry(radius, 48, 48);
    const earthMat = new THREE.MeshStandardMaterial({
      color: 0x151517,
      roughness: 0.75,
      metalness: 0.25,
      emissive: 0x2a140a,
      emissiveIntensity: 0.55,
    });
    globeGroup.add(new THREE.Mesh(earthGeo, earthMat));
    disposables.push(earthGeo, earthMat);

    const wireGeo = new THREE.SphereGeometry(radius + 0.015, 28, 28);
    const wireMat = new THREE.MeshBasicMaterial({ color: 0xc96a3a, wireframe: true, transparent: true, opacity: 0.16 });
    globeGroup.add(new THREE.Mesh(wireGeo, wireMat));
    disposables.push(wireGeo, wireMat);

    const ringGeo = new THREE.TorusGeometry(radius + 0.42, 0.008, 8, 96);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xe08a4a, transparent: true, opacity: 0.3 });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.set(Math.PI / 2.4, 0.2, 0);
    globeGroup.add(ringMesh);
    disposables.push(ringGeo, ringMat);

    const clickableMeshes: THREE.Mesh[] = [];
    arcs.forEach((arc) => {
      if (
        !Number.isFinite(arc.srcLat) ||
        !Number.isFinite(arc.srcLng) ||
        !Number.isFinite(arc.dstLat) ||
        !Number.isFinite(arc.dstLng)
      ) {
        return;
      }
      const start = latLngToVec3(arc.srcLat, arc.srcLng, radius);
      const end = latLngToVec3(arc.dstLat, arc.dstLng, radius);
      const mid = start.clone().add(end).multiplyScalar(0.5);
      if (mid.lengthSq() < 1e-6) mid.set(0, 1, 0);
      mid.normalize().multiplyScalar(radius + Math.min(1.05, Math.max(0.25, start.distanceTo(end) * 0.35)));

      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const curvePoints = curve.getPoints(40).filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z));
      if (curvePoints.length < 2) return;
      const lineGeo = new THREE.BufferGeometry().setFromPoints(curvePoints);
      lineGeo.computeBoundingSphere();
      const colorHex = SEVERITY_COLORS[arc.severity] ?? 0xe08a4a;
      const lineMat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.82 });
      globeGroup.add(new THREE.Line(lineGeo, lineMat));
      disposables.push(lineGeo, lineMat);

      const srcGeo = new THREE.SphereGeometry(0.06, 14, 14);
      const srcMat = new THREE.MeshBasicMaterial({ color: colorHex });
      const srcMesh = new THREE.Mesh(srcGeo, srcMat);
      srcMesh.position.copy(start);
      srcMesh.userData = { arcId: arc.id };
      globeGroup.add(srcMesh);
      clickableMeshes.push(srcMesh);
      disposables.push(srcGeo, srcMat);

      const dstGeo = new THREE.SphereGeometry(0.05, 14, 14);
      const dstMat = new THREE.MeshBasicMaterial({ color: 0xf5f2ef });
      const dstMesh = new THREE.Mesh(dstGeo, dstMat);
      dstMesh.position.copy(end);
      dstMesh.userData = { arcId: arc.id };
      globeGroup.add(dstMesh);
      clickableMeshes.push(dstMesh);
      disposables.push(dstGeo, dstMat);
    });

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const handleClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0 && hits[0].object.userData?.arcId) {
        setSelectedId(hits[0].object.userData.arcId);
      }
    };
    renderer.domElement.addEventListener('click', handleClick);

    let isInteracting = false;
    let resumeTimer: number | undefined;
    const onControlStart = () => {
      isInteracting = true;
      if (resumeTimer) window.clearTimeout(resumeTimer);
    };
    const onControlEnd = () => {
      if (resumeTimer) window.clearTimeout(resumeTimer);
      resumeTimer = window.setTimeout(() => {
        isInteracting = false;
      }, 900);
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 400;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);

    const rotSpeed = reducedMotion ? 0.05 : 0.18;
    let animId = 0;
    let lastTime = performance.now();
    const animate = (now: number) => {
      const delta = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (autoRotateRef.current && !isInteracting) {
        globeGroup.rotation.y += delta * rotSpeed;
        rotationYRef.current = globeGroup.rotation.y;
      }
      controls.update();
      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };
    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      if (resumeTimer) window.clearTimeout(resumeTimer);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      renderer.domElement.removeEventListener('click', handleClick);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, [arcs]);

  if (webglFailed) {
    return (
      <div className={`flex items-center justify-center rounded-xl border border-white/[0.08] bg-[#111113] p-6 text-xs text-[#A6A19D] ${heightClass}`}>
        WebGL context unavailable — 2D telemetry remains active.
      </div>
    );
  }

  return (
    <WebGLErrorBoundary title="Global Threat Globe">
      <div className={`relative w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#0A0A0C] ${heightClass}`}>
        <div className="pointer-events-none absolute left-4 top-3 z-10 flex flex-wrap items-center gap-2">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#E08A4A]" />
          <span className="font-mono text-xs uppercase tracking-wider text-[#F0A36B]">
            Global Threat Intelligence Globe
          </span>
          <span className="rounded border border-[#C96A3A]/40 bg-[#C96A3A]/15 px-1.5 py-0.5 font-mono text-[9px] uppercase text-[#F0A36B]">
            Simulated Demo Telemetry
          </span>
        </div>

        <button
          type="button"
          onClick={() => setAutoRotate((v) => !v)}
          className="absolute right-4 top-3 z-10 rounded-md border border-white/[0.12] bg-[#151517]/90 px-2.5 py-1 font-mono text-[10px] uppercase text-[#F0A36B] transition hover:border-[#C96A3A]/50 hover:bg-[#1B1B1E]"
        >
          {autoRotate ? 'Auto-Rotate: ON' : 'Auto-Rotate: PAUSED'}
        </button>

        <div className="absolute bottom-3 left-4 z-10 flex max-w-[60%] flex-wrap gap-1.5">
          {arcs.map((arc) => (
            <button
              key={arc.id}
              type="button"
              onClick={() => setSelectedId(arc.id)}
              className={`rounded-md border px-2 py-1 font-mono text-[10px] transition ${
                activeArc?.id === arc.id
                  ? 'border-[#C96A3A] bg-[#C96A3A]/20 text-[#F5F2EF]'
                  : 'border-white/[0.08] bg-[#111113]/90 text-[#A6A19D] hover:text-[#F5F2EF]'
              }`}
            >
              {arc.source}
            </button>
          ))}
        </div>

        {activeArc && (
          <div className="absolute right-4 top-12 z-10 w-60 rounded-xl border border-white/[0.08] bg-[#151517]/95 p-3 backdrop-blur-md">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase text-[#77716D]">Selected Vector</span>
              <SeverityBadge value={activeArc.severity} />
            </div>
            <div className="mt-1.5 font-display text-sm font-semibold text-[#F5F2EF]">
              {activeArc.category}
            </div>
            <div className="mt-1 font-mono text-[11px] text-[#A6A19D]">
              {activeArc.source} → {activeArc.target}
            </div>
            <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-[#77716D]">
              <span>
                SRC {activeArc.srcLat.toFixed(1)}, {activeArc.srcLng.toFixed(1)}
              </span>
              <span>Drag to rotate • Scroll zoom</span>
            </div>
          </div>
        )}

        <div ref={mountRef} className="h-full w-full" />
      </div>
    </WebGLErrorBoundary>
  );
}
