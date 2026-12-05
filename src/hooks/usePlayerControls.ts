import { useEffect } from 'react';
import { input, pressDash, pressJump, releaseJump } from '../systems/input';
import { useGameStore } from '../store/gameStore';

const MAP: Record<string, keyof typeof input.keys> = {
  KeyW: 'forward',
  ArrowUp: 'forward',
  KeyS: 'back',
  ArrowDown: 'back',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  ShiftLeft: 'run',
  ShiftRight: 'run',
};

/** Binds desktop keyboard controls while the game screen is mounted. */
export function usePlayerControls() {
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        const s = useGameStore.getState();
        if (s.status === 'paused') s.resume();
        else s.pause();
        e.preventDefault();
        return;
      }
      const k = MAP[e.code];
      if (k) {
        input.keys[k] = true;
        e.preventDefault();
      }
      if (e.code === 'Space') {
        if (!e.repeat) pressJump();
        e.preventDefault();
      }
      if ((e.code === 'KeyE' || e.code === 'KeyQ') && !e.repeat) pressDash();
    };
    const up = (e: KeyboardEvent) => {
      const k = MAP[e.code];
      if (k) input.keys[k] = false;
      if (e.code === 'Space') releaseJump();
    };
    const blur = () => {
      input.keys.forward = input.keys.back = input.keys.left = input.keys.right = input.keys.run = false;
      useGameStore.getState().pause();
    };
    const visibility = () => {
      if (document.hidden) blur();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, []);
}
