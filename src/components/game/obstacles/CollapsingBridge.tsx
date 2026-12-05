import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody, useBeforePhysicsStep, type RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import type { CollapsingElement } from '../../../types/game';
import { StepRegistry } from '../../../systems/CollisionManager';
import { runtime } from '../../../systems/runtime';
import { AudioManager } from '../../../systems/AudioManager';
import { useObstacleReset } from './shared';
import { sharedMat } from '../Platform';
import { useWorldTheme } from '../ThemeContext';

const GEO = new THREE.BoxGeometry(1, 1, 1);
type PlankState = { phase: 'intact' | 'shaking' | 'falling' | 'gone'; at: number };

/** A bridge of planks; each plank shakes and then drops after being stepped on. */
export function CollapsingBridge({ el }: { el: CollapsingElement }) {
  const theme = useWorldTheme();
  const [w, h, d] = el.size;
  const pd = d / el.planks;
  const bodies = useRef<(RapierRigidBody | null)[]>([]);
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const states = useRef<PlankState[]>(Array.from({ length: el.planks }, () => ({ phase: 'intact', at: 0 })));
  const ids = Array.from({ length: el.planks }, (_, i) => `${el.id}-p${i}`);

  const plankPos = (i: number) => new THREE.Vector3(el.pos[0], el.pos[1], el.pos[2] + d / 2 - pd * (i + 0.5));

  useEffect(() => {
    const offs = ids.map((id, i) =>
      StepRegistry.on(id, () => {
        const s = states.current[i];
        if (s.phase === 'intact') {
          states.current[i] = { phase: 'shaking', at: runtime.clock };
          AudioManager.play('warning');
        }
      }),
    );
    return () => offs.forEach((o) => o());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [el.id]);

  useObstacleReset(() => {
    states.current = states.current.map(() => ({ phase: 'intact', at: runtime.clock }));
    bodies.current.forEach((b, i) => {
      if (!b) return;
      b.setEnabled(true);
      const p = plankPos(i);
      b.setNextKinematicTranslation(p);
      b.setTranslation(p, true);
    });
  });

  useBeforePhysicsStep(() => {
    states.current.forEach((s, i) => {
      const b = bodies.current[i];
      if (!b) return;
      const t = runtime.clock - s.at;
      const base = plankPos(i);
      if (s.phase === 'shaking') {
        if (t >= el.delay) states.current[i] = { phase: 'falling', at: runtime.clock };
        b.setNextKinematicTranslation({ x: base.x + Math.sin(t * 70) * 0.04, y: base.y - t * 0.08, z: base.z });
      } else if (s.phase === 'falling') {
        const y = base.y - 0.5 * 20 * t * t;
        b.setNextKinematicTranslation({ x: base.x, y, z: base.z });
        if (t > 0.25 && b.isEnabled()) b.setEnabled(false);
        if (t > 1.5) states.current[i] = { phase: 'gone', at: runtime.clock };
      }
    });
  });

  useFrame(() => {
    states.current.forEach((s, i) => {
      const m = meshes.current[i];
      if (m) m.visible = s.phase !== 'gone';
    });
  });

  const wood = sharedMat(theme.platform.wood, 0.85);
  const cracked = sharedMat('#a4683a', 0.9);
  return (
    <group>
      {ids.map((id, i) => {
        const p = plankPos(i);
        return (
          <RigidBody
            key={id}
            ref={(r) => (bodies.current[i] = r)}
            type="kinematicPosition"
            position={[p.x, p.y, p.z]}
            colliders={false}
            userData={{ kind: 'platform', id }}
          >
            <CuboidCollider args={[w / 2, h / 2, (pd * 0.94) / 2]} />
            <mesh ref={(m) => (meshes.current[i] = m)} geometry={GEO} material={i % 2 ? wood : cracked} scale={[w, h, pd * 0.9]} castShadow receiveShadow />
          </RigidBody>
        );
      })}
    </group>
  );
}
