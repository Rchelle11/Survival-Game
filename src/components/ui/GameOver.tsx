import { useGameStore } from '../../store/gameStore';
import { AudioManager } from '../../systems/AudioManager';
import { Icon } from './icons';

export function GameOver() {
  const restart = useGameStore((s) => s.restartLevel);
  const quit = useGameStore((s) => s.quitToMenu);
  const lives = useGameStore((s) => s.lives);
  const lastFail = useGameStore((s) => s.lastFail);
  const mode = useGameStore((s) => s.mode);
  const click = (fn: () => void) => () => {
    AudioManager.play('click');
    fn();
  };
  return (
    <div className="overlay">
      <div className="panel pop">
        <h2 className="panel-title danger">Game Over</h2>
        <p className="muted">
          {lastFail === 'timeout' && mode === 'timeAttack' ? 'You ran out of time!' : 'You ran out of lives. Don’t give up — try again!'}
        </p>
        <div className="hud-lives big" aria-label={`${lives} lives remaining`}>
          {[0, 1, 2].map((i) => (
            <Icon.Heart key={i} size={36} off={i >= lives} />
          ))}
        </div>
        <p className="muted small">Lives remaining: {lives}</p>
        <div className="btn-col">
          <button className="btn btn-green btn-lg" onClick={click(restart)} autoFocus>
            Retry
          </button>
          <button className="btn btn-ghost" onClick={click(() => quit('levels'))}>
            Level Select
          </button>
          <button className="btn btn-ghost" onClick={click(() => quit('menu'))}>
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
