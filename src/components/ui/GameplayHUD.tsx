import { useEffect } from 'react';
import { useGameStore, STARTING_LIVES } from '../../store/gameStore';
import { getWorld } from '../../data/worlds';
import { getLevel } from '../../data/levels';
import { buildLevel } from '../../systems/LevelManager';
import { formatTime, useElapsed, useProgress } from '../../hooks/useGameProgress';
import { AudioManager } from '../../systems/AudioManager';
import { Icon } from './icons';

export function GameplayHUD() {
  const worldId = useGameStore((s) => s.worldId);
  const levelIndex = useGameStore((s) => s.levelIndex);
  const mode = useGameStore((s) => s.mode);
  const lives = useGameStore((s) => s.lives);
  const coins = useGameStore((s) => s.coinCount);
  const status = useGameStore((s) => s.status);
  const lastFail = useGameStore((s) => s.lastFail);
  const toast = useGameStore((s) => s.toast);
  const checkpoint = useGameStore((s) => s.checkpoint.index);
  const pause = useGameStore((s) => s.pause);
  const elapsed = useElapsed();
  const progress = useProgress();

  const def = getLevel(worldId, levelIndex);
  const level = def ? buildLevel(def, mode) : null;
  const world = getWorld(worldId);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => useGameStore.getState().showToast(null), 1800);
    return () => window.clearTimeout(id);
  }, [toast]);

  if (!level || !def) return null;
  const timeAttack = mode === 'timeAttack';
  const shownTime = timeAttack ? Math.max(0, level.difficulty.timeLimit - elapsed) : elapsed;
  const overTarget = !timeAttack && elapsed > level.difficulty.targetTime;
  const lowTime = timeAttack && shownTime < 10;

  return (
    <div className="hud">
      <div className="hud-top">
        <div className="hud-card hud-level">
          <span className="hud-world">{world.name}</span>
          <span className="hud-title">
            Level {levelIndex + 1} · {def.name}
          </span>
        </div>
        <div className="hud-stats">
          <div className="hud-card hud-lives" aria-label={`${lives} lives`}>
            {Array.from({ length: STARTING_LIVES }, (_, i) => (
              <Icon.Heart key={i} off={i >= lives} />
            ))}
          </div>
          <div className="hud-card hud-coins">
            <Icon.Coin /> <b>{coins}</b>
            <small>/{level.totalCoins}</small>
          </div>
          <div className={`hud-card hud-timer ${overTarget ? 'over' : ''} ${lowTime ? 'danger' : ''}`}>
            <Icon.Clock /> <b>{formatTime(shownTime)}</b>
            {!timeAttack && <small>/{formatTime(level.difficulty.targetTime)}</small>}
          </div>
          <button
            className="hud-pause"
            aria-label="Pause"
            onClick={() => {
              AudioManager.play('click');
              pause();
            }}
          >
            <Icon.Pause />
          </button>
        </div>
      </div>
      <div className="hud-progress">
        <div className="hud-progress-bar" style={{ width: `${progress * 100}%` }} />
        <div className="hud-progress-runner" style={{ left: `${progress * 100}%` }} />
        <div className="hud-progress-flag">🏁</div>
        {checkpoint > 0 && <div className="hud-progress-cp">CP {checkpoint}</div>}
      </div>
      {toast && <div className="toast">{toast}</div>}
      {status === 'respawning' && (
        <div className="fail-banner">
          {lastFail === 'laser' ? 'ZAPPED!' : lastFail === 'timeout' ? "TIME'S UP!" : 'SPLASH!'}
          <small>{lives > 0 ? `${lives} ${lives === 1 ? 'life' : 'lives'} left` : 'No lives left'}</small>
        </div>
      )}
    </div>
  );
}
