import { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { useGameStore } from '../../store/gameStore';
import { AudioManager } from '../../systems/AudioManager';
import { BODY_COLORS, CHARACTERS, COSMETICS, SLOTS, colorKey, cosmeticKey, loadoutForCharacter } from '../../data/characters';
import type { CharacterLoadout, CosmeticSlot } from '../../types/game';
import { CharacterModel } from '../game/CharacterModel';
import { ScreenHeader } from './ScreenHeader';
import { Icon } from './icons';

type Tab = 'character' | 'color' | CosmeticSlot;

function Preview({ loadout }: { loadout: CharacterLoadout }) {
  return (
    <Canvas camera={{ position: [0, 1.1, 3.4], fov: 38 }} dpr={[1, 1.5]}>
      <hemisphereLight args={['#ffffff', '#86c9ff', 1.1]} />
      <directionalLight position={[3, 5, 4]} intensity={1.3} />
      <group position={[0, -0.72, 0]}>
        <CharacterModel loadout={loadout} preview castShadow={false} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
          <circleGeometry args={[0.8, 32]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={0.6} />
        </mesh>
      </group>
    </Canvas>
  );
}

export function CharacterSelection() {
  const save = useGameStore((s) => s.save);
  const setLoadout = useGameStore((s) => s.setLoadout);
  const purchase = useGameStore((s) => s.purchase);
  const navigate = useGameStore((s) => s.navigate);
  const showToast = useGameStore((s) => s.showToast);
  const [draft, setDraft] = useState<CharacterLoadout>(save.loadout);
  const [tab, setTab] = useState<Tab>('character');

  const tryBuy = (key: string, price: number, name: string) => {
    if (purchase(key, price)) {
      showToast(`Unlocked ${name}!`);
      return true;
    }
    AudioManager.play('warning');
    showToast(`Need ${price - useGameStore.getState().save.coins} more coins`);
    return false;
  };

  const tabs: { id: Tab; label: string }[] = [{ id: 'character', label: 'Characters' }, { id: 'color', label: 'Color' }, ...SLOTS.map((s) => ({ id: s.slot as Tab, label: s.label }))];
  const changed = JSON.stringify(draft) !== JSON.stringify(save.loadout);

  return (
    <div className="screen char-screen">
      <ScreenHeader title="Character" />
      <div className="char-layout">
        <div className="char-preview">
          <Preview loadout={draft} />
          <div className="char-name">{CHARACTERS.find((c) => c.id === draft.characterId)?.name}</div>
          <p className="muted small">Cosmetics are just for looks — they never change speed, size or jump height.</p>
          <div className="btn-row">
            <button className="btn btn-ghost" disabled={!changed} onClick={() => setDraft(save.loadout)}>
              Reset
            </button>
            <button
              className="btn btn-green btn-lg"
              onClick={() => {
                AudioManager.play('click');
                setLoadout(draft);
                showToast('Character saved!');
                navigate('menu');
              }}
            >
              Confirm
            </button>
          </div>
        </div>
        <div className="char-options">
          <div className="tabs" role="tablist">
            {tabs.map((t) => (
              <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
          <div className="option-grid">
            {tab === 'character' &&
              CHARACTERS.map((c) => {
                const owned = save.unlockedCharacters.includes(c.id);
                return (
                  <button
                    key={c.id}
                    className={`option char-option ${draft.characterId === c.id ? 'on' : ''} ${owned ? '' : 'locked'}`}
                    onClick={() => {
                      AudioManager.play('click');
                      if (!owned && !tryBuy(`char:${c.id}`, c.price, c.name)) return;
                      setDraft(loadoutForCharacter(c.id));
                    }}
                  >
                    <span className="swatch big" style={{ background: c.bodyColor }} />
                    <b>{c.name}</b>
                    <small>{c.tagline}</small>
                    {!owned && (
                      <span className="price">
                        <Icon.Coin size={14} /> {c.price}
                      </span>
                    )}
                  </button>
                );
              })}
            {tab === 'color' &&
              BODY_COLORS.map((c) => {
                const owned = save.unlockedCosmetics.includes(colorKey(c.id));
                return (
                  <button
                    key={c.id}
                    aria-label={`Color ${c.id}`}
                    className={`option color-option ${draft.bodyColor === c.color ? 'on' : ''} ${owned ? '' : 'locked'}`}
                    onClick={() => {
                      AudioManager.play('click');
                      if (!owned && !tryBuy(colorKey(c.id), c.price, 'color')) return;
                      setDraft({ ...draft, bodyColor: c.color });
                    }}
                  >
                    <span className="swatch" style={{ background: c.color }} />
                    {!owned && (
                      <span className="price">
                        <Icon.Coin size={14} /> {c.price}
                      </span>
                    )}
                  </button>
                );
              })}
            {tab !== 'character' &&
              tab !== 'color' &&
              COSMETICS.filter((c) => c.slot === tab).map((c) => {
                const owned = save.unlockedCosmetics.includes(cosmeticKey(c.slot, c.id));
                const on = draft[c.slot] === c.id;
                return (
                  <button
                    key={c.id}
                    className={`option ${on ? 'on' : ''} ${owned ? '' : 'locked'}`}
                    onClick={() => {
                      AudioManager.play('click');
                      if (!owned && !tryBuy(cosmeticKey(c.slot, c.id), c.price, c.name)) return;
                      setDraft({ ...draft, [c.slot]: c.id });
                    }}
                  >
                    <span className="swatch" style={{ background: c.color ?? 'repeating-linear-gradient(45deg,#eee 0 6px,#fff 6px 12px)' }} />
                    <b>{c.name}</b>
                    {!owned && (
                      <span className="price">
                        <Icon.Coin size={14} /> {c.price}
                      </span>
                    )}
                  </button>
                );
              })}
          </div>
        </div>
      </div>
    </div>
  );
}
