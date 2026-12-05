import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody, useBeforePhysicsStep } from '@react-three/rapier';
import * as THREE from 'three';
import type { PushElement } from '../../../types/game';
import { PlayerBridge, isPlayer } from '../../../systems/CollisionManager';
import { AudioManager } from '../../../systems/AudioManager';
import { cycle, playerNear } from './shared';
import { sharedMat } from '../Platform';

const NOZZLE = new THREE.CylinderGeometry(0.35, 0.5, 0.8, 12);
const STREAM = new THREE.CylinderGeometry(0.25, 0.45, 1, 10, 1, true);
const WARN_TIME = 0.6;

/** Water jets that push the player sideways while active. */
export function PushHazard({ el }: { el: PushElement }) {
  const inside = useRef(false);
  const streams = useRef<THREE.Group>(null);
  const lamps = useRef<THREE.MeshStandardMaterial>(new THREE.MeshStandardMaterial({ color: '#ffe066', emissive: '#ffcc00', emissiveIntensity: 0 }));
  const lastActive = useRef(false);
  const accel = useRef(new THREE.Vector3(...el.dir).multiplyScalar(el.force));

  const state = () => {
    const c = cycle(el.period, el.phase);
    const active = c < el.activeRatio;
    const warn = !active && c > 1 - WARN_TIME / el.period;
    return { active, warn, c };
  };

  useBeforePhysicsStep(() => {
    const s = state();
    if (s.active && !lastActive.current && playerNear(el.pos[0], el.pos[2], 12)) AudioManager.play('dash');
    lastActive.current = s.active;
    if (s.active && inside.current) PlayerBridge.api?.push(accel.current);
  });

  useFrame((st) => {
    const s = state();
    if (streams.current) {
      streams.current.visible = s.active;
      streams.current.children.forEach((c, i) => {
        c.scale.x = c.scale.z = 1 + Math.sin(st.clock.elapsedTime * 30 + i) * 0.15;
      });
    }
    lamps.current.emissiveIntensity = s.warn ? (Math.sin(st.clock.elapsedTime * 25) > 0 ? 1.2 : 0.1) : s.active ? 0.8 : 0;
  });

  const [w, h, d] = el.size;
  const dirX = el.dir[0];
  const side = -Math.sign(dirX) || -1; // nozzles sit on the side the water comes from
  const nozzleX = el.pos[0] + side * (w / 2 + 0.45);
  const count = Math.max(2, Math.round(d / 2.5));
  const zs = Array.from({ length: count }, (_, i) => el.pos[2] - d / 2 + (d / count) * (i + 0.5));
  return (
    <group>
      <RigidBody type="fixed" position={el.pos} colliders={false} userData={{ kind: 'sensor', id: el.id }}>
        <CuboidCollider
          args={[w / 2, h / 2, d / 2]}
          sensor
          onIntersectionEnter={(e) => {
            if (isPlayer(e.other)) inside.current = true;
          }}
          onIntersectionExit={(e) => {
            if (isPlayer(e.other)) inside.current = false;
          }}
        />
      </RigidBody>
      {zs.map((z) => (
        <group key={z} position={[nozzleX, 0.6, z]} rotation={[0, 0, (side * Math.PI) / 2]}>
          <mesh geometry={NOZZLE} material={sharedMat('#4a6c8a', 0.4)} castShadow />
          <mesh position={[0, 0.45, 0]} material={lamps.current}>
            <sphereGeometry args={[0.15, 8, 6]} />
          </mesh>
        </group>
      ))}
      <group ref={streams}>
        {zs.map((z) => (
          <mesh key={z} geometry={STREAM} position={[el.pos[0], 0.6, z]} rotation={[0, 0, Math.PI / 2]} scale={[1, w + 0.8, 1]}>
            <meshStandardMaterial color="#bff4ff" transparent opacity={0.55} emissive="#7fe0ff" emissiveIntensity={0.3} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
