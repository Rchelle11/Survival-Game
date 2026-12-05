import type { RapierRigidBody } from '@react-three/rapier';
import type { CollisionTarget } from '@react-three/rapier';
import { Vector3 } from 'three';
import type { SurfaceKind } from '../types/game';

/**
 * Tags attached to rigid bodies via `userData`, so physics queries and
 * collision events can tell what they touched.
 */
export interface BodyTag {
  kind: 'player' | 'platform' | 'hazard' | 'sensor';
  /** obstacle id, for obstacle-specific callbacks */
  id?: string;
  surface?: SurfaceKind;
  /** 0..1 grip removed when standing on this body */
  slip?: number;
  /** knockback strength when the player bumps into this hazard */
  knockback?: number;
}

export const PLAYER_TAG: BodyTag = { kind: 'player' };

export function tagOf(body: RapierRigidBody | undefined | null): BodyTag | undefined {
  return (body?.userData as BodyTag | undefined) ?? undefined;
}

export function isPlayer(target: CollisionTarget | undefined): boolean {
  return tagOf(target?.rigidBody)?.kind === 'player';
}

// ---------- moving platform velocity registry ----------
/**
 * Kinematic platforms publish their current velocity here every step, keyed
 * by rigid-body handle. The player adds the velocity of whatever it is
 * standing on, so it is carried along by moving platforms.
 */
const platformVelocity = new Map<number, Vector3>();

export const PlatformRegistry = {
  set(handle: number, v: Vector3) {
    let stored = platformVelocity.get(handle);
    if (!stored) {
      stored = new Vector3();
      platformVelocity.set(handle, stored);
    }
    stored.copy(v);
  },
  get(handle: number): Vector3 | undefined {
    return platformVelocity.get(handle);
  },
  remove(handle: number) {
    platformVelocity.delete(handle);
  },
};

// ---------- step listeners (obstacles react to the player landing on them) ----------
type LandListener = () => void;
const landListeners = new Map<string, LandListener>();
export const StepRegistry = {
  on(id: string, cb: LandListener) {
    landListeners.set(id, cb);
    return () => {
      if (landListeners.get(id) === cb) landListeners.delete(id);
    };
  },
  notify(id: string) {
    landListeners.get(id)?.();
  },
};

// ---------- player API exposed to obstacles ----------
export interface PlayerApi {
  /** knock the player away along a horizontal direction */
  knock: (dir: Vector3, strength: number, lift?: number) => void;
  /** add a continuous acceleration for this physics step (units/s²) */
  push: (accel: Vector3) => void;
  teleport: (x: number, y: number, z: number) => void;
}

let playerApi: PlayerApi | null = null;
export const PlayerBridge = {
  register(api: PlayerApi | null) {
    playerApi = api;
  },
  get api() {
    return playerApi;
  },
};

const tmp = new Vector3();
/** Knock the player away from a point (used by hazards in collision events). */
export function knockFromPoint(from: { x: number; y: number; z: number }, playerPos: { x: number; y: number; z: number }, strength: number) {
  tmp.set(playerPos.x - from.x, 0, playerPos.z - from.z);
  if (tmp.lengthSq() < 1e-4) tmp.set(0, 0, 1);
  tmp.normalize();
  playerApi?.knock(tmp, strength);
}
