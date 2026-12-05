import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  CapsuleCollider,
  RigidBody,
  useBeforePhysicsStep,
  useRapier,
  type RapierRigidBody,
} from '@react-three/rapier';
import * as THREE from 'three';
import { CharacterModel, createAnimInput, type AnimState } from './CharacterModel';
import { useGameStore } from '../../store/gameStore';
import { input, readMoveInput } from '../../systems/input';
import { runtime, addShake, effects } from '../../systems/runtime';
import { PLAYER_TAG, PlatformRegistry, PlayerBridge, StepRegistry, tagOf } from '../../systems/CollisionManager';
import { AudioManager } from '../../systems/AudioManager';
import { courseProgress } from '../../systems/LevelManager';
import type { BuiltLevel } from '../../types/game';

/** Tunable movement constants. Cosmetics never touch these. */
export const MOVE = {
  walkSpeed: 5.2,
  runSpeed: 7.6,
  groundAccel: 14, // 1/s responsiveness on the ground
  airAccel: 5, // reduced air control
  jumpVelocity: 10,
  /** extra gravity when jump is released early (variable jump height) */
  jumpCutGravity: 30,
  coyoteTime: 0.12,
  jumpBuffer: 0.14,
  dashSpeed: 13,
  dashTime: 0.18,
  dashCooldown: 1.2,
  capsuleRadius: 0.35,
  capsuleHalfHeight: 0.35,
  maxFallSpeed: 30,
};

const RAY_OFFSETS: [number, number][] = [
  [0, 0],
  [0.22, 0],
  [-0.22, 0],
  [0, 0.22],
  [0, -0.22],
];

interface Props {
  level: BuiltLevel;
}

export function Player({ level }: Props) {
  const body = useRef<RapierRigidBody>(null);
  const visual = useRef<THREE.Group>(null);
  const facing = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const anim = useRef(createAnimInput());
  const loadout = useGameStore((s) => s.save.loadout);
  const { world, rapier } = useRapier();

  // mutable controller state (never triggers React renders)
  const st = useRef({
    grounded: false,
    lastGrounded: -10,
    jumpTime: -10,
    jumping: false,
    knockTimer: 0,
    dashTimer: 0,
    dashReadyAt: 0,
    dashDir: new THREE.Vector3(),
    push: new THREE.Vector3(),
    carry: new THREE.Vector3(),
    groundHandle: -1,
    groundId: '' as string | undefined,
    slip: 0,
    yaw: Math.PI,
    targetYaw: Math.PI,
    shadowDist: 0,
    airTime: 0,
    peakFallSpeed: 0,
    lastJumpInput: -1,
    lastDashInput: -1,
  });

  const setAnim = (state: AnimState) => {
    if (anim.current.state !== state) {
      anim.current.state = state;
      anim.current.since = performance.now() / 1000;
    }
  };

  // Expose an API so obstacles can push/knock the player and the game loop can respawn it
  useEffect(() => {
    PlayerBridge.register({
      knock: (dir, strength, lift = 4) => {
        const b = body.current;
        if (!b) return;
        b.setLinvel({ x: dir.x * strength, y: lift, z: dir.z * strength }, true);
        st.current.knockTimer = 0.45;
        st.current.dashTimer = 0;
        addShake(0.35);
        AudioManager.play('hit');
        setAnim('hurt');
      },
      push: (accel) => {
        st.current.push.add(accel);
      },
      teleport: (x, y, z) => {
        const b = body.current;
        if (!b) return;
        b.setTranslation({ x, y, z }, true);
        b.setLinvel({ x: 0, y: 0, z: 0 }, true);
        st.current.knockTimer = 0;
        st.current.dashTimer = 0;
        st.current.carry.set(0, 0, 0);
        st.current.yaw = st.current.targetYaw = Math.PI; // face forward (-Z)
        runtime.playerPos.set(x, y, z);
        setAnim('idle');
      },
    });
    PlayerBodyRef.current = body.current;
    PlayerObjectRef.current = visual.current?.parent ?? null;
    return () => {
      PlayerBridge.register(null);
      PlayerBodyRef.current = null;
      PlayerObjectRef.current = null;
    };
  }, []);

  const ray = useRef(new rapier.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }));
  const moveDir = useRef(new THREE.Vector3());

  useBeforePhysicsStep(() => {
    const b = body.current;
    if (!b) return;
    const s = st.current;
    const store = useGameStore.getState();
    const status = store.status;
    const dt = world.timestep;
    const now = performance.now() / 1000;
    const pos = b.translation();
    const vel = b.linvel();

    // ---------- ground detection: several short rays from the capsule bottom ----------
    let grounded = false;
    let groundBody: RapierRigidBody | null = null;
    const footY = pos.y - MOVE.capsuleHalfHeight;
    const maxToi = MOVE.capsuleRadius + 0.14;
    for (const [ox, oz] of RAY_OFFSETS) {
      ray.current.origin = { x: pos.x + ox, y: footY, z: pos.z + oz };
      const hit = world.castRay(ray.current, maxToi, true, rapier.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, b);
      if (hit) {
        grounded = true;
        groundBody = hit.collider.parent() as RapierRigidBody | null;
        break;
      }
    }
    // long ray straight down for the contact shadow marker
    ray.current.origin = { x: pos.x, y: footY, z: pos.z };
    const shadowHit = world.castRay(ray.current, 25, true, rapier.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, b);
    s.shadowDist = shadowHit ? shadowHit.timeOfImpact : -1;

    // Don't count as grounded while still rising from a jump
    const groundVelY = groundBody ? PlatformRegistry.get(groundBody.handle)?.y ?? 0 : 0;
    if (grounded && vel.y - groundVelY > 2.5 && now - s.jumpTime < 0.3) grounded = false;

    const wasGrounded = s.grounded;
    s.grounded = grounded;
    runtime.grounded = grounded;
    if (grounded) {
      s.lastGrounded = now;
      s.jumping = false;
      const tag = tagOf(groundBody);
      s.slip = tag?.slip ?? 0;
      s.groundId = tag?.id;
      s.groundHandle = groundBody ? groundBody.handle : -1;
      if (tag?.id && status === 'playing') StepRegistry.notify(tag.id);
      const pv = groundBody ? PlatformRegistry.get(groundBody.handle) : undefined;
      if (pv) s.carry.copy(pv);
      else s.carry.set(0, 0, 0);
      if (!wasGrounded && s.peakFallSpeed > 6) {
        AudioManager.play('land');
        effects.emit('dust', [pos.x, pos.y - 0.7, pos.z]);
        setAnim('land');
        if (s.peakFallSpeed > 14) addShake(0.15);
      }
      s.peakFallSpeed = 0;
      s.airTime = 0;
    } else {
      s.airTime += dt;
      s.peakFallSpeed = Math.max(s.peakFallSpeed, -vel.y);
      // keep some of the platform's momentum in the air, decaying
      s.carry.multiplyScalar(Math.max(0, 1 - dt * 1.5));
      s.carry.y = 0;
    }

    let vx = vel.x;
    let vy = vel.y;
    let vz = vel.z;

    if (status === 'playing') {
      // ---------- horizontal movement, relative to the camera ----------
      const m = readMoveInput();
      const sens = store.save.settings.controlSensitivity;
      const yaw = runtime.cameraYaw;
      // forward is the direction the camera looks (yaw 0 → -Z)
      const fx = -Math.sin(yaw);
      const fz = -Math.cos(yaw);
      const rx = Math.cos(yaw);
      const rz = -Math.sin(yaw);
      moveDir.current.set(fx * m.y + rx * m.x, 0, fz * m.y + rz * m.x);
      const mag = Math.min(1, moveDir.current.length() * (0.85 + 0.15 * sens));
      const speed = (m.run ? MOVE.runSpeed : MOVE.walkSpeed) * mag;
      if (moveDir.current.lengthSq() > 1e-4) moveDir.current.normalize();

      const targetX = moveDir.current.x * speed + s.carry.x;
      const targetZ = moveDir.current.z * speed + s.carry.z;

      let k = (grounded ? MOVE.groundAccel : MOVE.airAccel) * (0.8 + 0.2 * sens);
      if (grounded && s.slip > 0) k *= 1 - s.slip * 0.88;
      if (s.knockTimer > 0) k *= 0.12;
      const f = Math.min(1, k * dt);

      if (s.dashTimer > 0) {
        s.dashTimer -= dt;
        vx = s.dashDir.x * MOVE.dashSpeed + s.carry.x;
        vz = s.dashDir.z * MOVE.dashSpeed + s.carry.z;
      } else {
        vx += (targetX - vx) * f;
        vz += (targetZ - vz) * f;
      }
      s.knockTimer = Math.max(0, s.knockTimer - dt);

      // external forces (water jets etc.)
      vx += s.push.x * dt;
      vz += s.push.z * dt;

      if (grounded && groundVelY !== 0 && vy < groundVelY) vy = groundVelY;

      // ---------- jump with buffer + coyote time ----------
      const jumpAge = (performance.now() - input.jumpPressedAt) / 1000;
      const canJump = grounded || now - s.lastGrounded < MOVE.coyoteTime;
      if (input.jumpPressedAt > 0 && input.jumpPressedAt !== s.lastJumpInput && jumpAge < MOVE.jumpBuffer && canJump && !s.jumping) {
        s.lastJumpInput = input.jumpPressedAt;
        vy = MOVE.jumpVelocity + Math.max(0, groundVelY);
        s.jumping = true;
        s.jumpTime = now;
        s.lastGrounded = -10;
        AudioManager.play('jump');
        store.recordJump();
        setAnim('jump');
      }
      // variable jump height: releasing early cuts the jump
      if (s.jumping && !input.jumpHeld && vy > 0) vy -= MOVE.jumpCutGravity * dt;

      // ---------- dash ----------
      if (input.dashPressedAt > 0 && input.dashPressedAt !== s.lastDashInput) {
        s.lastDashInput = input.dashPressedAt;
        if (now >= s.dashReadyAt && s.knockTimer <= 0) {
          const dir = moveDir.current.lengthSq() > 0.01 ? moveDir.current : new THREE.Vector3(Math.sin(s.yaw), 0, Math.cos(s.yaw));
          s.dashDir.copy(dir).setY(0).normalize();
          s.dashTimer = MOVE.dashTime;
          s.dashReadyAt = now + MOVE.dashCooldown;
          AudioManager.play('dash');
          effects.emit('dust', [pos.x, pos.y - 0.6, pos.z]);
        }
      }

      // facing direction follows intended movement
      if (moveDir.current.lengthSq() > 0.01 && mag > 0.05) s.targetYaw = Math.atan2(moveDir.current.x, moveDir.current.z);

      // ---------- fall detection ----------
      if (pos.y < level.killY) {
        if (store.failAttempt('fall')) {
          AudioManager.play('splash');
          effects.emit('splash', [pos.x, level.killY + 0.4, pos.z]);
          addShake(0.5);
        }
      }
    } else if (status === 'complete') {
      vx *= 0.85;
      vz *= 0.85;
    } else if (status === 'respawning') {
      // sink slowly once underwater
      if (pos.y < level.killY) {
        vx *= 0.9;
        vz *= 0.9;
        vy = Math.max(vy * 0.9, -2);
      }
    }
    s.push.set(0, 0, 0);
    vy = Math.max(vy, -MOVE.maxFallSpeed);
    b.setLinvel({ x: vx, y: vy, z: vz }, true);

    runtime.playerPos.set(pos.x, pos.y, pos.z);
    runtime.playerVel.set(vx, vy, vz);
    runtime.progress = courseProgress(level, pos.z);
  });

  // ---------- visual: facing + animation state ----------
  useFrame((state, delta) => {
    const s = st.current;
    const status = useGameStore.getState().status;
    const v = runtime.playerVel;
    const hSpeed = Math.hypot(v.x - s.carry.x, v.z - s.carry.z);

    if (status === 'complete') {
      setAnim('victory');
      // turn to face the camera
      s.targetYaw = runtime.cameraYaw;
    } else if (status === 'respawning') {
      setAnim('fall');
    } else if (s.knockTimer > 0.15) {
      setAnim('hurt');
    } else if (!s.grounded && s.airTime > 0.08) {
      setAnim(v.y > 0 ? 'jump' : 'fall');
    } else if (anim.current.state === 'land' && performance.now() / 1000 - anim.current.since < 0.15) {
      // hold landing squash briefly
    } else if (hSpeed > 6) setAnim('run');
    else if (hSpeed > 0.6) setAnim('walk');
    else setAnim('idle');
    anim.current.speed = Math.min(1, hSpeed / MOVE.runSpeed);

    // smooth rotation (shortest path)
    let diff = s.targetYaw - s.yaw;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    s.yaw += diff * Math.min(1, delta * 12);
    if (facing.current) facing.current.rotation.y = s.yaw;
    if (shadow.current) {
      const d = s.shadowDist;
      shadow.current.visible = d >= 0 && status !== 'respawning';
      // body origin sits capsuleHalfHeight above the ray origin
      shadow.current.position.y = -d + 0.03;
      const sc = Math.max(0.35, 1 - d * 0.12);
      shadow.current.scale.set(sc, sc, sc);
    }
    void state;
  });

  const [sx, sy, sz] = level.start;
  return (
    <RigidBody
      ref={body}
      colliders={false}
      position={[sx, sy, sz]}
      enabledRotations={[false, false, false]}
      ccd
      canSleep={false}
      linearDamping={0}
      userData={PLAYER_TAG}
      name="player"
    >
      <CapsuleCollider args={[MOVE.capsuleHalfHeight, MOVE.capsuleRadius]} friction={0} restitution={0} />
      <group ref={visual} position={[0, -(MOVE.capsuleHalfHeight + MOVE.capsuleRadius), 0]}>
        <group ref={facing} rotation={[0, Math.PI, 0]}>
          <CharacterModel loadout={loadout} anim={anim} />
        </group>
      </group>
      <group position={[0, -MOVE.capsuleHalfHeight, 0]}>
        <BlobShadow meshRef={shadow} />
      </group>
    </RigidBody>
  );
}

/** Shared reference to the player body for camera collision queries. */
export const PlayerBodyRef: { current: RapierRigidBody | null } = { current: null };
/** The interpolated scene object of the player (smooth even at high refresh rates). */
export const PlayerObjectRef: { current: THREE.Object3D | null } = { current: null };

/** Cheap contact shadow so the player can judge landings even on low graphics. */
function BlobShadow({ meshRef }: { meshRef: React.RefObject<THREE.Mesh> }) {
  return (
    <mesh ref={meshRef} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
      <circleGeometry args={[0.4, 20]} />
      <meshBasicMaterial color="#000" transparent opacity={0.22} depthWrite={false} />
    </mesh>
  );
}
