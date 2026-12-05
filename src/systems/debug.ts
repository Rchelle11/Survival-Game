import { useGameStore } from '../store/gameStore';
import { runtime } from './runtime';
import { buildLevel } from './LevelManager';
import { getLevel } from '../data/levels';
import { PlayerBridge } from './CollisionManager';

/**
 * Exposes game internals on `window.__game` for automated browser tests and
 * debugging from the console. Read-only helpers plus a teleport.
 */
export function installDebugHook() {
  (window as unknown as { __game: unknown }).__game = {
    store: useGameStore,
    runtime,
    level: (worldId: 'ocean', index: number) => buildLevel(getLevel(worldId, index)!),
    teleport: (x: number, y: number, z: number) => PlayerBridge.api?.teleport(x, y, z),
  };
}
