import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

export interface TopologyNode {
  id: string;
  label: string;
  role: 'core' | 'service' | 'risk';
  port?: number;
}

function TopologyScene({ nodes }: { nodes: TopologyNode[] }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((_state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.22;
    }
  });

  const layout = useMemo(() => {
    const corePos = new THREE.Vector3(0, 0, 0);
    const satellites = nodes.filter((n) => n.role !== 'core');
    return satellites.map((node, idx) => {
      const angle = (idx / Math.max(1, satellites.length)) * Math.PI * 2;
      const elevation = (idx % 2 === 0 ? 1 : -1) * 0.65;
      const radius = 2.25;
      const pos = new THREE.Vector3(
        Math.cos(angle) * radius,
        elevation,
        Math.sin(angle) * radius
      );
      return { node, pos, corePos };
    });
  }, [nodes]);

  const coreNode = nodes.find((n) => n.role === 'core') || {
    id: 'core',
    label: 'Target Host',
    role: 'core' as const,
  };

  return (
    <group ref={groupRef}>
      {/* Core Gateway Node */}
      <mesh position={[0, 0, 0]}>
        <octahedronGeometry args={[0.42, 1]} />
        <meshStandardMaterial color="#0ea5e9" emissive="#0284c7" emissiveIntensity={0.6} wireframe={false} />
      </mesh>
      <Html position={[0, 0.6, 0]} center style={{ pointerEvents: 'none' }}>
        <div className="rounded bg-cyan-950/90 px-2 py-0.5 text-[11px] font-mono text-cyan-200 border border-cyan-500/40 whitespace-nowrap">
          {coreNode.label}
        </div>
      </Html>

      {/* Satellite Service/Port Nodes */}
      {layout.map(({ node, pos, corePos }) => {
        const color = node.role === 'risk' ? '#f43f5e' : '#22d3ee';
        return (
          <group key={node.id}>
            <Line
              points={[
                [corePos.x, corePos.y, corePos.z],
                [pos.x, pos.y, pos.z],
              ]}
              color={color}
              lineWidth={1.5}
              transparent
              opacity={0.7}
            />
            <mesh position={pos}>
              <sphereGeometry args={[0.18, 16, 16]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.45} />
            </mesh>
            <Html position={[pos.x, pos.y + 0.3, pos.z]} center style={{ pointerEvents: 'none' }}>
              <div className="rounded bg-slate-950/90 px-1.5 py-0.5 text-[10px] font-mono text-slate-200 border border-slate-700 whitespace-nowrap">
                {node.label}
              </div>
            </Html>
          </group>
        );
      })}
    </group>
  );
}

export function NetworkTopology3D({ nodes }: { nodes: TopologyNode[] }) {
  return (
    <div className="relative h-[300px] w-full overflow-hidden rounded-xl border border-slate-800/80 bg-[#040711]">
      <div className="pointer-events-none absolute left-4 top-3 z-10 flex items-center gap-2">
        <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
        <span className="text-xs font-mono uppercase tracking-wider text-emerald-300">
          3D Network Topology • Rotating Infrastructure Graph
        </span>
      </div>
      <Canvas camera={{ position: [0, 1.8, 5.2], fov: 45 }}>
        <ambientLight intensity={0.8} />
        <pointLight position={[5, 5, 5]} intensity={1.2} color="#38bdf8" />
        <TopologyScene nodes={nodes} />
        <OrbitControls enablePan={false} minDistance={3.2} maxDistance={8} />
      </Canvas>
    </div>
  );
}
