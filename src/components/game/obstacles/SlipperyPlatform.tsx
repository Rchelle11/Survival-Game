import * as THREE from 'three';
import type { SlipperyElement } from '../../../types/game';
import { Platform } from '../Platform';

const ICE = new THREE.MeshStandardMaterial({ color: '#c8f2ff', roughness: 0.05, metalness: 0.1, emissive: '#6fd6ff', emissiveIntensity: 0.15 });

/** An icy platform: the player controller reads `slip` from the body tag and loses grip. */
export function SlipperyPlatform({ el }: { el: SlipperyElement }) {
  return (
    <group>
      <Platform pos={el.pos} size={el.size} variant="stone" color="#bfefff" material={ICE} tag={{ kind: 'platform', id: el.id, surface: 'ice', slip: el.slip }} />
      {/* frosty sparkles */}
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} position={[el.pos[0] + ((i % 3) - 1) * el.size[0] * 0.3, el.pos[1] + el.size[1] / 2 + 0.02, el.pos[2] + (i / 5 - 0.5) * el.size[2] * 0.8]} rotation={[-Math.PI / 2, 0, i]}>
          <circleGeometry args={[0.18, 4]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.8} />
        </mesh>
      ))}
    </group>
  );
}
