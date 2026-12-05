import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Atmosphere, LiquidPlane, SkyDome, rng, type WorldProps } from './common';

const VOLCANO = new THREE.CylinderGeometry(0.25, 1, 1, 9, 1, true);
const CRATER = new THREE.CircleGeometry(0.25, 9);
const ROCK = new THREE.DodecahedronGeometry(1, 0);
const M = {
  rock: new THREE.MeshStandardMaterial({ color: '#3a2a2a', roughness: 1, flatShading: true }),
  glow: new THREE.MeshBasicMaterial({ color: '#ffb02e' }),
};

function Embers({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const r = rng(9);
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (r() - 0.5) * 60;
      arr[i * 3 + 1] = r() * 20 - 3;
      arr[i * 3 + 2] = (r() - 0.5) * 60;
    }
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    return g;
  }, [count]);
  useFrame(({ camera }, dt) => {
    if (!ref.current) return;
    ref.current.position.set(camera.position.x, 0, camera.position.z);
    const a = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      let y = a.getY(i) + dt * 1.5;
      if (y > 18) y = -3;
      a.setY(i, y);
    }
    a.needsUpdate = true;
  });
  return (
    <points ref={ref} geometry={geo} frustumCulled={false}>
      <pointsMaterial color="#ffb02e" size={0.15} transparent opacity={0.9} />
    </points>
  );
}

/** Lava: volcanoes, glowing lava sea and drifting embers. (Levels coming in a future update.) */
export function LavaWorld({ theme, quality, bounds, surfaceY = -2.6 }: WorldProps) {
  const volcanoes = useMemo(() => {
    const r = rng(21);
    return Array.from({ length: 8 }, () => ({
      x: (r() > 0.5 ? 1 : -1) * (bounds.maxX + 30 + r() * 50),
      z: bounds.maxZ - r() * (bounds.maxZ - bounds.minZ + 60),
      h: 16 + r() * 20,
      w: 12 + r() * 10,
    }));
  }, [bounds]);
  return (
    <group>
      <Atmosphere fog={theme.fog} near={25} far={150} />
      <SkyDome top={theme.skyTop} bottom={theme.skyBottom} />
      <LiquidPlane shallow={theme.ground} deep={theme.groundDeep} foam="#ffe08a" y={surfaceY} quality={quality} glow={1} speed={0.5} waveHeight={0.25} fogColor={theme.fog} />
      {volcanoes.map((v, i) => (
        <group key={i} position={[v.x, surfaceY, v.z]}>
          <mesh geometry={VOLCANO} material={M.rock} position={[0, v.h / 2, 0]} scale={[v.w, v.h, v.w]} />
          <mesh geometry={CRATER} material={M.glow} position={[0, v.h - 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={v.w} />
        </group>
      ))}
      {Array.from({ length: 10 }, (_, i) => (
        <mesh key={i} geometry={ROCK} material={M.rock} position={[(i % 2 ? 1 : -1) * (bounds.maxX + 6 + i * 2), surfaceY, bounds.maxZ - i * 8]} scale={1 + (i % 3)} />
      ))}
      <Embers count={quality === 'low' ? 150 : 500} />
    </group>
  );
}
