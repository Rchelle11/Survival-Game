import { Canvas } from '@react-three/fiber';
import { useGameStore } from '../../store/gameStore';
import { AudioManager } from '../../systems/AudioManager';
import { CharacterModel } from '../game/CharacterModel';
import { CoinBadge } from './ScreenHeader';
import { Icon } from './icons';
import type { Screen } from '../../types/game';

export function MainMenu() {
  const navigate = useGameStore((s) => s.navigate);
  const openSettings = useGameStore((s) => s.openSettings);
  const loadout = useGameStore((s) => s.save.loadout);
  const go = (s: Screen) => () => {
    AudioManager.play('click');
    navigate(s);
  };
  return (
    <div className="screen main-menu">
      <div className="menu-bg-bubbles" aria-hidden>
        {Array.from({ length: 14 }, (_, i) => (
          <span key={i} style={{ left: `${(i * 7.3) % 100}%`, animationDelay: `${i * 0.7}s`, width: 10 + (i % 4) * 8, height: 10 + (i % 4) * 8 }} />
        ))}
      </div>
      <div className="menu-top">
        <button className="icon-btn" aria-label="Settings" onClick={() => { AudioManager.play('click'); openSettings(true); }}>
          <Icon.Gear />
        </button>
        <CoinBadge />
      </div>
      <h1 className="logo">
        <span className="logo-1">SURVIVAL</span>
        <span className="logo-2">GAME</span>
      </h1>
      <div className="menu-hero">
        <Canvas camera={{ position: [0, 1.1, 3.2], fov: 40 }} dpr={[1, 1.5]}>
          <hemisphereLight args={['#ffffff', '#5ab0ff', 1.1]} />
          <directionalLight position={[3, 5, 4]} intensity={1.4} />
          <group position={[0, -0.75, 0]}>
            <CharacterModel loadout={loadout} preview castShadow={false} />
          </group>
        </Canvas>
      </div>
      <div className="menu-buttons">
        <button className="btn btn-green btn-xl" onClick={go('modes')}>
          ▶ PLAY
        </button>
        <div className="menu-grid">
          <button className="btn btn-pink" onClick={go('character')}>
            Character
          </button>
          <button className="btn btn-blue" onClick={go('worlds')}>
            Worlds
          </button>
          <button className="btn btn-yellow" onClick={go('rewards')}>
            Rewards
          </button>
          <button className="btn btn-purple" onClick={() => { AudioManager.play('click'); openSettings(true); }}>
            Settings
          </button>
        </div>
      </div>
    </div>
  );
}
