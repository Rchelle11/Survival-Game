import { useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/gameStore';
import { input } from '../../systems/input';
import { usePlayerControls } from '../../hooks/usePlayerControls';
import { GameScene } from './GameScene';
import { GameplayHUD } from '../ui/GameplayHUD';
import { MobileControls } from '../ui/MobileControls';
import { PauseMenu } from '../ui/PauseMenu';
import { LevelComplete } from '../ui/LevelComplete';
import { GameOver } from '../ui/GameOver';
import { FpsCounter } from '../ui/FpsCounter';

const DPR: Record<string, [number, number]> = { low: [0.75, 1], medium: [1, 1.5], high: [1, 2] };

/** The in-game screen: 3D canvas plus HUD/overlays. */
export function GameCanvas() {
  usePlayerControls();
  const quality = useGameStore((s) => s.save.settings.graphics);
  const status = useGameStore((s) => s.status);
  const showFps = useGameStore((s) => s.save.settings.showFps);
  const dragging = useRef<{ id: number; x: number; y: number } | null>(null);

  // Mouse / touch drag on the canvas orbits the camera
  const onPointerDown = (e: React.PointerEvent) => {
    if (dragging.current) return;
    dragging.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = dragging.current;
    if (!d || d.id !== e.pointerId) return;
    input.look.dx += e.clientX - d.x;
    input.look.dy += e.clientY - d.y;
    d.x = e.clientX;
    d.y = e.clientY;
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (dragging.current?.id === e.pointerId) dragging.current = null;
  };

  useEffect(() => {
    document.body.classList.add('in-game');
    return () => document.body.classList.remove('in-game');
  }, []);

  return (
    <div className="game-root">
      <div className="canvas-wrap" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
        <Canvas
          shadows={quality !== 'low' ? { type: THREE.PCFSoftShadowMap } : false}
          dpr={DPR[quality]}
          gl={{ antialias: quality !== 'low', powerPreference: 'high-performance' }}
          camera={{ fov: 55, near: 0.1, far: 600, position: [0, 5, 9] }}
          frameloop={status === 'gameover' || status === 'paused' ? 'demand' : 'always'}
        >
          <GameScene />
          {showFps && <FpsCounter.Probe />}
        </Canvas>
      </div>
      <GameplayHUD />
      <MobileControls />
      {status === 'paused' && <PauseMenu />}
      {status === 'complete' && <LevelComplete />}
      {status === 'gameover' && <GameOver />}
      {showFps && <FpsCounter />}
    </div>
  );
}
