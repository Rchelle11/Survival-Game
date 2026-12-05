import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Atmosphere, LiquidPlane, SkyDome, rng, type WorldProps } from './common';

const MOUNTAIN = new THREE.ConeGeometry(1, 1, 7);
const SNOWCAP = new THREE.ConeGeometry(1, 1, 7);
const M = {
  rock: new THREE.MeshStandardMaterial({ color: '#8fa9c8', roughness: 1, flatShading: true }),
  snow: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, flatShading: true }),
};

function Snowfall({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const r = rng(3);
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (r() - 0.5) * 60;
      arr[i * 3 + 1] = r() * 30;
      arr[i * 3 + 2] = (r() - 0.5) * 60;
    }
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    return g;
  }, [count]);
  useFrame(({ camera }, dt) => {
    const p = ref.current;
    if (!p) return;
    p.position.set(camera.position.x, 0, camera.position.z);
    const a = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      let y = a.getY(i) - dt * 3;
      if (y < -3) y = 30;
      a.setY(i, y);
      a.setX(i, a.getX(i) + Math.sin(y + i) * dt * 0.5);
    }
    a.needsUpdate = true;
  });
  return (
    <points ref={ref} geometry={geo} frustumCulled={false}>
      <pointsMaterial color="#ffffff" size={0.18} transparent opacity={0.9} />
    </points>
  );
}

/** Ice: snowy mountains, a frozen lake and falling snow. (Levels coming in a future update.) */
export function IceWorld({ theme, quality, bounds, surfaceY = -2.6 }: WorldProps) {
  const peaks = useMemo(() => {
    const r = rng(5);
    return Array.from({ length: 14 }, () => ({
      x: (r() > 0.5 ? 1 : -1) * (bounds.maxX + 30 + r() * 50),
      z: bounds.maxZ - r() * (bounds.maxZ - bounds.minZ + 60),
      h: 18 + r() * 25,
      w: 10 + r() * 12,
    }));
  }, [bounds]);
  return (
    <group>
      <Atmosphere fog={theme.fog} near={35} far={190} />
      <SkyDome top={theme.skyTop} bottom={theme.skyBottom} />
      <LiquidPlane shallow={theme.ground} deep={theme.groundDeep} foam="#ffffff" y={surfaceY} quality={quality} waveHeight={0.03} speed={0.3} fogColor={theme.fog} />
      {peaks.map((p, i) => (
        <group key={i} position={[p.x, surfaceY, p.z]}>
          <mesh geometry={MOUNTAIN} material={M.rock} position={[0, p.h / 2, 0]} scale={[p.w, p.h, p.w]} />
          <mesh geometry={SNOWCAP} material={M.snow} position={[0, p.h * 0.82, 0]} scale={[p.w * 0.37, p.h * 0.36, p.w * 0.37]} />
        </group>
      ))}
      <Snowfall count={quality === 'low' ? 300 : 900} />
    </group>
  );
}
