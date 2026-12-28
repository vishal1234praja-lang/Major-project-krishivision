import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/game/GameHUD';
import { GameScene } from './components/game/GameScene';
import {
  FullscreenNoticeToast,
  LaunchOverlay,
  RotatePhoneOverlay,
} from './components/game/ImmersiveOverlays';
import { MOTORCYCLE_SPAWN } from './components/game/vehicle/VehicleManager';
import { ADHARTAL_CENTER } from './game/zones/adhartalData';
import { CIVIC_CENTER } from './game/zones/civicCentreData';
import { GOL_BAZAR_CONFIG } from './game/zones/golBazarData';
import { BALANCING_ROCK_LOCAL, MADAN_CENTER } from './game/zones/madanMahalData';
import { SADAR_CENTER } from './game/zones/sadarData';
import {
  enterImmersiveLandscape,
  exitImmersiveFullscreen,
  isFullscreenActive,
  isMobileTouchDevice,
  isPortraitViewport,
} from './game/display';
import type { GpsDestinationId } from './game/navigation/roadGraph';
import type { InteractiveNpcSpec } from './game/cityLife/types';
import { bindKeyboardInput, createInitialInputState } from './game/input';
import { CityAudioEngine } from './game/audio/cityAudioEngine';
import {
  type AudioSettings,
  createInitialWorldEnvState,
  getTimeOfDayBucket,
  loadAudioSettings,
  saveAudioSettings,
  type WeatherKind,
} from './game/environment/worldEnv';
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
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraYawRef = useRef(GOL_BAZAR_CONFIG.spawnYaw);

  const [gameStarted, setGameStarted] = useState(false);
  const [isMobile, setIsMobile] = useState(() => isMobileTouchDevice());
  const [isPortrait, setIsPortrait] = useState(() => isPortraitViewport());
  const [isFullscreen, setIsFullscreen] = useState(() => isFullscreenActive());
  const [fsNotice, setFsNotice] = useState<string | null>(null);

  const envStateRef = useRef(createInitialWorldEnvState());
  const audioEngineRef = useRef<CityAudioEngine | null>(null);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(() =>
    getTimeOfDayBucket(envStateRef.current.clockHours),
  );
  const [weather, setWeather] = useState<WeatherKind>('clear');
  const [clockPaused, setClockPaused] = useState(false);
  const [clockSpeedMode, setClockSpeedMode] = useState<'slow' | 'normal' | 'fast'>('normal');
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => loadAudioSettings());
  const [resetCounter, setResetCounter] = useState(0);
  const [teleportSignal, setTeleportSignal] = useState<{
    x: number;
    y: number;
    z: number;
    yaw: number;
    seq: number;
  } | null>(null);
  const [hudCollapsed, setHudCollapsed] = useState(() =>
    typeof window !== 'undefined' && isMobileTouchDevice() && window.innerHeight <= 520,
  );
  const [isDriving, setIsDriving] = useState(false);
  const [isNearVehicle, setIsNearVehicle] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [gpsDestinationId, setGpsDestinationId] = useState<GpsDestinationId | null>(null);
  const [nearbyNpc, setNearbyNpc] = useState<InteractiveNpcSpec | null>(null);
  const [activeNpc, setActiveNpc] = useState<InteractiveNpcSpec | null>(null);

  const nearbyNpcRef = useRef<InteractiveNpcSpec | null>(null);
  nearbyNpcRef.current = nearbyNpc;

  const handleTalkNpc = useCallback((npc: InteractiveNpcSpec) => {
    setActiveNpc(npc);
  }, []);

  const handleCloseNpc = useCallback(() => {
    setActiveNpc(null);
  }, []);

  const handleTalkKeyPressed = useCallback(() => {
    setActiveNpc((prev) => {
      if (prev) return null;
      return nearbyNpcRef.current;
    });
  }, []);

  const handleToggleMap = useCallback(() => {
    setActiveNpc(null);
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
    setActiveNpc(null);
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
      setActiveNpc(null);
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
    setActiveNpc(null);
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

  // Lazily instantiate audio engine on mount and dispose cleanly on unmount
  useEffect(() => {
    const engine = new CityAudioEngine(loadAudioSettings());
    audioEngineRef.current = engine;
    return () => {
      engine.dispose();
      audioEngineRef.current = null;
    };
  }, []);

  const ensureAudioUnlocked = useCallback(() => {
    audioEngineRef.current?.unlockAndStart();
  }, []);

  const handleSetClockHours = useCallback((h: number) => {
    const wrapped = ((h % 24) + 24) % 24;
    envStateRef.current.clockHours = wrapped;
    setTimeOfDay(getTimeOfDayBucket(wrapped));
  }, []);

  const handleToggleClockPaused = useCallback(() => {
    setClockPaused((prev) => {
      const next = !prev;
      const base =
        clockSpeedMode === 'slow' ? 1 / 60 : clockSpeedMode === 'fast' ? 1 / 8 : 1 / 25;
      envStateRef.current.clockSpeedHoursPerSec = next ? 0 : base;
      return next;
    });
  }, [clockSpeedMode]);

  const handleSetClockSpeedMode = useCallback(
    (mode: 'slow' | 'normal' | 'fast') => {
      setClockSpeedMode(mode);
      if (!clockPaused) {
        envStateRef.current.clockSpeedHoursPerSec =
          mode === 'slow' ? 1 / 60 : mode === 'fast' ? 1 / 8 : 1 / 25;
      }
    },
    [clockPaused],
  );

  const handleSetWeather = useCallback((w: WeatherKind) => {
    setWeather(w);
    envStateRef.current.weather = w;
  }, []);

  const handleUpdateAudio = useCallback(
    (patch: Partial<AudioSettings>) => {
      ensureAudioUnlocked();
      setAudioSettings((prev) => {
        const next = { ...prev, ...patch };
        saveAudioSettings(next);
        audioEngineRef.current?.updateSettings(next);
        return next;
      });
    },
    [ensureAudioUnlocked],
  );

  const handleTimeBucketChange = useCallback((bucket: TimeOfDay) => {
    setTimeOfDay(bucket);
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

  const handlePlayFullscreen = useCallback(async () => {
    ensureAudioUnlocked();
    setGameStarted(true);
    const mobile = isMobileTouchDevice();
    setIsMobile(mobile);
    setIsPortrait(isPortraitViewport());
    if (mobile) {
      // Auto-collapse bottom control dock on short mobile landscape so center view stays wide open
      setHudCollapsed(true);
    }
    const res = await enterImmersiveLandscape(rootRef.current ?? document.documentElement);
    setIsFullscreen(isFullscreenActive());
    if (res.fallbackNote) {
      setFsNotice(res.fallbackNote);
    }
  }, [ensureAudioUnlocked]);

  const handlePlayWindowed = useCallback(() => {
    ensureAudioUnlocked();
    setGameStarted(true);
    const mobile = isMobileTouchDevice();
    setIsMobile(mobile);
    setIsPortrait(isPortraitViewport());
    if (mobile) {
      setHudCollapsed(true);
    }
  }, [ensureAudioUnlocked]);

  const handleToggleFullscreen = useCallback(async () => {
    if (isFullscreenActive()) {
      await exitImmersiveFullscreen();
      setIsFullscreen(false);
    } else {
      const res = await enterImmersiveLandscape(rootRef.current ?? document.documentElement);
      setIsFullscreen(isFullscreenActive());
      if (res.fallbackNote) {
        setFsNotice(res.fallbackNote);
      }
    }
  }, []);

  // Track orientation, mobile viewport, and fullscreen changes cleanly
  useEffect(() => {
    const syncDisplayState = () => {
      const mobile = isMobileTouchDevice();
      const portrait = isPortraitViewport();
      setIsMobile(mobile);
      setIsPortrait(portrait);
      setIsFullscreen(isFullscreenActive());

      // Freeze any held movement/driving inputs if paused in mobile portrait
      if (mobile && portrait) {
        const inp = inputRef.current;
        inp.forward = false;
        inp.backward = false;
        inp.left = false;
        inp.right = false;
        inp.sprint = false;
        inp.touchX = 0;
        inp.touchY = 0;
        inp.touchSprint = false;
        inp.vehSteerLeft = false;
        inp.vehSteerRight = false;
        inp.vehThrottle = false;
        inp.vehBrake = false;
        inp.isDraggingLook = false;
      }
    };

    syncDisplayState();
    const mq = window.matchMedia?.('(orientation: portrait)');
    mq?.addEventListener?.('change', syncDisplayState);
    window.addEventListener('resize', syncDisplayState);
    window.addEventListener('orientationchange', syncDisplayState);
    document.addEventListener('fullscreenchange', syncDisplayState);
    document.addEventListener('webkitfullscreenchange', syncDisplayState);

    return () => {
      mq?.removeEventListener?.('change', syncDisplayState);
      window.removeEventListener('resize', syncDisplayState);
      window.removeEventListener('orientationchange', syncDisplayState);
      document.removeEventListener('fullscreenchange', syncDisplayState);
      document.removeEventListener('webkitfullscreenchange', syncDisplayState);
    };
  }, []);

  // Auto-dismiss fallback notice toast after 6 seconds
  useEffect(() => {
    if (!fsNotice) return;
    const id = window.setTimeout(() => setFsNotice(null), 6000);
    return () => window.clearTimeout(id);
  }, [fsNotice]);

  useEffect(() => {
    return bindKeyboardInput(
      inputRef.current,
      handleReset,
      handleToggleHud,
      handleToggleMap,
      handleTalkKeyPressed,
    );
  }, [handleReset, handleToggleHud, handleToggleMap, handleTalkKeyPressed]);

  const shouldPauseForPortrait = gameStarted && isMobile && isPortrait;

  return (
    <main ref={rootRef} className="game-shell relative overflow-hidden bg-[#1b1a17]">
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
        envStateRef={envStateRef}
        onTimeBucketChange={handleTimeBucketChange}
        audioEngineRef={audioEngineRef}
        resetCounter={resetCounter}
        teleportSignal={teleportSignal}
        onNearbyNpcChange={setNearbyNpc}
        activeNpcId={activeNpc?.id ?? null}
        paused={shouldPauseForPortrait || !gameStarted}
        onCanvasReady={handleCanvasReady}
      />

      {gameStarted && !shouldPauseForPortrait && (
        <GameHUD
          inputRef={inputRef}
          playerStateRef={playerStateRef}
          vehicleStateRef={vehicleStateRef}
          cameraYawRef={cameraYawRef}
          isDriving={isDriving}
          isNearVehicle={isNearVehicle}
          onTriggerInteract={handleTriggerInteract}
          envStateRef={envStateRef}
          weather={weather}
          clockPaused={clockPaused}
          clockSpeedMode={clockSpeedMode}
          audioSettings={audioSettings}
          onSetClockHours={handleSetClockHours}
          onToggleClockPaused={handleToggleClockPaused}
          onSetClockSpeedMode={handleSetClockSpeedMode}
          onSetWeather={handleSetWeather}
          onUpdateAudio={handleUpdateAudio}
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
          nearbyNpc={nearbyNpc}
          activeNpc={activeNpc}
          onTalkNpc={handleTalkNpc}
          onCloseNpc={handleCloseNpc}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
        />
      )}

      {!gameStarted && (
        <LaunchOverlay
          onPlayFullscreen={handlePlayFullscreen}
          onPlayWindowed={handlePlayWindowed}
          isMobile={isMobile}
        />
      )}

      {shouldPauseForPortrait && <RotatePhoneOverlay />}

      {fsNotice && !shouldPauseForPortrait && (
        <FullscreenNoticeToast message={fsNotice} onDismiss={() => setFsNotice(null)} />
      )}
    </main>
  );
}
