import { type MutableRefObject, useEffect, useRef } from 'react';
import {
  ArrowUp,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  Maximize2,
  RotateCcw,
  X,
} from 'lucide-react';
import { drawJabalpurWorldGeometry } from '../../../game/navigation/mapGeometry';
import {
  formatDistance,
  getGpsDestination,
  type GpsDestinationId,
  type GpsRouteResult,
} from '../../../game/navigation/roadGraph';
import type { PlayerRuntimeState, VehicleRuntimeState } from '../../../game/types';

interface MiniMapProps {
  playerStateRef: MutableRefObject<PlayerRuntimeState>;
  vehicleStateRef: MutableRefObject<VehicleRuntimeState>;
  cameraYawRef: MutableRefObject<number>;
  isDriving: boolean;
  activeRouteRef: MutableRefObject<GpsRouteResult | null>;
  gpsDestinationId: GpsDestinationId | null;
  gpsHudInfo: {
    destinationName: string;
    distanceText: string;
    guidance: string;
    turnKind: GpsRouteResult['turnKind'];
    arrived: boolean;
  } | null;
  onOpenFullMap: () => void;
  onCancelGps: () => void;
}

const RADAR_WORLD_SCALE = 0.88; // pixels per world meter (~115m radius visible on desktop radar!)

/**
 * GTA-style circular rotating mini-map pinned in the top-right corner.
 * Rotates continuously with camera heading so ahead-on-screen is always UP on the radar,
 * displaying nearby roads, intersections, buildings, water, parks, landmark icons,
 * glowing player arrow, orbiting compass 'N', and active A* GPS route!
 */
export function MiniMap({
  playerStateRef,
  vehicleStateRef,
  cameraYawRef,
  isDriving,
  activeRouteRef,
  gpsDestinationId,
  gpsHudInfo,
  onOpenFullMap,
  onCancelGps,
}: MiniMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const northBadgeRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let rafId = 0;
    let lastDraw = 0;

    const render = (ts: number) => {
      rafId = window.requestAnimationFrame(render);
      // Throttle smoothly to ~30 Hz for buttery mobile performance with zero React re-renders
      if (ts - lastDraw < 32) return;
      lastDraw = ts;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssSize = canvas.clientWidth || 160;
      const targetPx = Math.round(cssSize * dpr);
      if (canvas.width !== targetPx || canvas.height !== targetPx) {
        canvas.width = targetPx;
        canvas.height = targetPx;
      }

      const half = cssSize / 2;
      ctx.save();
      ctx.scale(dpr, dpr);

      // Circular radar background
      ctx.clearRect(0, 0, cssSize, cssSize);
      ctx.beginPath();
      ctx.arc(half, half, half - 1, 0, Math.PI * 2);
      ctx.clip();

      ctx.fillStyle = '#1c1b18';
      ctx.fillRect(0, 0, cssSize, cssSize);

      const actorPos = isDriving ? vehicleStateRef.current.position : playerStateRef.current.position;
      const yaw = cameraYawRef.current;

      // Update orbiting compass 'N' indicator right on the outer bezel ring
      if (northBadgeRef.current) {
        const rimR = half - 8;
        const nx = half + Math.sin(yaw) * rimR;
        const ny = half - Math.cos(yaw) * rimR;
        northBadgeRef.current.style.transform = `translate(${nx - 9}px, ${ny - 9}px)`;
      }

      // World transform: center on actor, rotate so forward = UP, scale to pixels/meter
      const scale = RADAR_WORLD_SCALE * (cssSize / 160);
      ctx.save();
      ctx.translate(half, half);
      ctx.rotate(yaw);
      ctx.scale(scale, scale);
      ctx.translate(-actorPos.x, -actorPos.z);

      drawJabalpurWorldGeometry(ctx, {
        scale,
        showLabels: false,
        routeWaypoints: activeRouteRef.current?.waypoints,
        activeDestinationId: gpsDestinationId,
        uprightRotationRad: -yaw,
        iconRadius: 7.5,
      });

      ctx.restore();

      // Subtle radar vignette for GTA polish
      const grad = ctx.createRadialGradient(half, half, half * 0.58, half, half, half);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.42)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cssSize, cssSize);

      // Player directional glowing arrow pinned dead-center pointing straight UP
      ctx.save();
      ctx.translate(half, half);
      ctx.shadowColor = isDriving ? '#38bdf8' : '#fde047';
      ctx.shadowBlur = 10;
      ctx.fillStyle = isDriving ? '#38bdf8' : '#fef08a';
      ctx.strokeStyle = '#111110';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(7, 7);
      ctx.lineTo(0, 3);
      ctx.lineTo(-7, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Subtle off-screen destination edge blip if active GPS goal lies beyond radar edge
      if (gpsDestinationId) {
        const dest = getGpsDestination(gpsDestinationId);
        const dx = dest.x - actorPos.x;
        const dz = dest.z - actorPos.z;
        const cosY = Math.cos(yaw);
        const sinY = Math.sin(yaw);
        const rx = (dx * cosY - dz * sinY) * scale;
        const ry = (dx * sinY + dz * cosY) * scale;
        const distPx = Math.hypot(rx, ry);
        const edgeR = half - 14;
        if (distPx > edgeR) {
          const bx = half + (rx / distPx) * edgeR;
          const by = half + (ry / distPx) * edgeR;
          ctx.beginPath();
          ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = '#f59e0b';
          ctx.fill();
          ctx.strokeStyle = '#111110';
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
      }

      ctx.restore();
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [playerStateRef, vehicleStateRef, cameraYawRef, isDriving, activeRouteRef, gpsDestinationId]);

  const TurnIcon =
    gpsHudInfo?.turnKind === 'left'
      ? CornerUpLeft
      : gpsHudInfo?.turnKind === 'right'
        ? CornerUpRight
        : gpsHudInfo?.turnKind === 'uturn'
          ? RotateCcw
          : gpsHudInfo?.turnKind === 'arrive'
            ? Flag
            : ArrowUp;

  return (
    <div className="safe-top-right pointer-events-auto fixed z-20 flex flex-col items-end">
      {/* Circular Radar Mini-Map (Tap or press M for Full Map) */}
      <button
        type="button"
        onClick={onOpenFullMap}
        title="Open full Jabalpur map (M)"
        aria-label="Open full Jabalpur map"
        className="landscape-minimap-btn group relative h-28 w-28 rounded-full border-2 border-[#d4a024]/75 bg-[#161512] p-0 shadow-2xl transition-transform hover:scale-[1.03] sm:h-36 sm:w-36 lg:h-40 lg:w-40"
      >
        <canvas ref={canvasRef} className="h-full w-full rounded-full" />

        {/* Orbiting North compass marker */}
        <span
          ref={northBadgeRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 flex h-[18px] w-[18px] items-center justify-center rounded-full border border-white/25 bg-[#141311] text-[9px] font-extrabold text-amber-300 shadow"
        >
          N
        </span>

        {/* Subtle Map key badge on bottom-right edge */}
        <span className="pointer-events-none absolute -bottom-1 -right-1 flex items-center gap-1 rounded-md border border-white/20 bg-[#1b1a17]/95 px-1.5 py-0.5 text-[10px] font-semibold text-stone-200 shadow">
          <Maximize2 className="h-2.5 w-2.5 text-amber-300" />
          <span>M</span>
        </span>
      </button>

      {/* Active GPS Navigation Guidance Card directly beneath mini-map */}
      {gpsHudInfo && (
        <div className="landscape-gps-card mt-2 w-48 rounded-lg border border-amber-400/50 bg-[#161512]/92 px-3 py-2 text-xs text-stone-100 shadow-xl sm:w-56">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                  gpsHudInfo.arrived
                    ? 'bg-emerald-500/25 text-emerald-300'
                    : 'bg-amber-500/25 text-amber-300'
                }`}
              >
                <TurnIcon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="truncate font-semibold leading-tight text-[#fdf9f0]">
                  {gpsHudInfo.destinationName}
                </div>
                <div className="mt-0.5 text-[11px] font-bold text-amber-300">
                  {gpsHudInfo.arrived ? 'Destination Reached' : gpsHudInfo.distanceText}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onCancelGps}
              aria-label="Cancel GPS navigation"
              title="Cancel route"
              className="rounded p-1 text-stone-400 transition-colors hover:bg-white/12 hover:text-stone-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-1.5 border-t border-white/10 pt-1 text-[10px] leading-snug text-stone-300">
            {gpsHudInfo.guidance}
          </div>
        </div>
      )}
    </div>
  );
}

export { formatDistance };
