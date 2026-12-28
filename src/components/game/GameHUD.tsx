import { type MutableRefObject, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  Maximize2,
  Minimize2,
  RotateCcw,
  Settings,
  Smartphone,
} from 'lucide-react';
import type { AudioSettings, WeatherKind, WorldEnvState } from '../../game/environment/worldEnv';
import { getJabalpurZoneName } from '../../game/zones/civicCentreData';
import type {
  InputState,
  PlayerRuntimeState,
  TimeOfDay,
  VehicleRuntimeState,
} from '../../game/types';
import { isTouchCapable } from '../../game/webgl';
import {
  distanceToRoute,
  findGpsRoute,
  formatDistance,
  getGpsDestination,
  type GpsDestinationId,
  type GpsRouteResult,
} from '../../game/navigation/roadGraph';
import { MobileControls } from './MobileControls';
import { FullScreenMap } from './navigation/FullScreenMap';
import { MiniMap } from './navigation/MiniMap';
import { MobileDrivingControls } from './vehicle/MobileDrivingControls';
import { Speedometer } from './vehicle/Speedometer';
import type { InteractiveNpcSpec } from '../../game/cityLife/types';
import { NpcDialogueCard } from './cityLife/NpcDialogueCard';
import {
  EnvironmentClockChip,
  EnvironmentSettingsPanel,
} from './EnvironmentSettingsPanel';

export type QuickTravelZone =
  | 'gol_bazar'
  | 'civic_centre'
  | 'madan_mahal'
  | 'balancing_rock'
  | 'sadar'
  | 'adhartal';

const QUICK_TRAVEL_OPTIONS: Array<{
  id: QuickTravelZone;
  label: string;
  subtitle: string;
  dotColor: string;
}> = [
  { id: 'gol_bazar', label: 'Gol Bazar', subtitle: 'Shaheed Smarak Memorial', dotColor: 'text-amber-300' },
  { id: 'civic_centre', label: 'Civic Centre', subtitle: 'Samdariya Mall & Chaupati', dotColor: 'text-sky-300' },
  { id: 'madan_mahal', label: 'Madan Mahal Fort', subtitle: '1116 AD Hill Fortress', dotColor: 'text-emerald-300' },
  { id: 'balancing_rock', label: 'Balancing Rock', subtitle: 'Deotal Volcanic Monolith', dotColor: 'text-lime-300' },
  { id: 'sadar', label: 'Sadar Bazar', subtitle: 'Clock Tower & Tagore Garden', dotColor: 'text-rose-300' },
  { id: 'adhartal', label: 'Adhartal', subtitle: 'Talab Ghat & NH-30 Colony', dotColor: 'text-violet-300' },
];

interface GameHUDProps {
  inputRef: MutableRefObject<InputState>;
  playerStateRef: MutableRefObject<PlayerRuntimeState>;
  vehicleStateRef: MutableRefObject<VehicleRuntimeState>;
  cameraYawRef: MutableRefObject<number>;
  isDriving: boolean;
  isNearVehicle: boolean;
  onTriggerInteract: () => void;
  envStateRef: MutableRefObject<WorldEnvState>;
  weather: WeatherKind;
  clockPaused: boolean;
  clockSpeedMode: 'slow' | 'normal' | 'fast';
  audioSettings: AudioSettings;
  onSetClockHours: (h: number) => void;
  onToggleClockPaused: () => void;
  onSetClockSpeedMode: (mode: 'slow' | 'normal' | 'fast') => void;
  onSetWeather: (w: WeatherKind) => void;
  onUpdateAudio: (patch: Partial<AudioSettings>) => void;
  onReset: () => void;
  onQuickTravel: (zone: QuickTravelZone) => void;
  onRequestPointerLock: () => void;
  hudCollapsed: boolean;
  onToggleHud: () => void;
  mapOpen: boolean;
  onOpenMap: () => void;
  onCloseMap: () => void;
  gpsDestinationId: GpsDestinationId | null;
  onSelectGpsDestination: (id: GpsDestinationId) => void;
  onCancelGps: () => void;
  nearbyNpc: InteractiveNpcSpec | null;
  activeNpc: InteractiveNpcSpec | null;
  onTalkNpc: (npc: InteractiveNpcSpec) => void;
  onCloseNpc: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export function GameHUD({
  inputRef,
  playerStateRef,
  vehicleStateRef,
  cameraYawRef,
  isDriving,
  isNearVehicle,
  onTriggerInteract,
  envStateRef,
  weather,
  clockPaused,
  clockSpeedMode,
  audioSettings,
  onSetClockHours,
  onToggleClockPaused,
  onSetClockSpeedMode,
  onSetWeather,
  onUpdateAudio,
  onReset,
  onQuickTravel,
  onRequestPointerLock,
  hudCollapsed,
  onToggleHud,
  mapOpen,
  onOpenMap,
  onCloseMap,
  gpsDestinationId,
  onSelectGpsDestination,
  onCancelGps,
  nearbyNpc,
  activeNpc,
  onTalkNpc,
  onCloseNpc,
  isFullscreen,
  onToggleFullscreen,
}: GameHUDProps) {
  const [autoTouch, setAutoTouch] = useState(false);
  const [forceTouch, setForceTouch] = useState(false);
  const [zoneName, setZoneName] = useState('Memorial Forecourt');
  const [travelMenuOpen, setTravelMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [clockHoursUI, setClockHoursUI] = useState(() => envStateRef.current.clockHours);
  const travelMenuRef = useRef<HTMLDivElement>(null);
  const activeRouteRef = useRef<GpsRouteResult | null>(null);
  const [gpsHudInfo, setGpsHudInfo] = useState<{
    destinationName: string;
    distanceText: string;
    guidance: string;
    turnKind: GpsRouteResult['turnKind'];
    arrived: boolean;
  } | null>(null);

  // Immediately compute/recompute A* GPS route when destination changes
  useEffect(() => {
    if (!gpsDestinationId) {
      activeRouteRef.current = null;
      setGpsHudInfo(null);
      return;
    }
    const p = isDriving ? vehicleStateRef.current.position : playerStateRef.current.position;
    const yaw = cameraYawRef.current;
    const route = findGpsRoute(p.x, p.z, -Math.sin(yaw), -Math.cos(yaw), gpsDestinationId);
    activeRouteRef.current = route;
    const dest = getGpsDestination(gpsDestinationId);
    setGpsHudInfo({
      destinationName: dest.name,
      distanceText: formatDistance(route.remainingDistanceM),
      guidance: route.guidance,
      turnKind: route.turnKind,
      arrived: route.arrived,
    });
  }, [gpsDestinationId, isDriving, playerStateRef, vehicleStateRef, cameraYawRef]);

  useEffect(() => {
    if (!travelMenuOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (travelMenuRef.current && !travelMenuRef.current.contains(e.target as Node)) {
        setTravelMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutsideClick);
    return () => window.removeEventListener('mousedown', handleOutsideClick);
  }, [travelMenuOpen]);

  useEffect(() => {
    const checkTouch = () => {
      setAutoTouch(isTouchCapable() || window.innerWidth < 840);
    };
    checkTouch();
    window.addEventListener('resize', checkTouch);
    return () => window.removeEventListener('resize', checkTouch);
  }, []);

  // Poll active zone name + update live GPS distance, turn guidance & auto-recalculate if off-route (4 Hz)
  useEffect(() => {
    const id = window.setInterval(() => {
      const p = isDriving ? vehicleStateRef.current.position : playerStateRef.current.position;
      const next = getJabalpurZoneName(p.x, p.z);
      setZoneName((prev) => (prev === next ? prev : next));
      setClockHoursUI(envStateRef.current.clockHours);

      if (gpsDestinationId) {
        const yaw = cameraYawRef.current;
        const prevRoute = activeRouteRef.current;
        const offRoute =
          !prevRoute || distanceToRoute(p.x, p.z, prevRoute.waypoints) > 22;

        // Recompute A* continuously when off-route OR refresh live turn guidance along active road
        const route = findGpsRoute(p.x, p.z, -Math.sin(yaw), -Math.cos(yaw), gpsDestinationId);
        activeRouteRef.current = route;
        const dest = getGpsDestination(gpsDestinationId);
        const guidanceText =
          offRoute && prevRoute && !route.arrived
            ? `Rerouted · ${route.guidance}`
            : route.guidance;
        setGpsHudInfo({
          destinationName: dest.name,
          distanceText: formatDistance(route.remainingDistanceM),
          guidance: guidanceText,
          turnKind: route.turnKind,
          arrived: route.arrived,
        });
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [isDriving, playerStateRef, vehicleStateRef, gpsDestinationId, cameraYawRef, envStateRef]);

  const showTouchControls = autoTouch || forceTouch;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* Minimal top-left title and live district / mode indicator */}
      <header className="safe-top-left pointer-events-none fixed">
        <div className="rounded-md bg-gradient-to-r from-[#161512]/78 via-[#161512]/50 to-transparent px-3 py-1.5 sm:px-3.5 sm:py-2">
          <h1 className="landscape-title text-xl sm:text-3xl font-bold leading-none tracking-tight text-[#fdf9f0]">
            GTA Jabalpur
          </h1>
          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-stone-200/95">
            <span>{zoneName}</span>
            {isDriving && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-amber-300">Riding</span>
              </>
            )}
          </div>
          {!mapOpen && (
            <EnvironmentClockChip
              clockHours={clockHoursUI}
              weather={weather}
              muted={audioSettings.muted}
              onOpenSettings={() => setSettingsOpen(true)}
              onToggleMute={() => onUpdateAudio({ muted: !audioSettings.muted })}
            />
          )}
        </div>
      </header>

      {/* Full Time, Weather & Audio Settings modal */}
      <EnvironmentSettingsPanel
        open={settingsOpen}
        onToggleOpen={() => setSettingsOpen((prev) => !prev)}
        clockHours={clockHoursUI}
        clockPaused={clockPaused}
        clockSpeedMode={clockSpeedMode}
        weather={weather}
        audioSettings={audioSettings}
        onSetClockHours={(h) => {
          onSetClockHours(h);
          setClockHoursUI(h);
        }}
        onToggleClockPaused={onToggleClockPaused}
        onSetClockSpeedMode={onSetClockSpeedMode}
        onSetWeather={onSetWeather}
        onUpdateAudio={onUpdateAudio}
      />

      {/* Speedometer when driving (pinned cleanly below top-left title, clear of Mini-Map) */}
      {isDriving && (
        <Speedometer vehicleStateRef={vehicleStateRef} compact={showTouchControls} />
      )}

      {/* Contextual Enter Motorcycle prompt (works on both desktop and mobile!) */}
      {!isDriving && isNearVehicle && (
        <div className="pointer-events-auto fixed bottom-16 sm:bottom-24 left-1/2 z-30 -translate-x-1/2">
          <button
            type="button"
            onClick={onTriggerInteract}
            className="flex items-center gap-2 rounded-lg border border-amber-300/60 bg-[#1b1a17]/90 px-4 py-2 text-xs sm:text-sm font-semibold text-[#fdf9f0] shadow-lg transition-colors hover:bg-amber-500 hover:text-stone-950 whitespace-nowrap"
          >
            <LogIn className="h-4 w-4 text-amber-300" />
            <span>{showTouchControls ? 'Enter Motorcycle' : 'Press E · Ride Motorcycle'}</span>
          </button>
        </div>
      )}

      {/* Contextual NPC Talk prompt & dialogue conversation card */}
      {!mapOpen && (
        <NpcDialogueCard
          nearbyNpc={nearbyNpc}
          activeNpc={activeNpc}
          onTalk={onTalkNpc}
          onClose={onCloseNpc}
          isTouch={showTouchControls}
          isDriving={isDriving}
        />
      )}

      {/* Top-right rotating circular GTA Mini-Map & active GPS guidance card */}
      {!mapOpen && (
        <MiniMap
          playerStateRef={playerStateRef}
          vehicleStateRef={vehicleStateRef}
          cameraYawRef={cameraYawRef}
          isDriving={isDriving}
          activeRouteRef={activeRouteRef}
          gpsDestinationId={gpsDestinationId}
          gpsHudInfo={gpsHudInfo}
          onOpenFullMap={onOpenMap}
          onCancelGps={onCancelGps}
        />
      )}

      {/* Full-screen interactive Jabalpur City Map (M key or tap mini-map) */}
      {mapOpen && (
        <FullScreenMap
          playerStateRef={playerStateRef}
          vehicleStateRef={vehicleStateRef}
          cameraYawRef={cameraYawRef}
          isDriving={isDriving}
          activeRouteRef={activeRouteRef}
          gpsDestinationId={gpsDestinationId}
          onSelectDestination={onSelectGpsDestination}
          onCancelGps={onCancelGps}
          onClose={onCloseMap}
        />
      )}

      {/* Automatic switching between Walking and Driving touchscreen controls (hidden while map is open) */}
      {!mapOpen &&
        showTouchControls &&
        (isDriving ? (
          <MobileDrivingControls inputRef={inputRef} />
        ) : (
          <MobileControls inputRef={inputRef} />
        ))}

      {/* Unified collapsible bottom control dock */}
      <div className="safe-bottom-center pointer-events-none fixed left-1/2 z-20 flex max-w-[min(920px,92vw)] -translate-x-1/2 flex-col items-center">
        <button
          type="button"
          onClick={onToggleHud}
          aria-expanded={!hudCollapsed}
          className="pointer-events-auto mb-1.5 flex items-center gap-1.5 rounded-md border border-white/15 bg-[#1b1a17]/84 px-3 py-1 text-xs font-medium text-stone-100 transition-colors hover:bg-[#2a2722] whitespace-nowrap shrink-0"
        >
          {hudCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              <span>Show Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        {!hudCollapsed && (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-lg border border-white/15 bg-[#1b1a17]/86 px-4 py-2.5 text-xs text-stone-200 shadow-lg">
            {/* Context-aware control legend */}
            <div className="hidden md:flex items-center gap-2 text-stone-300 whitespace-nowrap shrink-0">
              {isDriving ? (
                <>
                  <span>W/S Gas &amp; Brake</span>
                  <span aria-hidden="true">·</span>
                  <span>A/D Steer</span>
                  <span aria-hidden="true">·</span>
                  <span>Space Handbrake</span>
                  <span aria-hidden="true">·</span>
                  <span>E Exit</span>
                  <span aria-hidden="true">·</span>
                  <span>M Map</span>
                </>
              ) : (
                <>
                  <span>WASD Move</span>
                  <span aria-hidden="true">·</span>
                  <span>Shift Run</span>
                  <span aria-hidden="true">·</span>
                  <span>Space Jump</span>
                  <span aria-hidden="true">·</span>
                  <span>E Ride</span>
                  <span aria-hidden="true">·</span>
                  <span>F Talk</span>
                  <span aria-hidden="true">·</span>
                  <span>M Map</span>
                </>
              )}
            </div>

            <div className="hidden md:block h-4 w-px bg-white/15" aria-hidden="true" />

            {/* Working HUD actions */}
            <div className="flex items-center gap-2">
              {isDriving && !showTouchControls && (
                <button
                  type="button"
                  onClick={onTriggerInteract}
                  className="flex items-center gap-1.5 rounded-md bg-white/12 px-3 py-1.5 text-xs font-medium text-stone-100 transition-colors hover:bg-white/22 whitespace-nowrap shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5 text-amber-300" />
                  <span>Exit Bike</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="flex items-center gap-1.5 rounded-md bg-white/10 px-3 py-1.5 text-xs font-medium text-stone-100 transition-colors hover:bg-white/20 whitespace-nowrap shrink-0"
              >
                <Settings className="h-3.5 w-3.5 text-amber-300" />
                <span>Settings</span>
              </button>

              {!autoTouch && (
                <button
                  type="button"
                  onClick={onRequestPointerLock}
                  className="flex items-center gap-1.5 rounded-md bg-white/10 px-3 py-1.5 text-xs font-medium text-stone-100 transition-colors hover:bg-white/20 whitespace-nowrap shrink-0"
                >
                  <Lock className="h-3.5 w-3.5 text-stone-300" />
                  <span>Lock Mouse</span>
                </button>
              )}

              {!autoTouch && (
                <button
                  type="button"
                  onClick={() => setForceTouch((prev) => !prev)}
                  aria-pressed={forceTouch}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    forceTouch
                      ? 'bg-amber-500/30 text-amber-200 ring-1 ring-amber-400/50'
                      : 'bg-white/10 text-stone-100 hover:bg-white/20'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>Touch Pad</span>
                </button>
              )}

              {/* Quick Travel dropdown menu covering all Jabalpur landmarks */}
              <div ref={travelMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setTravelMenuOpen((prev) => !prev)}
                  aria-expanded={travelMenuOpen}
                  aria-haspopup="menu"
                  className="flex items-center gap-1.5 rounded-md bg-white/12 px-3 py-1.5 text-xs font-medium text-stone-100 transition-colors hover:bg-white/22 whitespace-nowrap shrink-0"
                >
                  <MapPin className="h-3.5 w-3.5 text-amber-300" />
                  <span>Quick Travel</span>
                  <ChevronUp
                    className={`h-3.5 w-3.5 transition-transform ${travelMenuOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {travelMenuOpen && (
                  <div
                    role="menu"
                    className="absolute bottom-full left-1/2 mb-2 w-60 -translate-x-1/2 overflow-hidden rounded-lg border border-white/15 bg-[#1b1a17]/95 p-1.5 shadow-2xl"
                  >
                    <div className="px-2.5 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                      Jabalpur Landmarks
                    </div>
                    {QUICK_TRAVEL_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onQuickTravel(opt.id);
                          setTravelMenuOpen(false);
                        }}
                        className="flex w-full items-start gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-white/12"
                      >
                        <MapPin className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${opt.dotColor}`} />
                        <span className="flex flex-col leading-tight">
                          <span className="text-xs font-semibold text-stone-100">{opt.label}</span>
                          <span className="mt-0.5 text-[10px] text-stone-400">{opt.subtitle}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={onToggleFullscreen}
                aria-pressed={isFullscreen}
                title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                className="flex items-center gap-1.5 rounded-md bg-white/10 px-3 py-1.5 text-xs font-medium text-stone-100 transition-colors hover:bg-white/20 whitespace-nowrap shrink-0"
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="h-3.5 w-3.5 text-amber-300" />
                    <span>Exit FS</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-3.5 w-3.5 text-amber-300" />
                    <span>Fullscreen</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onReset}
                className="flex items-center gap-1.5 rounded-md bg-amber-500/90 px-3 py-1.5 text-xs font-semibold text-stone-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            </div>
            <div className="w-full text-center text-[10px] leading-tight text-stone-400/90">
              Gol Bazar, Civic Centre, Madan Mahal, Sadar &amp; Adhartal layout © OpenStreetMap contributors
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
