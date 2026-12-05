import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Atmosphere, SkyDome, rng, type WorldProps } from './common';

const PLANET = new THREE.SphereGeometry(1, 24, 16);
const RING = new THREE.TorusGeometry(1.6, 0.08, 4, 48);
const STATION = new THREE.BoxGeometry(1, 1, 1);

function Stars({ count }: { count: number }) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const r = rng(77);
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const th = r() * Math.PI * 2;
      const ph = Math.acos(2 * r() - 1);
      const rad = 250;
      arr[i * 3] = Math.sin(ph) * Math.cos(th) * rad;
      arr[i * 3 + 1] = Math.cos(ph) * rad;
      arr[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * rad;
    }
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    return g;
  }, [count]);
  const ref = useRef<THREE.Points>(null);
  useFrame(({ camera }) => ref.current?.position.copy(camera.position));
  return (
    <points ref={ref} geometry={geo} frustumCulled={false}>
      <pointsMaterial color="#ffffff" size={1.2} sizeAttenuation={false} fog={false} />
    </points>
  );
}

function Planet({ position, scale, color, ring }: { position: [number, number, number]; scale: number; color: string; ring?: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.05;
  });
  return (
    <group ref={ref} position={position} scale={scale}>
      <mesh geometry={PLANET}>
        <meshStandardMaterial color={color} roughness={0.8} fog={false} emissive={color} emissiveIntensity={0.15} />
      </mesh>
      {ring && (
        <mesh geometry={RING} rotation={[Math.PI / 2.4, 0, 0]}>
          <meshBasicMaterial color="#ffe6a8" fog={false} />
        </mesh>
      )}
    </group>
  );
}

/** Space: starfield, planets and distant stations. Uses low gravity. (Levels coming in a future update.) */
export function SpaceWorld({ theme, quality, bounds }: WorldProps) {
  const stations = useMemo(() => {
    const r = rng(31);
    return Array.from({ length: 6 }, () => ({
      x: (r() > 0.5 ? 1 : -1) * (bounds.maxX + 20 + r() * 30),
      y: -5 + r() * 15,
      z: bounds.maxZ - r() * (bounds.maxZ - bounds.minZ + 30),
    }));
  }, [bounds]);
  return (
    <group>
      <Atmosphere fog={theme.fog} near={60} far={260} />
      <SkyDome top={theme.skyTop} bottom={theme.skyBottom} />
      <Stars count={quality === 'low' ? 600 : 1800} />
      <Planet position={[-90, 40, bounds.minZ - 60]} scale={28} color="#ff8ad8" ring />
      <Planet position={[110, 10, bounds.minZ / 2]} scale={14} color="#5ad1ff" />
      <Planet position={[40, 70, bounds.maxZ + 40]} scale={8} color="#ffd36a" />
      {stations.map((s, i) => (
        <group key={i} position={[s.x, s.y, s.z]}>
          <mesh geometry={STATION} scale={[6, 1.5, 1.5]}>
            <meshStandardMaterial color="#c9d1ff" metalness={0.6} roughness={0.3} />
          </mesh>
          <mesh geometry={STATION} position={[0, 0, 0]} scale={[1.5, 1.5, 8]}>
            <meshStandardMaterial color="#9aa4e0" metalness={0.6} roughness={0.3} emissive="#5affd5" emissiveIntensity={0.2} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
