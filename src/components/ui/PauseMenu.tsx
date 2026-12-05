import { useGameStore } from '../../store/gameStore';
import { AudioManager } from '../../systems/AudioManager';

export function PauseMenu() {
  const resume = useGameStore((s) => s.resume);
  const restart = useGameStore((s) => s.restartLevel);
  const quit = useGameStore((s) => s.quitToMenu);
  const openSettings = useGameStore((s) => s.openSettings);
  const click = (fn: () => void) => () => {
    AudioManager.play('click');
    fn();
  };
  return (
    <div className="overlay">
      <div className="panel pop">
        <h2 className="panel-title">Paused</h2>
        <div className="btn-col">
          <button className="btn btn-green btn-lg" onClick={click(resume)} autoFocus>
            Resume
          </button>
          <button className="btn btn-yellow" onClick={click(restart)}>
            Restart Level
          </button>
          <button className="btn btn-blue" onClick={click(() => openSettings(true))}>
            Settings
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
