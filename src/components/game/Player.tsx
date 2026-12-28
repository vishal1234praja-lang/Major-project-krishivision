import { type MutableRefObject, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CapsuleCollider, type RapierRigidBody, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { GOL_BAZAR_CONFIG } from '../../game/zones/golBazarData';
import type { InputState, PlayerRuntimeState } from '../../game/types';

interface PlayerProps {
  inputRef: MutableRefObject<InputState>;
  cameraYawRef: MutableRefObject<number>;
  playerPosRef: MutableRefObject<THREE.Vector3>;
  playerStateRef: MutableRefObject<PlayerRuntimeState>;
  resetCounter: number;
  isDriving: boolean;
  exitSignal: { x: number; y: number; z: number; yaw: number; seq: number } | null;
  teleportSignal?: { x: number; y: number; z: number; yaw: number; seq: number } | null;
}

// Module-scope reusable math helpers (zero allocations inside useFrame)
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _vel = { x: 0, y: 0, z: 0 };

const WALK_SPEED = 5.4;
const SPRINT_SPEED = 9.2;
const JUMP_SPEED = 8.4;
const ACCEL = 16;
const DECEL = 14;
const CAPSULE_HALF_HEIGHT = 0.52;
const CAPSULE_RADIUS = 0.34;
const FOOT_OFFSET = CAPSULE_HALF_HEIGHT + CAPSULE_RADIUS; // 0.86m

function shortestAngleDiff(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function Player({
  inputRef,
  cameraYawRef,
  playerPosRef,
  playerStateRef,
  resetCounter,
  isDriving,
  exitSignal,
  teleportSignal,
}: PlayerProps) {
  const bodyRef = useRef<RapierRigidBody>(null);
  const visualGroupRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const bodyTiltRef = useRef<THREE.Group>(null);

  const headingRef = useRef(Math.PI); // Math.PI = facing -Z (down Sadar Main Road)
  const walkPhaseRef = useRef(0);
  const curVelX = useRef(0);
  const curVelZ = useRef(0);

  // Soft radial contact shadow texture for grounded feet
  const contactShadowTex = useMemo(() => {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(0,0,0,0.48)');
    grad.addColorStop(0.65, 'rgba(0,0,0,0.18)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      contactShadowTex.dispose();
    };
  }, [contactShadowTex]);

  // Reset player position when user presses R or clicks Reset
  useEffect(() => {
    if (resetCounter === 0 || !bodyRef.current) return;
    const sp = GOL_BAZAR_CONFIG.spawnPosition;
    bodyRef.current.setTranslation({ x: sp.x, y: sp.y, z: sp.z }, true);
    bodyRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
    curVelX.current = 0;
    curVelZ.current = 0;
    headingRef.current = Math.PI;
    cameraYawRef.current = GOL_BAZAR_CONFIG.spawnYaw;
  }, [resetCounter, cameraYawRef]);

  // Restore player safely beside the motorcycle when exiting
  useEffect(() => {
    if (!exitSignal || !bodyRef.current) return;
    bodyRef.current.setTranslation({ x: exitSignal.x, y: exitSignal.y, z: exitSignal.z }, true);
    bodyRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
    curVelX.current = 0;
    curVelZ.current = 0;
    headingRef.current = exitSignal.yaw;
    playerPosRef.current.set(exitSignal.x, exitSignal.y, exitSignal.z);
    playerStateRef.current.position.x = exitSignal.x;
    playerStateRef.current.position.y = exitSignal.y;
    playerStateRef.current.position.z = exitSignal.z;
  }, [exitSignal, playerPosRef, playerStateRef]);

  // Quick travel between Jabalpur zones while walking
  useEffect(() => {
    if (!teleportSignal || isDriving || !bodyRef.current) return;
    bodyRef.current.setTranslation(
      { x: teleportSignal.x, y: teleportSignal.y, z: teleportSignal.z },
      true,
    );
    bodyRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
    curVelX.current = 0;
    curVelZ.current = 0;
    headingRef.current = Math.PI;
    cameraYawRef.current = teleportSignal.yaw;
    playerPosRef.current.set(teleportSignal.x, teleportSignal.y, teleportSignal.z);
    playerStateRef.current.position.x = teleportSignal.x;
    playerStateRef.current.position.y = teleportSignal.y;
    playerStateRef.current.position.z = teleportSignal.z;
  }, [teleportSignal, isDriving, cameraYawRef, playerPosRef, playerStateRef]);

  useFrame((_, rawDelta) => {
    const body = bodyRef.current;
    if (!body) return;

    // While riding the motorcycle, freeze walking body safely below the street so it cannot collide
    if (isDriving) {
      curVelX.current = 0;
      curVelZ.current = 0;
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setTranslation({ x: 0, y: -25, z: 0 }, true);
      playerStateRef.current.isMoving = false;
      playerStateRef.current.speed = 0;
      return;
    }

    const dt = Math.min(rawDelta, 0.05);
    const input = inputRef.current;

    const pos = body.translation();
    const linvel = body.linvel();
    playerPosRef.current.set(pos.x, pos.y, pos.z);

    // Compute camera-relative input axes
    let moveForward = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    let moveRight = (input.right ? 1 : 0) - (input.left ? 1 : 0);

    // Blend touch joystick input
    if (Math.abs(input.touchX) > 0.05 || Math.abs(input.touchY) > 0.05) {
      moveForward += input.touchY;
      moveRight += input.touchX;
    }

    // Clamp combined vector length to <= 1
    const inputLen = Math.hypot(moveForward, moveRight);
    const hasMove = inputLen > 0.08;
    if (inputLen > 1) {
      moveForward /= inputLen;
      moveRight /= inputLen;
    }

    const yaw = cameraYawRef.current;
    _forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    _right.set(Math.cos(yaw), 0, -Math.sin(yaw));

    _moveDir.set(0, 0, 0);
    if (hasMove) {
      _moveDir.addScaledVector(_forward, moveForward);
      _moveDir.addScaledVector(_right, moveRight);
      if (_moveDir.lengthSq() > 0.0001) {
        _moveDir.normalize();
      }
    }

    const isSprinting = hasMove && (input.sprint || input.touchSprint);
    const targetSpeed = hasMove ? (isSprinting ? SPRINT_SPEED : WALK_SPEED) * Math.min(inputLen, 1) : 0;
    const targetVx = _moveDir.x * targetSpeed;
    const targetVz = _moveDir.z * targetSpeed;

    const rate = hasMove ? ACCEL : DECEL;
    const blend = 1 - Math.exp(-rate * dt);
    curVelX.current += (targetVx - curVelX.current) * blend;
    curVelZ.current += (targetVz - curVelZ.current) * blend;

    // Ground detection works on flat roads, sloped hill ramps, and elevated Madan Mahal Fort summit
    const isGrounded = Math.abs(linvel.y) < 0.85;

    let nextVy = linvel.y;
    if (input.jumpQueued) {
      if (isGrounded) {
        nextVy = JUMP_SPEED;
      }
      input.jumpQueued = false;
    }

    // Clamp stray fall if something ever escapes bounds
    if (pos.y < -8) {
      const sp = GOL_BAZAR_CONFIG.spawnPosition;
      body.setTranslation({ x: sp.x, y: sp.y, z: sp.z }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      curVelX.current = 0;
      curVelZ.current = 0;
      return;
    }

    _vel.x = curVelX.current;
    _vel.y = nextVy;
    _vel.z = curVelZ.current;
    body.setLinvel(_vel, true);

    const horizSpeed = Math.hypot(curVelX.current, curVelZ.current);

    // Smoothly orient character mesh toward movement direction
    if (hasMove && horizSpeed > 0.25) {
      // Visual character faces local +Z when rotation.y = 0, so atan2(dx, dz) points its front forward
      const targetHeading = Math.atan2(_moveDir.x, _moveDir.z);
      const diff = shortestAngleDiff(headingRef.current, targetHeading);
      headingRef.current += diff * (1 - Math.exp(-12 * dt));
    }

    if (visualGroupRef.current) {
      visualGroupRef.current.rotation.y = headingRef.current;
    }

    // Procedural limb swing & subtle bounce animation
    const speedFactor = THREE.MathUtils.clamp(horizSpeed / WALK_SPEED, 0, 1.65);
    if (speedFactor > 0.08 && isGrounded) {
      walkPhaseRef.current += dt * (7.2 + speedFactor * 4.4);
    } else if (!isGrounded) {
      walkPhaseRef.current += dt * 2.0;
    }

    const phase = walkPhaseRef.current;
    const swing = isGrounded ? Math.sin(phase) * 0.62 * Math.min(speedFactor, 1.25) : 0.35;
    const bob = isGrounded ? Math.abs(Math.cos(phase)) * 0.065 * Math.min(speedFactor, 1.1) : 0;

    if (leftArmRef.current) leftArmRef.current.rotation.x = -swing * 0.9;
    if (rightArmRef.current) rightArmRef.current.rotation.x = swing * 0.9;
    if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;

    if (bodyTiltRef.current) {
      bodyTiltRef.current.position.y = bob;
      const targetLean = isGrounded ? speedFactor * 0.07 : 0.1;
      bodyTiltRef.current.rotation.x = THREE.MathUtils.damp(
        bodyTiltRef.current.rotation.x,
        targetLean,
        10,
        dt,
      );
    }

    // Update shared mutable telemetry ref (read by HUD sparingly if needed)
    playerStateRef.current.position.x = pos.x;
    playerStateRef.current.position.y = pos.y;
    playerStateRef.current.position.z = pos.z;
    playerStateRef.current.heading = headingRef.current;
    playerStateRef.current.speed = horizSpeed;
    playerStateRef.current.isGrounded = isGrounded;
    playerStateRef.current.isMoving = horizSpeed > 0.25;
    playerStateRef.current.isSprinting = isSprinting;
  });

  const sp = GOL_BAZAR_CONFIG.spawnPosition;

  return (
    <RigidBody
      ref={bodyRef}
      name="player"
      type="dynamic"
      colliders={false}
      position={[sp.x, sp.y, sp.z]}
      enabledRotations={[false, false, false]}
      friction={0}
      restitution={0}
      linearDamping={0}
      ccd
    >
      <CapsuleCollider args={[CAPSULE_HALF_HEIGHT, CAPSULE_RADIUS]} friction={0} />

      {/* Grounded contact shadow directly beneath feet */}
      <mesh
        visible={!isDriving}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -FOOT_OFFSET + 0.048, 0]}
      >
        <planeGeometry args={[1.18, 1.18]} />
        <meshBasicMaterial
          map={contactShadowTex}
          transparent
          depthWrite={false}
          opacity={0.72}
        />
      </mesh>

      {/* Stylized low-poly human character (facing +Z in local space) */}
      <group
        ref={visualGroupRef}
        visible={!isDriving}
        position={[0, -FOOT_OFFSET, 0]}
        rotation={[0, Math.PI, 0]}
      >
        <group ref={bodyTiltRef}>
          {/* Legs (pivot at hip height y = 0.84) */}
          <group ref={leftLegRef} position={[-0.14, 0.84, 0]}>
            {/* Upper leg (jeans) */}
            <mesh position={[0, -0.22, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.2, 0.44, 0.22]} />
              <meshStandardMaterial color="#2f4f73" roughness={0.86} />
            </mesh>
            {/* Lower leg (jeans) */}
            <mesh position={[0, -0.58, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.18, 0.38, 0.19]} />
              <meshStandardMaterial color="#294666" roughness={0.88} />
            </mesh>
            {/* White/amber sneaker */}
            <mesh position={[0, -0.78, 0.05]} castShadow>
              <boxGeometry args={[0.19, 0.12, 0.3]} />
              <meshStandardMaterial color="#ecebe4" roughness={0.7} />
            </mesh>
            <mesh position={[0, -0.825, 0.05]}>
              <boxGeometry args={[0.2, 0.035, 0.31]} />
              <meshStandardMaterial color="#242423" roughness={0.85} />
            </mesh>
          </group>

          <group ref={rightLegRef} position={[0.14, 0.84, 0]}>
            <mesh position={[0, -0.22, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.2, 0.44, 0.22]} />
              <meshStandardMaterial color="#2f4f73" roughness={0.86} />
            </mesh>
            <mesh position={[0, -0.58, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.18, 0.38, 0.19]} />
              <meshStandardMaterial color="#294666" roughness={0.88} />
            </mesh>
            <mesh position={[0, -0.78, 0.05]} castShadow>
              <boxGeometry args={[0.19, 0.12, 0.3]} />
              <meshStandardMaterial color="#ecebe4" roughness={0.7} />
            </mesh>
            <mesh position={[0, -0.825, 0.05]}>
              <boxGeometry args={[0.2, 0.035, 0.31]} />
              <meshStandardMaterial color="#242423" roughness={0.85} />
            </mesh>
          </group>

          {/* Pelvis / belt */}
          <mesh position={[0, 0.86, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.46, 0.16, 0.26]} />
            <meshStandardMaterial color="#2b4159" roughness={0.88} />
          </mesh>
          <mesh position={[0, 0.93, 0]}>
            <boxGeometry args={[0.47, 0.055, 0.27]} />
            <meshStandardMaterial color="#26211c" roughness={0.55} metalness={0.2} />
          </mesh>

          {/* Torso (classic crisp casual tee inspired by GTA SA) */}
          <mesh position={[0, 1.18, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.48, 0.52, 0.28]} />
            <meshStandardMaterial color="#f1efe9" roughness={0.88} />
          </mesh>
          {/* Open dark-olive overshirt accents on shoulders/back */}
          <mesh position={[0, 1.4, 0]} castShadow>
            <boxGeometry args={[0.5, 0.12, 0.29]} />
            <meshStandardMaterial color="#e5e1d8" roughness={0.88} />
          </mesh>

          {/* Arms (pivot at shoulder y = 1.38) */}
          <group ref={leftArmRef} position={[-0.32, 1.38, 0]}>
            {/* Short sleeve */}
            <mesh position={[0, -0.09, 0]} castShadow>
              <boxGeometry args={[0.17, 0.22, 0.18]} />
              <meshStandardMaterial color="#f1efe9" roughness={0.88} />
            </mesh>
            {/* Skin arm */}
            <mesh position={[0, -0.34, 0]} castShadow>
              <boxGeometry args={[0.14, 0.36, 0.14]} />
              <meshStandardMaterial color="#b47b50" roughness={0.78} />
            </mesh>
            {/* Watch detail */}
            <mesh position={[0, -0.46, 0]}>
              <boxGeometry args={[0.15, 0.05, 0.15]} />
              <meshStandardMaterial color="#2c3034" roughness={0.35} metalness={0.7} />
            </mesh>
            {/* Hand */}
            <mesh position={[0, -0.56, 0]}>
              <boxGeometry args={[0.12, 0.12, 0.12]} />
              <meshStandardMaterial color="#b47b50" roughness={0.78} />
            </mesh>
          </group>

          <group ref={rightArmRef} position={[0.32, 1.38, 0]}>
            <mesh position={[0, -0.09, 0]} castShadow>
              <boxGeometry args={[0.17, 0.22, 0.18]} />
              <meshStandardMaterial color="#f1efe9" roughness={0.88} />
            </mesh>
            <mesh position={[0, -0.34, 0]} castShadow>
              <boxGeometry args={[0.14, 0.36, 0.14]} />
              <meshStandardMaterial color="#b47b50" roughness={0.78} />
            </mesh>
            <mesh position={[0, -0.56, 0]}>
              <boxGeometry args={[0.12, 0.12, 0.12]} />
              <meshStandardMaterial color="#b47b50" roughness={0.78} />
            </mesh>
          </group>

          {/* Neck */}
          <mesh position={[0, 1.48, 0]}>
            <cylinderGeometry args={[0.085, 0.095, 0.14, 7]} />
            <meshStandardMaterial color="#a66f46" roughness={0.78} />
          </mesh>

          {/* Head */}
          <group position={[0, 1.66, 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.28, 0.3, 0.28]} />
              <meshStandardMaterial color="#b47b50" roughness={0.76} />
            </mesh>
            {/* Short styled dark hair */}
            <mesh position={[0, 0.12, -0.02]} castShadow>
              <boxGeometry args={[0.3, 0.12, 0.3]} />
              <meshStandardMaterial color="#1f1b18" roughness={0.92} />
            </mesh>
            <mesh position={[0, 0.03, -0.135]}>
              <boxGeometry args={[0.28, 0.16, 0.06]} />
              <meshStandardMaterial color="#1f1b18" roughness={0.92} />
            </mesh>
            {/* Subtle low-poly sunglasses/eyes on front (+Z) */}
            <mesh position={[-0.065, 0.02, 0.145]}>
              <boxGeometry args={[0.09, 0.055, 0.02]} />
              <meshStandardMaterial color="#18181b" roughness={0.25} metalness={0.65} />
            </mesh>
            <mesh position={[0.065, 0.02, 0.145]}>
              <boxGeometry args={[0.09, 0.055, 0.02]} />
              <meshStandardMaterial color="#18181b" roughness={0.25} metalness={0.65} />
            </mesh>
            <mesh position={[0, 0.025, 0.144]}>
              <boxGeometry args={[0.05, 0.018, 0.016]} />
              <meshStandardMaterial color="#18181b" roughness={0.3} metalness={0.6} />
            </mesh>
          </group>
        </group>
      </group>
    </RigidBody>
  );
}
