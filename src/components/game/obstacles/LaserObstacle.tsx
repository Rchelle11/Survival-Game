import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody, useBeforePhysicsStep } from '@react-three/rapier';
import * as THREE from 'three';
import type { LaserElement } from '../../../types/game';
import { isPlayer } from '../../../systems/CollisionManager';
import { useGameStore } from '../../../store/gameStore';
import { addShake, effects, runtime } from '../../../systems/runtime';
import { AudioManager } from '../../../systems/AudioManager';
import { OBSTACLE_DEFAULTS } from '../../../data/obstacles';
import { cycle, playerNear } from './shared';
import { sharedMat } from '../Platform';

const BEAM = new THREE.CylinderGeometry(0.05, 0.05, 1, 6);
const POST = new THREE.BoxGeometry(1, 1, 1);

/**
 * Laser fence that cycles on and off. It blinks as a warning before turning
 * on; touching it while active costs a life.
 */
export function LaserObstacle({ el }: { el: LaserElement }) {
  const inside = useRef(false);
  const beams = useRef<THREE.Group>(null);
  const beamMat = useRef(new THREE.MeshBasicMaterial({ color: '#ff2050', transparent: true, opacity: 1 }));
  const wasWarning = useRef(false);
  const warnTime = OBSTACLE_DEFAULTS.laser.warnTime;

  const state = () => {
    const c = cycle(el.period, el.phase);
    const active = c < el.activeRatio;
    const warn = !active && c > 1 - warnTime / el.period;
    return { active, warn };
  };

  useBeforePhysicsStep(() => {
    const s = state();
    if (s.warn && !wasWarning.current && playerNear(el.pos[0], el.pos[2], 10)) AudioManager.play('warning');
    wasWarning.current = s.warn;
    if (s.active && inside.current) {
      const store = useGameStore.getState();
      if (store.failAttempt('laser')) {
        const p = runtime.playerPos;
        effects.emit('spark', [p.x, p.y, p.z]);
        addShake(0.5);
      }
    }
  });

  useFrame((st) => {
    const s = state();
    const g = beams.current;
    if (!g) return;
    if (s.active) {
      g.visible = true;
      beamMat.current.opacity = 0.85 + Math.sin(st.clock.elapsedTime * 40) * 0.15;
      beamMat.current.color.set('#ff2050');
    } else if (s.warn) {
      g.visible = Math.sin(st.clock.elapsedTime * 30) > 0;
      beamMat.current.opacity = 0.35;
      beamMat.current.color.set('#ffb3c3');
    } else {
      g.visible = false;
    }
  });

  const H = el.height;
  const lines = 5;
  return (
    <group>
      <RigidBody type="fixed" position={[el.pos[0], el.pos[1] + H / 2, el.pos[2]]} colliders={false} userData={{ kind: 'sensor', id: el.id }}>
        <CuboidCollider
          args={[el.width / 2, H / 2, 0.15]}
          sensor
          onIntersectionEnter={(e) => {
            if (isPlayer(e.other)) inside.current = true;
          }}
          onIntersectionExit={(e) => {
            if (isPlayer(e.other)) inside.current = false;
          }}
        />
      </RigidBody>
      {[-1, 1].map((sx) => (
        <group key={sx} position={[el.pos[0] + sx * (el.width / 2 + 0.25), el.pos[1], el.pos[2]]}>
          <mesh geometry={POST} material={sharedMat('#2c3350', 0.4)} position={[0, H / 2 + 0.2, 0]} scale={[0.4, H + 0.4, 0.4]} castShadow />
          <mesh geometry={POST} material={sharedMat('#ff2050', 0.3, '#ff2050')} position={[0, H + 0.45, 0]} scale={[0.3, 0.15, 0.3]} />
        </group>
      ))}
      <group ref={beams}>
        {Array.from({ length: lines }, (_, i) => (
          <mesh
            key={i}
            geometry={BEAM}
            material={beamMat.current}
            position={[el.pos[0], el.pos[1] + 0.25 + (i * (H - 0.4)) / (lines - 1), el.pos[2]]}
            rotation={[0, 0, Math.PI / 2]}
            scale={[1, el.width + 0.3, 1]}
          />
        ))}
      </group>
    </group>
  );
}
