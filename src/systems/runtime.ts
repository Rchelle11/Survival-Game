import { Vector3 } from 'three';
import type { Vec3 } from '../types/game';

/**
 * Mutable per-frame game state. Everything that changes every frame lives
 * here instead of in React/Zustand state, so the game loop never triggers
 * React re-renders. UI widgets that need these values poll at a low rate.
 */
export const runtime = {
  /** deterministic obstacle clock in seconds; only advances while physics runs */
  clock: 0,
  /** level timer (seconds since the attempt started, excluding pauses) */
  elapsed: 0,
  playerPos: new Vector3(),
  playerVel: new Vector3(),
  grounded: false,
  progress: 0,
  /** camera shake intensity, decays automatically */
  shake: 0,
  cameraYaw: 0,
  fps: 0,
};

export function resetRuntime() {
  runtime.clock = 0;
  runtime.elapsed = 0;
  runtime.progress = 0;
  runtime.shake = 0;
  runtime.cameraYaw = 0;
  runtime.grounded = false;
  runtime.playerVel.set(0, 0, 0);
}

export function addShake(amount: number) {
  runtime.shake = Math.min(1, runtime.shake + amount);
}

// ---------- tiny event bus for one-shot visual effects ----------
export type EffectKind = 'splash' | 'coinBurst' | 'dust' | 'spark' | 'confetti' | 'checkpoint';
type EffectListener = (kind: EffectKind, pos: Vec3) => void;
const listeners = new Set<EffectListener>();

export const effects = {
  emit(kind: EffectKind, pos: Vec3) {
    listeners.forEach((l) => l(kind, pos));
  },
  subscribe(l: EffectListener) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};
