import { useEffect, useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { LEVELS_BY_WORLD } from '../data/levels';
import { levelKey } from '../systems/LevelManager';
import type { WorldId } from '../types/game';
import { runtime } from '../systems/runtime';

/** Aggregated progress for a world: completed levels, stars, totals. */
export function useWorldProgress(worldId: WorldId) {
  const levels = useGameStore((s) => s.save.levels);
  const defs = LEVELS_BY_WORLD[worldId];
  let completed = 0;
  let stars = 0;
  defs.forEach((_, i) => {
    const r = levels[levelKey(worldId, i)];
    if (r?.completed) completed++;
    stars += r?.stars ?? 0;
  });
  return { completed, stars, total: defs.length, maxStars: defs.length * 3 };
}

/**
 * Polls a value from the mutable runtime at a low rate. Keeps per-frame
 * values (timer, progress) out of React state so the 3D loop never re-renders UI.
 */
export function useRuntimeValue<T>(read: () => T, hz = 10): T {
  const [v, setV] = useState(read);
  useEffect(() => {
    const id = window.setInterval(() => setV(read()), 1000 / hz);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hz]);
  return v;
}

export const useElapsed = () => useRuntimeValue(() => runtime.elapsed, 10);
export const useProgress = () => useRuntimeValue(() => runtime.progress, 8);

export function formatTime(t: number | null | undefined) {
  if (t === null || t === undefined || !Number.isFinite(t)) return '--:--';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(1)}`;
}
