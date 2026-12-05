import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { effects, type EffectKind } from '../../systems/runtime';
import type { Vec3 } from '../../types/game';

const MAX = 260;

interface Particle {
  alive: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  size: number;
  gravity: number;
}

const PRESETS: Record<EffectKind, { count: number; colors: string[]; speed: [number, number]; up: [number, number]; life: number; size: number; gravity: number; spread: number }> = {
  splash: { count: 40, colors: ['#ffffff', '#bff4ff', '#6fdcff'], speed: [1, 4], up: [4, 9], life: 1.1, size: 0.18, gravity: 18, spread: 0.6 },
  coinBurst: { count: 14, colors: ['#ffd23a', '#fff3b0', '#ffb300'], speed: [2, 4], up: [2, 5], life: 0.6, size: 0.1, gravity: 10, spread: 0.2 },
  dust: { count: 10, colors: ['#f6e7c1', '#e8d3a0', '#ffffff'], speed: [1, 2.5], up: [0.5, 1.5], life: 0.45, size: 0.08, gravity: 2, spread: 0.3 },
  spark: { count: 30, colors: ['#ff2050', '#ffb3c3', '#ffffff'], speed: [3, 7], up: [1, 5], life: 0.6, size: 0.09, gravity: 8, spread: 0.2 },
  confetti: { count: 90, colors: ['#ff4d6d', '#ffd23a', '#3fb6ff', '#4fe3b0', '#9b6bff'], speed: [2, 6], up: [6, 12], life: 2.2, size: 0.14, gravity: 9, spread: 2 },
  checkpoint: { count: 30, colors: ['#36d66b', '#b4f07a', '#ffffff'], speed: [1, 3], up: [3, 7], life: 1, size: 0.12, gravity: 8, spread: 1.5 },
};

/** Pooled instanced particle system for all one-shot effects (single draw call). */
export function Effects() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const pool = useMemo<Particle[]>(
    () => Array.from({ length: MAX }, () => ({ alive: false, pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0, maxLife: 1, size: 0.1, gravity: 0 })),
    [],
  );
  const cursor = useRef(0);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    const m = mesh.current;
    if (m) {
      for (let i = 0; i < MAX; i++) {
        dummy.position.set(0, -999, 0);
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);
        m.setColorAt(i, color.set('#ffffff'));
      }
      m.instanceMatrix.needsUpdate = true;
    }
    return effects.subscribe((kind: EffectKind, p: Vec3) => {
      const preset = PRESETS[kind];
      const m2 = mesh.current;
      for (let i = 0; i < preset.count; i++) {
        const idx = cursor.current;
        cursor.current = (cursor.current + 1) % MAX;
        const part = pool[idx];
        const a = Math.random() * Math.PI * 2;
        const sp = preset.speed[0] + Math.random() * (preset.speed[1] - preset.speed[0]);
        part.alive = true;
        part.pos.set(p[0] + (Math.random() - 0.5) * preset.spread, p[1], p[2] + (Math.random() - 0.5) * preset.spread);
        part.vel.set(Math.cos(a) * sp, preset.up[0] + Math.random() * (preset.up[1] - preset.up[0]), Math.sin(a) * sp);
        part.maxLife = part.life = preset.life * (0.7 + Math.random() * 0.6);
        part.size = preset.size * (0.6 + Math.random() * 0.8);
        part.gravity = preset.gravity;
        if (m2) m2.setColorAt(idx, color.set(preset.colors[i % preset.colors.length]));
      }
      if (m2?.instanceColor) m2.instanceColor.needsUpdate = true;
    });
  }, [pool, dummy, color]);

  useFrame((_, rawDt) => {
    const m = mesh.current;
    if (!m) return;
    const dt = Math.min(rawDt, 0.05);
    let any = false;
    for (let i = 0; i < MAX; i++) {
      const p = pool[i];
      if (!p.alive) continue;
      any = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.alive = false;
        dummy.position.set(0, -999, 0);
        dummy.scale.setScalar(0);
      } else {
        p.vel.y -= p.gravity * dt;
        p.pos.addScaledVector(p.vel, dt);
        dummy.position.copy(p.pos);
        dummy.scale.setScalar(p.size * Math.min(1, (p.life / p.maxLife) * 2));
      }
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    if (any) m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, MAX]} frustumCulled={false}>
      <icosahedronGeometry args={[1, 0]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}
