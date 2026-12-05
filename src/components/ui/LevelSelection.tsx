import { useGameStore } from '../../store/gameStore';
import { AudioManager } from '../../systems/AudioManager';
import { LEVELS_BY_WORLD } from '../../data/levels';
import { getWorld } from '../../data/worlds';
import { buildLevel, levelKey } from '../../systems/LevelManager';
import { formatTime, useWorldProgress } from '../../hooks/useGameProgress';
import { ScreenHeader } from './ScreenHeader';
import { Icon } from './icons';

export function LevelSelection() {
  const worldId = useGameStore((s) => s.selectedWorld);
  const mode = useGameStore((s) => s.selectedMode);
  const selectMode = useGameStore((s) => s.selectMode);
  const levels = useGameStore((s) => s.save.levels);
  const isUnlocked = useGameStore((s) => s.isLevelUnlocked);
  const startLevel = useGameStore((s) => s.startLevel);
  const world = getWorld(worldId);
  const defs = LEVELS_BY_WORLD[worldId];
  const progress = useWorldProgress(worldId);

  return (
    <div className="screen">
      <ScreenHeader title={world.name} back="worlds" />
      <div className="level-toolbar">
        <div className="seg">
          <button className={mode === 'classic' ? 'on' : ''} onClick={() => selectMode('classic')}>
            Classic
          </button>
          <button className={mode === 'timeAttack' ? 'on' : ''} onClick={() => selectMode('timeAttack')}>
            Time Attack
          </button>
        </div>
        <span className="level-summary">
          {progress.completed}/{progress.total} cleared · <Icon.Star size={16} /> {progress.stars}/{progress.maxStars}
        </span>
      </div>
      <div className="level-grid">
        {defs.map((def, i) => {
          const rec = levels[levelKey(worldId, i)];
          const unlocked = isUnlocked(worldId, i);
          const built = buildLevel(def, mode);
          return (
            <button
              key={def.id}
              className={`level-btn ${unlocked ? '' : 'locked'} ${rec?.completed ? 'done' : ''}`}
              disabled={!unlocked}
              onClick={() => {
                AudioManager.play('click');
                startLevel(worldId, i, mode);
              }}
              aria-label={`Level ${i + 1} ${def.name}${unlocked ? '' : ' (locked)'}`}
            >
              <span className="level-num">{unlocked ? i + 1 : <Icon.Lock size={26} />}</span>
              <span className="level-name">{def.name}</span>
              <span className="level-stars">
                {[1, 2, 3].map((n) => (
                  <Icon.Star key={n} size={16} on={(rec?.stars ?? 0) >= n} />
                ))}
              </span>
              <span className="level-time">
                {mode === 'timeAttack' ? `Limit ${formatTime(built.difficulty.timeLimit)}` : rec?.bestTime ? `Best ${formatTime(rec.bestTime)}` : `Target ${formatTime(built.difficulty.targetTime)}`}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
