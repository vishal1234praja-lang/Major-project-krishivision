import { type MutableRefObject, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GOL_BAZAR_CONFIG } from '../../../game/zones/golBazarData';
import type { WorldEnvState } from '../../../game/environment/worldEnv';
import type {
  InputState,
  PlayerRuntimeState,
  TimeOfDay,
  VehicleRuntimeState,
} from '../../../game/types';
import { isSpotBlockedByBuilding, MotorcycleController } from './MotorcycleController';

interface VehicleManagerProps {
  inputRef: MutableRefObject<InputState>;
  playerStateRef: MutableRefObject<PlayerRuntimeState>;
  vehiclePosRef: MutableRefObject<THREE.Vector3>;
  vehicleYawRef: MutableRefObject<number>;
  vehicleStateRef: MutableRefObject<VehicleRuntimeState>;
  isDriving: boolean;
  onEnterVehicle: () => void;
  onExitVehicle: (exitPos: { x: number; y: number; z: number; yaw: number }) => void;
  onNearVehicleChange: (near: boolean) => void;
  timeOfDay: TimeOfDay;
  resetCounter: number;
  teleportSignal?: { x: number; y: number; z: number; yaw: number; seq: number } | null;
  envStateRef?: MutableRefObject<WorldEnvState>;
}

const ENTER_DISTANCE = 3.6;

// Motorcycle spawns cleanly on Gol Bazar promenade near the South Memorial gate!
export const MOTORCYCLE_SPAWN: { position: [number, number, number]; yaw: number } =
  GOL_BAZAR_CONFIG.motorcycleSpawn;

/**
 * Manages the active motorcycle, proximity detection, Enter/Exit interactions (Key E or Mobile button),
 * and safe side-dismount placement against building AABBs.
 */
export function VehicleManager({
  inputRef,
  playerStateRef,
  vehiclePosRef,
  vehicleYawRef,
  vehicleStateRef,
  isDriving,
  onEnterVehicle,
  onExitVehicle,
  onNearVehicleChange,
  timeOfDay,
  resetCounter,
  teleportSignal,
  envStateRef,
}: VehicleManagerProps) {
  const lastNearRef = useRef(false);

  useFrame(() => {
    const input = inputRef.current;
    const pPos = playerStateRef.current.position;
    const vPos = vehiclePosRef.current;

    const dist = Math.hypot(pPos.x - vPos.x, pPos.z - vPos.z);
    const isNear = !isDriving && dist <= ENTER_DISTANCE;

    if (isNear !== lastNearRef.current) {
      lastNearRef.current = isNear;
      onNearVehicleChange(isNear);
    }

    // Handle E key or mobile Enter/Exit button press
    if (input.interactQueued) {
      input.interactQueued = false;

      if (isDriving) {
        // Compute safe side dismount position (left side first, fallback right side, then rear)
        const yaw = vehicleYawRef.current;
        const leftX = vPos.x + Math.cos(yaw) * 1.45;
        const leftZ = vPos.z - Math.sin(yaw) * 1.45;
        const rightX = vPos.x - Math.cos(yaw) * 1.45;
        const rightZ = vPos.z + Math.sin(yaw) * 1.45;
        const rearX = vPos.x - Math.sin(yaw) * 1.85;
        const rearZ = vPos.z - Math.cos(yaw) * 1.85;

        let exitX = leftX;
        let exitZ = leftZ;
        if (isSpotBlockedByBuilding(leftX, leftZ)) {
          if (!isSpotBlockedByBuilding(rightX, rightZ)) {
            exitX = rightX;
            exitZ = rightZ;
          } else {
            exitX = rearX;
            exitZ = rearZ;
          }
        }

        // Clear any leftover driving/handbrake inputs immediately
        input.vehThrottle = false;
        input.vehBrake = false;
        input.vehSteerLeft = false;
        input.vehSteerRight = false;
        input.handbrake = false;
        input.jumpQueued = false;

        onExitVehicle({ x: exitX, y: 1.0, z: exitZ, yaw });
      } else if (dist <= ENTER_DISTANCE) {
        input.jumpQueued = false;
        input.touchX = 0;
        input.touchY = 0;
        input.touchSprint = false;
        onEnterVehicle();
      }
    }
  });

  return (
    <group name="vehicle-manager">
      <MotorcycleController
        id="jbp_moto_1"
        spawnPosition={MOTORCYCLE_SPAWN.position}
        spawnYaw={MOTORCYCLE_SPAWN.yaw}
        isOccupied={isDriving}
        timeOfDay={timeOfDay}
        inputRef={inputRef}
        vehiclePosRef={vehiclePosRef}
        vehicleYawRef={vehicleYawRef}
        vehicleStateRef={vehicleStateRef}
        resetCounter={resetCounter}
        teleportSignal={teleportSignal}
        envStateRef={envStateRef}
      />
    </group>
  );
}
