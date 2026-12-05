import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import type { Vec3 } from '../../types/game';
import { isPlayer } from '../../systems/CollisionManager';
import { useGameStore } from '../../store/gameStore';
import { effects } from '../../systems/runtime';
import { sharedMat } from './Platform';

const POLE = new THREE.CylinderGeometry(0.08, 0.08, 1, 8);

/** Checkpoint flag: activates when the player walks through and becomes the respawn point. */
export function Checkpoint({ pos, index }: { pos: Vec3; index: number }) {
  const active = useGameStore((s) => s.checkpoint.index >= index);
  const flag = useRef<THREE.Mesh>(null);

  useFrame((s) => {
    if (flag.current) flag.current.rotation.y = Math.sin(s.clock.elapsedTime * 3 + index) * 0.25;
  });

  return (
    <group>
      <RigidBody type="fixed" position={[pos[0], pos[1] + 1.5, pos[2]]} colliders={false} userData={{ kind: 'sensor', id: `checkpoint-${index}` }}>
        <CuboidCollider
          args={[3, 1.5, 1.5]}
          sensor
          onIntersectionEnter={(e) => {
            if (!isPlayer(e.other)) return;
            const st = useGameStore.getState();
            if (st.status !== 'playing' || st.checkpoint.index >= index) return;
            st.reachCheckpoint(index, [pos[0], 1.2, pos[2]]);
            effects.emit('checkpoint', [pos[0], 1, pos[2]]);
          }}
        />
      </RigidBody>
      <group position={[pos[0] + 2.4, 0, pos[2]]}>
        <mesh geometry={POLE} material={sharedMat('#ffffff', 0.4)} position={[0, 1.6, 0]} scale={[1, 3.2, 1]} castShadow />
        <mesh ref={flag} position={[-0.5, 2.8, 0]} castShadow>
          <boxGeometry args={[1, 0.6, 0.05]} />
          <meshStandardMaterial color={active ? '#36d66b' : '#ff9f1a'} emissive={active ? '#36d66b' : '#000000'} emissiveIntensity={0.4} />
        </mesh>
      </group>
    </group>
  );
}
