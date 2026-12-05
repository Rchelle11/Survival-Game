import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { WorldTheme } from '../../data/worlds';
import type { GraphicsQuality } from '../../types/game';

export interface WorldProps {
  theme: WorldTheme;
  quality: GraphicsQuality;
  /** course bounds, used to scatter decorations around the play area */
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  /** surface height of the hazard plane (water/lava) */
  surfaceY?: number;
}

/** Deterministic pseudo-random so decor placement is identical every load. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Big inverted sphere with a vertical gradient. Cheap and fog-free. */
export function SkyDome({ top, bottom }: { top: string; bottom: string }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new THREE.Color(top) }, bottom: { value: new THREE.Color(bottom) } },
        vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform vec3 top; uniform vec3 bottom; varying vec3 vP;
          void main(){ float h = clamp(vP.y*1.4+0.1,0.0,1.0); gl_FragColor = vec4(mix(bottom, top, pow(h,0.8)),1.0); }`,
      }),
    [top, bottom],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  const ref = useRef<THREE.Mesh>(null);
  // follow the camera so the sky is never clipped
  useFrame(({ camera }) => ref.current?.position.copy(camera.position));
  return (
    <mesh ref={ref} material={mat} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[400, 24, 12]} />
    </mesh>
  );
}

/** Scene fog + background colour. */
export function Atmosphere({ fog, near = 40, far = 180 }: { fog: string; near?: number; far?: number }) {
  const { scene } = useThree();
  useEffect(() => {
    scene.fog = new THREE.Fog(fog, near, far);
    scene.background = new THREE.Color(fog);
    return () => {
      scene.fog = null;
    };
  }, [scene, fog, near, far]);
  return null;
}

/**
 * Animated liquid surface (ocean, lava, icy water, void). Gentle vertex waves
 * + stylised foam bands. Segment count drops on low graphics.
 */
export function LiquidPlane({
  shallow,
  deep,
  foam = '#ffffff',
  y = -2.6,
  speed = 1,
  waveHeight = 0.18,
  quality,
  glow = 0,
  fogColor,
  center = [0, 0],
}: {
  shallow: string;
  deep: string;
  foam?: string;
  y?: number;
  speed?: number;
  waveHeight?: number;
  quality: GraphicsQuality;
  glow?: number;
  fogColor: string;
  center?: [number, number];
}) {
  const segs = quality === 'low' ? 24 : quality === 'medium' ? 64 : 110;
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uShallow: { value: new THREE.Color(shallow) },
          uDeep: { value: new THREE.Color(deep) },
          uFoam: { value: new THREE.Color(foam) },
          uFog: { value: new THREE.Color(fogColor) },
          uWave: { value: waveHeight },
          uGlow: { value: glow },
          uCenter: { value: new THREE.Vector2(center[0], center[1]) },
        },
        vertexShader: `
          uniform float uTime; uniform float uWave;
          varying vec2 vW; varying float vH; varying float vDist;
          void main(){
            vec4 wp = modelMatrix * vec4(position,1.0);
            float h = sin(wp.x*0.35 + uTime*1.3)*0.5 + sin(wp.z*0.28 + uTime*1.1)*0.5 + sin((wp.x+wp.z)*0.6 + uTime*2.0)*0.25;
            wp.y += h * uWave;
            vH = h; vW = wp.xz;
            vec4 mv = viewMatrix * wp;
            vDist = -mv.z;
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `
          uniform float uTime; uniform vec3 uShallow; uniform vec3 uDeep; uniform vec3 uFoam; uniform vec3 uFog; uniform float uGlow; uniform vec2 uCenter;
          varying vec2 vW; varying float vH; varying float vDist;
          void main(){
            float depth = smoothstep(4.0, 40.0, abs(vW.x - uCenter.x));
            vec3 col = mix(uShallow, uDeep, depth);
            col += vH * 0.06;
            float bands = sin(vW.x*1.7 + sin(vW.y*0.9 + uTime)*1.5 + uTime*0.8) * sin(vW.y*1.3 - uTime*0.6);
            float foam = smoothstep(0.82, 0.95, bands);
            col = mix(col, uFoam, foam*0.55);
            col += uGlow * (0.5 + 0.5*sin(vW.x*0.5+uTime*2.0)*sin(vW.y*0.4-uTime)) * 0.25;
            float f = smoothstep(60.0, 220.0, vDist);
            gl_FragColor = vec4(mix(col, uFog, f), 1.0);
          }`,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shallow, deep, foam, fogColor, waveHeight, glow],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock, camera }) => {
    mat.uniforms.uTime.value = clock.elapsedTime * speed;
    // keep the (finite) plane centred under the camera so it reaches the horizon
    if (ref.current) {
      ref.current.position.x = Math.round(camera.position.x / 10) * 10;
      ref.current.position.z = Math.round(camera.position.z / 10) * 10;
    }
  });
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} material={mat} frustumCulled={false}>
      <planeGeometry args={[460, 460, segs, segs]} />
    </mesh>
  );
}

const CLOUD = new THREE.SphereGeometry(1, 12, 8);
const CLOUD_MAT = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#ffffff', emissiveIntensity: 0.35 });

export function Clouds({ count = 10, bounds, seed = 7, y = 26, color }: { count?: number; bounds: WorldProps['bounds']; seed?: number; y?: number; color?: string }) {
  const clouds = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: count }, () => ({
      x: (r() - 0.5) * 160,
      y: y + r() * 12,
      z: bounds.minZ + r() * (bounds.maxZ - bounds.minZ + 60) - 30,
      s: 3 + r() * 4,
      parts: 3 + Math.floor(r() * 3),
    }));
  }, [count, bounds.minZ, bounds.maxZ, seed, y]);
  const group = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (group.current) group.current.position.x = Math.sin(clock.elapsedTime * 0.02) * 25;
  });
  const mat = useMemo(() => (color ? new THREE.MeshStandardMaterial({ color, roughness: 1 }) : CLOUD_MAT), [color]);
  return (
    <group ref={group}>
      {clouds.map((c, i) => (
        <group key={i} position={[c.x, c.y, c.z]} scale={c.s}>
          {Array.from({ length: c.parts }, (_, j) => (
            <mesh key={j} geometry={CLOUD} material={mat} position={[j * 0.9 - c.parts * 0.45, Math.sin(j * 2) * 0.2, 0]} scale={[1, 0.7, 0.8]} />
          ))}
        </group>
      ))}
    </group>
  );
}

/** Lighting rig: the shadow-casting sun follows the player so a small shadow map covers the action. */
export function Lights({ theme, quality, follow }: { theme: WorldTheme; quality: GraphicsQuality; follow?: () => THREE.Vector3 }) {
  const light = useRef<THREE.DirectionalLight>(null);
  const shadowSize = quality === 'high' ? 2048 : 1024;
  useFrame(() => {
    const l = light.current;
    if (!l || !follow) return;
    const p = follow();
    l.position.set(p.x + 8, p.y + 18, p.z + 6);
    l.target.position.set(p.x, p.y, p.z);
    l.target.updateMatrixWorld();
  });
  return (
    <>
      <hemisphereLight args={[theme.ambient, theme.groundDeep, 0.9]} />
      <ambientLight intensity={0.25} />
      <directionalLight
        ref={light}
        position={[8, 18, 6]}
        intensity={1.6}
        color={theme.sun}
        castShadow={quality !== 'low'}
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-near={1}
        shadow-camera-far={60}
        shadow-bias={-0.0005}
      />
    </>
  );
}
