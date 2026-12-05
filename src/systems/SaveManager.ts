import type { CharacterLoadout, GameSettings, LevelRecord, SaveData } from '../types/game';
import { defaultUnlockedCosmetics, loadoutForCharacter, CHARACTERS } from '../data/characters';

const STORAGE_KEY = 'survival-game-save';
export const SAVE_VERSION = 1;

export const DEFAULT_SETTINGS: GameSettings = {
  musicVolume: 0.5,
  sfxVolume: 0.8,
  muted: false,
  graphics: 'medium',
  cameraSensitivity: 1,
  controlSensitivity: 1,
  showFps: false,
};

export function createDefaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    coins: 0,
    totalCoinsEarned: 0,
    levels: {},
    unlockedCharacters: CHARACTERS.filter((c) => c.price === 0).map((c) => c.id),
    unlockedCosmetics: defaultUnlockedCosmetics(),
    loadout: loadoutForCharacter('bubbles'),
    achievements: [],
    settings: { ...DEFAULT_SETTINGS },
    stats: { falls: 0, jumps: 0, levelsCleared: 0 },
  };
}

// ---- validation helpers: never trust what comes out of storage ----
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, fallback: number, min = -Infinity, max = Infinity) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
const str = (v: unknown, fallback: string) => (typeof v === 'string' && v.length < 64 ? v : fallback);
const strArr = (v: unknown, fallback: string[]) =>
  Array.isArray(v) ? Array.from(new Set(v.filter((x): x is string => typeof x === 'string'))) : fallback;

function sanitizeLevel(v: unknown): LevelRecord | null {
  if (!isObj(v)) return null;
  return {
    completed: v.completed === true,
    stars: Math.round(num(v.stars, 0, 0, 3)),
    bestTime: v.bestTime === null || v.bestTime === undefined ? null : num(v.bestTime, 0, 0, 36000) || null,
    flawless: v.flawless === true,
    plays: Math.round(num(v.plays, 0, 0, 1e7)),
  };
}

function sanitizeSettings(v: unknown): GameSettings {
  const d = DEFAULT_SETTINGS;
  if (!isObj(v)) return { ...d };
  const g = v.graphics;
  return {
    musicVolume: num(v.musicVolume, d.musicVolume, 0, 1),
    sfxVolume: num(v.sfxVolume, d.sfxVolume, 0, 1),
    muted: v.muted === true,
    graphics: g === 'low' || g === 'medium' || g === 'high' ? g : d.graphics,
    cameraSensitivity: num(v.cameraSensitivity, d.cameraSensitivity, 0.2, 2),
    controlSensitivity: num(v.controlSensitivity, d.controlSensitivity, 0.5, 1.5),
    showFps: v.showFps === true,
  };
}

function sanitizeLoadout(v: unknown, fallback: CharacterLoadout): CharacterLoadout {
  if (!isObj(v)) return fallback;
  return {
    characterId: str(v.characterId, fallback.characterId),
    bodyColor: /^#[0-9a-f]{6}$/i.test(String(v.bodyColor)) ? String(v.bodyColor) : fallback.bodyColor,
    hat: str(v.hat, fallback.hat),
    hair: str(v.hair, fallback.hair),
    glasses: str(v.glasses, fallback.glasses),
    outfit: str(v.outfit, fallback.outfit),
    shoes: str(v.shoes, fallback.shoes),
    accessory: str(v.accessory, fallback.accessory),
  };
}

/** Merge arbitrary (possibly corrupted or old) data onto a fresh default save. */
export function sanitizeSave(raw: unknown): SaveData {
  const base = createDefaultSave();
  if (!isObj(raw)) return base;
  const levels: Record<string, LevelRecord> = {};
  if (isObj(raw.levels)) {
    for (const [k, v] of Object.entries(raw.levels)) {
      const rec = sanitizeLevel(v);
      if (rec && /^[a-z]+-\d+$/.test(k)) levels[k] = rec;
    }
  }
  const stats = isObj(raw.stats) ? raw.stats : {};
  return {
    version: SAVE_VERSION,
    coins: Math.floor(num(raw.coins, 0, 0, 1e9)),
    totalCoinsEarned: Math.floor(num(raw.totalCoinsEarned, 0, 0, 1e9)),
    levels,
    // always keep the free defaults unlocked even if an old save lacks them
    unlockedCharacters: Array.from(new Set([...base.unlockedCharacters, ...strArr(raw.unlockedCharacters, [])])),
    unlockedCosmetics: Array.from(new Set([...base.unlockedCosmetics, ...strArr(raw.unlockedCosmetics, [])])),
    loadout: sanitizeLoadout(raw.loadout, base.loadout),
    achievements: strArr(raw.achievements, []),
    settings: sanitizeSettings(raw.settings),
    stats: {
      falls: Math.floor(num(stats.falls, 0, 0, 1e9)),
      jumps: Math.floor(num(stats.jumps, 0, 0, 1e9)),
      levelsCleared: Math.floor(num(stats.levelsCleared, 0, 0, 1e9)),
    },
  };
}

export function loadSave(): SaveData {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    if (!text) return createDefaultSave();
    return sanitizeSave(JSON.parse(text));
  } catch (err) {
    console.warn('[SaveManager] Save data unreadable, starting fresh.', err);
    return createDefaultSave();
  }
}

let pending: number | undefined;
/** Debounced write so rapid updates (sliders) don't hammer storage. */
export function writeSave(data: SaveData, immediate = false) {
  const doWrite = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (err) {
      console.warn('[SaveManager] Could not write save.', err);
    }
  };
  if (pending !== undefined) window.clearTimeout(pending);
  if (immediate) {
    pending = undefined;
    doWrite();
  } else {
    pending = window.setTimeout(doWrite, 250);
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
