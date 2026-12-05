import { useGameStore } from '../../store/gameStore';
import { AudioManager } from '../../systems/AudioManager';
import type { Screen } from '../../types/game';
import { Icon } from './icons';

export function CoinBadge() {
  const coins = useGameStore((s) => s.save.coins);
  return (
    <div className="coin-badge" aria-label={`${coins} coins`}>
      <Icon.Coin /> {coins}
    </div>
  );
}

export function ScreenHeader({ title, back = 'menu' }: { title: string; back?: Screen }) {
  const navigate = useGameStore((s) => s.navigate);
  return (
    <header className="screen-header">
      <button
        className="icon-btn"
        aria-label="Back"
        onClick={() => {
          AudioManager.play('click');
          navigate(back);
        }}
      >
        <Icon.Back />
      </button>
      <h1>{title}</h1>
      <CoinBadge />
    </header>
  );
}
