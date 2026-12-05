import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import type { Vec3 } from '../../types/game';
import { isPlayer } from '../../systems/CollisionManager';
import { useGameStore } from '../../store/gameStore';
import { effects } from '../../systems/runtime';
import { getCheckerTexture } from './textures';
import { sharedMat } from './Platform';

const POST = new THREE.CylinderGeometry(0.25, 0.3, 1, 12);
const BALL = new THREE.SphereGeometry(0.4, 16, 12);

/** Finish arch with a sensor trigger. The store guards against double completion. */
export function FinishLine({ pos, size }: { pos: Vec3; size: Vec3 }) {
  const fired = useRef(false);
  const banner = useRef<THREE.Mesh>(null);
  const [w, h, d] = size;

  useFrame((s) => {
    if (banner.current) banner.current.position.y = 4.1 + Math.sin(s.clock.elapsedTime * 2) * 0.05;
  });

  const archH = 4.4;
  const halfW = w / 2 + 0.3;
  return (
    <group>
      <RigidBody type="fixed" position={pos} colliders={false} userData={{ kind: 'sensor', id: 'finish' }}>
        <CuboidCollider
          args={[w / 2, h / 2, d / 2]}
          sensor
          onIntersectionEnter={(e) => {
            if (!isPlayer(e.other) || fired.current) return;
            const st = useGameStore.getState();
            if (st.status !== 'playing') return;
            fired.current = true;
            st.completeLevel();
            effects.emit('confetti', [pos[0], pos[1] + 2, pos[2]]);
          }}
        />
      </RigidBody>
      <group position={[pos[0], 0, pos[2] + d / 2]}>
        {[-1, 1].map((sx) => (
          <group key={sx} position={[sx * halfW, 0, 0]}>
            <mesh geometry={POST} material={sharedMat('#ffffff', 0.4)} position={[0, archH / 2, 0]} scale={[1, archH, 1]} castShadow />
            <mesh geometry={BALL} material={sharedMat('#ff4d6d', 0.3)} position={[0, archH + 0.2, 0]} castShadow />
          </group>
        ))}
        <mesh ref={banner} position={[0, 4.1, 0]} castShadow>
          <boxGeometry args={[halfW * 2, 0.9, 0.15]} />
          <meshStandardMaterial map={getCheckerTexture()} />
        </mesh>
      </group>
    </group>
  );
}
