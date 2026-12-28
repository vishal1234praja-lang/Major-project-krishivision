import { type MutableRefObject, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CapsuleCollider, type RapierRigidBody, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { PlayerAnimationController } from '../../game/character/playerAnimations';
import { buildYoungIndianMaleRig } from '../../game/character/playerRig';
import type { TrafficVehicleRuntime } from '../../game/cityLife/types';
import { GOL_BAZAR_CONFIG } from '../../game/zones/golBazarData';
import type { InputState, PlayerRuntimeState } from '../../game/types';

interface PlayerProps {
  inputRef: MutableRefObject<InputState>;
  cameraYawRef: MutableRefObject<number>;
  playerPosRef: MutableRefObject<THREE.Vector3>;
  playerStateRef: MutableRefObject<PlayerRuntimeState>;
  trafficRuntimeRef?: MutableRefObject<TrafficVehicleRuntime[]>;
  resetCounter: number;
  isDriving: boolean;
  enterAnimSeq?: number;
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
  trafficRuntimeRef,
  resetCounter,
  isDriving,
  enterAnimSeq = 0,
  exitSignal,
  teleportSignal,
}: PlayerProps) {
  const bodyRef = useRef<RapierRigidBody>(null);
  const visualGroupRef = useRef<THREE.Group>(null);
  const contactShadowRef = useRef<THREE.Mesh>(null);

  const headingRef = useRef(Math.PI); // Math.PI = facing -Z down main road
  const curVelX = useRef(0);
  const curVelZ = useRef(0);
  const wasGroundedRef = useRef(true);
  const lastEnterSeqRef = useRef(0);

  // Build articulated young Indian male character rig + Three.js AnimationMixer once
  const character = useMemo(() => {
    const rig = buildYoungIndianMaleRig();
    const animController = new PlayerAnimationController(rig.root);
    return { rig, animController };
  }, []);

  useEffect(() => {
    return () => {
      character.animController.dispose();
      character.rig.dispose();
    };
  }, [character]);

  // Trigger mount animation when player starts getting onto motorcycle
  useEffect(() => {
    if (enterAnimSeq === 0 || enterAnimSeq === lastEnterSeqRef.current) return;
    lastEnterSeqRef.current = enterAnimSeq;
    curVelX.current = 0;
    curVelZ.current = 0;
    character.animController.triggerEnterVehicle();
  }, [enterAnimSeq, character]);

  // Reset player position when user presses R or clicks Reset
  useEffect(() => {
    if (resetCounter === 0 || !bodyRef.current) return;
    const sp = GOL_BAZAR_CONFIG.spawnPosition;
    bodyRef.current.setTranslation({ x: sp.x, y: sp.y, z: sp.z }, true);
    bodyRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
    curVelX.current = 0;
    curVelZ.current = 0;
    wasGroundedRef.current = true;
    headingRef.current = Math.PI;
    cameraYawRef.current = GOL_BAZAR_CONFIG.spawnYaw;
    character.animController.forceIdle();
  }, [resetCounter, cameraYawRef, character]);

  // Restore player safely beside the motorcycle when exiting & play dismount clip
  useEffect(() => {
    if (!exitSignal || !bodyRef.current) return;
    bodyRef.current.setTranslation({ x: exitSignal.x, y: exitSignal.y, z: exitSignal.z }, true);
    bodyRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
    curVelX.current = 0;
    curVelZ.current = 0;
    wasGroundedRef.current = true;
    headingRef.current = exitSignal.yaw;
    playerPosRef.current.set(exitSignal.x, exitSignal.y, exitSignal.z);
    playerStateRef.current.position.x = exitSignal.x;
    playerStateRef.current.position.y = exitSignal.y;
    playerStateRef.current.position.z = exitSignal.z;
    character.animController.triggerExitVehicle();
  }, [exitSignal, playerPosRef, playerStateRef, character]);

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
    wasGroundedRef.current = true;
    headingRef.current = Math.PI;
    cameraYawRef.current = teleportSignal.yaw;
    playerPosRef.current.set(teleportSignal.x, teleportSignal.y, teleportSignal.z);
    playerStateRef.current.position.x = teleportSignal.x;
    playerStateRef.current.position.y = teleportSignal.y;
    playerStateRef.current.position.z = teleportSignal.z;
    character.animController.forceIdle();
  }, [teleportSignal, isDriving, cameraYawRef, playerPosRef, playerStateRef, character]);

  useFrame((_, rawDelta) => {
    const body = bodyRef.current;
    if (!body) return;

    const dt = Math.min(rawDelta, 0.05);

    // While riding the motorcycle, freeze walking body safely below the street so it cannot collide
    if (isDriving) {
      curVelX.current = 0;
      curVelZ.current = 0;
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setTranslation({ x: 0, y: -25, z: 0 }, true);
      playerStateRef.current.isMoving = false;
      playerStateRef.current.speed = 0;
      playerStateRef.current.isSprinting = false;
      return;
    }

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
    const targetSpeed = hasMove
      ? (isSprinting ? SPRINT_SPEED : WALK_SPEED) * Math.min(inputLen, 1)
      : 0;
    const targetVx = _moveDir.x * targetSpeed;
    const targetVz = _moveDir.z * targetSpeed;

    const rate = hasMove ? ACCEL : DECEL;
    const blend = 1 - Math.exp(-rate * dt);
    curVelX.current += (targetVx - curVelX.current) * blend;
    curVelZ.current += (targetVz - curVelZ.current) * blend;

    // Gentle solid-obstacle separation against active AI traffic vehicles (prevents walking through cars/buses/autos)
    const traffic = trafficRuntimeRef?.current;
    if (traffic && traffic.length > 0) {
      let pushX = 0;
      let pushZ = 0;
      for (let i = 0; i < traffic.length; i++) {
        const v = traffic[i];
        if (!v.active) continue;
        const dx = pos.x - v.x;
        const dz = pos.z - v.z;
        const approxR = v.halfLen + 1.0;
        if (Math.abs(dx) > approxR || Math.abs(dz) > approxR) continue;

        // Transform player offset into vehicle local frame (vehicle forward = +Z)
        const sinY = Math.sin(v.yaw);
        const cosY = Math.cos(v.yaw);
        const localX = dx * cosY - dz * sinY;
        const localZ = dx * sinY + dz * cosY;

        const padX = v.halfWid + CAPSULE_RADIUS + 0.06;
        const padZ = v.halfLen + CAPSULE_RADIUS + 0.06;
        if (Math.abs(localX) < padX && Math.abs(localZ) < padZ) {
          const penX = padX - Math.abs(localX);
          const penZ = padZ - Math.abs(localZ);
          let lpx = 0;
          let lpz = 0;
          if (penX < penZ) {
            lpx = localX >= 0 ? penX : -penX;
          } else {
            lpz = localZ >= 0 ? penZ : -penZ;
          }
          // Rotate separation vector back to world space
          pushX += lpx * cosY + lpz * sinY;
          pushZ += -lpx * sinY + lpz * cosY;
        }
      }
      if (pushX !== 0 || pushZ !== 0) {
        const pLen = Math.hypot(pushX, pushZ);
        const nx = pushX / pLen;
        const nz = pushZ / pLen;
        const intoVel = curVelX.current * nx + curVelZ.current * nz;
        if (intoVel < 0) {
          curVelX.current -= intoVel * nx;
          curVelZ.current -= intoVel * nz;
        }
        body.setTranslation(
          { x: pos.x + pushX * 0.55, y: pos.y, z: pos.z + pushZ * 0.55 },
          true,
        );
      }
    }

    // Ground detection works on flat roads, sloped hill ramps, and elevated Madan Mahal Fort summit
    const isGrounded = Math.abs(linvel.y) < 0.85;
    const justLanded = !wasGroundedRef.current && isGrounded;

    let nextVy = linvel.y;
    let justJumped = false;
    if (input.jumpQueued) {
      if (isGrounded) {
        nextVy = JUMP_SPEED;
        justJumped = true;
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
      wasGroundedRef.current = true;
      character.animController.forceIdle();
      return;
    }

    _vel.x = curVelX.current;
    _vel.y = nextVy;
    _vel.z = curVelZ.current;
    body.setLinvel(_vel, true);

    const horizSpeed = Math.hypot(curVelX.current, curVelZ.current);

    // Smoothly orient character mesh toward movement direction & track turn rate for pivot animations
    let turnRate = 0;
    if (hasMove && horizSpeed > 0.16) {
      const targetHeading = Math.atan2(_moveDir.x, _moveDir.z);
      const diff = shortestAngleDiff(headingRef.current, targetHeading);
      const step = diff * (1 - Math.exp(-11.5 * dt));
      headingRef.current += step;
      if (dt > 0.0001) {
        turnRate = step / dt;
      }
    }

    if (visualGroupRef.current) {
      visualGroupRef.current.rotation.y = headingRef.current;
    }

    // Subtle grounded contact shadow response during jump
    if (contactShadowRef.current) {
      const shadowScale = isGrounded ? 1 : 0.72;
      contactShadowRef.current.scale.setScalar(
        THREE.MathUtils.damp(contactShadowRef.current.scale.x, shadowScale, 10, dt),
      );
    }

    // Advance Three.js AnimationMixer state machine with smooth crossfading
    character.animController.update(dt, {
      horizSpeed,
      walkSpeed: WALK_SPEED,
      isGrounded: isGrounded && !justJumped,
      isSprinting,
      turnRate,
      justJumped,
      justLanded,
    });

    wasGroundedRef.current = isGrounded && !justJumped;

    // Update shared mutable telemetry ref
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

      {/* Grounded contact shadow directly beneath sneakers */}
      <mesh
        ref={contactShadowRef}
        visible={!isDriving}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -FOOT_OFFSET + 0.048, 0]}
      >
        <planeGeometry args={[1.1, 1.1]} />
        <meshBasicMaterial
          map={character.rig.textures.contactShadowMap}
          transparent
          depthWrite={false}
          opacity={0.76}
        />
      </mesh>

      {/* Articulated young Indian male 3D character rig driven by AnimationMixer */}
      <group
        ref={visualGroupRef}
        visible={!isDriving}
        position={[0, -FOOT_OFFSET, 0]}
        rotation={[0, Math.PI, 0]}
      >
        <primitive object={character.rig.root} />
      </group>
    </RigidBody>
  );
}
