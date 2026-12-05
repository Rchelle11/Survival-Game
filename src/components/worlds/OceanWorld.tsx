import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Atmosphere, Clouds, LiquidPlane, SkyDome, rng, type WorldProps } from './common';

const TRUNK = new THREE.CylinderGeometry(0.18, 0.28, 1, 7);
const LEAF = new THREE.ConeGeometry(0.5, 2.6, 4);
const ISLAND = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
const BUOY = new THREE.TorusGeometry(0.7, 0.25, 8, 20, Math.PI / 2);
const ROCK = new THREE.DodecahedronGeometry(1, 0);

const M = {
  sand: new THREE.MeshStandardMaterial({ color: '#f7dd9c', roughness: 1 }),
  grass: new THREE.MeshStandardMaterial({ color: '#5fd068', roughness: 0.9 }),
  trunk: new THREE.MeshStandardMaterial({ color: '#9a6a3a', roughness: 1 }),
  leaf: new THREE.MeshStandardMaterial({ color: '#2fbf5b', roughness: 0.8 }),
  red: new THREE.MeshStandardMaterial({ color: '#ff4b4b', roughness: 0.5 }),
  white: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 }),
  rock: new THREE.MeshStandardMaterial({ color: '#9fb4bd', roughness: 0.9, flatShading: true }),
};

function Palm({ position, scale = 1, lean = 0 }: { position: [number, number, number]; scale?: number; lean?: number }) {
  return (
    <group position={position} scale={scale} rotation={[0, 0, lean]}>
      <mesh geometry={TRUNK} material={M.trunk} position={[0, 2, 0]} scale={[1, 4, 1]} castShadow />
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} geometry={LEAF} material={M.leaf} position={[0, 4, 0]} rotation={[Math.PI / 2.4, (i / 6) * Math.PI * 2, 0]} scale={[1, 1, 0.25]} castShadow />
      ))}
    </group>
  );
}

function Lifebuoy({ position, phase }: { position: [number, number, number]; phase: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.position.y = position[1] + Math.sin(clock.elapsedTime * 1.5 + phase) * 0.15;
    ref.current.rotation.z = Math.sin(clock.elapsedTime + phase) * 0.1;
  });
  return (
    <group ref={ref} position={position} rotation={[-Math.PI / 2, 0, 0]}>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} geometry={BUOY} material={i % 2 ? M.white : M.red} rotation={[0, 0, (i * Math.PI) / 2]} />
      ))}
    </group>
  );
}

/** Tropical ocean: turquoise sea, sandy islands with palms, floating lifebuoys. */
export function OceanWorld({ theme, quality, bounds, surfaceY = -2.6 }: WorldProps) {
  const decor = useMemo(() => {
    const r = rng(42);
    const islands: { x: number; z: number; s: number; palms: number }[] = [];
    const len = bounds.maxZ - bounds.minZ;
    const count = quality === 'low' ? 6 : 12;
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1;
      islands.push({
        x: side * (bounds.maxX + 14 + r() * 30),
        z: bounds.maxZ + 10 - r() * (len + 40),
        s: 4 + r() * 6,
        palms: 1 + Math.floor(r() * 3),
      });
    }
    const buoys = Array.from({ length: quality === 'low' ? 6 : 14 }, () => ({
      x: (r() > 0.5 ? 1 : -1) * (bounds.maxX + 3 + r() * 10),
      z: bounds.maxZ - r() * len,
      p: r() * 6,
    }));
    const rocks = Array.from({ length: 10 }, () => ({
      x: (r() > 0.5 ? 1 : -1) * (bounds.maxX + 5 + r() * 25),
      z: bounds.maxZ - r() * len,
      s: 0.8 + r() * 1.6,
    }));
    return { islands, buoys, rocks };
  }, [bounds, quality]);

  return (
    <group>
      <Atmosphere fog={theme.fog} near={50} far={230} />
      <SkyDome top={theme.skyTop} bottom={theme.skyBottom} />
      <LiquidPlane shallow={theme.ground} deep={theme.groundDeep} y={surfaceY} quality={quality} fogColor={theme.fog} />
      {quality !== 'low' && <Clouds bounds={bounds} count={12} />}
      {decor.islands.map((is, i) => (
        <group key={i} position={[is.x, surfaceY - 0.6, is.z]}>
          <mesh geometry={ISLAND} material={M.sand} scale={[is.s, is.s * 0.35, is.s]} receiveShadow />
          <mesh geometry={ISLAND} material={M.grass} position={[0, is.s * 0.18, 0]} scale={[is.s * 0.6, is.s * 0.22, is.s * 0.6]} />
          {Array.from({ length: is.palms }, (_, j) => (
            <Palm key={j} position={[(j - 1) * is.s * 0.3, is.s * 0.3, (j % 2) * is.s * 0.2]} scale={0.8 + j * 0.2} lean={(j - 1) * 0.15} />
          ))}
        </group>
      ))}
      {decor.buoys.map((b, i) => (
        <Lifebuoy key={i} position={[b.x, surfaceY + 0.1, b.z]} phase={b.p} />
      ))}
      {decor.rocks.map((rk, i) => (
        <mesh key={i} geometry={ROCK} material={M.rock} position={[rk.x, surfaceY, rk.z]} scale={rk.s} />
      ))}
    </group>
  );
}
