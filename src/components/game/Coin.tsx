import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BallCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import type { Vec3 } from '../../types/game';
import { isPlayer } from '../../systems/CollisionManager';
import { useGameStore } from '../../store/gameStore';
import { effects } from '../../systems/runtime';

const COIN_GEO = new THREE.CylinderGeometry(0.32, 0.32, 0.08, 18);
const COIN_MAT = new THREE.MeshStandardMaterial({ color: '#ffd23a', metalness: 0.6, roughness: 0.25, emissive: '#ffb300', emissiveIntensity: 0.35 });
const STAR_MAT = new THREE.MeshStandardMaterial({ color: '#fff3b0', emissive: '#ffe066', emissiveIntensity: 0.6 });
const STAR_GEO = new THREE.CylinderGeometry(0.14, 0.14, 0.1, 5);

export function Coin({ id, pos }: { id: string; pos: Vec3 }) {
  const collected = useGameStore((s) => !!s.collectedCoins[id]);
  const mesh = useRef<THREE.Group>(null);

  useFrame((s) => {
    if (!mesh.current) return;
    const t = s.clock.elapsedTime;
    mesh.current.rotation.y = t * 3 + pos[2];
    mesh.current.position.y = Math.sin(t * 2.5 + pos[2]) * 0.12;
  });

  if (collected) return null;
  return (
    <RigidBody type="fixed" position={pos} colliders={false} userData={{ kind: 'sensor', id }}>
      <BallCollider
        args={[0.55]}
        sensor
        onIntersectionEnter={(e) => {
          if (!isPlayer(e.other)) return;
          useGameStore.getState().collectCoin(id);
          effects.emit('coinBurst', pos);
        }}
      />
      <group ref={mesh}>
        <mesh geometry={COIN_GEO} material={COIN_MAT} rotation={[Math.PI / 2, 0, 0]} castShadow />
        <mesh geometry={STAR_GEO} material={STAR_MAT} rotation={[Math.PI / 2, 0, 0]} />
      </group>
    </RigidBody>
  );
}
