import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useRapier } from '@react-three/rapier';
import * as THREE from 'three';
import { input } from '../../systems/input';
import { runtime } from '../../systems/runtime';
import { useGameStore } from '../../store/gameStore';
import { tagOf } from '../../systems/CollisionManager';
import { PlayerBodyRef, PlayerObjectRef } from './Player';

const CAM = {
  distance: 7.2,
  portraitDistance: 8.6,
  minPitch: 0.12,
  maxPitch: 1.15,
  defaultPitch: 0.38,
  lookHeight: 1.0,
  followSharpness: 10,
  autoCenterDelay: 2.2,
};

/**
 * Third-person camera: sits behind and above the player, can be orbited by
 * dragging, eases back behind the player when left alone, and is pulled in
 * when level geometry would block the view.
 */
export function CameraController() {
  const { camera, size } = useThree();
  const { world, rapier } = useRapier();
  const target = useRef(new THREE.Vector3(...runtime.playerPos.toArray()));
  const state = useRef({ yaw: 0, pitch: CAM.defaultPitch, lastLook: -100, dist: CAM.distance });
  const ray = useRef(new rapier.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }));
  const desired = useRef(new THREE.Vector3());

  useEffect(() => {
    state.current.yaw = 0;
    runtime.cameraYaw = 0;
  }, []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const s = state.current;
    const sens = useGameStore.getState().save.settings.cameraSensitivity;
    const status = useGameStore.getState().status;
    const now = performance.now() / 1000;

    // ---- user orbit ----
    if (input.look.dx !== 0 || input.look.dy !== 0) {
      s.yaw -= input.look.dx * 0.006 * sens;
      s.pitch += input.look.dy * 0.004 * sens;
      s.pitch = THREE.MathUtils.clamp(s.pitch, CAM.minPitch, CAM.maxPitch);
      input.look.dx = input.look.dy = 0;
      s.lastLook = now;
    } else if (now - s.lastLook > CAM.autoCenterDelay && status === 'playing') {
      // ease back to the default "behind the player" view (course runs toward -Z)
      const diff = Math.atan2(Math.sin(-s.yaw), Math.cos(-s.yaw));
      s.yaw += diff * Math.min(1, dt * 1.2);
      s.pitch += (CAM.defaultPitch - s.pitch) * Math.min(1, dt * 1.2);
    }
    runtime.cameraYaw = s.yaw;

    // ---- follow target ----
    const p = PlayerObjectRef.current?.position ?? runtime.playerPos;
    const lookY = status === 'respawning' ? Math.max(p.y, -2) : p.y;
    const tx = p.x;
    const ty = lookY + CAM.lookHeight;
    const tz = p.z;
    const f = Math.min(1, dt * CAM.followSharpness);
    target.current.x += (tx - target.current.x) * f;
    target.current.y += (ty - target.current.y) * Math.min(1, dt * 6);
    target.current.z += (tz - target.current.z) * f;

    const baseDist = size.width < size.height ? CAM.portraitDistance : CAM.distance;
    const cp = Math.cos(s.pitch);
    desired.current.set(
      target.current.x + Math.sin(s.yaw) * baseDist * cp,
      target.current.y + Math.sin(s.pitch) * baseDist,
      target.current.z + Math.cos(s.yaw) * baseDist * cp,
    );

    // ---- collision: pull the camera in front of solid level geometry ----
    let dist = baseDist;
    const dir = desired.current.clone().sub(target.current);
    const len = dir.length();
    if (len > 0.01) {
      dir.divideScalar(len);
      ray.current.origin = { x: target.current.x, y: target.current.y, z: target.current.z };
      ray.current.dir = { x: dir.x, y: dir.y, z: dir.z };
      const hit = world.castRay(
        ray.current,
        len,
        true,
        rapier.QueryFilterFlags.EXCLUDE_SENSORS,
        undefined,
        undefined,
        PlayerBodyRef.current ?? undefined,
        (c) => tagOf(c.parent() as never)?.kind === 'platform',
      );
      if (hit) dist = Math.max(1.5, hit.timeOfImpact - 0.3);
    }
    // ease distance changes so the camera doesn't pop
    s.dist += (dist - s.dist) * Math.min(1, dt * (dist < s.dist ? 20 : 3));
    camera.position.set(
      target.current.x + Math.sin(s.yaw) * s.dist * cp,
      target.current.y + Math.sin(s.pitch) * s.dist,
      target.current.z + Math.cos(s.yaw) * s.dist * cp,
    );

    // ---- shake ----
    if (runtime.shake > 0.001) {
      const k = runtime.shake * runtime.shake * 0.5;
      camera.position.x += (Math.random() - 0.5) * k;
      camera.position.y += (Math.random() - 0.5) * k;
      runtime.shake = Math.max(0, runtime.shake - dt * 2.2);
    }
    camera.lookAt(target.current.x, target.current.y + 0.3, target.current.z);
  }, -10);

  return null;
}
