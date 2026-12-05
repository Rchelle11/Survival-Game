import * as THREE from 'three';

/** Lazily-created, shared canvas textures (generated in code — no image files). */
let checker: THREE.CanvasTexture | null = null;
export function getCheckerTexture() {
  if (checker) return checker;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      g.fillStyle = (x + y) % 2 ? '#1d1d2b' : '#ffffff';
      g.fillRect(x * 8, y * 8, 8, 8);
    }
  checker = new THREE.CanvasTexture(c);
  checker.wrapS = checker.wrapT = THREE.RepeatWrapping;
  checker.magFilter = THREE.NearestFilter;
  checker.colorSpace = THREE.SRGBColorSpace;
  return checker;
}

const labelCache = new Map<string, THREE.CanvasTexture>();
export function getLabelTexture(text: string, bg = '#ff4d6d', fg = '#ffffff') {
  const key = `${text}|${bg}|${fg}`;
  const hit = labelCache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = fg;
  g.font = 'bold 84px "Trebuchet MS", Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, 68);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  labelCache.set(key, t);
  return t;
}
