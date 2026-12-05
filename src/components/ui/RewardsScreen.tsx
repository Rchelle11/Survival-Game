import { useGameStore } from '../../store/gameStore';
import { ACHIEVEMENTS } from '../../data/achievements';
import { REWARD_CONFIG } from '../../systems/RewardManager';
import { ScreenHeader } from './ScreenHeader';
import { Icon } from './icons';

export function RewardsScreen() {
  const save = useGameStore((s) => s.save);
  const stars = Object.values(save.levels).reduce((a, l) => a + l.stars, 0);
  const cleared = Object.values(save.levels).filter((l) => l.completed).length;
  return (
    <div className="screen">
      <ScreenHeader title="Rewards" />
      <div className="rewards-layout">
        <section className="panel flat">
          <h3>Your Stats</h3>
          <div className="stat-grid">
            <div><Icon.Coin /> <b>{save.coins}</b><small>Coins</small></div>
            <div><Icon.Coin /> <b>{save.totalCoinsEarned}</b><small>Earned total</small></div>
            <div><Icon.Star /> <b>{stars}</b><small>Stars</small></div>
            <div><b>{cleared}</b><small>Levels cleared</small></div>
            <div><b>{save.stats.jumps}</b><small>Jumps</small></div>
            <div><b>{save.stats.falls}</b><small>Splashes</small></div>
          </div>
          <h3>How rewards work</h3>
          <ul className="rules">
            <li>First clear: <b>+{REWARD_CONFIG.firstClear}</b> coins</li>
            <li>No lives lost: <b>+{REWARD_CONFIG.flawlessBonus}</b> (once per level)</li>
            <li>Beat the target time: <b>+{REWARD_CONFIG.timeBonus}</b> (first clear)</li>
            <li>Replays: <b>+{REWARD_CONFIG.replayClear}</b>, plus <b>+{REWARD_CONFIG.perStarImprovement}</b> per new star</li>
            <li>Every coin you pick up: <b>+{REWARD_CONFIG.coinPickupValue}</b></li>
            <li>★ finish · ★★ no lives lost <i>or</i> on time · ★★★ both</li>
          </ul>
        </section>
        <section className="panel flat">
          <h3>Achievements</h3>
          <ul className="achievements">
            {ACHIEVEMENTS.map((a) => {
              const done = save.achievements.includes(a.id);
              return (
                <li key={a.id} className={done ? 'done' : ''}>
                  <span className="ach-icon">{done ? '🏆' : <Icon.Lock size={18} />}</span>
                  <div>
                    <b>{a.name}</b>
                    <small>{a.description}</small>
                  </div>
                  <span className="price">
                    <Icon.Coin size={14} /> {a.reward}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}
