import type { WorldId } from '../types/game';

export interface WorldTheme {
  skyTop: string;
  skyBottom: string;
  fog: string;
  ground: string; // ocean / lava / ice sheet colour
  groundDeep: string;
  sun: string;
  ambient: string;
  platform: { wood: string; sand: string; stone: string; safe: string; edge: string };
}

export interface WorldDef {
  id: WorldId;
  name: string;
  tagline: string;
  description: string;
  /** whether level content for this world has been built */
  playable: boolean;
  levelCount: number;
  /** gravity applied in this world (positive number, units/s²) */
  gravity: number;
  /** what the player falls into */
  hazardName: string;
  theme: WorldTheme;
  cardGradient: string;
  icon: string;
}

export const WORLDS: WorldDef[] = [
  {
    id: 'ocean',
    name: 'Ocean Adventure',
    tagline: 'Hop across a tropical lagoon',
    description:
      'Floating platforms, wobbly wooden bridges and spinning bars over a turquoise sea. Don’t get wet!',
    playable: true,
    levelCount: 10,
    gravity: 26,
    hazardName: 'water',
    theme: {
      skyTop: '#2b9fe8',
      skyBottom: '#c9f2ff',
      fog: '#bfeeff',
      ground: '#21c7d6',
      groundDeep: '#0a7fb5',
      sun: '#fff4d6',
      ambient: '#bfe9ff',
      platform: { wood: '#c98a4b', sand: '#f6dc9b', stone: '#a9c3cf', safe: '#7fe08a', edge: '#ffffff' },
    },
    cardGradient: 'linear-gradient(160deg,#5ee7ff 0%,#1fa2ff 55%,#1270d6 100%)',
    icon: '🌊',
  },
  {
    id: 'jungle',
    name: 'Jungle Adventure',
    tagline: 'Vines, logs and rope bridges',
    description: 'Swing past vines, dodge rolling rocks and cross rickety rope bridges deep in the jungle.',
    playable: false,
    levelCount: 10,
    gravity: 26,
    hazardName: 'river',
    theme: {
      skyTop: '#5cc27a',
      skyBottom: '#e2ffd0',
      fog: '#cdeec0',
      ground: '#3f8f5a',
      groundDeep: '#1e5a35',
      sun: '#fff1c2',
      ambient: '#d6ffd0',
      platform: { wood: '#9a6331', sand: '#c9a86a', stone: '#8ea07f', safe: '#b4f07a', edge: '#f6ffe8' },
    },
    cardGradient: 'linear-gradient(160deg,#a8f07a 0%,#3fbf6a 55%,#16804a 100%)',
    icon: '🌴',
  },
  {
    id: 'ice',
    name: 'Ice Adventure',
    tagline: 'Slippery peaks and frozen lakes',
    description: 'Slide across frozen lakes, avoid falling icicles and brave the snowstorm.',
    playable: false,
    levelCount: 10,
    gravity: 26,
    hazardName: 'icy water',
    theme: {
      skyTop: '#8ec5ff',
      skyBottom: '#f2fbff',
      fog: '#e6f4ff',
      ground: '#b7e3ff',
      groundDeep: '#6aa9df',
      sun: '#ffffff',
      ambient: '#e8f4ff',
      platform: { wood: '#8aa8c8', sand: '#f4fbff', stone: '#c8dff0', safe: '#c6f3ff', edge: '#ffffff' },
    },
    cardGradient: 'linear-gradient(160deg,#ffffff 0%,#a9dcff 55%,#5aa2e6 100%)',
    icon: '❄️',
  },
  {
    id: 'lava',
    name: 'Lava Adventure',
    tagline: 'Hot rocks and fire bars',
    description: 'Erupting volcanoes, crumbling rocks and blazing fire bars above rivers of lava.',
    playable: false,
    levelCount: 10,
    gravity: 26,
    hazardName: 'lava',
    theme: {
      skyTop: '#3a1a2e',
      skyBottom: '#ff8a4a',
      fog: '#6b2a2a',
      ground: '#ff5a1f',
      groundDeep: '#a11d0b',
      sun: '#ffc48a',
      ambient: '#ff9a6a',
      platform: { wood: '#5a4040', sand: '#7a5a50', stone: '#4a3a3a', safe: '#ffb15a', edge: '#ffd08a' },
    },
    cardGradient: 'linear-gradient(160deg,#ffcf5a 0%,#ff6a2a 55%,#a3160f 100%)',
    icon: '🌋',
  },
  {
    id: 'space',
    name: 'Space Adventure',
    tagline: 'Low gravity among the stars',
    description: 'Float through space stations, dodge laser grids and leap across energy bridges.',
    playable: false,
    levelCount: 10,
    gravity: 12,
    hazardName: 'the void',
    theme: {
      skyTop: '#05061a',
      skyBottom: '#2a1660',
      fog: '#120a30',
      ground: '#1a0f40',
      groundDeep: '#05061a',
      sun: '#d7d0ff',
      ambient: '#6a5acd',
      platform: { wood: '#4a4f7a', sand: '#6b72b0', stone: '#3a3f66', safe: '#5affd5', edge: '#9af6ff' },
    },
    cardGradient: 'linear-gradient(160deg,#8a6bff 0%,#3a2a9a 55%,#0c0a2a 100%)',
    icon: '🪐',
  },
];

export const getWorld = (id: WorldId): WorldDef => WORLDS.find((w) => w.id === id) ?? WORLDS[0];
