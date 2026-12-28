import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/game/GameHUD';
import { GameScene } from './components/game/GameScene';
import { MOTORCYCLE_SPAWN } from './components/game/vehicle/VehicleManager';
import { ADHARTAL_CENTER } from './game/zones/adhartalData';
import { CIVIC_CENTER } from './game/zones/civicCentreData';
import { GOL_BAZAR_CONFIG } from './game/zones/golBazarData';
import { BALANCING_ROCK_LOCAL, MADAN_CENTER } from './game/zones/madanMahalData';
import { SADAR_CENTER } from './game/zones/sadarData';
import type { GpsDestinationId } from './game/navigation/roadGraph';
import { bindKeyboardInput, createInitialInputState } from './game/input';
import type {
  InputState,
  PlayerRuntimeState,
  TimeOfDay,
  VehicleRuntimeState,
} from './game/types';

export default function App() {
  const inputRef = useRef<InputState>(createInitialInputState());
  const playerStateRef = useRef<PlayerRuntimeState>({
    position: { ...GOL_BAZAR_CONFIG.spawnPosition },
    heading: Math.PI,
    speed: 0,
    isGrounded: true,
    isMoving: false,
    isSprinting: false,
  });
  const vehicleStateRef = useRef<VehicleRuntimeState>({
    id: 'jbp_moto_1',
    position: {
      x: MOTORCYCLE_SPAWN.position[0],
      y: MOTORCYCLE_SPAWN.position[1],
      z: MOTORCYCLE_SPAWN.position[2],
    },
    yaw: MOTORCYCLE_SPAWN.yaw,
    forwardSpeed: 0,
    speedKmh: 0,
    gear: 'N',
    steerAngle: 0,
    isBraking: false,
    isOccupied: false,
  });
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraYawRef = useRef(GOL_BAZAR_CONFIG.spawnYaw);

  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('day');
  const [resetCounter, setResetCounter] = useState(0);
  const [teleportSignal, setTeleportSignal] = useState<{
    x: number;
    y: number;
    z: number;
    yaw: number;
    seq: number;
  } | null>(null);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [isDriving, setIsDriving] = useState(false);
  const [isNearVehicle, setIsNearVehicle] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [gpsDestinationId, setGpsDestinationId] = useState<GpsDestinationId | null>(null);

  const handleToggleMap = useCallback(() => {
    setMapOpen((prev) => !prev);
  }, []);

  const handleOpenMap = useCallback(() => {
    setMapOpen(true);
  }, []);

  const handleCloseMap = useCallback(() => {
    setMapOpen(false);
  }, []);

  const handleCancelGps = useCallback(() => {
    setGpsDestinationId(null);
  }, []);

  const handleReset = useCallback(() => {
    setIsDriving(false);
    setResetCounter((c) => c + 1);
  }, []);

  const handleQuickTravel = useCallback(
    (
      zone:
        | 'gol_bazar'
        | 'civic_centre'
        | 'madan_mahal'
        | 'balancing_rock'
        | 'sadar'
        | 'adhartal',
    ) => {
      if (zone === 'gol_bazar') {
        const sp = GOL_BAZAR_CONFIG.spawnPosition;
        setTeleportSignal((prev) => ({
          x: sp.x,
          y: sp.y,
          z: sp.z,
          yaw: GOL_BAZAR_CONFIG.spawnYaw,
          seq: (prev?.seq ?? 0) + 1,
        }));
      } else if (zone === 'civic_centre') {
        const sp = CIVIC_CENTER.spawnPosition;
        setTeleportSignal((prev) => ({
          x: CIVIC_CENTER.x + sp.x,
          y: sp.y,
          z: CIVIC_CENTER.z + sp.z,
          yaw: CIVIC_CENTER.spawnYaw,
          seq: (prev?.seq ?? 0) + 1,
        }));
      } else if (zone === 'madan_mahal') {
        const sp = MADAN_CENTER.spawnLocal;
        setTeleportSignal((prev) => ({
          x: MADAN_CENTER.x + sp.x,
          y: sp.y,
          z: MADAN_CENTER.z + sp.z,
          yaw: MADAN_CENTER.spawnYaw,
          seq: (prev?.seq ?? 0) + 1,
        }));
      } else if (zone === 'balancing_rock') {
        setTeleportSignal((prev) => ({
          x: MADAN_CENTER.x + BALANCING_ROCK_LOCAL.x + 11.5,
          y: 1.05,
          z: MADAN_CENTER.z + BALANCING_ROCK_LOCAL.z + 8.5,
          yaw: 0.72,
          seq: (prev?.seq ?? 0) + 1,
        }));
      } else if (zone === 'sadar') {
        const sp = SADAR_CENTER.spawnLocal;
        setTeleportSignal((prev) => ({
          x: SADAR_CENTER.x + sp.x,
          y: sp.y,
          z: SADAR_CENTER.z + sp.z,
          yaw: SADAR_CENTER.spawnYaw,
          seq: (prev?.seq ?? 0) + 1,
        }));
      } else {
        const sp = ADHARTAL_CENTER.spawnLocal;
        setTeleportSignal((prev) => ({
          x: ADHARTAL_CENTER.x + sp.x,
          y: sp.y,
          z: ADHARTAL_CENTER.z + sp.z,
          yaw: ADHARTAL_CENTER.spawnYaw,
          seq: (prev?.seq ?? 0) + 1,
        }));
      }
    },
    [],
  );

  const handleEnterVehicle = useCallback(() => {
    setIsDriving(true);
  }, []);

  const handleExitVehicle = useCallback(() => {
    setIsDriving(false);
  }, []);

  const handleTriggerInteract = useCallback(() => {
    inputRef.current.interactQueued = true;
    inputRef.current.hasInteracted = true;
  }, []);

  const handleToggleHud = useCallback(() => {
    setHudCollapsed((prev) => !prev);
  }, []);

  const handleToggleTimeOfDay = useCallback(() => {
    setTimeOfDay((prev) => (prev === 'day' ? 'sunset' : 'day'));
  }, []);

  const handleCanvasReady = useCallback((canvas: HTMLCanvasElement) => {
    canvasRef.current = canvas;
  }, []);

  const handleRequestPointerLock = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof canvas.requestPointerLock !== 'function') return;
    try {
      const maybePromise = canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      if (maybePromise && typeof maybePromise.catch === 'function') {
        maybePromise.catch(() => {
          // Pointer Lock may be declined inside sandboxed iframes; mouse drag still works.
        });
      }
    } catch {
      // Safe no-op; mouse-drag rotation remains active.
    }
  }, []);

  useEffect(() => {
    return bindKeyboardInput(inputRef.current, handleReset, handleToggleHud, handleToggleMap);
  }, [handleReset, handleToggleHud, handleToggleMap]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#1b1a17]">
      <GameScene
        inputRef={inputRef}
        playerStateRef={playerStateRef}
        vehicleStateRef={vehicleStateRef}
        cameraYawRef={cameraYawRef}
        isDriving={isDriving}
        onEnterVehicle={handleEnterVehicle}
        onExitVehicle={handleExitVehicle}
        onNearVehicleChange={setIsNearVehicle}
        timeOfDay={timeOfDay}
        resetCounter={resetCounter}
        teleportSignal={teleportSignal}
        onCanvasReady={handleCanvasReady}
      />

      <GameHUD
        inputRef={inputRef}
        playerStateRef={playerStateRef}
        vehicleStateRef={vehicleStateRef}
        cameraYawRef={cameraYawRef}
        isDriving={isDriving}
        isNearVehicle={isNearVehicle}
        onTriggerInteract={handleTriggerInteract}
        timeOfDay={timeOfDay}
        onToggleTimeOfDay={handleToggleTimeOfDay}
        onReset={handleReset}
        onQuickTravel={handleQuickTravel}
        onRequestPointerLock={handleRequestPointerLock}
        hudCollapsed={hudCollapsed}
        onToggleHud={handleToggleHud}
        mapOpen={mapOpen}
        onOpenMap={handleOpenMap}
        onCloseMap={handleCloseMap}
        gpsDestinationId={gpsDestinationId}
        onSelectGpsDestination={setGpsDestinationId}
        onCancelGps={handleCancelGps}
      />
    </main>
  );
}
