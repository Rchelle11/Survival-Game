import type {
  BuiltLevel,
  DifficultyConfig,
  GameMode,
  LevelDefinition,
  LevelElement,
  PlatformVariant,
  SectionSpec,
  Vec3,
} from '../types/game';
import { fairGap, fairSize, fairWidth, resolveDifficulty } from './DifficultyManager';
import { OBSTACLE_DEFAULTS } from '../data/obstacles';

/**
 * Turns a declarative LevelDefinition into concrete, positioned level elements.
 * The course runs from the start platform at z = 0 toward negative Z.
 * All platform tops sit at y = 0 unless an obstacle moves them.
 */
class CourseBuilder {
  private cursor = 0; // z of the leading edge of the course
  private n = 0;
  readonly elements: LevelElement[] = [];
  private checkpointIndex = 0;
  minX = -6;
  maxX = 6;

  constructor(private d: DifficultyConfig) {}

  private id(prefix: string) {
    this.n += 1;
    return `${prefix}-${this.n}`;
  }

  private trackX(x: number, halfWidth: number) {
    this.minX = Math.min(this.minX, x - halfWidth);
    this.maxX = Math.max(this.maxX, x + halfWidth);
  }

  get z() {
    return this.cursor;
  }

  advance(dz: number) {
    this.cursor -= dz;
  }

  platform(x: number, length: number, width: number, variant: PlatformVariant = 'stone', thickness = 1) {
    const z = this.cursor - length / 2;
    this.elements.push({
      type: 'platform',
      id: this.id('platform'),
      pos: [x, -thickness / 2, z],
      size: [width, thickness, length],
      variant,
    });
    this.trackX(x, width / 2);
    this.cursor -= length;
    return z;
  }

  coinsAlong(count: number, fromZ: number, toZ: number, x = 0) {
    for (let i = 0; i < count; i++) {
      const t = (i + 1) / (count + 1);
      this.elements.push({ type: 'coin', id: this.id('coin'), pos: [x, 1.1, fromZ + (toZ - fromZ) * t] });
    }
  }

  coin(pos: Vec3) {
    this.elements.push({ type: 'coin', id: this.id('coin'), pos });
  }

  section(s: SectionSpec) {
    const d = this.d;
    const D = OBSTACLE_DEFAULTS;
    switch (s.kind) {
      case 'path': {
        const start = this.cursor;
        this.platform(0, s.length, fairWidth(s.width ?? 6, d), s.variant ?? 'stone');
        if (s.coins) this.coinsAlong(s.coins, start, this.cursor);
        break;
      }
      case 'gap': {
        this.advance(fairGap(s.gap, d));
        const start = this.cursor;
        this.platform(0, s.length, fairWidth(s.width ?? 6, d), 'sand');
        this.coinsAlong(1, start, this.cursor);
        break;
      }
      case 'stepping': {
        for (let i = 0; i < s.count; i++) {
          this.advance(fairGap(s.gap, d));
          const size = fairSize(s.size, d);
          const x = s.zigzag ? (i % 2 === 0 ? -1 : 1) * s.zigzag : 0;
          const z = this.platform(x, size, size, 'buoy', 0.8);
          if (i % 2 === 1) this.coin([x, 1.1, z]);
        }
        break;
      }
      case 'bridge': {
        this.advance(0.05);
        const start = this.cursor;
        this.platform(0, s.length, fairWidth(s.width, d), 'wood', 0.4);
        if (s.coins) this.coinsAlong(s.coins, start, this.cursor);
        break;
      }
      case 'moving': {
        const size = fairSize(s.size ?? 3.5, d);
        const period = s.period / d.speedScale;
        for (let i = 0; i < s.count; i++) {
          const phase = i * 0.33;
          if (s.axis === 'z') {
            const range = s.range;
            this.advance(0.15);
            const z = this.cursor - size / 2;
            this.elements.push({
              type: 'moving',
              id: this.id('moving'),
              pos: [0, -0.4, z],
              size: [size, 0.8, size],
              travel: [0, 0, -range],
              period,
              phase,
            });
            this.cursor = z - range - size / 2 - 0.15;
            this.trackX(0, size / 2);
            // A small landing pad between consecutive forward movers
            if (i < s.count - 1) this.platform(0, 2.4, fairWidth(4, d), 'buoy', 0.8);
          } else if (s.axis === 'x') {
            this.advance(fairGap(1.4, d));
            const z = this.cursor - size / 2;
            this.elements.push({
              type: 'moving',
              id: this.id('moving'),
              pos: [-s.range / 2, -0.4, z],
              size: [size, 0.8, size],
              travel: [s.range, 0, 0],
              period,
              phase,
            });
            this.coin([0, 1.1, z]);
            this.cursor = z - size / 2;
            this.trackX(0, s.range / 2 + size / 2);
          } else {
            this.advance(fairGap(1.2, d));
            const z = this.cursor - size / 2;
            this.elements.push({
              type: 'moving',
              id: this.id('moving'),
              pos: [0, -0.4 - s.range / 2, z],
              size: [size, 0.8, size],
              travel: [0, s.range, 0],
              period,
              phase,
            });
            this.cursor = z - size / 2;
            this.trackX(0, size / 2);
          }
        }
        // z-movers already end flush with the next piece; others need a landing gap
        if (s.axis !== 'z') this.advance(fairGap(1.2, d));
        break;
      }
      case 'rotators': {
        const width = fairWidth(s.pathWidth ?? 6, d);
        const spacing = Math.max(width + 1.5, 7 * d.spacingScale);
        const start = this.cursor;
        this.platform(0, spacing * s.count + 2, width, 'stone');
        for (let i = 0; i < s.count; i++) {
          const z = start - 1 - spacing * (i + 0.5);
          this.elements.push({
            type: 'rotatingBar',
            id: this.id('rotator'),
            pos: [0, 0, z],
            length: s.length ?? width,
            speed: s.speed * d.speedScale * (i % 2 === 0 ? 1 : -1),
            phase: i * 0.9,
            height: D.rotatingBar.height,
          });
        }
        break;
      }
      case 'swingers': {
        const width = fairWidth(s.pathWidth ?? 3, d);
        const spacing = 6 * d.spacingScale;
        const start = this.cursor;
        this.platform(0, spacing * s.count + 2, width, 'wood', 0.6);
        for (let i = 0; i < s.count; i++) {
          const z = start - 1 - spacing * (i + 0.5);
          this.elements.push({
            type: 'swinging',
            id: this.id('swing'),
            pos: [0, D.swinging.length + 1.0, z],
            length: D.swinging.length,
            amplitude: D.swinging.amplitude,
            period: s.period / d.speedScale,
            phase: i * 0.5,
            axis: 'x',
          });
          this.coin([0, 1.1, z - spacing * 0.35]);
        }
        break;
      }
      case 'disappearing': {
        const size = fairSize(s.size ?? 3, d);
        for (let i = 0; i < s.count; i++) {
          this.advance(fairGap(s.gap ?? 1.2, d));
          const x = (i % 3) - 1;
          const z = this.cursor - size / 2;
          this.elements.push({
            type: 'disappearing',
            id: this.id('vanish'),
            pos: [x * 0.8, -0.35, z],
            size: [size, 0.7, size],
            delay: s.delay,
            respawn: D.disappearing.respawn,
          });
          if (i % 2 === 0) this.coin([x * 0.8, 1.1, z]);
          this.trackX(x, size / 2);
          this.cursor = z - size / 2;
        }
        this.advance(fairGap(1.2, d));
        break;
      }
      case 'falling': {
        const width = fairWidth(s.pathWidth ?? 5, d);
        const spacing = 5 * d.spacingScale;
        const start = this.cursor;
        this.platform(0, spacing * s.count + 2, width, 'stone');
        for (let i = 0; i < s.count; i++) {
          const x = ((i % 3) - 1) * width * 0.22;
          const z = start - 1 - spacing * (i + 0.5);
          this.elements.push({
            type: 'falling',
            id: this.id('falling'),
            pos: [x, 0, z],
            interval: s.interval / d.speedScale,
            warn: D.falling.warn,
            phase: i * 0.37,
            size: D.falling.size,
          });
        }
        this.coinsAlong(s.count, start, this.cursor, 0);
        break;
      }
      case 'collapsing': {
        this.advance(0.05);
        const width = fairWidth(s.width, d);
        const z = this.cursor - s.length / 2;
        this.elements.push({
          type: 'collapsing',
          id: this.id('collapse'),
          pos: [0, -0.2, z],
          size: [width, 0.4, s.length],
          planks: Math.max(4, Math.round(s.length / 1.25)),
          delay: s.delay,
        });
        this.coinsAlong(2, this.cursor, this.cursor - s.length);
        this.trackX(0, width / 2);
        this.cursor -= s.length + 0.05;
        break;
      }
      case 'ice': {
        const width = fairWidth(s.width, d);
        const z = this.cursor - s.length / 2;
        this.elements.push({
          type: 'slippery',
          id: this.id('ice'),
          pos: [0, -0.4, z],
          size: [width, 0.8, s.length],
          slip: s.slip ?? D.slippery.slip,
        });
        this.coinsAlong(2, this.cursor, this.cursor - s.length);
        this.trackX(0, width / 2);
        this.cursor -= s.length;
        break;
      }
      case 'push': {
        const width = fairWidth(s.width, d);
        const start = this.cursor;
        const z = this.platform(0, s.length, width, 'stone');
        const dir: Vec3 = this.n % 2 === 0 ? [1, 0, 0] : [-1, 0, 0];
        this.elements.push({
          type: 'push',
          id: this.id('push'),
          pos: [0, 1, z],
          size: [width, 2, s.length - 1],
          dir,
          force: s.force * d.speedScale,
          period: s.period / d.speedScale,
          activeRatio: D.push.activeRatio,
          phase: 0,
        });
        this.coinsAlong(2, start, this.cursor);
        break;
      }
      case 'gates': {
        const width = fairWidth(s.pathWidth ?? 5, d);
        const spacing = 6 * d.spacingScale;
        const start = this.cursor;
        this.platform(0, spacing * s.count + 2, width, 'stone');
        for (let i = 0; i < s.count; i++) {
          this.elements.push({
            type: 'gate',
            id: this.id('gate'),
            pos: [0, 0, start - 1 - spacing * (i + 0.5)],
            width,
            period: s.period / d.speedScale,
            openRatio: D.gate.openRatio,
            phase: i * 0.5,
          });
        }
        this.coinsAlong(s.count, start, this.cursor);
        break;
      }
      case 'lasers': {
        const width = fairWidth(s.pathWidth ?? 5, d);
        const spacing = 6.5 * d.spacingScale;
        const start = this.cursor;
        this.platform(0, spacing * s.count + 2, width, 'stone');
        for (let i = 0; i < s.count; i++) {
          this.elements.push({
            type: 'laser',
            id: this.id('laser'),
            pos: [0, 0, start - 1 - spacing * (i + 0.5)],
            width,
            height: D.laser.height,
            period: s.period / Math.min(d.speedScale, 1.15),
            activeRatio: D.laser.activeRatio,
            phase: i * 0.33,
          });
        }
        this.coinsAlong(s.count, start, this.cursor);
        break;
      }
      case 'checkpoint': {
        this.advance(fairGap(1.0, d));
        const z = this.platform(0, d.safeZoneLength, 6, 'safe');
        this.checkpointIndex += 1;
        this.elements.push({ type: 'checkpoint', id: this.id('checkpoint'), pos: [0, 0, z], index: this.checkpointIndex });
        // no trailing gap: the next section decides its own spacing
        break;
      }
    }
  }
}

const levelCache = new Map<string, BuiltLevel>();

export function buildLevel(def: LevelDefinition, mode: GameMode = 'classic'): BuiltLevel {
  const key = `${def.id}:${mode}`;
  const cached = levelCache.get(key);
  if (cached) return cached;

  const difficulty = resolveDifficulty(def, mode);
  const b = new CourseBuilder(difficulty);

  // Start platform: 8 x 8, top at y = 0, centred at z = 0
  b.advance(-4); // move cursor to the back edge (z = +4)
  b.platform(0, 8, 8, 'start');

  for (const section of def.sections) b.section(section);

  // Finish platform: joined directly (gaps narrower than the player capsule can wedge it)
  const finishZ = b.platform(0, 8, 8, 'finish');
  b.elements.push({ type: 'finish', id: 'finish', pos: [0, 1.5, finishZ], size: [7, 3, 4] });

  const totalCoins = b.elements.filter((e) => e.type === 'coin').length;
  const built: BuiltLevel = {
    def,
    difficulty,
    elements: b.elements,
    start: [0, 1.2, 1.5],
    finishZ,
    killY: -3.2,
    totalCoins,
    bounds: { minX: b.minX, maxX: b.maxX, minZ: finishZ - 4, maxZ: 4 },
  };
  levelCache.set(key, built);
  return built;
}

/** Progress along the course, 0 at start, 1 at the finish. */
export function courseProgress(level: BuiltLevel, z: number): number {
  const startZ = level.start[2];
  const t = (startZ - z) / (startZ - level.finishZ);
  return Math.min(1, Math.max(0, t));
}

export function levelKey(worldId: string, index: number) {
  return `${worldId}-${index + 1}`;
}
