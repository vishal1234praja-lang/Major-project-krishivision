import { type MutableRefObject, useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, type RapierRigidBody, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { CIVIC_CAMERA_AABBS, isOutsidePlayableJabalpur } from '../../../game/zones/civicCentreData';
import { GOL_BAZAR_CAMERA_AABBS } from '../../../game/zones/golBazarData';
import { ADHARTAL_CAMERA_AABBS } from '../../../game/zones/adhartalData';
import { MADAN_CAMERA_AABBS } from '../../../game/zones/madanMahalData';
import { SADAR_CAMERA_AABBS } from '../../../game/zones/sadarData';
import type { WorldEnvState } from '../../../game/environment/worldEnv';
import type { AABBCollider, InputState, TimeOfDay, VehicleRuntimeState } from '../../../game/types';
import { MotorcycleModel, type MotorcycleModelHandle } from './MotorcycleModel';

const ALL_WORLD_AABBS: AABBCollider[] = [
  ...GOL_BAZAR_CAMERA_AABBS,
  ...CIVIC_CAMERA_AABBS,
  ...MADAN_CAMERA_AABBS,
  ...SADAR_CAMERA_AABBS,
  ...ADHARTAL_CAMERA_AABBS,
];

interface MotorcycleControllerProps {
  id: string;
  spawnPosition: [number, number, number];
  spawnYaw: number;
  isOccupied: boolean;
  timeOfDay: TimeOfDay;
  inputRef: MutableRefObject<InputState>;
  vehiclePosRef: MutableRefObject<THREE.Vector3>;
  vehicleYawRef: MutableRefObject<number>;
  vehicleStateRef: MutableRefObject<VehicleRuntimeState>;
  resetCounter: number;
  teleportSignal?: { x: number; y: number; z: number; yaw: number; seq: number } | null;
  envStateRef?: MutableRefObject<WorldEnvState>;
}

const MAX_FORWARD_SPEED = 32.0; // ~115 km/h crisp street-bike top speed
const MAX_REVERSE_SPEED = -8.0; // ~29 km/h gentle reverse
const ACCEL_RATE = 19.0; // brisk pickup
const BRAKE_RATE = 26.0;
const HANDBRAKE_RATE = 32.0;
const REVERSE_ACCEL = 8.5;
const COAST_DRAG = 3.2;
const WHEEL_RADIUS = 0.34;
const MAX_STEER_ANGLE = 0.44; // radians
const MAX_LEAN_ANGLE = 0.36; // smooth GTA banking angle
const BODY_HALF_HEIGHT = 0.52;

const _vel = { x: 0, y: 0, z: 0 };

/** Check whether a candidate dismount point overlaps any building/landmark AABB or exits playable Jabalpur. */
export function isSpotBlockedByBuilding(x: number, z: number, pad = 0.55): boolean {
  for (let i = 0; i < ALL_WORLD_AABBS.length; i++) {
    const b = ALL_WORLD_AABBS[i];
    if (x >= b.minX - pad && x <= b.maxX + pad && z >= b.minZ - pad && z <= b.maxZ + pad) {
      return true;
    }
  }
  return isOutsidePlayableJabalpur(x, z, 2.0);
}

function computeGear(speedKmh: number, forwardSpeed: number): string {
  if (forwardSpeed < -0.4) return 'R';
  if (speedKmh < 2.2) return 'N';
  if (speedKmh < 24) return '1';
  if (speedKmh < 48) return '2';
  if (speedKmh < 72) return '3';
  if (speedKmh < 96) return '4';
  return '5';
}

export function MotorcycleController({
  id,
  spawnPosition,
  spawnYaw,
  isOccupied,
  timeOfDay,
  inputRef,
  vehiclePosRef,
  vehicleYawRef,
  vehicleStateRef,
  resetCounter,
  teleportSignal,
  envStateRef,
}: MotorcycleControllerProps) {
  const bodyRef = useRef<RapierRigidBody>(null);
  const modelRef = useRef<MotorcycleModelHandle>(null);
  const yawGroupRef = useRef<THREE.Group>(null);

  const yawRef = useRef(spawnYaw);
  const speedRef = useRef(0);
  const steerRef = useRef(0);
  const wheelSpinRef = useRef(0);
  const leanRef = useRef(0);
  const pitchRef = useRef(0);
  const prevPosRef = useRef({ x: spawnPosition[0], z: spawnPosition[2] });
  const blockedFramesRef = useRef(0);

  // Reset motorcycle back to spawn when user triggers reset
  useEffect(() => {
    if (resetCounter === 0 || !bodyRef.current) return;
    bodyRef.current.setTranslation(
      { x: spawnPosition[0], y: spawnPosition[1], z: spawnPosition[2] },
      true,
    );
    bodyRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
    yawRef.current = spawnYaw;
    speedRef.current = 0;
    steerRef.current = 0;
    leanRef.current = 0;
    pitchRef.current = 0;
    vehiclePosRef.current.set(...spawnPosition);
    vehicleYawRef.current = spawnYaw;
    prevPosRef.current.x = spawnPosition[0];
    prevPosRef.current.z = spawnPosition[2];
    blockedFramesRef.current = 0;
  }, [resetCounter, spawnPosition, spawnYaw, vehiclePosRef, vehicleYawRef]);

  // Move motorcycle cleanly on Quick Travel (under player if riding, parked beside player if walking)
  useEffect(() => {
    if (!teleportSignal || !bodyRef.current) return;
    const tx = isOccupied ? teleportSignal.x : teleportSignal.x + 3.5;
    const tz = isOccupied ? teleportSignal.z : teleportSignal.z + 3.0;
    bodyRef.current.setTranslation(
      { x: tx, y: BODY_HALF_HEIGHT + 0.08, z: tz },
      true,
    );
    bodyRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
    yawRef.current = isOccupied ? teleportSignal.yaw + Math.PI : Math.PI * 0.55;
    speedRef.current = 0;
    steerRef.current = 0;
    leanRef.current = 0;
    pitchRef.current = 0;
    vehiclePosRef.current.set(tx, BODY_HALF_HEIGHT + 0.08, tz);
    vehicleYawRef.current = yawRef.current;
    prevPosRef.current.x = tx;
    prevPosRef.current.z = tz;
    blockedFramesRef.current = 0;
  }, [teleportSignal, isOccupied, vehiclePosRef, vehicleYawRef]);

  useFrame((_, rawDelta) => {
    const body = bodyRef.current;
    if (!body) return;
    const dt = Math.min(rawDelta, 0.05);
    const input = inputRef.current;

    const pos = body.translation();
    const linvel = body.linvel();

    let throttle = false;
    let brake = false;
    let handbrake = false;
    let steerInput = 0; // +1 = left, -1 = right

    if (isOccupied) {
      throttle = input.forward || input.vehThrottle;
      brake = input.backward || input.vehBrake;
      handbrake = input.handbrake;
      if (input.left || input.vehSteerLeft) steerInput += 1;
      if (input.right || input.vehSteerRight) steerInput -= 1;
    }

    let speed = speedRef.current;
    let isBraking = false;

    // Subtle wet-road handling during rain (longer braking & gentler tire bite)
    const rainGrip = 1 - (envStateRef?.current.roadWetness ?? 0) * 0.3;
    const effAccel = ACCEL_RATE * (0.72 + 0.28 * rainGrip);
    const effBrake = BRAKE_RATE * rainGrip;
    const effHandbrake = HANDBRAKE_RATE * rainGrip;

    // Gradual acceleration, natural braking, gentle reverse & coasting
    if (handbrake) {
      isBraking = true;
      if (Math.abs(speed) > 0.25) {
        speed -= Math.sign(speed) * Math.min(Math.abs(speed), effHandbrake * dt);
      } else {
        speed = 0;
      }
    } else if (throttle) {
      if (speed < -0.2) {
        isBraking = true;
        speed += effBrake * dt;
      } else {
        const accelFactor = 1 - Math.max(0, speed / (MAX_FORWARD_SPEED * 1.15));
        speed = Math.min(MAX_FORWARD_SPEED, speed + effAccel * (0.45 + 0.55 * accelFactor) * dt);
      }
    } else if (brake) {
      if (speed > 0.25) {
        isBraking = true;
        speed = Math.max(0, speed - effBrake * dt);
      } else {
        speed = Math.max(MAX_REVERSE_SPEED, speed - REVERSE_ACCEL * dt);
      }
    } else {
      // Natural rolling resistance
      if (Math.abs(speed) > 0.08) {
        speed -= Math.sign(speed) * Math.min(Math.abs(speed), COAST_DRAG * dt);
      } else {
        speed = 0;
      }
    }

    // Only damp internal speed when genuinely pinned against a solid wall for several consecutive frames
    // (fixes the false-positive Rapier linvel lag bug that previously capped bike speed!)
    const movedDist = Math.hypot(pos.x - prevPosRef.current.x, pos.z - prevPosRef.current.z);
    const actualMoveSpeed = dt > 0.001 ? movedDist / dt : Math.abs(speed);
    prevPosRef.current.x = pos.x;
    prevPosRef.current.z = pos.z;

    if (isOccupied && Math.abs(speed) > 4.0 && actualMoveSpeed < 0.75) {
      blockedFramesRef.current += 1;
      if (blockedFramesRef.current >= 8) {
        speed *= 0.4;
        blockedFramesRef.current = 0;
      }
    } else {
      blockedFramesRef.current = 0;
    }

    // Smooth steering angle (slightly gentler at high speeds for crisp control)
    const speedRatio = Math.min(1, Math.abs(speed) / MAX_FORWARD_SPEED);
    const targetSteer = steerInput * MAX_STEER_ANGLE * (1 - speedRatio * 0.42);
    steerRef.current = THREE.MathUtils.damp(steerRef.current, targetSteer, 11, dt);

    // Apply yaw rotation only when moving (real bike feel)
    if (Math.abs(speed) > 0.25) {
      const turnRate = (steerRef.current / MAX_STEER_ANGLE) * 2.55;
      const speedTurnFactor = Math.min(1, Math.abs(speed) / 3.8);
      const directionSign = speed >= 0 ? 1 : -1;
      yawRef.current += turnRate * speedTurnFactor * directionSign * dt;
    }

    // Forward direction in world space (local +Z rotated by yawRef)
    const fwdX = Math.sin(yawRef.current);
    const fwdZ = Math.cos(yawRef.current);

    _vel.x = fwdX * speed;
    // Preserve Rapier vertical velocity so riding over curbs and stone ramps stays silky smooth
    _vel.y = linvel.y;
    _vel.z = fwdZ * speed;
    body.setLinvel(_vel, true);

    speedRef.current = speed;

    // Spin wheels proportionally to linear ground distance traveled
    wheelSpinRef.current += (speed * dt) / WHEEL_RADIUS;

    // Update visual yaw rotation
    if (yawGroupRef.current) {
      yawGroupRef.current.rotation.y = yawRef.current;
    }

    const model = modelRef.current;
    if (model) {
      // Smooth bike banking lean into turns & subtle nose pitch on throttle/brake
      const targetLean =
        isOccupied && Math.abs(speed) > 0.6
          ? -steerInput * MAX_LEAN_ANGLE * Math.min(1, Math.abs(speed) / 10) * (speed >= 0 ? 1 : -0.4)
          : isOccupied
            ? 0
            : -0.06; // subtle resting kickstand tilt when parked!
      leanRef.current = THREE.MathUtils.damp(leanRef.current, targetLean, 9, dt);

      const targetPitch = isBraking ? 0.055 : throttle && speed > 0.5 ? -0.04 : 0;
      pitchRef.current = THREE.MathUtils.damp(pitchRef.current, targetPitch, 8, dt);

      if (model.leanGroup) {
        model.leanGroup.rotation.z = leanRef.current;
        model.leanGroup.rotation.x = pitchRef.current;
      }
      if (model.frontForkGroup) {
        model.frontForkGroup.rotation.y = steerRef.current;
      }
      if (model.frontWheelGroup) {
        model.frontWheelGroup.rotation.x = wheelSpinRef.current;
      }
      if (model.rearWheelGroup) {
        model.rearWheelGroup.rotation.x = wheelSpinRef.current;
      }
      if (model.brakeLightMat) {
        model.brakeLightMat.emissiveIntensity = isBraking
          ? 3.0
          : timeOfDay === 'night'
            ? 1.7
            : timeOfDay === 'sunset'
              ? 1.1
              : 0.35;
      }
    }

    // Publish shared mutable refs (zero React re-renders per frame!)
    vehiclePosRef.current.set(pos.x, pos.y, pos.z);
    vehicleYawRef.current = yawRef.current;

    const speedKmh = Math.abs(speed) * 3.6;
    const vs = vehicleStateRef.current;
    vs.id = id;
    vs.position.x = pos.x;
    vs.position.y = pos.y;
    vs.position.z = pos.z;
    vs.yaw = yawRef.current;
    vs.forwardSpeed = speed;
    vs.speedKmh = speedKmh;
    vs.gear = computeGear(speedKmh, speed);
    vs.steerAngle = steerRef.current;
    vs.isBraking = isBraking;
    vs.isOccupied = isOccupied;
  });

  return (
    <RigidBody
      ref={bodyRef}
      name={`vehicle-${id}`}
      type="dynamic"
      colliders={false}
      position={spawnPosition}
      enabledRotations={[false, false, false]}
      friction={0}
      restitution={0}
      gravityScale={2.0}
      linearDamping={0}
      ccd
    >
      {/* Stable low-center-of-mass box collider aligned slightly inset for smooth curbs & walls */}
      <CuboidCollider args={[0.42, BODY_HALF_HEIGHT, 0.92]} friction={0} />

      <group ref={yawGroupRef} position={[0, -BODY_HALF_HEIGHT, 0]}>
        <MotorcycleModel ref={modelRef} isOccupied={isOccupied} timeOfDay={timeOfDay} />
      </group>
    </RigidBody>
  );
}
