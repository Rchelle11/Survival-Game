import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody, useBeforePhysicsStep, type RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import type { GateElement } from '../../../types/game';
import { PlayerBridge, isPlayer } from '../../../systems/CollisionManager';
import { runtime } from '../../../systems/runtime';
import { OBSTACLE_DEFAULTS } from '../../../data/obstacles';
import { cycle } from './shared';
import { sharedMat } from '../Platform';

const BOX = new THREE.BoxGeometry(1, 1, 1);
const MOVE_TIME = 0.45;

/** Two sliding doors that open and close on a fixed rhythm. */
export function TimedGate({ el }: { el: GateElement }) {
  const left = useRef<RapierRigidBody>(null);
  const right = useRef<RapierRigidBody>(null);
  const lamp = useRef<THREE.MeshStandardMaterial>(new THREE.MeshStandardMaterial({ color: '#33dd66', emissive: '#33dd66', emissiveIntensity: 0.8 }));
  const H = OBSTACLE_DEFAULTS.gate.height;
  const doorW = el.width / 2;

  /** 0 = closed, 1 = fully open */
  const openness = () => {
    const c = cycle(el.period, el.phase) * el.period;
    const openDur = el.period * el.openRatio;
    if (c < MOVE_TIME) return c / MOVE_TIME; // opening
    if (c < openDur) return 1;
    if (c < openDur + MOVE_TIME) return 1 - (c - openDur) / MOVE_TIME; // closing
    return 0;
  };

  useBeforePhysicsStep(() => {
    const o = openness();
    const offset = doorW / 2 + o * doorW * 0.95;
    left.current?.setNextKinematicTranslation({ x: el.pos[0] - offset, y: el.pos[1] + H / 2, z: el.pos[2] });
    right.current?.setNextKinematicTranslation({ x: el.pos[0] + offset, y: el.pos[1] + H / 2, z: el.pos[2] });
  });

  useFrame(() => {
    const c = cycle(el.period, el.phase) * el.period;
    const openDur = el.period * el.openRatio;
    const o = openness();
    const aboutToClose = c > openDur - 0.8 && c < openDur;
    const color = o >= 1 && !aboutToClose ? '#33dd66' : aboutToClose ? '#ffcc00' : '#ff3344';
    lamp.current.color.set(color);
    lamp.current.emissive.set(color);
  });

  const onHit = (p: { other: Parameters<typeof isPlayer>[0] }) => {
    if (!isPlayer(p.other)) return;
    const dz = Math.sign(runtime.playerPos.z - el.pos[2]) || 1;
    PlayerBridge.api?.knock(new THREE.Vector3(0, 0, dz), 6, 3);
  };

  const door = (ref: React.RefObject<RapierRigidBody>, sx: number) => (
    <RigidBody
      ref={ref}
      type="kinematicPosition"
      position={[el.pos[0] + (sx * doorW) / 2, el.pos[1] + H / 2, el.pos[2]]}
      colliders={false}
      userData={{ kind: 'hazard', id: el.id }}
      onCollisionEnter={onHit}
    >
      <CuboidCollider args={[doorW / 2, H / 2, 0.2]} />
      <mesh geometry={BOX} material={sharedMat('#ff7a3d', 0.5)} scale={[doorW, H, 0.4]} castShadow />
      <mesh geometry={BOX} material={sharedMat('#ffffff', 0.5)} position={[0, 0, 0]} scale={[doorW * 0.9, 0.2, 0.42]} />
    </RigidBody>
  );

  return (
    <group>
      {door(left, -1)}
      {door(right, 1)}
      {/* frame */}
      {[-1, 1].map((sx) => (
        <mesh key={sx} geometry={BOX} material={sharedMat('#3b4a6b', 0.6)} position={[el.pos[0] + sx * (el.width / 2 + 0.25 + doorW), el.pos[1] + H / 2 + 0.2, el.pos[2]]} scale={[0.4, H + 0.4, 0.6]} castShadow />
      ))}
      <mesh geometry={BOX} material={sharedMat('#3b4a6b', 0.6)} position={[el.pos[0], el.pos[1] + H + 0.5, el.pos[2]]} scale={[el.width * 2 + 1, 0.4, 0.6]} castShadow />
      <mesh position={[el.pos[0], el.pos[1] + H + 0.85, el.pos[2]]} material={lamp.current}>
        <sphereGeometry args={[0.25, 12, 8]} />
      </mesh>
    </group>
  );
}
