import { useRef } from 'react';
import { useBeforePhysicsStep } from '@react-three/rapier';
import { useGameStore } from '../../store/gameStore';
import { runtime } from '../../systems/runtime';
import { PlayerBridge } from '../../systems/CollisionManager';
import type { BuiltLevel } from '../../types/game';

const RESPAWN_DELAY = 1.3;

/**
 * Advances the deterministic obstacle clock and level timer in lockstep with
 * physics (so pausing physics pauses everything), handles Time Attack limits
 * and the respawn sequence after a failure.
 */
export function GameLoop({ level }: { level: BuiltLevel }) {
  const respawnTimer = useRef(0);

  useBeforePhysicsStep((world) => {
    const dt = world.timestep;
    const store = useGameStore.getState();
    const status = store.status;

    if (status === 'playing' || status === 'respawning' || status === 'complete') runtime.clock += dt;
    if (status === 'playing') {
      runtime.elapsed += dt;
      if (store.mode === 'timeAttack' && runtime.elapsed >= level.difficulty.timeLimit) store.failAttempt('timeout');
    }

    if (status === 'respawning') {
      respawnTimer.current += dt;
      if (respawnTimer.current >= RESPAWN_DELAY) {
        respawnTimer.current = 0;
        if (store.lives > 0) {
          const [x, y, z] = store.checkpoint.pos;
          PlayerBridge.api?.teleport(x, y, z);
        }
        store.respawn();
      }
    } else {
      respawnTimer.current = 0;
    }
  });

  return null;
}
