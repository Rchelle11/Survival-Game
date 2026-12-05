import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody, useBeforePhysicsStep, type RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import type { DisappearingElement } from '../../../types/game';
import { StepRegistry } from '../../../systems/CollisionManager';
import { runtime } from '../../../systems/runtime';
import { AudioManager } from '../../../systems/AudioManager';
import { useObstacleReset } from './shared';

type Phase = 'solid' | 'warning' | 'gone';
const GEO = new THREE.BoxGeometry(1, 1, 1);

/** A jelly tile that sinks a short delay after the player steps on it, then returns. */
export function DisappearingPlatform({ el }: { el: DisappearingElement }) {
  const body = useRef<RapierRigidBody>(null);
  const mesh = useRef<THREE.Mesh>(null);
  const st = useRef<{ phase: Phase; at: number }>({ phase: 'solid', at: 0 });
  const material = useRef(new THREE.MeshStandardMaterial({ color: '#7f7bff', roughness: 0.25, transparent: true, opacity: 0.92, emissive: '#5a4dff', emissiveIntensity: 0.25 }));

  useEffect(() => {
    const m = material.current;
    const off = StepRegistry.on(el.id, () => {
      if (st.current.phase === 'solid') {
        st.current = { phase: 'warning', at: runtime.clock };
        AudioManager.play('warning');
      }
    });
    return () => {
      off();
      m.dispose();
    };
  }, [el.id]);

  useObstacleReset(() => {
    st.current = { phase: 'solid', at: runtime.clock };
    body.current?.setEnabled(true);
  });

  useBeforePhysicsStep(() => {
    const s = st.current;
    const t = runtime.clock - s.at;
    if (s.phase === 'warning' && t >= el.delay) {
      st.current = { phase: 'gone', at: runtime.clock };
      body.current?.setEnabled(false);
    } else if (s.phase === 'gone' && t >= el.respawn) {
      st.current = { phase: 'solid', at: runtime.clock };
      body.current?.setEnabled(true);
    }
  });

  useFrame(() => {
    const s = st.current;
    const m = mesh.current;
    if (!m) return;
    const t = runtime.clock - s.at;
    const mat = material.current;
    if (s.phase === 'solid') {
      m.visible = true;
      m.position.set(0, 0, 0);
      mat.opacity = 0.92;
      mat.emissiveIntensity = 0.25;
    } else if (s.phase === 'warning') {
      m.visible = true;
      // shake + blink faster as it's about to vanish
      const k = t / el.delay;
      m.position.set(Math.sin(t * 60) * 0.05 * k, -k * 0.1, 0);
      mat.emissiveIntensity = 0.25 + (Math.sin(t * (10 + k * 30)) > 0 ? 0.6 : 0);
    } else {
      // sinking, then faint ghost before it returns
      const sink = Math.min(1, t / 0.4);
      m.position.set(0, -sink * 1.2, 0);
      mat.opacity = Math.max(0, 0.9 - sink) + (t > el.respawn - 0.8 ? 0.25 : 0);
      m.visible = mat.opacity > 0.02;
    }
  });

  const [w, h, d] = el.size;
  return (
    <RigidBody ref={body} type="fixed" position={el.pos} colliders={false} userData={{ kind: 'platform', id: el.id }}>
      <CuboidCollider args={[w / 2, h / 2, d / 2]} />
      <mesh ref={mesh} geometry={GEO} material={material.current} scale={[w, h, d]} castShadow receiveShadow />
    </RigidBody>
  );
}
