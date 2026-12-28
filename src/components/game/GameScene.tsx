import { type MutableRefObject, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import * as THREE from 'three';
import { GOL_BAZAR_CONFIG } from '../../game/zones/golBazarData';
import type {
  InputState,
  PlayerRuntimeState,
  TimeOfDay,
  VehicleRuntimeState,
} from '../../game/types';
import { isSoftwareGl } from '../../game/webgl';
import { Player } from './Player';
import { ThirdPersonCamera } from './ThirdPersonCamera';
import { MOTORCYCLE_SPAWN, VehicleManager } from './vehicle/VehicleManager';
import { ADHARTAL_CENTER } from '../../game/zones/adhartalData';
import { CIVIC_CENTER } from '../../game/zones/civicCentreData';
import { MADAN_CENTER } from '../../game/zones/madanMahalData';
import { SADAR_CENTER } from '../../game/zones/sadarData';
import { DistrictVisibility } from './DistrictVisibility';
import { AdhartalZone } from './zones/AdhartalZone';
import { CivicCentreZone } from './zones/CivicCentreZone';
import { GolBazarZone } from './zones/GolBazarZone';
import { MadanMahalZone } from './zones/MadanMahalZone';
import { RoadNetworkZone } from './zones/RoadNetworkZone';
import { SadarZone } from './zones/SadarZone';

interface GameSceneProps {
  inputRef: MutableRefObject<InputState>;
  playerStateRef: MutableRefObject<PlayerRuntimeState>;
  vehicleStateRef: MutableRefObject<VehicleRuntimeState>;
  cameraYawRef: MutableRefObject<number>;
  isDriving: boolean;
  onEnterVehicle: () => void;
  onExitVehicle: () => void;
  onNearVehicleChange: (near: boolean) => void;
  timeOfDay: TimeOfDay;
  resetCounter: number;
  teleportSignal: { x: number; y: number; z: number; yaw: number; seq: number } | null;
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
}

export function GameScene({
  inputRef,
  playerStateRef,
  vehicleStateRef,
  cameraYawRef,
  isDriving,
  onEnterVehicle,
  onExitVehicle,
  onNearVehicleChange,
  timeOfDay,
  resetCounter,
  teleportSignal,
  onCanvasReady,
}: GameSceneProps) {
  const [contextLost, setContextLost] = useState(false);
  const [exitSignal, setExitSignal] = useState<{
    x: number;
    y: number;
    z: number;
    yaw: number;
    seq: number;
  } | null>(null);
  const softGl = useMemo(() => isSoftwareGl(), []);

  const playerPosRef = useRef(
    new THREE.Vector3(
      GOL_BAZAR_CONFIG.spawnPosition.x,
      GOL_BAZAR_CONFIG.spawnPosition.y,
      GOL_BAZAR_CONFIG.spawnPosition.z,
    ),
  );
  const vehiclePosRef = useRef(new THREE.Vector3(...MOTORCYCLE_SPAWN.position));
  const vehicleYawRef = useRef(MOTORCYCLE_SPAWN.yaw);
  const activeFollowPosRef = useRef(playerPosRef.current);
  const cleanupListenersRef = useRef<(() => void) | null>(null);

  const handleExitFromManager = useCallback(
    (exitPos: { x: number; y: number; z: number; yaw: number }) => {
      setExitSignal((prev) => ({
        ...exitPos,
        seq: (prev?.seq ?? 0) + 1,
      }));
      onExitVehicle();
    },
    [onExitVehicle],
  );

  // Sync active shadow target ref cleanly inside callbacks (shadow rig follows whoever is active)
  useEffect(() => {
    activeFollowPosRef.current = isDriving ? vehiclePosRef.current : playerPosRef.current;
  }, [isDriving]);

  const handleCreated = useCallback(
    ({ gl }: { gl: THREE.WebGLRenderer }) => {
      const canvas = gl.domElement;
      const onLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const onRestored = () => {
        setContextLost(false);
      };
      canvas.addEventListener('webglcontextlost', onLost);
      canvas.addEventListener('webglcontextrestored', onRestored);
      cleanupListenersRef.current = () => {
        canvas.removeEventListener('webglcontextlost', onLost);
        canvas.removeEventListener('webglcontextrestored', onRestored);
      };
      onCanvasReady?.(canvas);
    },
    [onCanvasReady],
  );

  useEffect(() => {
    return () => {
      cleanupListenersRef.current?.();
    };
  }, []);

  if (contextLost) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#23201b] text-stone-100 p-6 text-center">
        <div>
          <h2 className="text-2xl font-bold tracking-wide">Graphics Context Paused</h2>
          <p className="mt-2 text-sm text-stone-300">
            WebGL lost its rendering context. Reload the page or restore your tab to continue exploring Jabalpur.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#d8e0d8]">
      <Canvas
        shadows={!softGl}
        dpr={softGl ? 1 : [1, 2]}
        camera={{
          fov: 56,
          near: 0.2,
          far: 1250,
          position: [
            GOL_BAZAR_CONFIG.spawnPosition.x,
            GOL_BAZAR_CONFIG.spawnPosition.y + 3.0,
            GOL_BAZAR_CONFIG.spawnPosition.z + 6.6,
          ],
        }}
        gl={{
          antialias: !softGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
        onCreated={handleCreated}
      >
        <Suspense fallback={null}>
          <Physics gravity={[0, -24, 0]} timeStep="vary">
            <GolBazarZone
              timeOfDay={timeOfDay}
              playerPosRef={isDriving ? vehiclePosRef : playerPosRef}
            />

            <RoadNetworkZone timeOfDay={timeOfDay} />

            <DistrictVisibility
              centerX={CIVIC_CENTER.x}
              centerZ={CIVIC_CENTER.z}
              viewerPosRef={isDriving ? vehiclePosRef : playerPosRef}
              cullDistance={560}
            >
              <CivicCentreZone timeOfDay={timeOfDay} />
            </DistrictVisibility>

            <DistrictVisibility
              centerX={MADAN_CENTER.x}
              centerZ={MADAN_CENTER.z}
              viewerPosRef={isDriving ? vehiclePosRef : playerPosRef}
              cullDistance={560}
            >
              <MadanMahalZone />
            </DistrictVisibility>

            <DistrictVisibility
              centerX={SADAR_CENTER.x}
              centerZ={SADAR_CENTER.z}
              viewerPosRef={isDriving ? vehiclePosRef : playerPosRef}
              cullDistance={560}
            >
              <SadarZone timeOfDay={timeOfDay} />
            </DistrictVisibility>

            <DistrictVisibility
              centerX={ADHARTAL_CENTER.x}
              centerZ={ADHARTAL_CENTER.z}
              viewerPosRef={isDriving ? vehiclePosRef : playerPosRef}
              cullDistance={560}
            >
              <AdhartalZone timeOfDay={timeOfDay} />
            </DistrictVisibility>

            <VehicleManager
              inputRef={inputRef}
              playerStateRef={playerStateRef}
              vehiclePosRef={vehiclePosRef}
              vehicleYawRef={vehicleYawRef}
              vehicleStateRef={vehicleStateRef}
              isDriving={isDriving}
              onEnterVehicle={onEnterVehicle}
              onExitVehicle={handleExitFromManager}
              onNearVehicleChange={onNearVehicleChange}
              timeOfDay={timeOfDay}
              resetCounter={resetCounter}
              teleportSignal={teleportSignal}
            />

            <Player
              inputRef={inputRef}
              cameraYawRef={cameraYawRef}
              playerPosRef={playerPosRef}
              playerStateRef={playerStateRef}
              resetCounter={resetCounter}
              isDriving={isDriving}
              exitSignal={exitSignal}
              teleportSignal={teleportSignal}
            />
          </Physics>

          <ThirdPersonCamera
            playerPosRef={playerPosRef}
            vehiclePosRef={vehiclePosRef}
            vehicleYawRef={vehicleYawRef}
            vehicleStateRef={vehicleStateRef}
            isDriving={isDriving}
            cameraYawRef={cameraYawRef}
            inputRef={inputRef}
            resetCounter={resetCounter}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
