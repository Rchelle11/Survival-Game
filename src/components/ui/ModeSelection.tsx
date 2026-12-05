import { useGameStore } from '../../store/gameStore';
import { AudioManager } from '../../systems/AudioManager';
import type { GameMode } from '../../types/game';
import { ScreenHeader } from './ScreenHeader';
import { Icon } from './icons';

const MODES: { id: GameMode; name: string; desc: string; available: boolean; color: string }[] = [
  { id: 'classic', name: 'Classic', desc: 'Complete the levels in order. 3 lives per level.', available: true, color: 'green' },
  { id: 'timeAttack', name: 'Time Attack', desc: 'Beat each unlocked level before the clock runs out.', available: true, color: 'yellow' },
  { id: 'endless', name: 'Endless', desc: 'Survive an ever-growing generated course.', available: false, color: 'blue' },
  { id: 'extreme', name: 'Extreme', desc: 'Narrower paths and faster hazards.', available: false, color: 'pink' },
  { id: 'daily', name: 'Daily Challenge', desc: 'A new course every day.', available: false, color: 'purple' },
];

export function ModeSelection() {
  const selectMode = useGameStore((s) => s.selectMode);
  const navigate = useGameStore((s) => s.navigate);
  return (
    <div className="screen">
      <ScreenHeader title="Game Mode" />
      <div className="mode-list">
        {MODES.map((m) => (
          <button
            key={m.id}
            className={`mode-card ${m.color} ${m.available ? '' : 'locked'}`}
            disabled={!m.available}
            onClick={() => {
              AudioManager.play('click');
              selectMode(m.id);
              navigate('worlds');
            }}
          >
            <div>
              <h3>{m.name}</h3>
              <p>{m.desc}</p>
            </div>
            {m.available ? <span className="go">▶</span> : <span className="soon"><Icon.Lock size={16} /> Coming soon</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
