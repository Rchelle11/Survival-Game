import { useRef } from 'react';
import { BallCollider, RigidBody, useBeforePhysicsStep, type RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import type { SwingingElement } from '../../../types/game';
import { PlayerBridge, isPlayer } from '../../../systems/CollisionManager';
import { runtime } from '../../../systems/runtime';
import { OBSTACLE_DEFAULTS } from '../../../data/obstacles';
import { sharedMat } from '../Platform';

const ROPE = new THREE.CylinderGeometry(0.05, 0.05, 1, 6);
const BALL = new THREE.SphereGeometry(1, 20, 14);
const BAND = new THREE.TorusGeometry(1, 0.22, 8, 24);
const BEAM = new THREE.BoxGeometry(1, 1, 1);
const q = new THREE.Quaternion();
const e = new THREE.Euler();

/** A pendulum buoy that swings across the path. */
export function SwingingObstacle({ el }: { el: SwingingElement }) {
  const body = useRef<RapierRigidBody>(null);
  const R = OBSTACLE_DEFAULTS.swinging.ballRadius;
  const angle = () => el.amplitude * Math.sin((runtime.clock / el.period + el.phase) * Math.PI * 2);

  useBeforePhysicsStep(() => {
    if (!body.current) return;
    const a = angle();
    if (el.axis === 'x') e.set(0, 0, a);
    else e.set(a, 0, 0);
    q.setFromEuler(e);
    body.current.setNextKinematicRotation(q);
  });

  const frameHalf = Math.sin(el.amplitude) * el.length + R + 0.6;
  const postH = el.pos[1] + 3;
  return (
    <group>
      {/* support frame (visual only) */}
      <group position={[el.pos[0], 0, el.pos[2]]} rotation={[0, el.axis === 'x' ? 0 : Math.PI / 2, 0]}>
        {[-1, 1].map((s) => (
          <mesh key={s} geometry={BEAM} material={sharedMat('#8a5a2b', 0.8)} position={[s * frameHalf, el.pos[1] / 2 - 1.5, 0]} scale={[0.3, postH, 0.3]} castShadow />
        ))}
        <mesh geometry={BEAM} material={sharedMat('#8a5a2b', 0.8)} position={[0, el.pos[1], 0]} scale={[frameHalf * 2 + 0.3, 0.3, 0.3]} castShadow />
      </group>
      <RigidBody
        ref={body}
        type="kinematicPosition"
        position={el.pos}
        colliders={false}
        userData={{ kind: 'hazard', id: el.id }}
        onCollisionEnter={(p) => {
          if (!isPlayer(p.other)) return;
          // knock in the swing direction (derivative of the angle)
          const phase = (runtime.clock / el.period + el.phase) * Math.PI * 2;
          const swingSign = Math.sign(Math.cos(phase)) || 1;
          const pp = runtime.playerPos;
          const dir =
            el.axis === 'x'
              ? new THREE.Vector3(-swingSign, 0, Math.sign(pp.z - el.pos[2]) * 0.25)
              : new THREE.Vector3(Math.sign(pp.x - el.pos[0]) * 0.25, 0, swingSign);
          PlayerBridge.api?.knock(dir.normalize(), OBSTACLE_DEFAULTS.swinging.knockback, 5);
        }}
      >
        <mesh geometry={ROPE} material={sharedMat('#d8c49a', 0.9)} position={[0, -el.length / 2, 0]} scale={[1, el.length, 1]} />
        <group position={[0, -el.length, 0]}>
          <BallCollider args={[R]} />
          <mesh geometry={BALL} material={sharedMat('#ff4b4b', 0.45)} scale={R} castShadow />
          <mesh geometry={BAND} material={sharedMat('#ffffff', 0.45)} scale={[R * 0.82, R * 0.82, R]} />
        </group>
      </RigidBody>
    </group>
  );
}
