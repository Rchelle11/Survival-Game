import { Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGameStore } from '../../store/gameStore';
import { AudioManager } from '../../systems/AudioManager';
import { WORLDS, getWorld } from '../../data/worlds';
import { useWorldProgress } from '../../hooks/useGameProgress';
import { WorldEnvironment } from '../worlds/WorldEnvironment';
import { Lights } from '../worlds/common';
import { PlatformVisual } from '../game/Platform';
import { ThemeContext } from '../game/ThemeContext';
import { ScreenHeader } from './ScreenHeader';
import { Icon } from './icons';
import type { WorldId } from '../../types/game';

const PREVIEW_BOUNDS = { minX: -6, maxX: 6, minZ: -60, maxZ: 6 };

function OrbitCam() {
  useFrame(({ camera, clock }) => {
    const t = clock.elapsedTime * 0.15;
    camera.position.set(Math.sin(t) * 14, 7, Math.cos(t) * 14 - 8);
    camera.lookAt(0, 0, -8);
  });
  return null;
}

/** Live 3D preview of the selected world's environment. */
function WorldPreview({ worldId }: { worldId: WorldId }) {
  const world = getWorld(worldId);
  const quality = useGameStore((s) => (s.save.settings.graphics === 'high' ? 'medium' : s.save.settings.graphics));
  return (
    <Canvas camera={{ fov: 50, position: [0, 7, 14], far: 600 }} dpr={[1, 1.25]}>
      <ThemeContext.Provider value={world.theme}>
        <Suspense fallback={null}>
          <WorldEnvironment worldId={worldId} theme={world.theme} quality={quality} bounds={PREVIEW_BOUNDS} />
          <Lights theme={world.theme} quality="low" />
          <group position={[0, -0.5, -4]}>
            <PlatformVisual size={[6, 1, 8]} variant="sand" />
          </group>
          <group position={[0, -0.4, -12]}>
            <PlatformVisual size={[3.5, 0.8, 3.5]} variant="buoy" />
          </group>
          <group position={[0, -0.2, -19]}>
            <PlatformVisual size={[2.5, 0.4, 7]} variant="wood" />
          </group>
        </Suspense>
        <OrbitCam />
      </ThemeContext.Provider>
    </Canvas>
  );
}

function WorldCard({ id, selected, onSelect }: { id: WorldId; selected: boolean; onSelect: () => void }) {
  const w = getWorld(id);
  const p = useWorldProgress(id);
  return (
    <button className={`world-card ${selected ? 'selected' : ''} ${w.playable ? '' : 'locked'}`} style={{ background: w.cardGradient }} onClick={onSelect}>
      <span className="world-icon">{w.icon}</span>
      <span className="world-name">{w.name}</span>
      {w.playable ? (
        <span className="world-progress">
          <span className="mini-bar">
            <span style={{ width: `${(p.completed / p.total) * 100}%` }} />
          </span>
          {p.completed}/{p.total} · <Icon.Star size={14} /> {p.stars}/{p.maxStars}
        </span>
      ) : (
        <span className="world-progress">
          <Icon.Lock size={14} /> Coming soon
        </span>
      )}
    </button>
  );
}

export function WorldSelection() {
  const selected = useGameStore((s) => s.selectedWorld);
  const selectWorld = useGameStore((s) => s.selectWorld);
  const navigate = useGameStore((s) => s.navigate);
  const mode = useGameStore((s) => s.selectedMode);
  const world = getWorld(selected);
  return (
    <div className="screen world-screen">
      <ScreenHeader title={mode === 'timeAttack' ? 'Worlds · Time Attack' : 'Choose a World'} back="modes" />
      <div className="world-layout">
        <div className="world-preview">
          <WorldPreview worldId={selected} />
          <div className="world-info">
            <h2>
              {world.icon} {world.name}
            </h2>
            <p>{world.description}</p>
            {world.playable ? (
              <button
                className="btn btn-green btn-lg"
                onClick={() => {
                  AudioManager.play('click');
                  navigate('levels');
                }}
              >
                Select Level ▶
              </button>
            ) : (
              <p className="locked-note">
                <Icon.Lock size={16} /> This world is under construction — complete Ocean Adventure and check back in a future update!
              </p>
            )}
          </div>
        </div>
        <div className="world-list">
          {WORLDS.map((w) => (
            <WorldCard
              key={w.id}
              id={w.id}
              selected={w.id === selected}
              onSelect={() => {
                AudioManager.play('click');
                selectWorld(w.id);
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
