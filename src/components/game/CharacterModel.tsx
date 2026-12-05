import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CharacterLoadout } from '../../types/game';
import { getCharacter, getCosmetic } from '../../data/characters';

export type AnimState = 'idle' | 'walk' | 'run' | 'jump' | 'fall' | 'land' | 'victory' | 'hurt';

/** Mutable animation input written by the player controller every frame. */
export interface AnimInput {
  state: AnimState;
  /** 0..1 normalised horizontal speed */
  speed: number;
  /** time the current state started (seconds, performance clock) */
  since: number;
}

const IDLE_ANIM: AnimInput = { state: 'idle', speed: 0, since: 0 };

export const createAnimInput = (): AnimInput => ({ state: 'idle', speed: 0, since: 0 });

// ---- shared geometries (created once, reused by every character instance) ----
const G = {
  body: new THREE.CapsuleGeometry(0.42, 0.5, 6, 16),
  sphere: new THREE.SphereGeometry(1, 16, 12),
  smallSphere: new THREE.SphereGeometry(1, 10, 8),
  arm: new THREE.CapsuleGeometry(0.1, 0.22, 4, 8),
  cylinder: new THREE.CylinderGeometry(1, 1, 1, 20),
  torus: new THREE.TorusGeometry(1, 0.12, 8, 24),
  cone: new THREE.ConeGeometry(1, 1, 12),
  box: new THREE.BoxGeometry(1, 1, 1),
  mouth: new THREE.TorusGeometry(0.07, 0.022, 6, 12, Math.PI),
  plane: new THREE.PlaneGeometry(1, 1, 1, 4),
};

const mat = (color: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...extra });

const BLACK = mat('#1b1b2a', { roughness: 0.3 });
const WHITE = mat('#ffffff', { roughness: 0.3 });
const CHEEK = mat('#ff8fb0', { transparent: true, opacity: 0.7 });
const PROP_A = mat('#ff4d6d');
const PROP_B = mat('#3fb6ff');
const GEM = mat('#ff3355');

interface Props {
  loadout: CharacterLoadout;
  anim?: React.MutableRefObject<AnimInput>;
  /** idle preview mode for menus */
  preview?: boolean;
  castShadow?: boolean;
}

export function CharacterModel({ loadout, anim, preview, castShadow = true }: Props) {
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const footL = useRef<THREE.Group>(null);
  const footR = useRef<THREE.Group>(null);
  const cape = useRef<THREE.Group>(null);
  const propeller = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);

  const character = getCharacter(loadout.characterId);
  const materials = useMemo(() => {
    const c = (slot: Parameters<typeof getCosmetic>[0], id: string, fallback = '#888') => getCosmetic(slot, id)?.color ?? fallback;
    return {
      body: mat(loadout.bodyColor, { roughness: 0.45 }),
      belly: mat(character.bellyColor, { roughness: 0.5 }),
      shoes: mat(c('shoes', loadout.shoes, '#ff3b3b'), { roughness: 0.4 }),
      hat: mat(c('hat', loadout.hat), { roughness: 0.5, metalness: loadout.hat === 'crown' ? 0.6 : 0 }),
      hair: mat(c('hair', loadout.hair)),
      glasses: mat(c('glasses', loadout.glasses), { roughness: 0.2 }),
      lens: mat(loadout.glasses === 'goggles' ? '#9fe8ff' : '#222233', { roughness: 0.1, transparent: true, opacity: loadout.glasses === 'round' ? 0.25 : 0.85 }),
      outfit: mat(c('outfit', loadout.outfit)),
      outfitAlt: mat('#ffffff'),
      acc: mat(c('accessory', loadout.accessory), { side: THREE.DoubleSide }),
      accAlt: mat('#ffffff'),
    };
  }, [loadout, character.bellyColor]);
  // dispose per-loadout materials when they are replaced or the model unmounts
  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials]);

  // Animation state that persists between frames
  const smooth = useRef({ squash: 1, lean: 0, blink: 0, nextBlink: 2 });

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const a = anim?.current ?? IDLE_ANIM;
    const sinceState = performance.now() / 1000 - a.since;
    const s = smooth.current;
    const dt = Math.min(delta, 0.05);

    let targetSquash = 1;
    let bob = 0;
    let lean = 0;
    let armSwing = 0;
    let armRaise = 0.15;
    let footSwing = 0;
    let spin = 0;

    switch (a.state) {
      case 'idle': {
        targetSquash = 1 + Math.sin(t * 2.4) * 0.025;
        armSwing = Math.sin(t * 2.4) * 0.08;
        break;
      }
      case 'walk':
      case 'run': {
        const run = a.state === 'run';
        const freq = run ? 13 : 9;
        const ph = t * freq;
        footSwing = Math.sin(ph) * (run ? 0.9 : 0.6) * Math.max(0.4, a.speed);
        armSwing = -Math.sin(ph) * (run ? 0.9 : 0.5);
        bob = Math.abs(Math.sin(ph)) * (run ? 0.1 : 0.06);
        lean = run ? 0.22 : 0.1;
        targetSquash = 1 - Math.abs(Math.cos(ph)) * 0.04;
        break;
      }
      case 'jump': {
        targetSquash = 1.12;
        armRaise = 2.4;
        footSwing = 0.3;
        lean = 0.1;
        break;
      }
      case 'fall': {
        targetSquash = 1.05;
        armRaise = 2.6 + Math.sin(t * 22) * 0.4;
        footSwing = Math.sin(t * 18) * 0.6;
        break;
      }
      case 'hurt': {
        targetSquash = 0.92;
        armRaise = 1.8;
        lean = -0.3;
        break;
      }
      case 'land': {
        targetSquash = sinceState < 0.12 ? 0.78 : 1;
        armRaise = 0.6;
        break;
      }
      case 'victory': {
        const hop = Math.abs(Math.sin(t * 6));
        bob = hop * 0.35;
        targetSquash = 1 + (hop - 0.5) * 0.12;
        armRaise = 2.6 + Math.sin(t * 12) * 0.3;
        spin = Math.min(1, sinceState / 0.8) * Math.PI * 2;
        break;
      }
    }

    s.squash += (targetSquash - s.squash) * Math.min(1, dt * 18);
    s.lean += (lean - s.lean) * Math.min(1, dt * 10);

    if (body.current) {
      body.current.scale.set(1 / Math.sqrt(s.squash), s.squash, 1 / Math.sqrt(s.squash));
      body.current.position.y = bob;
      body.current.rotation.x = s.lean;
      body.current.rotation.y = a.state === 'victory' ? spin : 0;
    }
    if (armL.current && armR.current) {
      armL.current.rotation.x = armSwing;
      armR.current.rotation.x = -armSwing;
      armL.current.rotation.z = armRaise;
      armR.current.rotation.z = -armRaise;
    }
    if (footL.current && footR.current) {
      footL.current.rotation.x = footSwing;
      footR.current.rotation.x = -footSwing;
    }
    if (cape.current) {
      cape.current.rotation.x = 0.15 + s.lean * 1.5 + Math.sin(t * 6) * 0.06 + (a.speed || 0) * 0.5;
    }
    if (propeller.current) propeller.current.rotation.y += dt * (6 + (a.speed || 0) * 18);
    // blinking
    s.nextBlink -= dt;
    if (s.nextBlink <= 0) {
      s.blink = 0.12;
      s.nextBlink = 2 + Math.random() * 3;
    }
    if (s.blink > 0) s.blink -= dt;
    if (eyes.current) eyes.current.scale.y = s.blink > 0 ? 0.1 : 1;
    if (preview && root.current) root.current.rotation.y = Math.sin(t * 0.6) * 0.5;
  });

  const shadow = castShadow;
  const hatY = 1.3;

  return (
    <group ref={root}>
      <group ref={body}>
        {/* body */}
        <mesh geometry={G.body} material={materials.body} position={[0, 0.72, 0]} castShadow={shadow} />
        <mesh geometry={G.sphere} material={materials.belly} position={[0, 0.62, 0.2]} scale={[0.3, 0.32, 0.24]} />

        {/* face */}
        <group ref={eyes} position={[0, 1.0, 0.36]}>
          {[-0.13, 0.13].map((x) => (
            <group key={x} position={[x, 0, 0]}>
              <mesh geometry={G.smallSphere} material={WHITE} scale={[0.085, 0.11, 0.05]} />
              <mesh geometry={G.smallSphere} material={BLACK} position={[0, -0.01, 0.035]} scale={[0.05, 0.07, 0.03]} />
              <mesh geometry={G.smallSphere} material={WHITE} position={[0.018, 0.025, 0.06]} scale={0.015} />
            </group>
          ))}
        </group>
        <mesh geometry={G.mouth} material={BLACK} position={[0, 0.86, 0.405]} rotation={[0, 0, Math.PI]} />
        {[-0.24, 0.24].map((x) => (
          <mesh key={x} geometry={G.smallSphere} material={CHEEK} position={[x, 0.9, 0.33]} scale={[0.06, 0.035, 0.02]} rotation={[0, x * 1.6, 0]} />
        ))}

        {/* arms */}
        <group ref={armL} position={[-0.42, 0.78, 0]}>
          <mesh geometry={G.arm} material={materials.body} position={[-0.04, -0.17, 0]} castShadow={shadow} />
        </group>
        <group ref={armR} position={[0.42, 0.78, 0]}>
          <mesh geometry={G.arm} material={materials.body} position={[0.04, -0.17, 0]} castShadow={shadow} />
        </group>

        <Outfit id={loadout.outfit} m={materials.outfit} alt={materials.outfitAlt} />
        <Hair id={loadout.hair} m={materials.hair} />
        <Glasses id={loadout.glasses} frame={materials.glasses} lens={materials.lens} />
        <Hat id={loadout.hat} m={materials.hat} y={hatY} propellerRef={propeller} />
        <Accessory id={loadout.accessory} m={materials.acc} alt={materials.accAlt} capeRef={cape} />
      </group>

      {/* feet */}
      <group ref={footL} position={[-0.17, 0.2, 0]}>
        <mesh geometry={G.sphere} material={materials.shoes} position={[0, -0.12, 0.06]} scale={[0.13, 0.09, 0.19]} castShadow={shadow} />
      </group>
      <group ref={footR} position={[0.17, 0.2, 0]}>
        <mesh geometry={G.sphere} material={materials.shoes} position={[0, -0.12, 0.06]} scale={[0.13, 0.09, 0.19]} castShadow={shadow} />
      </group>
    </group>
  );
}

function Outfit({ id, m, alt }: { id: string; m: THREE.Material; alt: THREE.Material }) {
  switch (id) {
    case 'stripes':
      return (
        <group>
          {[0.42, 0.56, 0.7].map((y) => (
            <mesh key={y} geometry={G.cylinder} material={m} position={[0, y, 0]} scale={[0.43, 0.06, 0.43]} />
          ))}
        </group>
      );
    case 'overalls':
      return (
        <group>
          <mesh geometry={G.cylinder} material={m} position={[0, 0.45, 0]} scale={[0.435, 0.32, 0.435]} />
          <mesh geometry={G.box} material={m} position={[0, 0.72, 0.33]} scale={[0.34, 0.26, 0.12]} />
          {[-0.2, 0.2].map((x) => (
            <mesh key={x} geometry={G.box} material={m} position={[x, 0.82, 0.05]} scale={[0.07, 0.5, 0.72]} rotation={[0, 0, 0]} />
          ))}
          {[-0.12, 0.12].map((x) => (
            <mesh key={x} geometry={G.smallSphere} material={alt} position={[x, 0.82, 0.4]} scale={0.03} />
          ))}
        </group>
      );
    case 'tee':
      return <mesh geometry={G.cylinder} material={m} position={[0, 0.62, 0]} scale={[0.435, 0.34, 0.435]} />;
    case 'lifevest':
      return (
        <group>
          <mesh geometry={G.cylinder} material={m} position={[0, 0.64, 0]} scale={[0.47, 0.38, 0.47]} />
          {[0.52, 0.76].map((y) => (
            <mesh key={y} geometry={G.cylinder} material={alt} position={[0, y, 0]} scale={[0.475, 0.04, 0.475]} />
          ))}
        </group>
      );
    default:
      return null;
  }
}

function Hair({ id, m }: { id: string; m: THREE.Material }) {
  switch (id) {
    case 'tuft':
      return (
        <group position={[0, 1.33, 0]}>
          {[-0.4, 0, 0.4].map((r) => (
            <mesh key={r} geometry={G.cone} material={m} rotation={[0, 0, r]} position={[r * 0.15, 0.05, 0]} scale={[0.06, 0.2, 0.06]} />
          ))}
        </group>
      );
    case 'bow':
      return (
        <group position={[0.18, 1.3, 0.05]} rotation={[0, 0, -0.4]}>
          <mesh geometry={G.cone} material={m} position={[-0.1, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.09, 0.16, 0.09]} />
          <mesh geometry={G.cone} material={m} position={[0.1, 0, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[0.09, 0.16, 0.09]} />
          <mesh geometry={G.smallSphere} material={m} scale={0.05} />
        </group>
      );
    case 'spikes':
      return (
        <group position={[0, 1.24, 0]}>
          {Array.from({ length: 7 }, (_, i) => {
            const a = (i / 7) * Math.PI * 2;
            return (
              <mesh key={i} geometry={G.cone} material={m} position={[Math.sin(a) * 0.18, 0.08, Math.cos(a) * 0.18 - 0.04]} rotation={[Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5]} scale={[0.07, 0.22, 0.07]} />
            );
          })}
        </group>
      );
    case 'bun':
      return <mesh geometry={G.sphere} material={m} position={[0, 1.34, -0.14]} scale={0.14} />;
    default:
      return null;
  }
}

function Glasses({ id, frame, lens }: { id: string; frame: THREE.Material; lens: THREE.Material }) {
  if (id === 'none') return null;
  if (id === 'shades') {
    return (
      <group position={[0, 1.0, 0.42]}>
        {[-0.13, 0.13].map((x) => (
          <mesh key={x} geometry={G.box} material={lens} position={[x, 0, 0]} scale={[0.2, 0.12, 0.03]} />
        ))}
        <mesh geometry={G.box} material={frame} scale={[0.5, 0.03, 0.03]} position={[0, 0.05, 0]} />
      </group>
    );
  }
  const goggles = id === 'goggles';
  return (
    <group position={[0, 1.0, 0.41]}>
      {[-0.13, 0.13].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh geometry={G.torus} material={frame} scale={goggles ? 0.1 : 0.085} />
          <mesh geometry={G.cylinder} material={lens} rotation={[Math.PI / 2, 0, 0]} scale={[goggles ? 0.09 : 0.08, 0.01, goggles ? 0.09 : 0.08]} />
        </group>
      ))}
      {goggles ? (
        <mesh geometry={G.torus} material={frame} position={[0, 0, -0.4]} rotation={[Math.PI / 2, 0, 0]} scale={[0.43, 0.43, 0.3]} />
      ) : (
        <mesh geometry={G.box} material={frame} scale={[0.08, 0.02, 0.02]} />
      )}
    </group>
  );
}

function Hat({ id, m, y, propellerRef }: { id: string; m: THREE.Material; y: number; propellerRef: React.RefObject<THREE.Group> }) {
  switch (id) {
    case 'cap':
      return (
        <group position={[0, y - 0.08, 0]}>
          <mesh geometry={G.sphere} material={m} scale={[0.41, 0.24, 0.41]} />
          <mesh geometry={G.cylinder} material={m} position={[0, -0.02, 0.32]} scale={[0.24, 0.03, 0.2]} />
        </group>
      );
    case 'beanie':
      return (
        <group position={[0, y - 0.1, 0]}>
          <mesh geometry={G.sphere} material={m} scale={[0.43, 0.3, 0.43]} />
          <mesh geometry={G.cylinder} material={WHITE} position={[0, -0.05, 0]} scale={[0.44, 0.08, 0.44]} />
          <mesh geometry={G.sphere} material={WHITE} position={[0, 0.3, 0]} scale={0.09} />
        </group>
      );
    case 'propeller':
      return (
        <group position={[0, y - 0.08, 0]}>
          <mesh geometry={G.sphere} material={m} scale={[0.4, 0.22, 0.4]} />
          <mesh geometry={G.cylinder} material={BLACK} position={[0, 0.27, 0]} scale={[0.02, 0.14, 0.02]} />
          <group ref={propellerRef} position={[0, 0.34, 0]}>
            <mesh geometry={G.box} material={PROP_A} scale={[0.5, 0.015, 0.08]} />
            <mesh geometry={G.box} material={PROP_B} scale={[0.08, 0.015, 0.5]} />
          </group>
        </group>
      );
    case 'crown':
      return (
        <group position={[0, y + 0.02, 0]}>
          <mesh geometry={G.cylinder} material={m} scale={[0.24, 0.12, 0.24]} />
          {Array.from({ length: 6 }, (_, i) => {
            const a = (i / 6) * Math.PI * 2;
            return <mesh key={i} geometry={G.cone} material={m} position={[Math.sin(a) * 0.2, 0.12, Math.cos(a) * 0.2]} scale={[0.05, 0.12, 0.05]} />;
          })}
          <mesh geometry={G.smallSphere} material={GEM} position={[0, 0.02, 0.24]} scale={0.04} />
        </group>
      );
    case 'pirate':
      return (
        <group position={[0, y, 0]}>
          <mesh geometry={G.cylinder} material={m} scale={[0.52, 0.05, 0.3]} />
          <mesh geometry={G.sphere} material={m} position={[0, 0.06, 0]} scale={[0.32, 0.2, 0.26]} />
          <mesh geometry={G.smallSphere} material={WHITE} position={[0, 0.1, 0.24]} scale={0.05} />
        </group>
      );
    default:
      return null;
  }
}

function Accessory({ id, m, alt, capeRef }: { id: string; m: THREE.Material; alt: THREE.Material; capeRef: React.RefObject<THREE.Group> }) {
  switch (id) {
    case 'scarf':
      return (
        <group>
          <mesh geometry={G.torus} material={m} position={[0, 0.84, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.4, 0.4, 0.6]} />
          <mesh geometry={G.box} material={m} position={[0.18, 0.7, 0.36]} rotation={[0.2, 0, 0.2]} scale={[0.1, 0.26, 0.05]} />
        </group>
      );
    case 'backpack':
      return (
        <group position={[0, 0.66, -0.42]}>
          <mesh geometry={G.box} material={m} scale={[0.46, 0.5, 0.2]} />
          <mesh geometry={G.box} material={alt} position={[0, -0.08, -0.11]} scale={[0.3, 0.18, 0.04]} />
        </group>
      );
    case 'cape':
      return (
        <group ref={capeRef} position={[0, 1.02, -0.38]}>
          <mesh geometry={G.plane} material={m} position={[0, -0.42, 0]} scale={[0.7, 0.85, 1]} />
        </group>
      );
    case 'floatie':
      return (
        <group position={[0, 0.48, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh geometry={G.torus} material={m} scale={[0.5, 0.5, 1.4]} />
        </group>
      );
    default:
      return null;
  }
}
