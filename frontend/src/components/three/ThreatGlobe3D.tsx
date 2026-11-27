import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { GlobeArc, Severity } from '../../types';
import { WebGLErrorBoundary } from '../ui/WebGLErrorBoundary';
import { SeverityBadge } from '../ui/SeverityBadge';

const SEVERITY_COLORS: Record<Severity, string> = {
  critical: '#EF4444',
  high: '#F59E0B',
  medium: '#8B5CF6',
  low: '#00D4FF',
};

function latLngToVec3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

function GlobeScene({
  arcs,
  selectedId,
  onSelectArc,
  reducedMotion,
}: {
  arcs: GlobeArc[];
  selectedId: string | null;
  onSelectArc: (arc: GlobeArc) => void;
  reducedMotion: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const radius = 2.15;

  useFrame((_state, delta) => {
    if (groupRef.current && !reducedMotion) {
      groupRef.current.rotation.y += delta * 0.1;
    }
  });

  const arcObjects = useMemo(() => {
    return arcs.map((arc) => {
      const start = latLngToVec3(arc.srcLat, arc.srcLng, radius);
      const end = latLngToVec3(arc.dstLat, arc.dstLng, radius);
      const mid = start.clone().add(end).multiplyScalar(0.5);
      const dist = start.distanceTo(end);
      if (mid.lengthSq() < 1e-6) {
        mid.set(0, 1, 0);
      }
      mid.normalize().multiplyScalar(radius + Math.min(1.05, Math.max(0.25, dist * 0.35)));
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(40));
      const color = SEVERITY_COLORS[arc.severity] || '#00D4FF';
      const material = new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity: 0.78,
      });
      const lineObj = new THREE.Line(geometry, material);
      return { arc, start, end, lineObj, geometry, material, color };
    });
  }, [arcs]);

  useEffect(() => {
    useEffect(() => {
    return () => {
      starGeometry.dispose();
    };
  }, [starGeometry]);

  return () => {
      arcObjects.forEach(({ geometry, material }) => {
        geometry.dispose();
        material.dispose();
      });
    };
  }, [arcObjects]);

  useEffect(() => {
    arcObjects.forEach(({ arc, material }) => {
      material.opacity = selectedId === arc.id ? 1.0 : 0.68;
    });
  }, [arcObjects, selectedId]);

  const starGeometry = useMemo(() => {
    const arr = new Float32Array(180 * 3);
    for (let i = 0; i < 180; i++) {
      const r = 4.2 + (i % 5) * 0.45;
      const theta = i * 2.39996;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 180);
      arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.cos(phi);
      arr[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    return geom;
  }, []);

  useEffect(() => {
    return () => {
      starGeometry.dispose();
    };
  }, [starGeometry]);

  return (
    <group>
      {/* Subtle orbital telemetry particles */}
      <points geometry={starGeometry}>
        <pointsMaterial size={0.03} color="#00D4FF" transparent opacity={0.45} />
      </points>

      <group ref={groupRef}>
        {/* Core Digital Earth */}
        <mesh>
          <sphereGeometry args={[radius, 48, 48]} />
          <meshStandardMaterial
            color="#0A1628"
            roughness={0.7}
            metalness={0.3}
            emissive="#0B2447"
            emissiveIntensity={0.45}
          />
        </mesh>

        {/* Latitude/Longitude Cyber Grid */}
        <mesh>
          <sphereGeometry args={[radius + 0.014, 30, 30]} />
          <meshBasicMaterial color="#00D4FF" wireframe transparent opacity={0.14} />
        </mesh>

        {/* Orbital Ring */}
        <mesh rotation={[Math.PI / 2.4, 0.2, 0]}>
          <torusGeometry args={[radius + 0.42, 0.008, 8, 96]} />
          <meshBasicMaterial color="#4263EB" transparent opacity={0.35} />
        </mesh>

        {/* Atmospheric Rim */}
        <mesh>
          <sphereGeometry args={[radius + 0.14, 32, 32]} />
          <meshBasicMaterial color="#00D4FF" transparent opacity={0.05} side={THREE.BackSide} />
        </mesh>

        {/* Interactive Threat Arcs & Clickable Nodes */}
        {arcObjects.map(({ arc, start, end, lineObj, color }) => {
          const isSelected = selectedId === arc.id;
          useEffect(() => {
    return () => {
      starGeometry.dispose();
    };
  }, [starGeometry]);

  return (
            <group key={arc.id}>
              <primitive object={lineObj} />
              <mesh
                position={start}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectArc(arc);
                }}
              >
                <sphereGeometry args={[isSelected ? 0.085 : 0.055, 16, 16]} />
                <meshBasicMaterial color={color} />
              </mesh>
              <mesh
                position={end}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectArc(arc);
                }}
              >
                <sphereGeometry args={[isSelected ? 0.075 : 0.05, 16, 16]} />
                <meshBasicMaterial color="#E0F2FE" />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

export function ThreatGlobe3D({
  arcs,
  heightClass = 'h-[400px]',
}: {
  arcs: GlobeArc[];
  heightClass?: string;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(arcs[0]?.id || null);
  const reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const activeArc = arcs.find((a) => a.id === selectedId) ?? arcs[0] ?? null;

  return (
    <WebGLErrorBoundary title="Global Threat Globe">
      <div
        className={`relative w-full overflow-hidden rounded-xl border border-[#00D4FF]/20 bg-[#070B14] ${heightClass}`}
      >
        {/* Top-left HUD header */}
        <div className="pointer-events-none absolute left-4 top-3 z-10 flex flex-wrap items-center gap-2">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#00D4FF]" />
          <span className="font-mono text-xs uppercase tracking-wider text-[#00D4FF]">
            Global Threat Intelligence Globe
          </span>
          <span className="rounded border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-1.5 py-0.5 font-mono text-[9px] uppercase text-[#F59E0B]">
            Simulated Demo Telemetry
          </span>
        </div>

        {/* Clickable node selector pills */}
        <div className="absolute bottom-3 left-4 z-10 flex max-w-[60%] flex-wrap gap-1.5">
          {arcs.map((arc) => (
            <button
              key={arc.id}
              type="button"
              onClick={() => setSelectedId(arc.id)}
              className={`rounded-md border px-2 py-1 font-mono text-[10px] transition ${
                activeArc?.id === arc.id
                  ? 'border-[#00D4FF] bg-[#00D4FF]/20 text-white'
                  : 'border-slate-800 bg-[#0D1424]/85 text-slate-400 hover:text-slate-200'
              }`}
            >
              {arc.source}
            </button>
          ))}
        </div>

        {/* Floating selected threat HUD */}
        {activeArc && (
          <div className="absolute right-4 top-12 z-10 w-60 rounded-xl border border-[#00D4FF]/25 bg-[#0D1424]/90 p-3 backdrop-blur-md">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase text-slate-400">Selected Vector</span>
              <SeverityBadge value={activeArc.severity} />
            </div>
            <div className="mt-1.5 font-display text-sm font-semibold text-white">
              {activeArc.category}
            </div>
            <div className="mt-1 font-mono text-[11px] text-slate-300">
              {activeArc.source} → {activeArc.target}
            </div>
            <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-slate-500">
              <span>
                SRC {activeArc.srcLat.toFixed(1)}, {activeArc.srcLng.toFixed(1)}
              </span>
              <span>Drag to rotate • Scroll zoom</span>
            </div>
          </div>
        )}

        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [0, 1.2, 5.4], fov: 44 }}
          onCreated={({ gl }) => {
            gl.setClearColor('#070B14', 1);
          }}
        >
          <ambientLight intensity={0.75} />
          <pointLight position={[6, 6, 6]} intensity={1.5} color="#00D4FF" />
          <pointLight position={[-6, -4, -6]} intensity={0.7} color="#8B5CF6" />
          <GlobeScene
            arcs={arcs}
            selectedId={activeArc?.id || null}
            onSelectArc={(arc) => setSelectedId(arc.id)}
            reducedMotion={reducedMotion}
          />
          <OrbitControls enablePan={false} minDistance={3.5} maxDistance={8.5} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
