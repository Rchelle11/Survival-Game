import { useEffect, useRef } from 'react';
import { CuboidCollider, RigidBody, useBeforePhysicsStep, type RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import type { MovingPlatformElement } from '../../../types/game';
import { PlatformRegistry } from '../../../systems/CollisionManager';
import { PlatformVisual } from '../Platform';
import { dockingPingPong } from './shared';

/** Kinematic platform that travels between two points and carries the player. */
export function MovingPlatform({ el }: { el: MovingPlatformElement }) {
  const body = useRef<RapierRigidBody>(null);
  const prev = useRef(new THREE.Vector3(...el.pos));
  const vel = useRef(new THREE.Vector3());
  const next = useRef(new THREE.Vector3());

  useEffect(() => {
    const handle = body.current?.handle;
    return () => {
      if (handle !== undefined) PlatformRegistry.remove(handle);
    };
  }, []);

  useBeforePhysicsStep((world) => {
    const b = body.current;
    if (!b) return;
    const s = dockingPingPong(el.period, el.phase);
    next.current.set(el.pos[0] + el.travel[0] * s, el.pos[1] + el.travel[1] * s, el.pos[2] + el.travel[2] * s);
    vel.current.copy(next.current).sub(prev.current).divideScalar(world.timestep);
    prev.current.copy(next.current);
    PlatformRegistry.set(b.handle, vel.current);
    b.setNextKinematicTranslation(next.current);
  });

  const [w, h, d] = el.size;
  return (
    <RigidBody ref={body} type="kinematicPosition" position={el.pos} colliders={false} userData={{ kind: 'platform', id: el.id }}>
      <CuboidCollider args={[w / 2, h / 2, d / 2]} friction={1} />
      <PlatformVisual size={el.size} variant="stone" color="#ffb347" pillars={false} />
      {/* direction arrows on top */}
      <mesh position={[0, h / 2 + 0.02, 0]} rotation={[-Math.PI / 2, 0, Math.atan2(el.travel[0], -el.travel[2])]}>
        <circleGeometry args={[Math.min(w, d) * 0.28, 3]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.55} />
      </mesh>
    </RigidBody>
  );
}
