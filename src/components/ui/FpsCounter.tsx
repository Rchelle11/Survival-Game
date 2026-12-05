import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { runtime } from '../../systems/runtime';
import { useRuntimeValue } from '../../hooks/useGameProgress';

function Probe() {
  const acc = useRef({ t: 0, n: 0 });
  useFrame((_, dt) => {
    acc.current.t += dt;
    acc.current.n++;
    if (acc.current.t >= 0.5) {
      runtime.fps = Math.round(acc.current.n / acc.current.t);
      acc.current.t = acc.current.n = 0;
    }
  });
  return null;
}

export function FpsCounter() {
  const fps = useRuntimeValue(() => runtime.fps, 2);
  return <div className="fps">{fps} FPS</div>;
}
FpsCounter.Probe = Probe;
