import type { LevelDefinition, WorldId } from '../types/game';

/**
 * Level authoring data. Each level is a list of course sections laid out
 * from the start platform toward the finish (negative Z). The LevelManager
 * turns these into concrete platforms and obstacles, scaled by the level's
 * difficulty configuration.
 */
export const OCEAN_LEVELS: LevelDefinition[] = [
  {
    id: 'ocean-1',
    worldId: 'ocean',
    index: 0,
    name: 'Sunny Shore',
    description: 'Wide sandy paths. Learn to run and jump!',
    difficulty: { widthScale: 1.35, gapScale: 0.6, targetTime: 28 },
    sections: [
      { kind: 'path', length: 14, width: 7, variant: 'sand', coins: 4 },
      { kind: 'gap', gap: 1.5, length: 8, width: 7 },
      { kind: 'stepping', count: 3, size: 4.2, gap: 1.6 },
      { kind: 'path', length: 6, width: 7, variant: 'sand', coins: 2 },
      { kind: 'falling', count: 1, interval: 4.5, pathWidth: 7 },
      { kind: 'path', length: 4, width: 7, variant: 'sand' },
    ],
  },
  {
    id: 'ocean-2',
    worldId: 'ocean',
    index: 1,
    name: 'Driftwood Walk',
    description: 'The paths get narrower. Mind your step on the bridges.',
    difficulty: { widthScale: 1.05, gapScale: 0.75, targetTime: 32 },
    sections: [
      { kind: 'path', length: 8, width: 6, variant: 'sand', coins: 2 },
      { kind: 'bridge', length: 12, width: 3, coins: 3 },
      { kind: 'path', length: 6, width: 5, variant: 'sand' },
      { kind: 'stepping', count: 4, size: 3.4, gap: 1.6, zigzag: 0.8 },
      { kind: 'bridge', length: 10, width: 2.6, coins: 3 },
      { kind: 'path', length: 5, width: 5, variant: 'sand' },
    ],
  },
  {
    id: 'ocean-3',
    worldId: 'ocean',
    index: 2,
    name: 'Hop & Skip',
    description: 'Jump between floating islands and over gaps.',
    difficulty: { widthScale: 1, gapScale: 1, targetTime: 36 },
    sections: [
      { kind: 'path', length: 8, width: 6, variant: 'sand', coins: 2 },
      { kind: 'gap', gap: 2, length: 6, width: 5 },
      { kind: 'stepping', count: 5, size: 3, gap: 2, zigzag: 1.4 },
      { kind: 'checkpoint' },
      { kind: 'gap', gap: 2.2, length: 5, width: 4 },
      { kind: 'bridge', length: 8, width: 2.4, coins: 3 },
      { kind: 'stepping', count: 3, size: 2.8, gap: 2.2, zigzag: 1 },
      { kind: 'path', length: 4, width: 5 },
    ],
  },
  {
    id: 'ocean-4',
    worldId: 'ocean',
    index: 3,
    name: 'Tidal Drift',
    description: 'Platforms ride the tide. Time your jumps!',
    difficulty: { widthScale: 1, gapScale: 1, speedScale: 0.9, targetTime: 45 },
    sections: [
      { kind: 'path', length: 8, width: 6, variant: 'sand', coins: 2 },
      { kind: 'moving', count: 3, axis: 'x', range: 4, period: 6 },
      { kind: 'path', length: 4, width: 5 },
      { kind: 'falling', count: 3, interval: 3.6, pathWidth: 5 },
      { kind: 'checkpoint' },
      { kind: 'moving', count: 2, axis: 'z', range: 4, period: 6 },
      { kind: 'path', length: 3, width: 5 },
      { kind: 'moving', count: 2, axis: 'y', range: 2, period: 5 },
      { kind: 'path', length: 4, width: 5 },
    ],
  },
  {
    id: 'ocean-5',
    worldId: 'ocean',
    index: 4,
    name: 'Spin Cycle',
    description: 'Spinning bars sweep the deck. Jump over or slip past!',
    difficulty: { widthScale: 1, speedScale: 1, targetTime: 48 },
    sections: [
      { kind: 'path', length: 6, width: 6, variant: 'sand', coins: 2 },
      { kind: 'rotators', count: 2, speed: 1.3, pathWidth: 6.5 },
      { kind: 'checkpoint' },
      { kind: 'gates', count: 2, period: 4 },
      { kind: 'rotators', count: 3, speed: 1.6, pathWidth: 6 },
      { kind: 'bridge', length: 6, width: 2.6, coins: 2 },
      { kind: 'path', length: 4, width: 5 },
    ],
  },
  {
    id: 'ocean-6',
    worldId: 'ocean',
    index: 5,
    name: 'Vanishing Reef',
    description: 'These tiles sink shortly after you land. Keep moving!',
    difficulty: { widthScale: 0.95, gapScale: 1, targetTime: 50 },
    sections: [
      { kind: 'path', length: 6, width: 6, variant: 'sand', coins: 2 },
      { kind: 'disappearing', count: 5, delay: 1.0, size: 3.2, gap: 1.2 },
      { kind: 'checkpoint' },
      { kind: 'push', length: 10, width: 4.5, force: 10, period: 4 },
      { kind: 'disappearing', count: 6, delay: 0.8, size: 3, gap: 1.5 },
      { kind: 'checkpoint' },
      { kind: 'falling', count: 3, interval: 3.2, pathWidth: 5 },
      { kind: 'path', length: 4, width: 5 },
    ],
  },
  {
    id: 'ocean-7',
    worldId: 'ocean',
    index: 6,
    name: 'Bridge Run',
    description: 'Moving bridges, crumbling planks and wide gaps.',
    difficulty: { widthScale: 0.9, gapScale: 1.05, speedScale: 1.05, targetTime: 58 },
    sections: [
      { kind: 'path', length: 6, width: 6, variant: 'sand', coins: 2 },
      { kind: 'moving', count: 3, axis: 'x', range: 5, period: 5.5, size: 3.6 },
      { kind: 'path', length: 3, width: 4 },
      { kind: 'collapsing', length: 12, width: 3, delay: 0.7 },
      { kind: 'checkpoint' },
      { kind: 'moving', count: 2, axis: 'z', range: 5, period: 6 },
      { kind: 'path', length: 4, width: 4 },
      { kind: 'gap', gap: 2.4, length: 4, width: 4 },
      { kind: 'stepping', count: 4, size: 2.6, gap: 2.4, zigzag: 1.6 },
      { kind: 'collapsing', length: 10, width: 2.6, delay: 0.6 },
      { kind: 'path', length: 4, width: 5 },
    ],
  },
  {
    id: 'ocean-8',
    worldId: 'ocean',
    index: 7,
    name: 'Narrow Swing',
    description: 'Thin bridges with heavy buoys swinging across.',
    difficulty: { widthScale: 0.85, speedScale: 1.05, targetTime: 60 },
    sections: [
      { kind: 'path', length: 6, width: 6, variant: 'sand', coins: 2 },
      { kind: 'swingers', count: 3, period: 3.4, pathWidth: 3 },
      { kind: 'checkpoint' },
      { kind: 'bridge', length: 8, width: 2, coins: 3 },
      { kind: 'ice', length: 8, width: 3.5, slip: 0.75 },
      { kind: 'swingers', count: 3, period: 3, pathWidth: 2.4 },
      { kind: 'checkpoint' },
      { kind: 'rotators', count: 2, speed: 1.6, pathWidth: 5 },
      { kind: 'path', length: 4, width: 5 },
    ],
  },
  {
    id: 'ocean-9',
    worldId: 'ocean',
    index: 8,
    name: 'Mixed Tides',
    description: 'A bit of everything — lasers, jets, spinners and more.',
    difficulty: { widthScale: 0.85, gapScale: 1.1, speedScale: 1.15, spacingScale: 0.9, targetTime: 75 },
    sections: [
      { kind: 'path', length: 6, width: 6, variant: 'sand', coins: 2 },
      { kind: 'rotators', count: 2, speed: 1.6, pathWidth: 5.5 },
      { kind: 'disappearing', count: 4, delay: 0.8, size: 3, gap: 1.5 },
      { kind: 'checkpoint' },
      { kind: 'lasers', count: 3, period: 3.6 },
      { kind: 'moving', count: 3, axis: 'x', range: 4.5, period: 5 },
      { kind: 'checkpoint' },
      { kind: 'push', length: 10, width: 3.6, force: 12, period: 3.5 },
      { kind: 'collapsing', length: 10, width: 2.6, delay: 0.6 },
      { kind: 'swingers', count: 2, period: 3, pathWidth: 2.6 },
      { kind: 'path', length: 4, width: 5 },
    ],
  },
  {
    id: 'ocean-10',
    worldId: 'ocean',
    index: 9,
    name: 'Final Survival',
    description: 'The ultimate ocean gauntlet. Only true survivors make it.',
    difficulty: { widthScale: 0.8, gapScale: 1.15, speedScale: 1.25, spacingScale: 0.85, targetTime: 100 },
    sections: [
      { kind: 'path', length: 6, width: 6, variant: 'sand', coins: 2 },
      { kind: 'rotators', count: 3, speed: 1.6, pathWidth: 5.5 },
      { kind: 'stepping', count: 4, size: 2.8, gap: 2.2, zigzag: 1.6 },
      { kind: 'checkpoint' },
      { kind: 'disappearing', count: 5, delay: 0.7, size: 2.8, gap: 1.6 },
      { kind: 'lasers', count: 3, period: 3.4 },
      { kind: 'swingers', count: 3, period: 2.9, pathWidth: 2.4 },
      { kind: 'checkpoint' },
      { kind: 'moving', count: 3, axis: 'x', range: 5, period: 5 },
      { kind: 'ice', length: 8, width: 3.5, slip: 0.8 },
      { kind: 'gates', count: 2, period: 3.6 },
      { kind: 'push', length: 9, width: 3.6, force: 12, period: 3.2 },
      { kind: 'checkpoint' },
      { kind: 'collapsing', length: 12, width: 2.4, delay: 0.55 },
      { kind: 'falling', count: 4, interval: 3, pathWidth: 4.5 },
      { kind: 'moving', count: 2, axis: 'z', range: 5, period: 5.5 },
      { kind: 'path', length: 4, width: 5 },
    ],
  },
];

export const LEVELS_BY_WORLD: Record<WorldId, LevelDefinition[]> = {
  ocean: OCEAN_LEVELS,
  jungle: [],
  ice: [],
  lava: [],
  space: [],
};

export const getLevel = (worldId: WorldId, index: number): LevelDefinition | undefined =>
  LEVELS_BY_WORLD[worldId][index];

export const getLevelById = (id: string): LevelDefinition | undefined => {
  for (const list of Object.values(LEVELS_BY_WORLD)) {
    const found = list.find((l) => l.id === id);
    if (found) return found;
  }
  return undefined;
};
