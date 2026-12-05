// Shared type definitions for the whole game.

export type Vec3 = [number, number, number];

export type WorldId = 'ocean' | 'jungle' | 'ice' | 'lava' | 'space';

export type GameMode = 'classic' | 'timeAttack' | 'endless' | 'extreme' | 'daily';

export type Screen =
  | 'menu'
  | 'character'
  | 'worlds'
  | 'levels'
  | 'game'
  | 'rewards'
  | 'settings'
  | 'modes';

export type GameStatus = 'idle' | 'playing' | 'paused' | 'respawning' | 'complete' | 'gameover';

export type FailReason = 'fall' | 'laser' | 'timeout';

export type SurfaceKind = 'normal' | 'ice';

export type PlatformVariant = 'wood' | 'sand' | 'stone' | 'buoy' | 'start' | 'finish' | 'safe';

// ---------- Level elements (pure data, rendered by LevelRenderer) ----------

interface BaseElement {
  id: string;
  pos: Vec3;
}

export interface PlatformElement extends BaseElement {
  type: 'platform';
  size: Vec3;
  variant?: PlatformVariant;
}

export interface MovingPlatformElement extends BaseElement {
  type: 'moving';
  size: Vec3;
  /** offset from pos to the far end of the path */
  travel: Vec3;
  /** seconds for a full there-and-back cycle */
  period: number;
  phase: number;
}

export interface RotatingBarElement extends BaseElement {
  type: 'rotatingBar';
  length: number;
  /** radians per second (sign = direction) */
  speed: number;
  phase: number;
  /** height of the bar above the pivot base */
  height: number;
}

export interface SwingingElement extends BaseElement {
  type: 'swinging';
  /** rope length from pivot (pos) */
  length: number;
  /** max angle in radians */
  amplitude: number;
  period: number;
  phase: number;
  /** axis the pendulum swings across (x = swings left/right) */
  axis: 'x' | 'z';
}

export interface DisappearingElement extends BaseElement {
  type: 'disappearing';
  size: Vec3;
  /** seconds after being stepped on before vanishing */
  delay: number;
  /** seconds after vanishing before coming back */
  respawn: number;
}

export interface FallingElement extends BaseElement {
  type: 'falling';
  /** seconds per drop cycle */
  interval: number;
  /** seconds the warning marker is visible before impact */
  warn: number;
  phase: number;
  size: number;
}

export interface CollapsingElement extends BaseElement {
  type: 'collapsing';
  size: Vec3;
  planks: number;
  delay: number;
}

export interface SlipperyElement extends BaseElement {
  type: 'slippery';
  size: Vec3;
  /** 0..1, how much grip is removed */
  slip: number;
}

export interface PushElement extends BaseElement {
  type: 'push';
  size: Vec3;
  /** normalized horizontal push direction */
  dir: Vec3;
  force: number;
  period: number;
  activeRatio: number;
  phase: number;
}

export interface GateElement extends BaseElement {
  type: 'gate';
  width: number;
  period: number;
  openRatio: number;
  phase: number;
}

export interface LaserElement extends BaseElement {
  type: 'laser';
  width: number;
  height: number;
  period: number;
  activeRatio: number;
  phase: number;
}

export interface CheckpointElement extends BaseElement {
  type: 'checkpoint';
  index: number;
}

export interface CoinElement extends BaseElement {
  type: 'coin';
}

export interface FinishElement extends BaseElement {
  type: 'finish';
  size: Vec3;
}

export type LevelElement =
  | PlatformElement
  | MovingPlatformElement
  | RotatingBarElement
  | SwingingElement
  | DisappearingElement
  | FallingElement
  | CollapsingElement
  | SlipperyElement
  | PushElement
  | GateElement
  | LaserElement
  | CheckpointElement
  | CoinElement
  | FinishElement;

export type ElementType = LevelElement['type'];

// ---------- Level definitions (authoring format) ----------

export interface DifficultyConfig {
  /** multiplies default path widths */
  widthScale: number;
  /** multiplies gap lengths between platforms */
  gapScale: number;
  /** multiplies obstacle speeds */
  speedScale: number;
  /** spacing multiplier between repeated obstacles (lower = more frequent) */
  spacingScale: number;
  /** length of safe-zone platforms */
  safeZoneLength: number;
  /** seconds — target time for bonus / 3 stars */
  targetTime: number;
  /** seconds — limit in Time Attack mode */
  timeLimit: number;
}

export type SectionSpec =
  | { kind: 'path'; length: number; width?: number; variant?: PlatformVariant; coins?: number }
  | { kind: 'gap'; gap: number; length: number; width?: number }
  | { kind: 'stepping'; count: number; size: number; gap: number; zigzag?: number }
  | { kind: 'bridge'; length: number; width: number; coins?: number }
  | { kind: 'moving'; count: number; axis: 'x' | 'y' | 'z'; range: number; period: number; size?: number }
  | { kind: 'rotators'; count: number; length?: number; speed: number; pathWidth?: number }
  | { kind: 'swingers'; count: number; period: number; pathWidth?: number }
  | { kind: 'disappearing'; count: number; delay: number; size?: number; gap?: number }
  | { kind: 'falling'; count: number; interval: number; pathWidth?: number }
  | { kind: 'collapsing'; length: number; width: number; delay: number }
  | { kind: 'ice'; length: number; width: number; slip?: number }
  | { kind: 'push'; length: number; width: number; force: number; period: number }
  | { kind: 'gates'; count: number; period: number; pathWidth?: number }
  | { kind: 'lasers'; count: number; period: number; pathWidth?: number }
  | { kind: 'checkpoint' };

export interface LevelDefinition {
  id: string;
  worldId: WorldId;
  index: number; // 0-based
  name: string;
  description: string;
  difficulty: Partial<DifficultyConfig>;
  sections: SectionSpec[];
}

export interface BuiltLevel {
  def: LevelDefinition;
  difficulty: DifficultyConfig;
  elements: LevelElement[];
  start: Vec3;
  finishZ: number;
  killY: number;
  totalCoins: number;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

// ---------- Characters & cosmetics ----------

export type CosmeticSlot = 'hat' | 'hair' | 'glasses' | 'outfit' | 'shoes' | 'accessory';

export interface CosmeticItem {
  id: string;
  slot: CosmeticSlot;
  name: string;
  price: number;
  color?: string;
}

export interface CharacterDef {
  id: string;
  name: string;
  tagline: string;
  bodyColor: string;
  bellyColor: string;
  price: number;
  defaults: Partial<Record<CosmeticSlot, string>>;
}

export interface CharacterLoadout {
  characterId: string;
  bodyColor: string;
  hat: string;
  hair: string;
  glasses: string;
  outfit: string;
  shoes: string;
  accessory: string;
}

// ---------- Progress / save ----------

export interface LevelRecord {
  completed: boolean;
  stars: number;
  bestTime: number | null;
  /** best no-death clear achieved */
  flawless: boolean;
  plays: number;
}

export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface GameSettings {
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  muted: boolean;
  graphics: GraphicsQuality;
  cameraSensitivity: number; // 0.2..2
  controlSensitivity: number; // 0.5..1.5
  showFps: boolean;
}

export interface SaveData {
  version: number;
  coins: number;
  totalCoinsEarned: number;
  levels: Record<string, LevelRecord>;
  unlockedCharacters: string[];
  unlockedCosmetics: string[];
  loadout: CharacterLoadout;
  achievements: string[];
  settings: GameSettings;
  stats: { falls: number; jumps: number; levelsCleared: number };
}

export interface LevelResult {
  levelId: string;
  time: number;
  livesLost: number;
  coinsCollected: number;
  stars: number;
  coinsAwarded: number;
  breakdown: { label: string; amount: number }[];
  firstClear: boolean;
  newBestTime: boolean;
  nextLevelUnlocked: string | null;
  newAchievements: string[];
}
