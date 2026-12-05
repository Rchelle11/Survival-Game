import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody, useBeforePhysicsStep, type RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import type { FallingElement } from '../../../types/game';
import { PlayerBridge, isPlayer } from '../../../systems/CollisionManager';
import { runtime, addShake, effects } from '../../../systems/runtime';
import { AudioManager } from '../../../systems/AudioManager';
import { OBSTACLE_DEFAULTS } from '../../../data/obstacles';
import { sharedMat } from '../Platform';
import { playerNear } from './shared';

const CRATE = new THREE.BoxGeometry(1, 1, 1);
const RING = new THREE.RingGeometry(0.75, 1, 32);
const DISC = new THREE.CircleGeometry(1, 32);
const G = 30;
const HIDDEN_Y = -60;

/**
 * Drops a crate from above on a fixed interval. A red warning ring grows on
 * the ground for `warn` seconds before impact so the player can react.
 */
export function FallingObject({ el }: { el: FallingElement }) {
  const body = useRef<RapierRigidBody>(null);
  const ring = useRef<THREE.Group>(null);
  const fill = useRef<THREE.Mesh>(null);
  const last = useRef({ stage: -1 });
  const H = OBSTACLE_DEFAULTS.falling.dropHeight;
  const size = el.size;
  const fallTime = Math.sqrt((2 * H) / G);
  const rest = 0.7;

  /** Returns crate centre height (or null when hidden) and warning progress. */
  const sample = () => {
    const t = ((runtime.clock / el.interval + el.phase) % 1) * el.interval;
    const warnStart = 0;
    const impact = el.warn;
    if (t < impact - fallTime) return { y: null as number | null, warn: (t - warnStart) / impact, stage: 0 };
    if (t < impact) {
      const ft = t - (impact - fallTime);
      return { y: size / 2 + H - 0.5 * G * ft * ft, warn: t / impact, stage: 1 };
    }
    if (t < impact + rest) return { y: size / 2, warn: 1, stage: 2 };
    if (t < impact + rest + 0.4) return { y: size / 2 - ((t - impact - rest) / 0.4) * (size + 0.2), warn: 0, stage: 3 };
    return { y: null, warn: 0, stage: 4 };
  };

  useBeforePhysicsStep(() => {
    const b = body.current;
    if (!b) return;
    const s = sample();
    b.setNextKinematicTranslation({ x: el.pos[0], y: s.y === null ? HIDDEN_Y : el.pos[1] + s.y, z: el.pos[2] });
    if (s.stage !== last.current.stage) {
      if (s.stage === 0 && playerNear(el.pos[0], el.pos[2], 12)) AudioManager.play('warning');
      if (s.stage === 2) {
        effects.emit('dust', [el.pos[0], el.pos[1] + 0.1, el.pos[2]]);
        if (playerNear(el.pos[0], el.pos[2], 6)) {
          addShake(0.25);
          AudioManager.play('land');
        }
      }
      last.current.stage = s.stage;
    }
  });

  useFrame(() => {
    const s = sample();
    if (ring.current) {
      ring.current.visible = s.stage <= 1;
      const k = Math.min(1, Math.max(0, s.warn));
      ring.current.scale.setScalar(size * 0.9);
      if (fill.current) fill.current.scale.setScalar(Math.max(0.01, k));
    }
  });

  return (
    <group>
      <group ref={ring} position={[el.pos[0], el.pos[1] + 0.03, el.pos[2]]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh geometry={RING}>
          <meshBasicMaterial color="#ff2d2d" transparent opacity={0.85} depthWrite={false} />
        </mesh>
        <mesh ref={fill} geometry={DISC}>
          <meshBasicMaterial color="#ff2d2d" transparent opacity={0.35} depthWrite={false} />
        </mesh>
      </group>
      <RigidBody
        ref={body}
        type="kinematicPosition"
        position={[el.pos[0], HIDDEN_Y, el.pos[2]]}
        colliders={false}
        userData={{ kind: 'hazard', id: el.id }}
        onCollisionEnter={(p) => {
          if (!isPlayer(p.other)) return;
          const pp = runtime.playerPos;
          const dir = new THREE.Vector3(pp.x - el.pos[0], 0, pp.z - el.pos[2]);
          if (dir.lengthSq() < 0.01) dir.set(0, 0, 1);
          PlayerBridge.api?.knock(dir.normalize(), OBSTACLE_DEFAULTS.falling.knockback, 4);
        }}
      >
        <CuboidCollider args={[size / 2, size / 2, size / 2]} />
        <mesh geometry={CRATE} material={sharedMat('#b5773a', 0.85)} scale={size} castShadow />
        {[-1, 1].map((s) => (
          <mesh key={s} geometry={CRATE} material={sharedMat('#7a4a1f', 0.85)} position={[0, 0, (s * size) / 2]} scale={[size * 1.02, size * 0.18, 0.04]} />
        ))}
      </RigidBody>
    </group>
  );
}
