import { create } from 'zustand';
import type {
  CharacterLoadout,
  FailReason,
  GameMode,
  GameSettings,
  GameStatus,
  LevelResult,
  SaveData,
  Screen,
  Vec3,
  WorldId,
} from '../types/game';
import { clearSave, createDefaultSave, loadSave, writeSave } from '../systems/SaveManager';
import { calculateRewards } from '../systems/RewardManager';
import { buildLevel, levelKey } from '../systems/LevelManager';
import { getLevel, LEVELS_BY_WORLD } from '../data/levels';
import { getWorld } from '../data/worlds';
import { ACHIEVEMENTS } from '../data/achievements';
import { AudioManager } from '../systems/AudioManager';
import { runtime, resetRuntime } from '../systems/runtime';
import { clearBufferedActions, clearInput } from '../systems/input';

export const STARTING_LIVES = 3;

interface SessionState {
  worldId: WorldId;
  levelIndex: number;
  mode: GameMode;
  status: GameStatus;
  lives: number;
  livesLost: number;
  collectedCoins: Record<string, true>;
  coinCount: number;
  checkpoint: { index: number; pos: Vec3 };
  /** bumps whenever obstacles that react to the player must reset (respawn) */
  resetToken: number;
  /** bumps on full restart: remounts the whole physics scene */
  attemptId: number;
  lastFail: FailReason | null;
  result: LevelResult | null;
}

interface GameStore extends SessionState {
  screen: Screen;
  save: SaveData;
  settingsOpen: boolean;
  toast: string | null;
  /** menu selections */
  selectedMode: GameMode;
  selectedWorld: WorldId;
  selectMode: (m: GameMode) => void;
  selectWorld: (w: WorldId) => void;

  navigate: (screen: Screen) => void;
  openSettings: (open: boolean) => void;
  showToast: (msg: string | null) => void;

  // session
  startLevel: (worldId: WorldId, index: number, mode?: GameMode) => void;
  restartLevel: () => void;
  nextLevel: () => void;
  quitToMenu: (screen?: Screen) => void;
  pause: () => void;
  resume: () => void;
  collectCoin: (id: string) => void;
  reachCheckpoint: (index: number, pos: Vec3) => void;
  failAttempt: (reason: FailReason) => boolean;
  respawn: () => void;
  completeLevel: () => void;
  recordJump: () => void;

  // progression / customisation
  isLevelUnlocked: (worldId: WorldId, index: number) => boolean;
  isWorldUnlocked: (worldId: WorldId) => boolean;
  updateSettings: (patch: Partial<GameSettings>) => void;
  setLoadout: (patch: Partial<CharacterLoadout>) => void;
  purchase: (key: string, price: number) => boolean;
  resetProgress: () => void;
}

const freshSession = (worldId: WorldId, levelIndex: number, mode: GameMode, attemptId: number): SessionState => {
  const def = getLevel(worldId, levelIndex);
  const start: Vec3 = def ? buildLevel(def, mode).start : [0, 1.2, 1.5];
  return {
    worldId,
    levelIndex,
    mode,
    status: 'playing',
    lives: STARTING_LIVES,
    livesLost: 0,
    collectedCoins: {},
    coinCount: 0,
    checkpoint: { index: 0, pos: start },
    resetToken: 0,
    attemptId,
    lastFail: null,
    result: null,
  };
};

function evaluateAchievements(save: SaveData): { save: SaveData; unlocked: string[] } {
  const unlocked: string[] = [];
  let coins = save.coins;
  let total = save.totalCoinsEarned;
  for (const a of ACHIEVEMENTS) {
    if (!save.achievements.includes(a.id) && a.check(save)) {
      unlocked.push(a.id);
      coins += a.reward;
      total += a.reward;
    }
  }
  if (!unlocked.length) return { save, unlocked };
  return {
    save: { ...save, coins, totalCoinsEarned: total, achievements: [...save.achievements, ...unlocked] },
    unlocked,
  };
}

const initialSave = loadSave();

export const useGameStore = create<GameStore>((set, get) => ({
  screen: 'menu',
  save: initialSave,
  settingsOpen: false,
  toast: null,
  selectedMode: 'classic',
  selectedWorld: 'ocean',
  selectMode: (selectedMode) => set({ selectedMode }),
  selectWorld: (selectedWorld) => set({ selectedWorld }),
  ...freshSession('ocean', 0, 'classic', 0),
  status: 'idle',

  navigate: (screen) => set({ screen }),
  openSettings: (open) => set({ settingsOpen: open }),
  showToast: (toast) => set({ toast }),

  startLevel: (worldId, index, mode = 'classic') => {
    const def = getLevel(worldId, index);
    if (!def || !get().isLevelUnlocked(worldId, index)) return;
    resetRuntime();
    clearInput();
    set({ ...freshSession(worldId, index, mode, get().attemptId + 1), screen: 'game', settingsOpen: false });
  },

  restartLevel: () => {
    const { worldId, levelIndex, mode } = get();
    resetRuntime();
    clearInput();
    set({ ...freshSession(worldId, levelIndex, mode, get().attemptId + 1), settingsOpen: false });
  },

  nextLevel: () => {
    const { worldId, levelIndex, mode } = get();
    const next = levelIndex + 1;
    if (next < LEVELS_BY_WORLD[worldId].length && get().isLevelUnlocked(worldId, next)) {
      get().startLevel(worldId, next, mode);
    } else {
      get().quitToMenu('levels');
    }
  },

  quitToMenu: (screen = 'menu') => {
    clearInput();
    set({ screen, status: 'idle', settingsOpen: false });
  },

  pause: () => {
    if (get().status === 'playing' || get().status === 'respawning') {
      clearInput();
      set({ status: 'paused' });
    }
  },
  resume: () => {
    if (get().status === 'paused') set({ status: 'playing', settingsOpen: false });
  },

  collectCoin: (id) => {
    const s = get();
    if (s.collectedCoins[id] || (s.status !== 'playing' && s.status !== 'respawning')) return;
    AudioManager.play('coin');
    set({ collectedCoins: { ...s.collectedCoins, [id]: true }, coinCount: s.coinCount + 1 });
  },

  reachCheckpoint: (index, pos) => {
    const s = get();
    if (s.status !== 'playing' || index <= s.checkpoint.index) return;
    AudioManager.play('checkpoint');
    set({ checkpoint: { index, pos }, toast: 'Checkpoint!' });
  },

  /** Returns true if this call registered the failure (prevents duplicate deductions). */
  failAttempt: (reason) => {
    const s = get();
    if (s.status !== 'playing') return false;
    const lives = reason === 'timeout' ? 0 : Math.max(0, s.lives - 1);
    const save = { ...s.save, stats: { ...s.save.stats, falls: s.save.stats.falls + (reason === 'fall' ? 1 : 0) } };
    const ach = evaluateAchievements(save);
    writeSave(ach.save);
    AudioManager.play(reason === 'laser' ? 'zap' : 'fall');
    set({
      status: 'respawning',
      lives,
      livesLost: s.livesLost + 1,
      lastFail: reason,
      save: ach.save,
      toast: ach.unlocked.length ? `Achievement: ${ACHIEVEMENTS.find((a) => a.id === ach.unlocked[0])?.name}` : null,
    });
    return true;
  },

  respawn: () => {
    const s = get();
    if (s.status !== 'respawning') return;
    if (s.lives <= 0) {
      AudioManager.play('gameover');
      set({ status: 'gameover' });
      return;
    }
    clearBufferedActions();
    set({ status: 'playing', resetToken: s.resetToken + 1 });
  },

  completeLevel: () => {
    const s = get();
    if (s.status !== 'playing') return; // guard: finish trigger fires once
    const def = getLevel(s.worldId, s.levelIndex);
    if (!def) return;
    const built = buildLevel(def, s.mode);
    const key = levelKey(s.worldId, s.levelIndex);
    const time = Math.round(runtime.elapsed * 100) / 100;
    const prev = s.save.levels[key];
    const outcome = calculateRewards(
      { time, livesLost: s.livesLost, coinsCollected: s.coinCount, targetTime: built.difficulty.targetTime },
      prev,
    );
    let save: SaveData = {
      ...s.save,
      coins: s.save.coins + outcome.coins,
      totalCoinsEarned: s.save.totalCoinsEarned + outcome.coins,
      levels: { ...s.save.levels, [key]: outcome.record },
      stats: { ...s.save.stats, levelsCleared: s.save.stats.levelsCleared + 1 },
    };
    const ach = evaluateAchievements(save);
    save = ach.save;
    writeSave(save, true);

    const nextIndex = s.levelIndex + 1;
    const hasNext = nextIndex < LEVELS_BY_WORLD[s.worldId].length;
    const result: LevelResult = {
      levelId: key,
      time,
      livesLost: s.livesLost,
      coinsCollected: s.coinCount,
      stars: outcome.stars,
      coinsAwarded: outcome.coins,
      breakdown: outcome.breakdown,
      firstClear: outcome.firstClear,
      newBestTime: outcome.newBestTime,
      nextLevelUnlocked: hasNext && outcome.firstClear ? levelKey(s.worldId, nextIndex) : null,
      newAchievements: ach.unlocked,
    };
    AudioManager.play('victory');
    set({ status: 'complete', save, result });
  },

  recordJump: () => {
    // stats are saved lazily (on next write) to avoid writes on every jump
    const s = get().save;
    s.stats.jumps += 1;
  },

  isLevelUnlocked: (worldId, index) => {
    if (!get().isWorldUnlocked(worldId)) return false;
    if (index === 0) return true;
    return !!get().save.levels[levelKey(worldId, index - 1)]?.completed;
  },

  isWorldUnlocked: (worldId) => getWorld(worldId).playable,

  updateSettings: (patch) => {
    const save = { ...get().save, settings: { ...get().save.settings, ...patch } };
    const st = save.settings;
    AudioManager.setVolumes(st.musicVolume, st.sfxVolume, st.muted);
    writeSave(save);
    set({ save });
  },

  setLoadout: (patch) => {
    const save = { ...get().save, loadout: { ...get().save.loadout, ...patch } };
    writeSave(save);
    set({ save });
  },

  purchase: (key, price) => {
    const s = get().save;
    const list = key.startsWith('char:') ? s.unlockedCharacters : s.unlockedCosmetics;
    const id = key.startsWith('char:') ? key.slice(5) : key;
    if (list.includes(id)) return true;
    if (s.coins < price) return false;
    const save: SaveData = key.startsWith('char:')
      ? { ...s, coins: s.coins - price, unlockedCharacters: [...s.unlockedCharacters, id] }
      : { ...s, coins: s.coins - price, unlockedCosmetics: [...s.unlockedCosmetics, id] };
    writeSave(save, true);
    AudioManager.play('unlock');
    set({ save });
    return true;
  },

  resetProgress: () => {
    clearSave();
    const fresh = createDefaultSave();
    // keep the player's audio/graphics settings — they asked to reset progress
    fresh.settings = { ...get().save.settings };
    writeSave(fresh, true);
    set({ save: fresh, screen: 'menu', status: 'idle' });
  },
}));
