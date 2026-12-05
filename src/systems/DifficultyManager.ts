import type { DifficultyConfig, GameMode, LevelDefinition } from '../types/game';

/** Baseline values every level starts from; levels override what they need. */
export const DEFAULT_DIFFICULTY: DifficultyConfig = {
  widthScale: 1,
  gapScale: 1,
  speedScale: 1,
  spacingScale: 1,
  safeZoneLength: 6,
  targetTime: 45,
  timeLimit: 90,
};

/**
 * Physical limits used to keep every generated course fair.
 * With gravity 26 and jump velocity 10 the player clears ~3.6 units while running.
 */
export const FAIRNESS = {
  maxGap: 3.0,
  minPathWidth: 1.6,
  minPlatformSize: 1.8,
  maxSpeedScale: 1.8,
  minSafeZone: 4,
};

/** Mode modifiers. Extreme is defined here so it can be switched on later. */
const MODE_MODIFIERS: Partial<Record<GameMode, Partial<DifficultyConfig>>> = {
  extreme: { widthScale: 0.85, speedScale: 1.25, gapScale: 1.1 },
};

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function resolveDifficulty(def: LevelDefinition, mode: GameMode = 'classic'): DifficultyConfig {
  const merged: DifficultyConfig = { ...DEFAULT_DIFFICULTY, ...def.difficulty };
  const mod = MODE_MODIFIERS[mode];
  if (mod) {
    merged.widthScale *= mod.widthScale ?? 1;
    merged.speedScale *= mod.speedScale ?? 1;
    merged.gapScale *= mod.gapScale ?? 1;
  }
  merged.widthScale = clamp(merged.widthScale, 0.4, 2);
  merged.gapScale = clamp(merged.gapScale, 0.3, 1.6);
  merged.speedScale = clamp(merged.speedScale, 0.3, FAIRNESS.maxSpeedScale);
  merged.spacingScale = clamp(merged.spacingScale, 0.6, 2);
  merged.safeZoneLength = Math.max(FAIRNESS.minSafeZone, merged.safeZoneLength);
  if (!def.difficulty.timeLimit) merged.timeLimit = Math.round(merged.targetTime * 1.8);
  return merged;
}

/** Helpers used by the level builder to keep values inside fair limits. */
export const fairGap = (gap: number, d: DifficultyConfig) => Math.min(FAIRNESS.maxGap, gap * d.gapScale);
export const fairWidth = (w: number, d: DifficultyConfig) => Math.max(FAIRNESS.minPathWidth, w * d.widthScale);
export const fairSize = (s: number, d: DifficultyConfig) => Math.max(FAIRNESS.minPlatformSize, s * d.widthScale);
