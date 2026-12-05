import { useEffect, useRef, useState } from 'react';
import { input, pressDash, pressJump, releaseJump } from '../../systems/input';
import { useGameStore } from '../../store/gameStore';

const RADIUS = 56;

const detectTouch = () =>
  typeof window !== 'undefined' && (('ontouchstart' in window) || navigator.maxTouchPoints > 0 || window.matchMedia?.('(pointer: coarse)').matches);

/**
 * Floating virtual joystick (left side), jump + dash buttons (right side).
 * Shown on touch devices; desktop shows a short keyboard hint instead.
 */
export function MobileControls() {
  const [touch, setTouch] = useState(detectTouch);
  const status = useGameStore((s) => s.status);
  const zone = useRef<HTMLDivElement>(null);
  const stick = useRef<{ id: number; ox: number; oy: number } | null>(null);
  const [knob, setKnob] = useState<{ ox: number; oy: number; x: number; y: number } | null>(null);

  useEffect(() => {
    const onTouch = () => setTouch(true);
    window.addEventListener('touchstart', onTouch, { once: true, passive: true });
    return () => window.removeEventListener('touchstart', onTouch);
  }, []);

  useEffect(() => {
    if (status !== 'playing') {
      stick.current = null;
      setKnob(null);
    }
  }, [status]);

  if (!touch) {
    return (
      <div className="key-hint">
        <b>WASD</b> move · <b>Shift</b> run · <b>Space</b> jump · <b>E</b> dash · <b>Drag</b> camera · <b>Esc</b> pause
      </div>
    );
  }

  const start = (e: React.PointerEvent) => {
    if (stick.current) return;
    e.stopPropagation();
    const rect = zone.current!.getBoundingClientRect();
    const ox = e.clientX - rect.left;
    const oy = e.clientY - rect.top;
    stick.current = { id: e.pointerId, ox, oy };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    input.stick.active = true;
    setKnob({ ox, oy, x: 0, y: 0 });
  };
  const move = (e: React.PointerEvent) => {
    const s = stick.current;
    if (!s || s.id !== e.pointerId) return;
    e.stopPropagation();
    const rect = zone.current!.getBoundingClientRect();
    let dx = e.clientX - rect.left - s.ox;
    let dy = e.clientY - rect.top - s.oy;
    const len = Math.hypot(dx, dy);
    if (len > RADIUS) {
      dx = (dx / len) * RADIUS;
      dy = (dy / len) * RADIUS;
    }
    // small dead zone
    const mag = Math.hypot(dx, dy) / RADIUS;
    const k = mag < 0.12 ? 0 : 1;
    input.stick.x = (dx / RADIUS) * k;
    input.stick.y = (-dy / RADIUS) * k;
    setKnob({ ox: s.ox, oy: s.oy, x: dx, y: dy });
  };
  const end = (e: React.PointerEvent) => {
    if (stick.current?.id !== e.pointerId) return;
    e.stopPropagation();
    stick.current = null;
    input.stick.x = input.stick.y = 0;
    input.stick.active = false;
    setKnob(null);
  };

  const btn = (down: () => void, up?: () => void) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.stopPropagation();
      e.preventDefault();
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
      down();
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.stopPropagation();
      up?.();
    },
    onPointerCancel: () => up?.(),
  });

  return (
    <div className="mobile-controls">
      <div className="joy-zone" ref={zone} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
        {knob ? (
          <div className="joy-base" style={{ left: knob.ox, top: knob.oy }}>
            <div className="joy-knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
          </div>
        ) : (
          <div className="joy-ghost">
            <div className="joy-knob" />
          </div>
        )}
      </div>
      <div className="action-buttons">
        <button className="act-btn dash" aria-label="Dash" {...btn(pressDash)}>
          DASH
        </button>
        <button className="act-btn jump" aria-label="Jump" {...btn(pressJump, releaseJump)}>
          JUMP
        </button>
      </div>
    </div>
  );
}
