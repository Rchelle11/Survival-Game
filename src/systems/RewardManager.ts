import type { LevelRecord } from '../types/game';

/** All reward values live here so they are easy to tune. */
export const REWARD_CONFIG = {
  firstClear: 50,
  flawlessBonus: 30, // finish without losing a life
  timeBonus: 20, // finish within the target time
  replayClear: 10, // reduced base reward on replays
  perStarImprovement: 15, // paid when a replay beats your previous star rating
  coinPickupValue: 1, // each coin collected in the level
};

export interface RunStats {
  time: number;
  livesLost: number;
  coinsCollected: number;
  targetTime: number;
}

/**
 * Stars:
 *  1 – finish the level
 *  2 – finish with good performance (no lives lost OR within target time)
 *  3 – within target time AND no lives lost
 */
export function calculateStars(run: RunStats): number {
  const flawless = run.livesLost === 0;
  const fast = run.time <= run.targetTime;
  if (flawless && fast) return 3;
  if (flawless || fast) return 2;
  return 1;
}

export interface RewardOutcome {
  stars: number;
  coins: number;
  breakdown: { label: string; amount: number }[];
  firstClear: boolean;
  newBestTime: boolean;
  record: LevelRecord;
}

export function calculateRewards(run: RunStats, previous: LevelRecord | undefined): RewardOutcome {
  const c = REWARD_CONFIG;
  const stars = calculateStars(run);
  const firstClear = !previous?.completed;
  const flawless = run.livesLost === 0;
  const fast = run.time <= run.targetTime;
  const breakdown: { label: string; amount: number }[] = [];

  if (firstClear) {
    breakdown.push({ label: 'Level complete', amount: c.firstClear });
    if (flawless) breakdown.push({ label: 'No lives lost', amount: c.flawlessBonus });
    if (fast) breakdown.push({ label: 'Beat target time', amount: c.timeBonus });
  } else {
    breakdown.push({ label: 'Replay clear', amount: c.replayClear });
    // Bonuses are only paid once: the first time you achieve them on this level
    if (flawless && !previous?.flawless) breakdown.push({ label: 'First flawless run', amount: c.flawlessBonus });
    const prevStars = previous?.stars ?? 0;
    if (stars > prevStars) breakdown.push({ label: `New star record (+${stars - prevStars})`, amount: (stars - prevStars) * c.perStarImprovement });
  }
  if (run.coinsCollected > 0) breakdown.push({ label: 'Coins picked up', amount: run.coinsCollected * c.coinPickupValue });

  const prevBest = previous?.bestTime ?? null;
  const newBestTime = prevBest === null || run.time < prevBest;
  const record: LevelRecord = {
    completed: true,
    stars: Math.max(stars, previous?.stars ?? 0),
    bestTime: newBestTime ? run.time : prevBest,
    flawless: flawless || !!previous?.flawless,
    plays: (previous?.plays ?? 0) + 1,
  };

  return {
    stars,
    coins: breakdown.reduce((a, b) => a + b.amount, 0),
    breakdown,
    firstClear,
    newBestTime,
    record,
  };
}
