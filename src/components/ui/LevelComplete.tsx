import { useEffect, useState } from 'react';
import { useGameStore } from '../../store/gameStore';
import { AudioManager } from '../../systems/AudioManager';
import { LEVELS_BY_WORLD } from '../../data/levels';
import { getAchievement } from '../../data/achievements';
import { formatTime } from '../../hooks/useGameProgress';
import { Icon } from './icons';

export function LevelComplete() {
  const result = useGameStore((s) => s.result);
  const worldId = useGameStore((s) => s.worldId);
  const levelIndex = useGameStore((s) => s.levelIndex);
  const totalCoins = useGameStore((s) => s.save.coins);
  const next = useGameStore((s) => s.nextLevel);
  const restart = useGameStore((s) => s.restartLevel);
  const quit = useGameStore((s) => s.quitToMenu);
  const [visible, setVisible] = useState(false);
  const [shownStars, setShownStars] = useState(0);

  // let the victory animation play before the results appear
  useEffect(() => {
    const id = window.setTimeout(() => setVisible(true), 1300);
    return () => window.clearTimeout(id);
  }, []);
  useEffect(() => {
    if (!visible || !result) return;
    if (shownStars >= result.stars) return;
    const id = window.setTimeout(() => {
      setShownStars((n) => n + 1);
      AudioManager.play('coin');
    }, 350);
    return () => window.clearTimeout(id);
  }, [visible, shownStars, result]);

  if (!result || !visible) return <div className="victory-text">FINISH!</div>;
  const hasNext = levelIndex + 1 < LEVELS_BY_WORLD[worldId].length;
  const click = (fn: () => void) => () => {
    AudioManager.play('click');
    fn();
  };

  return (
    <div className="overlay">
      <div className="panel pop results">
        <h2 className="panel-title">Level Complete!</h2>
        <div className="stars-row">
          {[1, 2, 3].map((n) => (
            <span key={n} className={`big-star ${n <= shownStars ? 'on' : ''}`}>
              <Icon.Star size={58} on={n <= shownStars} />
            </span>
          ))}
        </div>
        <div className="result-grid">
          <div>
            <span>Time</span>
            <b>
              {formatTime(result.time)} {result.newBestTime && <em className="badge">BEST</em>}
            </b>
          </div>
          <div>
            <span>Lives lost</span>
            <b>{result.livesLost}</b>
          </div>
          <div>
            <span>Coins picked up</span>
            <b>{result.coinsCollected}</b>
          </div>
        </div>
        <ul className="breakdown">
          {result.breakdown.map((b) => (
            <li key={b.label}>
              <span>{b.label}</span>
              <b>
                +{b.amount} <Icon.Coin size={16} />
              </b>
            </li>
          ))}
          <li className="total">
            <span>Total earned</span>
            <b>
              +{result.coinsAwarded} <Icon.Coin size={16} />
            </b>
          </li>
        </ul>
        <p className="wallet">
          Wallet: <Icon.Coin size={16} /> {totalCoins}
        </p>
        {result.nextLevelUnlocked && <p className="unlock-msg">🔓 Level {levelIndex + 2} unlocked!</p>}
        {result.newAchievements.map((a) => (
          <p key={a} className="unlock-msg">
            🏆 Achievement: {getAchievement(a)?.name} (+{getAchievement(a)?.reward} coins)
          </p>
        ))}
        <div className="btn-row">
          <button className="btn btn-ghost" onClick={click(() => quit('levels'))}>
            Levels
          </button>
          <button className="btn btn-yellow" onClick={click(restart)}>
            Replay
          </button>
          {hasNext ? (
            <button className="btn btn-green btn-lg" onClick={click(next)} autoFocus>
              Next Level
            </button>
          ) : (
            <button className="btn btn-green btn-lg" onClick={click(() => quit('worlds'))}>
              World Complete!
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
