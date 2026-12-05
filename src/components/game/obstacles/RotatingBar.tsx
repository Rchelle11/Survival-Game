import { useRef } from 'react';
import { CuboidCollider, CylinderCollider, RigidBody, useBeforePhysicsStep, type RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import type { RotatingBarElement } from '../../../types/game';
import { PlayerBridge, isPlayer } from '../../../systems/CollisionManager';
import { runtime } from '../../../systems/runtime';
import { OBSTACLE_DEFAULTS } from '../../../data/obstacles';
import { sharedMat } from '../Platform';

const SEG = new THREE.BoxGeometry(1, 1, 1);
const HUB = new THREE.CylinderGeometry(0.42, 0.5, 1, 16);
const q = new THREE.Quaternion();
const e = new THREE.Euler();

/** A bar that rotates continuously around a vertical pivot, knocking the player. */
export function RotatingBar({ el }: { el: RotatingBarElement }) {
  const bar = useRef<RapierRigidBody>(null);
  const T = OBSTACLE_DEFAULTS.rotatingBar.thickness;

  useBeforePhysicsStep(() => {
    if (!bar.current) return;
    e.set(0, el.phase + runtime.clock * el.speed, 0);
    q.setFromEuler(e);
    bar.current.setNextKinematicRotation(q);
  });

  const segments = Math.max(4, Math.round(el.length / 0.6));
  const segLen = el.length / segments;
  return (
    <group>
      {/* hub (solid) */}
      <RigidBody type="fixed" position={[el.pos[0], el.pos[1] + 0.5, el.pos[2]]} colliders={false} userData={{ kind: 'hazard', id: el.id }}>
        <CylinderCollider args={[0.5, 0.45]} />
        <mesh geometry={HUB} material={sharedMat('#ffffff', 0.4)} castShadow />
      </RigidBody>
      <RigidBody
        ref={bar}
        type="kinematicPosition"
        position={[el.pos[0], el.pos[1] + el.height, el.pos[2]]}
        colliders={false}
        userData={{ kind: 'hazard', id: el.id, knockback: OBSTACLE_DEFAULTS.rotatingBar.knockback }}
        onCollisionEnter={(p) => {
          if (!isPlayer(p.other)) return;
          // push tangentially (in the bar's direction of travel) and slightly outward
          const pp = runtime.playerPos;
          const rx = pp.x - el.pos[0];
          const rz = pp.z - el.pos[2];
          const len = Math.hypot(rx, rz) || 1;
          const sign = Math.sign(el.speed);
          const dir = new THREE.Vector3((-rz / len) * sign * -1, 0, (rx / len) * sign * -1);
          dir.multiplyScalar(0.8).add(new THREE.Vector3(rx / len, 0, rz / len).multiplyScalar(0.5)).normalize();
          PlayerBridge.api?.knock(dir, OBSTACLE_DEFAULTS.rotatingBar.knockback, 4);
        }}
      >
        <CuboidCollider args={[el.length / 2, T / 2, T / 2]} />
        {Array.from({ length: segments }, (_, i) => (
          <mesh
            key={i}
            geometry={SEG}
            material={sharedMat(i % 2 ? '#ffffff' : '#ff3d5a', 0.4)}
            position={[-el.length / 2 + segLen * (i + 0.5), 0, 0]}
            scale={[segLen, T, T]}
            castShadow
          />
        ))}
      </RigidBody>
    </group>
  );
}
