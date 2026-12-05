import { useMemo } from 'react';
import * as THREE from 'three';
import { Atmosphere, LiquidPlane, SkyDome, rng, type WorldProps } from './common';

const TRUNK = new THREE.CylinderGeometry(0.4, 0.6, 1, 8);
const CANOPY = new THREE.IcosahedronGeometry(1, 0);
const FALL = new THREE.PlaneGeometry(1, 1);
const M = {
  trunk: new THREE.MeshStandardMaterial({ color: '#6b4423', roughness: 1 }),
  leaf: new THREE.MeshStandardMaterial({ color: '#2e9e4a', roughness: 0.8, flatShading: true }),
  leaf2: new THREE.MeshStandardMaterial({ color: '#5fcf5a', roughness: 0.8, flatShading: true }),
  water: new THREE.MeshStandardMaterial({ color: '#bff4ff', transparent: true, opacity: 0.75, emissive: '#7fdfff', emissiveIntensity: 0.3 }),
  cliff: new THREE.MeshStandardMaterial({ color: '#7d8f6a', roughness: 1, flatShading: true }),
};

/** Jungle: dense trees, a river and waterfalls. (Levels coming in a future update.) */
export function JungleWorld({ theme, quality, bounds, surfaceY = -2.6 }: WorldProps) {
  const trees = useMemo(() => {
    const r = rng(11);
    return Array.from({ length: quality === 'low' ? 14 : 30 }, () => ({
      x: (r() > 0.5 ? 1 : -1) * (bounds.maxX + 6 + r() * 30),
      z: bounds.maxZ - r() * (bounds.maxZ - bounds.minZ + 30),
      h: 6 + r() * 8,
      s: 2.5 + r() * 2,
    }));
  }, [bounds, quality]);
  return (
    <group>
      <Atmosphere fog={theme.fog} near={30} far={160} />
      <SkyDome top={theme.skyTop} bottom={theme.skyBottom} />
      <LiquidPlane shallow={theme.ground} deep={theme.groundDeep} foam="#d9ffe0" y={surfaceY} quality={quality} fogColor={theme.fog} />
      {trees.map((t, i) => (
        <group key={i} position={[t.x, surfaceY, t.z]}>
          <mesh geometry={TRUNK} material={M.trunk} position={[0, t.h / 2, 0]} scale={[1, t.h, 1]} castShadow />
          <mesh geometry={CANOPY} material={i % 2 ? M.leaf : M.leaf2} position={[0, t.h, 0]} scale={t.s} castShadow />
        </group>
      ))}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (bounds.maxX + 40), surfaceY, bounds.minZ / 2]}>
          <mesh geometry={CANOPY} material={M.cliff} position={[0, 10, 0]} scale={[10, 14, 12]} />
          <mesh geometry={FALL} material={M.water} position={[-s * 8, 8, 0]} rotation={[0, (s * Math.PI) / 2, 0]} scale={[5, 18, 1]} />
        </group>
      ))}
    </group>
  );
}
