import { Suspense, lazy, useEffect } from 'react';
import { useGameStore } from './store/gameStore';
import { AudioManager } from './systems/AudioManager';
import { MainMenu } from './components/ui/MainMenu';
import { ModeSelection } from './components/ui/ModeSelection';
import { CharacterSelection } from './components/ui/CharacterSelection';
import { WorldSelection } from './components/ui/WorldSelection';
import { LevelSelection } from './components/ui/LevelSelection';
import { RewardsScreen } from './components/ui/RewardsScreen';
import { Settings } from './components/ui/Settings';

const GameCanvas = lazy(() => import('./components/game/GameCanvas').then((m) => ({ default: m.GameCanvas })));

function Loading() {
  return (
    <div className="screen loading">
      <div className="spinner" />
      <p>Loading…</p>
    </div>
  );
}

export default function App() {
  const screen = useGameStore((s) => s.screen);
  const settingsOpen = useGameStore((s) => s.settingsOpen);
  const toast = useGameStore((s) => s.toast);

  // Audio can only start after a user gesture
  useEffect(() => {
    const unlock = () => {
      const st = useGameStore.getState().save.settings;
      AudioManager.unlock();
      AudioManager.setVolumes(st.musicVolume, st.sfxVolume, st.muted);
      AudioManager.startMusic();
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    const vis = () => (document.hidden ? AudioManager.suspend() : AudioManager.resume());
    document.addEventListener('visibilitychange', vis);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      document.removeEventListener('visibilitychange', vis);
    };
  }, []);

  useEffect(() => {
    if (!toast || screen === 'game') return;
    const id = window.setTimeout(() => useGameStore.getState().showToast(null), 1800);
    return () => window.clearTimeout(id);
  }, [toast, screen]);

  return (
    <div className="app">
      {screen === 'menu' && <MainMenu />}
      {screen === 'modes' && <ModeSelection />}
      {screen === 'character' && <CharacterSelection />}
      {screen === 'worlds' && <WorldSelection />}
      {screen === 'levels' && <LevelSelection />}
      {screen === 'rewards' && <RewardsScreen />}
      {screen === 'game' && (
        <Suspense fallback={<Loading />}>
          <GameCanvas />
        </Suspense>
      )}
      {settingsOpen && <Settings />}
      {toast && screen !== 'game' && <div className="toast">{toast}</div>}
    </div>
  );
}
