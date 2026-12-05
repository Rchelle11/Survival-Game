import { useMemo } from 'react';
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import type { PlatformVariant, Vec3 } from '../../types/game';
import type { BodyTag } from '../../systems/CollisionManager';
import { useWorldTheme } from './ThemeContext';
import { getCheckerTexture, getLabelTexture } from './textures';

const BOX = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 28);
const RING = new THREE.TorusGeometry(1, 0.16, 8, 28);
const PILLAR = new THREE.CylinderGeometry(0.22, 0.3, 1, 8);

const matCache = new Map<string, THREE.MeshStandardMaterial>();
/** Materials are cached by colour so platforms share them instead of allocating one each. */
export function sharedMat(color: string, rough = 0.7, emissive?: string) {
  const key = `${color}|${rough}|${emissive ?? ''}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: rough, emissive: emissive ?? '#000', emissiveIntensity: emissive ? 0.4 : 0 });
    matCache.set(key, m);
  }
  return m;
}

const darken = (hex: string, k: number) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();

interface VisualProps {
  size: Vec3;
  variant: PlatformVariant;
  /** override colour (disappearing, ice, etc.) */
  color?: string;
  material?: THREE.Material;
  pillars?: boolean;
}

/** Visual-only platform, reused by static and moving platforms. */
export function PlatformVisual({ size, variant, color, material, pillars = true }: VisualProps) {
  const theme = useWorldTheme();
  const [w, h, d] = size;

  if (variant === 'buoy') {
    // Round floating island with a lifebuoy-style rim
    const r = Math.min(w, d) / 2;
    return (
      <group>
        <mesh geometry={CYL} material={material ?? sharedMat(color ?? theme.platform.sand)} scale={[r, h, r]} castShadow receiveShadow />
        <mesh geometry={RING} material={sharedMat('#ff4b4b', 0.5)} position={[0, h / 2 - 0.08, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[r, r, 1.2]} />
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} geometry={BOX} material={sharedMat('#ffffff', 0.5)} position={[Math.sin((i * Math.PI) / 2) * r, h / 2 - 0.08, Math.cos((i * Math.PI) / 2) * r]} rotation={[0, (i * Math.PI) / 2, 0]} scale={[0.36, 0.34, 0.2]} />
        ))}
      </group>
    );
  }

  if (variant === 'wood') {
    const planks = Math.max(2, Math.round(d / 0.8));
    const pd = d / planks;
    const wood = sharedMat(color ?? theme.platform.wood, 0.85);
    const woodDark = sharedMat(darken(color ?? theme.platform.wood, 0.75), 0.85);
    return (
      <group>
        {Array.from({ length: planks }, (_, i) => (
          <mesh key={i} geometry={BOX} material={i % 2 ? wood : woodDark} position={[0, 0, -d / 2 + pd * (i + 0.5)]} scale={[w, h, pd * 0.92]} castShadow receiveShadow />
        ))}
        {/* rope rails (visual only, low so they don't block the camera) */}
        {[-1, 1].map((sx) => (
          <group key={sx}>
            {[-d / 2 + 0.2, d / 2 - 0.2].map((z) => (
              <mesh key={z} geometry={PILLAR} material={woodDark} position={[(sx * w) / 2, 0.35, z]} scale={[0.5, 0.9, 0.5]} castShadow />
            ))}
            <mesh geometry={BOX} material={sharedMat('#e8d3a0', 0.9)} position={[(sx * w) / 2, 0.7, 0]} scale={[0.06, 0.06, d - 0.4]} />
          </group>
        ))}
      </group>
    );
  }

  const topColor =
    color ??
    (variant === 'sand'
      ? theme.platform.sand
      : variant === 'safe'
        ? theme.platform.safe
        : variant === 'start'
          ? '#5ec8ff'
          : variant === 'finish'
            ? '#ffd84a'
            : theme.platform.stone);
  const side = sharedMat(darken(topColor, 0.78));
  const top = material ?? sharedMat(topColor, 0.6);
  return (
    <group>
      <mesh geometry={BOX} material={side} scale={[w, h, d]} castShadow receiveShadow />
      <mesh geometry={BOX} material={top} position={[0, h / 2 - 0.06, 0]} scale={[w + 0.08, 0.14, d + 0.08]} receiveShadow />
      {/* bright edge trim */}
      {[-1, 1].map((sx) => (
        <mesh key={sx} geometry={BOX} material={sharedMat(theme.platform.edge, 0.5)} position={[(sx * (w + 0.08)) / 2, h / 2 - 0.06, 0]} scale={[0.1, 0.16, d + 0.1]} />
      ))}
      {variant === 'finish' && <FinishFloor w={w} d={d} h={h} />}
      {variant === 'start' && (
        <mesh position={[0, h / 2 + 0.005, d / 2 - 1]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[w * 0.7, w * 0.175]} />
          <meshBasicMaterial map={getLabelTexture('START', '#1f8fff')} transparent />
        </mesh>
      )}
      {pillars && h >= 0.6 && (
        <>
          {[-1, 1].map((sx) =>
            [-1, 1].map((sz) => (
              <mesh key={`${sx}${sz}`} geometry={PILLAR} material={side} position={[sx * (w / 2 - 0.5), -h / 2 - 1.6, sz * (d / 2 - 0.5)]} scale={[1, 3.2, 1]} />
            )),
          )}
        </>
      )}
    </group>
  );
}

function FinishFloor({ w, d, h }: { w: number; d: number; h: number }) {
  const tex = useMemo(() => {
    const t = getCheckerTexture().clone();
    t.repeat.set(w / 2, d / 2);
    t.needsUpdate = true;
    return t;
  }, [w, d]);
  return (
    <mesh position={[0, h / 2 + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial map={tex} roughness={0.6} />
    </mesh>
  );
}

interface PlatformProps {
  pos: Vec3;
  size: Vec3;
  variant?: PlatformVariant;
  tag?: BodyTag;
  color?: string;
  material?: THREE.Material;
}

/** A static, solid platform. */
export function Platform({ pos, size, variant = 'stone', tag, color, material }: PlatformProps) {
  const [w, h, d] = size;
  return (
    <RigidBody type="fixed" position={pos} colliders={false} userData={tag ?? { kind: 'platform' }}>
      {variant === 'buoy' ? (
        <CylinderCollider args={[h / 2, Math.min(w, d) / 2]} friction={0.8} />
      ) : (
        <CuboidCollider args={[w / 2, h / 2, d / 2]} friction={0.8} />
      )}
      <PlatformVisual size={size} variant={variant} color={color} material={material} />
    </RigidBody>
  );
}
