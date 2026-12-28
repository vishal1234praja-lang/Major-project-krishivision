import { type MutableRefObject, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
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
import type {
  InteractiveNpcSpec,
  LiveSignalMap,
  TrafficVehicleRuntime,
} from '../../game/cityLife/types';
import type { CityAudioEngine } from '../../game/audio/cityAudioEngine';
import type { WorldEnvState } from '../../game/environment/worldEnv';
import { PedestrianSystem } from './cityLife/PedestrianSystem';
import { TrafficSignals } from './cityLife/TrafficSignals';
import { TrafficSystem } from './cityLife/TrafficSystem';
import { WeatherAndSky } from './environment/WeatherAndSky';
import { useFrame } from '@react-three/fiber';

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
  envStateRef: MutableRefObject<WorldEnvState>;
  onTimeBucketChange: (bucket: TimeOfDay) => void;
  audioEngineRef: MutableRefObject<CityAudioEngine | null>;
  resetCounter: number;
  teleportSignal: { x: number; y: number; z: number; yaw: number; seq: number } | null;
  onNearbyNpcChange: (npc: InteractiveNpcSpec | null) => void;
  activeNpcId: string | null;
  paused?: boolean;
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
}

/** Updates procedural city audio smoothly inside useFrame with zero React re-renders. */
function CityAudioBridge({
  audioEngineRef,
  envStateRef,
  viewerPosRef,
  playerStateRef,
  vehicleStateRef,
  isDriving,
  paused,
}: {
  audioEngineRef: MutableRefObject<CityAudioEngine | null>;
  envStateRef: MutableRefObject<WorldEnvState>;
  viewerPosRef: MutableRefObject<THREE.Vector3>;
  playerStateRef: MutableRefObject<PlayerRuntimeState>;
  vehicleStateRef: MutableRefObject<VehicleRuntimeState>;
  isDriving: boolean;
  paused: boolean;
}) {
  useFrame((_, rawDelta) => {
    const eng = audioEngineRef.current;
    if (!eng) return;
    const dt = Math.min(rawDelta, 0.05);
    const pos = viewerPosRef.current;
    const env = envStateRef.current;
    const vs = vehicleStateRef.current;
    const ps = playerStateRef.current;
    eng.update(dt, {
      x: pos.x,
      z: pos.z,
      nightFactor: env.nightFactor,
      rainIntensity: env.rainIntensity,
      thunderSeq: env.thunderSeq,
      isDriving,
      speedKmh: vs.speedKmh,
      isBraking: vs.isBraking,
      isPlayerMoving: ps.isMoving,
      isSprinting: ps.isSprinting,
      paused,
    });
  });
  return null;
}

/** Keeps Three.js renderer size and PerspectiveCamera aspect ratio synced across rotation & fullscreen changes. */
function ViewportResizeSync({
  containerRef,
}: {
  containerRef: MutableRefObject<HTMLDivElement | null>;
}) {
  const { gl, camera } = useThree();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const applySize = () => {
      const rect = el.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width || window.innerWidth));
      const height = Math.max(1, Math.round(rect.height || window.innerHeight));
      gl.setSize(width, height, false);
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
      }
    };

    applySize();

    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(applySize) : null;
    observer?.observe(el);

    const onOrientationOrFs = () => {
      // Delay a frame too so mobile browsers finish updating innerWidth/innerHeight
      applySize();
      window.setTimeout(applySize, 120);
      window.setTimeout(applySize, 320);
    };

    window.addEventListener('resize', applySize);
    window.addEventListener('orientationchange', onOrientationOrFs);
    document.addEventListener('fullscreenchange', onOrientationOrFs);
    document.addEventListener('webkitfullscreenchange', onOrientationOrFs);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', applySize);
      window.removeEventListener('orientationchange', onOrientationOrFs);
      document.removeEventListener('fullscreenchange', onOrientationOrFs);
      document.removeEventListener('webkitfullscreenchange', onOrientationOrFs);
    };
  }, [gl, camera, containerRef]);

  return null;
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
  envStateRef,
  onTimeBucketChange,
  audioEngineRef,
  resetCounter,
  teleportSignal,
  onNearbyNpcChange,
  activeNpcId,
  paused = false,
  onCanvasReady,
}: GameSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [contextLost, setContextLost] = useState(false);
  const [exitSignal, setExitSignal] = useState<{
    x: number;
    y: number;
    z: number;
    yaw: number;
    seq: number;
  } | null>(null);
  const [enterAnimSeq, setEnterAnimSeq] = useState(0);
  const enterTimerRef = useRef<number | null>(null);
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
  const signalStateRef = useRef<LiveSignalMap>({});
  const trafficRuntimeRef = useRef<TrafficVehicleRuntime[]>([]);
  const pedestrianPositionsRef = useRef<Array<{ x: number; z: number; active: boolean }>>([]);

  const handleEnterFromManager = useCallback(() => {
    if (enterTimerRef.current !== null) return;
    setEnterAnimSeq((s) => s + 1);
    enterTimerRef.current = window.setTimeout(() => {
      enterTimerRef.current = null;
      onEnterVehicle();
    }, 340);
  }, [onEnterVehicle]);

  const handleExitFromManager = useCallback(
    (exitPos: { x: number; y: number; z: number; yaw: number }) => {
      if (enterTimerRef.current !== null) {
        window.clearTimeout(enterTimerRef.current);
        enterTimerRef.current = null;
      }
      setExitSignal((prev) => ({
        ...exitPos,
        seq: (prev?.seq ?? 0) + 1,
      }));
      onExitVehicle();
    },
    [onExitVehicle],
  );

  // Clean up any pending mount animation timer on unmount, reset, or quick-travel teleport
  useEffect(() => {
    if (enterTimerRef.current !== null) {
      window.clearTimeout(enterTimerRef.current);
      enterTimerRef.current = null;
    }
  }, [resetCounter, teleportSignal]);

  useEffect(() => {
    return () => {
      if (enterTimerRef.current !== null) {
        window.clearTimeout(enterTimerRef.current);
        enterTimerRef.current = null;
      }
    };
  }, []);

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
    <div ref={containerRef} className="relative h-full w-full overflow-hidden bg-[#d8e0d8]">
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
        <ViewportResizeSync containerRef={containerRef} />
        <Suspense fallback={null}>
          <WeatherAndSky
            envStateRef={envStateRef}
            viewerPosRef={isDriving ? vehiclePosRef : playerPosRef}
            onTimeBucketChange={onTimeBucketChange}
            paused={paused}
          />
          <CityAudioBridge
            audioEngineRef={audioEngineRef}
            envStateRef={envStateRef}
            viewerPosRef={isDriving ? vehiclePosRef : playerPosRef}
            playerStateRef={playerStateRef}
            vehicleStateRef={vehicleStateRef}
            isDriving={isDriving}
            paused={paused}
          />
          <Physics gravity={[0, -24, 0]} timeStep="vary" paused={paused}>
            <GolBazarZone
              timeOfDay={timeOfDay}
              playerPosRef={isDriving ? vehiclePosRef : playerPosRef}
              envStateRef={envStateRef}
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
              onEnterVehicle={handleEnterFromManager}
              onExitVehicle={handleExitFromManager}
              onNearVehicleChange={onNearVehicleChange}
              timeOfDay={timeOfDay}
              resetCounter={resetCounter}
              teleportSignal={teleportSignal}
              envStateRef={envStateRef}
            />

            <Player
              inputRef={inputRef}
              cameraYawRef={cameraYawRef}
              playerPosRef={playerPosRef}
              playerStateRef={playerStateRef}
              trafficRuntimeRef={trafficRuntimeRef}
              resetCounter={resetCounter}
              isDriving={isDriving}
              enterAnimSeq={enterAnimSeq}
              exitSignal={exitSignal}
              teleportSignal={teleportSignal}
            />
          </Physics>

          <TrafficSignals signalStateRef={signalStateRef} />
          <TrafficSystem
            signalStateRef={signalStateRef}
            trafficRuntimeRef={trafficRuntimeRef}
            pedestrianPositionsRef={pedestrianPositionsRef}
            viewerPosRef={isDriving ? vehiclePosRef : playerPosRef}
            timeOfDay={timeOfDay}
            envStateRef={envStateRef}
          />
          <PedestrianSystem
            signalStateRef={signalStateRef}
            trafficRuntimeRef={trafficRuntimeRef}
            pedestrianPositionsRef={pedestrianPositionsRef}
            viewerPosRef={isDriving ? vehiclePosRef : playerPosRef}
            onNearbyNpcChange={onNearbyNpcChange}
            activeNpcId={activeNpcId}
          />

          <ThirdPersonCamera
            playerPosRef={playerPosRef}
            playerStateRef={playerStateRef}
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
