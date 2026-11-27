import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { WebGLErrorBoundary } from '../ui/WebGLErrorBoundary';
import { SeverityBadge } from '../ui/SeverityBadge';

export interface TopologyNode {
  id: string;
  label: string;
  role: 'core' | 'service' | 'risk';
  port?: number;
}

function TopologyScene({
  nodes,
  selectedId,
  onSelect,
  reducedMotion,
}: {
  nodes: TopologyNode[];
  selectedId: string | null;
  onSelect: (node: TopologyNode) => void;
  reducedMotion: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_state, delta) => {
    if (groupRef.current && !reducedMotion) {
      groupRef.current.rotation.y += delta * 0.18;
    }
  });

  const coreNode = nodes.find((n) => n.role === 'core') || {
    id: 'core',
    label: 'Perimeter Gateway',
    role: 'core' as const,
  };

  const satellites = useMemo(() => {
    const others = nodes.filter((n) => n.role !== 'core');
    const origin = new THREE.Vector3(0, 0, 0);
    return others.map((node, idx) => {
      const angle = (idx / Math.max(1, others.length)) * Math.PI * 2;
      const radius = node.role === 'risk' ? 2.55 : 1.95;
      const elevation = (idx % 2 === 0 ? 1 : -1) * 0.55;
      const pos = new THREE.Vector3(Math.cos(angle) * radius, elevation, Math.sin(angle) * radius);
      const color = node.role === 'risk' ? '#EF4444' : '#00D4FF';
      const geometry = new THREE.BufferGeometry().setFromPoints([origin, pos]);
      const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.65 });
      const lineObj = new THREE.Line(geometry, material);
      return { node, pos, color, lineObj };
    });
  }, [nodes]);

  return (
    <group ref={groupRef}>
      {/* Segmentation rings */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.93, 1.96, 64]} />
        <meshBasicMaterial color="#00D4FF" side={THREE.DoubleSide} transparent opacity={0.22} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.53, 2.56, 64]} />
        <meshBasicMaterial color="#EF4444" side={THREE.DoubleSide} transparent opacity={0.18} />
      </mesh>

      {/* Core node */}
      <mesh
        position={[0, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(coreNode);
        }}
      >
        <octahedronGeometry args={[0.42, 1]} />
        <meshStandardMaterial color="#00D4FF" emissive="#4263EB" emissiveIntensity={0.65} />
      </mesh>

      {/* Satellite nodes */}
      {satellites.map(({ node, pos, color, lineObj }) => {
        const isSelected = selectedId === node.id;
        return (
          <group key={node.id}>
            <primitive object={lineObj} />
            <mesh
              position={pos}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(node);
              }}
            >
              <sphereGeometry args={[isSelected ? 0.24 : 0.17, 18, 18]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

export function NetworkTopology3D({ nodes }: { nodes: TopologyNode[] }) {
  const [selected, setSelected] = useState<TopologyNode | null>(nodes[0] || null);
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const active = selected || nodes[0] || null;

  return (
    <WebGLErrorBoundary title="3D Network Topology">
      <div className="relative h-[320px] w-full overflow-hidden rounded-xl border border-[#00D4FF]/20 bg-[#070B14]">
        <div className="pointer-events-none absolute left-4 top-3 z-10 flex items-center gap-2">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#22C55E]" />
          <span className="font-mono text-xs uppercase tracking-wider text-[#22C55E]">
            3D Network Segmentation & Topology
          </span>
        </div>

        {/* Node quick-select pills */}
        <div className="absolute bottom-3 left-4 z-10 flex max-w-[65%] flex-wrap gap-1.5">
          {nodes.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => setSelected(n)}
              className={`rounded-md border px-2 py-1 font-mono text-[10px] transition ${
                active?.id === n.id
                  ? 'border-[#00D4FF] bg-[#00D4FF]/20 text-white'
                  : 'border-slate-800 bg-[#0D1424]/85 text-slate-400 hover:text-slate-200'
              }`}
            >
              {n.label}
            </button>
          ))}
        </div>

        {active && (
          <div className="absolute right-4 top-12 z-10 w-56 rounded-xl border border-[#00D4FF]/25 bg-[#0D1424]/90 p-3 backdrop-blur-md">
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

        <Canvas dpr={[1, 1.5]} camera={{ position: [0, 2.0, 5.2], fov: 45 }}>
          <ambientLight intensity={0.8} />
          <pointLight position={[5, 5, 5]} intensity={1.3} color="#00D4FF" />
          <TopologyScene
            nodes={nodes}
            selectedId={active?.id || null}
            onSelect={setSelected}
            reducedMotion={reducedMotion}
          />
          <OrbitControls enablePan={false} minDistance={3.0} maxDistance={8.5} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
