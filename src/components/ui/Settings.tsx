import { useState } from 'react';
import { useGameStore } from '../../store/gameStore';
import { AudioManager } from '../../systems/AudioManager';
import type { GraphicsQuality } from '../../types/game';

function Slider({ label, value, min, max, step, onChange, format }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; format?: (v: number) => string }) {
  return (
    <label className="setting-row">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <output>{format ? format(value) : value}</output>
    </label>
  );
}

/** Settings modal, usable from the main menu and the pause menu. */
export function Settings() {
  const settings = useGameStore((s) => s.save.settings);
  const update = useGameStore((s) => s.updateSettings);
  const close = useGameStore((s) => s.openSettings);
  const resetProgress = useGameStore((s) => s.resetProgress);
  const screen = useGameStore((s) => s.screen);
  const [confirmReset, setConfirmReset] = useState(false);
  const pct = (v: number) => `${Math.round(v * 100)}%`;

  return (
    <div className="overlay top">
      <div className="panel pop settings">
        <h2 className="panel-title">Settings</h2>
        <Slider label="Music" value={settings.musicVolume} min={0} max={1} step={0.05} onChange={(v) => update({ musicVolume: v })} format={pct} />
        <Slider label="Sound FX" value={settings.sfxVolume} min={0} max={1} step={0.05} onChange={(v) => { update({ sfxVolume: v }); AudioManager.play('coin'); }} format={pct} />
        <label className="setting-row">
          <span>Mute all</span>
          <input type="checkbox" checked={settings.muted} onChange={(e) => update({ muted: e.target.checked })} />
          <output />
        </label>
        <div className="setting-row">
          <span>Graphics</span>
          <div className="seg">
            {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
              <button key={q} className={settings.graphics === q ? 'on' : ''} onClick={() => update({ graphics: q })}>
                {q[0].toUpperCase() + q.slice(1)}
              </button>
            ))}
          </div>
          <output />
        </div>
        <Slider label="Camera sensitivity" value={settings.cameraSensitivity} min={0.2} max={2} step={0.1} onChange={(v) => update({ cameraSensitivity: v })} format={(v) => v.toFixed(1) + '×'} />
        <Slider label="Control sensitivity" value={settings.controlSensitivity} min={0.5} max={1.5} step={0.05} onChange={(v) => update({ controlSensitivity: v })} format={(v) => v.toFixed(2) + '×'} />
        <label className="setting-row">
          <span>Show FPS</span>
          <input type="checkbox" checked={settings.showFps} onChange={(e) => update({ showFps: e.target.checked })} />
          <output />
        </label>

        {screen !== 'game' && (
          <div className="danger-zone">
            {confirmReset ? (
              <>
                <p>Erase all coins, stars, unlocks and level progress? This can’t be undone.</p>
                <div className="btn-row">
                  <button className="btn btn-ghost" onClick={() => setConfirmReset(false)}>
                    Cancel
                  </button>
                  <button
                    className="btn btn-red"
                    onClick={() => {
                      resetProgress();
                      setConfirmReset(false);
                      close(false);
                    }}
                  >
                    Yes, reset
                  </button>
                </div>
              </>
            ) : (
              <button className="btn btn-ghost small" onClick={() => setConfirmReset(true)}>
                Reset progress…
              </button>
            )}
          </div>
        )}
        <button
          className="btn btn-green btn-lg"
          onClick={() => {
            AudioManager.play('click');
            close(false);
          }}
        >
          Done
        </button>
      </div>
    </div>
  );
}
