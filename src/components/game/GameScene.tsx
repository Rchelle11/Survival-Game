import { Suspense, useMemo } from 'react';
import { Physics } from '@react-three/rapier';
import { useGameStore } from '../../store/gameStore';
import { buildLevel } from '../../systems/LevelManager';
import { getLevel } from '../../data/levels';
import { getWorld } from '../../data/worlds';
import { runtime } from '../../systems/runtime';
import { Player, PlayerObjectRef } from './Player';
import { CameraController } from './CameraController';
import { LevelRenderer } from './LevelRenderer';
import { GameLoop } from './GameLoop';
import { Effects } from './Effects';
import { ThemeContext } from './ThemeContext';
import { WorldEnvironment } from '../worlds/WorldEnvironment';
import { Lights } from '../worlds/common';

/** Everything inside the 3D canvas for an active level. */
export function GameScene() {
  const worldId = useGameStore((s) => s.worldId);
  const levelIndex = useGameStore((s) => s.levelIndex);
  const mode = useGameStore((s) => s.mode);
  const attemptId = useGameStore((s) => s.attemptId);
  const status = useGameStore((s) => s.status);
  const quality = useGameStore((s) => s.save.settings.graphics);

  const world = getWorld(worldId);
  const level = useMemo(() => {
    const def = getLevel(worldId, levelIndex);
    return def ? buildLevel(def, mode) : null;
  }, [worldId, levelIndex, mode]);

  if (!level) return null;
  const paused = status === 'paused' || status === 'gameover' || status === 'idle';

  return (
    <ThemeContext.Provider value={world.theme}>
      <WorldEnvironment worldId={worldId} theme={world.theme} quality={quality} bounds={level.bounds} />
      <Lights theme={world.theme} quality={quality} follow={() => PlayerObjectRef.current?.position ?? runtime.playerPos} />
      <Suspense fallback={null}>
        {/* key = attemptId: a restart rebuilds the physics world from scratch */}
        <Physics key={attemptId} gravity={[0, -world.gravity, 0]} paused={paused} updatePriority={-50} timeStep={1 / 60}>
          <GameLoop level={level} />
          <LevelRenderer level={level} />
          <Player level={level} />
          <CameraController />
        </Physics>
      </Suspense>
      <Effects />
    </ThemeContext.Provider>
  );
}
