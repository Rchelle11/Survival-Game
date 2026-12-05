import { useEffect, useRef } from 'react';
import { useGameStore } from '../../../store/gameStore';
import { runtime } from '../../../systems/runtime';

/** 0..1 position in a repeating cycle, driven by the deterministic obstacle clock. */
export const cycle = (period: number, phase: number) => {
  const t = runtime.clock / period + phase;
  return t - Math.floor(t);
};

/** Smooth 0→1→0 ping-pong used by moving obstacles. */
export const pingPong = (period: number, phase: number) => (1 - Math.cos(cycle(period, phase) * Math.PI * 2)) / 2;

/**
 * Like pingPong, but pauses for `hold` (fraction of the period) at each end so
 * players get a fair window to step on and off moving platforms.
 */
export const dockingPingPong = (period: number, phase: number, hold = 0.15) => {
  const c = cycle(period, phase);
  const travel = 0.5 - hold;
  const ease = (u: number) => (1 - Math.cos(u * Math.PI)) / 2;
  if (c < hold) return 0;
  if (c < 0.5) return ease((c - hold) / travel);
  if (c < 0.5 + hold) return 1;
  return 1 - ease((c - 0.5 - hold) / travel);
};

/** Runs `onReset` whenever the player respawns (resetToken bumps). */
export function useObstacleReset(onReset: () => void) {
  const token = useGameStore((s) => s.resetToken);
  const cb = useRef(onReset);
  cb.current = onReset;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    cb.current();
  }, [token]);
}

export const isActivePlay = () => {
  const s = useGameStore.getState().status;
  return s === 'playing';
};

/** True when the player is within `r` units (horizontal) of a point — used to gate warning sounds. */
export const playerNear = (x: number, z: number, r: number) => {
  const p = runtime.playerPos;
  return (p.x - x) ** 2 + (p.z - z) ** 2 < r * r;
};
