import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import type { GlobeArc, Severity } from '../../types';

const SEVERITY_COLORS: Record<Severity, string> = {
  critical: '#f43f5e',
  high: '#f97316',
  medium: '#eab308',
  low: '#22d3ee',
};

function latLngToVec3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

function GlobeScene({ arcs }: { arcs: GlobeArc[] }) {
  const groupRef = useRef<THREE.Group>(null);
  const radius = 2.15;

  useFrame((_state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.12;
    }
  });

  const arcCurves = useMemo(() => {
    return arcs.map((arc) => {
      const start = latLngToVec3(arc.srcLat, arc.srcLng, radius);
      const end = latLngToVec3(arc.dstLat, arc.dstLng, radius);
      const mid = start.clone().add(end).multiplyScalar(0.5);
      const dist = start.distanceTo(end);
      mid.normalize().multiplyScalar(radius + Math.min(1.1, dist * 0.35));
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const points = curve.getPoints(36).map((p) => [p.x, p.y, p.z] as [number, number, number]);
      return {
        arc,
        start,
        end,
        points,
        color: SEVERITY_COLORS[arc.severity] || '#38bdf8',
      };
    });
  }, [arcs]);

  return (
    <group ref={groupRef}>
      {/* Core dark planet sphere */}
      <mesh>
        <sphereGeometry args={[radius, 48, 48]} />
        <meshStandardMaterial
          color="#091529"
          roughness={0.75}
          metalness={0.25}
          emissive="#082f49"
          emissiveIntensity={0.35}
        />
      </mesh>

      {/* Wireframe cyber grid */}
      <mesh>
        <sphereGeometry args={[radius + 0.015, 28, 28]} />
        <meshBasicMaterial color="#0ea5e9" wireframe transparent opacity={0.18} />
      </mesh>

      {/* Atmospheric outer halo */}
      <mesh>
        <sphereGeometry args={[radius + 0.14, 36, 36]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.06} side={THREE.BackSide} />
      </mesh>

      {/* Threat arcs & endpoints */}
      {arcCurves.map(({ arc, start, end, points, color }) => (
        <group key={arc.id}>
          <Line points={points} color={color} lineWidth={1.8} transparent opacity={0.85} />
          <mesh position={start}>
            <sphereGeometry args={[0.045, 12, 12]} />
            <meshBasicMaterial color={color} />
          </mesh>
          <mesh position={end}>
            <sphereGeometry args={[0.055, 12, 12]} />
            <meshBasicMaterial color="#e0f2fe" />
          </mesh>
          <Html position={start} distanceFactor={8} style={{ pointerEvents: 'none' }}>
            <div className="whitespace-nowrap rounded bg-slate-950/85 px-1.5 py-0.5 text-[10px] font-mono text-slate-200 border border-slate-700/70">
              {arc.source}
            </div>
          </Html>
        </group>
      ))}
    </group>
  );
}

export function ThreatGlobe3D({ arcs }: { arcs: GlobeArc[] }) {
  return (
    <div className="relative h-[340px] w-full overflow-hidden rounded-xl border border-slate-800/80 bg-[#040711]">
      <div className="pointer-events-none absolute left-4 top-3 z-10 flex items-center gap-2">
        <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-400" />
        <span className="text-xs font-mono uppercase tracking-wider text-cyan-300">
          Global Threat Globe • Live Telemetry
        </span>
      </div>
      <div className="pointer-events-none absolute bottom-3 left-4 z-10 flex flex-wrap gap-3 text-[11px] font-mono text-slate-400">
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-500" />Critical</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-orange-500" />High</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-yellow-500" />Medium</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-cyan-400" />Low</span>
      </div>
      <Canvas camera={{ position: [0, 1.4, 5.5], fov: 45 }}>
        <ambientLight intensity={0.7} />
        <pointLight position={[6, 6, 6]} intensity={1.4} color="#38bdf8" />
        <pointLight position={[-6, -4, -6]} intensity={0.6} color="#818cf8" />
        <GlobeScene arcs={arcs} />
        <OrbitControls enablePan={false} minDistance={3.6} maxDistance={8.5} />
      </Canvas>
    </div>
  );
}
