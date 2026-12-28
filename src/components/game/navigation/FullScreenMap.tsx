import { type MutableRefObject, useCallback, useEffect, useRef, useState } from 'react';
import {
  Crosshair,
  MapPin,
  Minus,
  Navigation,
  Plus,
  X,
} from 'lucide-react';
import { worldToLatLon } from '../../../game/geoCoords';
import { drawJabalpurWorldGeometry } from '../../../game/navigation/mapGeometry';
import {
  formatDistance,
  GPS_DESTINATIONS,
  getGpsDestination,
  type GpsDestinationId,
  type GpsRouteResult,
} from '../../../game/navigation/roadGraph';
import type { PlayerRuntimeState, VehicleRuntimeState } from '../../../game/types';

interface FullScreenMapProps {
  playerStateRef: MutableRefObject<PlayerRuntimeState>;
  vehicleStateRef: MutableRefObject<VehicleRuntimeState>;
  cameraYawRef: MutableRefObject<number>;
  isDriving: boolean;
  activeRouteRef: MutableRefObject<GpsRouteResult | null>;
  gpsDestinationId: GpsDestinationId | null;
  onSelectDestination: (id: GpsDestinationId) => void;
  onCancelGps: () => void;
  onClose: () => void;
}

const MIN_ZOOM = 0.42;
const MAX_ZOOM = 2.8;

/**
 * Full-screen interactive Jabalpur city map (toggled via M or tapping the mini-map).
 * Features exact 1:1 road network & building footprints, drag-to-pan, mouse-wheel zoom,
 * mobile pinch-to-zoom, live player arrow, clickable landmarks, A* GPS routing,
 * real-time WGS84 lat/lon coordinates, and OpenStreetMap attribution.
 */
export function FullScreenMap({
  playerStateRef,
  vehicleStateRef,
  cameraYawRef,
  isDriving,
  activeRouteRef,
  gpsDestinationId,
  onSelectDestination,
  onCancelGps,
  onClose,
}: FullScreenMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef({ cx: 25, cz: -10, zoom: 0.72 });
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    lastX: number;
    lastY: number;
  }>({ active: false, moved: false, lastX: 0, lastY: 0 });
  const pinchRef = useRef<number | null>(null);

  const [playerCoords, setPlayerCoords] = useState(() => {
    const p = isDriving ? vehicleStateRef.current.position : playerStateRef.current.position;
    return { x: p.x, z: p.z, ...worldToLatLon(p.x, p.z) };
  });

  const recenterOnPlayer = useCallback(() => {
    const p = isDriving ? vehicleStateRef.current.position : playerStateRef.current.position;
    viewRef.current.cx = p.x;
    viewRef.current.cz = p.z;
    viewRef.current.zoom = Math.max(viewRef.current.zoom, 1.0);
  }, [isDriving, playerStateRef, vehicleStateRef]);

  const adjustZoom = useCallback((factor: number) => {
    viewRef.current.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, viewRef.current.zoom * factor));
  }, []);

  // Poll player WGS84 readout gently (4 Hz)
  useEffect(() => {
    const id = window.setInterval(() => {
      const p = isDriving ? vehicleStateRef.current.position : playerStateRef.current.position;
      setPlayerCoords({ x: p.x, z: p.z, ...worldToLatLon(p.x, p.z) });
    }, 250);
    return () => window.clearInterval(id);
  }, [isDriving, playerStateRef, vehicleStateRef]);

  // Close cleanly with Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Continuous crisp HiDPI render loop while map is open
  useEffect(() => {
    let rafId = 0;

    const draw = () => {
      rafId = window.requestAnimationFrame(draw);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 800;
      const h = canvas.clientHeight || 600;
      const tw = Math.round(w * dpr);
      const th = Math.round(h * dpr);
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Rich cartographic backdrop
      ctx.fillStyle = '#181714';
      ctx.fillRect(0, 0, w, h);

      const { cx, cz, zoom } = viewRef.current;

      // Subtle latitude/longitude coordinate grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
      ctx.lineWidth = 1;
      const gridStepWorld = 100;
      const startGX = Math.floor((cx - w / (2 * zoom)) / gridStepWorld) * gridStepWorld;
      const endGX = Math.ceil((cx + w / (2 * zoom)) / gridStepWorld) * gridStepWorld;
      const startGZ = Math.floor((cz - h / (2 * zoom)) / gridStepWorld) * gridStepWorld;
      const endGZ = Math.ceil((cz + h / (2 * zoom)) / gridStepWorld) * gridStepWorld;
      for (let gx = startGX; gx <= endGX; gx += gridStepWorld) {
        const sx = w / 2 + (gx - cx) * zoom;
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, h);
        ctx.stroke();
      }
      for (let gz = startGZ; gz <= endGZ; gz += gridStepWorld) {
        const sy = h / 2 + (gz - cz) * zoom;
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.lineTo(w, sy);
        ctx.stroke();
      }

      // Apply world view transform (North-up full-screen map)
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-cx, -cz);

      drawJabalpurWorldGeometry(ctx, {
        scale: zoom,
        showLabels: true,
        routeWaypoints: activeRouteRef.current?.waypoints,
        activeDestinationId: gpsDestinationId,
        uprightRotationRad: 0,
        iconRadius: 11,
      });

      // Player glowing directional marker aligned to facing direction
      const p = isDriving ? vehicleStateRef.current.position : playerStateRef.current.position;
      const yaw = cameraYawRef.current;
      ctx.save();
      ctx.translate(p.x, p.z);
      ctx.rotate(-yaw);
      const inv = 1 / zoom;
      ctx.shadowColor = isDriving ? '#38bdf8' : '#fde047';
      ctx.shadowBlur = 12;
      ctx.fillStyle = isDriving ? '#38bdf8' : '#fef08a';
      ctx.strokeStyle = '#111110';
      ctx.lineWidth = 2.2 * inv;
      ctx.beginPath();
      ctx.moveTo(0, -11 * inv);
      ctx.lineTo(8 * inv, 8 * inv);
      ctx.lineTo(0, 3.5 * inv);
      ctx.lineTo(-8 * inv, 8 * inv);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.restore();

      // North indicator compass badge in top-right of map canvas
      ctx.save();
      ctx.translate(w - 30, 30);
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(20,19,17,0.88)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(212,160,36,0.6)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('N', 0, -4);
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(-3.5, -8);
      ctx.lineTo(3.5, -8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.restore();
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [playerStateRef, vehicleStateRef, cameraYawRef, isDriving, activeRouteRef, gpsDestinationId]);

  // Pointer drag + landmark click-to-route handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { active: true, moved: false, lastX: e.clientX, lastY: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active || pinchRef.current !== null) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    if (Math.hypot(dx, dy) > 2) dragRef.current.moved = true;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    viewRef.current.cx -= dx / viewRef.current.zoom;
    viewRef.current.cz -= dy / viewRef.current.zoom;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
    if (wasMoved || !canvasRef.current) return;

    // Click directly on any landmark icon on the map to set GPS route!
    const rect = canvasRef.current.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const { cx, cz, zoom } = viewRef.current;
    const worldX = cx + (sx - rect.width / 2) / zoom;
    const worldZ = cz + (sy - rect.height / 2) / zoom;

    const hitRadius = 22 / zoom;
    for (const dest of GPS_DESTINATIONS) {
      if (Math.hypot(dest.x - worldX, dest.z - worldZ) <= hitRadius) {
        onSelectDestination(dest.id);
        break;
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    adjustZoom(e.deltaY < 0 ? 1.15 : 0.87);
  };

  // Multi-touch pinch-to-zoom for mobile browsers
  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY,
      );
      if (pinchRef.current !== null && pinchRef.current > 0) {
        adjustZoom(dist / pinchRef.current);
      }
      pinchRef.current = dist;
    }
  };

  const handleTouchEnd = () => {
    pinchRef.current = null;
  };

  const activeDest = gpsDestinationId ? getGpsDestination(gpsDestinationId) : null;
  const activeRoute = activeRouteRef.current;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Jabalpur Interactive Map"
      className="pointer-events-auto fixed inset-0 z-40 flex flex-col bg-[#141311] text-stone-100 md:flex-row"
    >
      {/* Left/Main Interactive Map Canvas */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
        />

        {/* Top-left title & live WGS84 coordinates */}
        <div className="pointer-events-none absolute left-4 top-4 rounded-lg border border-white/15 bg-[#1b1a17]/90 px-3.5 py-2 shadow-lg">
          <h2 className="text-base font-bold leading-tight text-[#fdf9f0]">
            Jabalpur City Map
          </h2>
          <div className="mt-0.5 font-mono text-[10px] text-amber-300/95">
            {playerCoords.lat.toFixed(4)}° N, {playerCoords.lon.toFixed(4)}° E
          </div>
        </div>

        {/* Floating Zoom & Recenter controls */}
        <div className="absolute bottom-4 right-4 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => adjustZoom(1.25)}
            aria-label="Zoom in"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#1b1a17]/92 text-stone-100 shadow-lg hover:bg-[#2a2722]"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => adjustZoom(0.8)}
            aria-label="Zoom out"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#1b1a17]/92 text-stone-100 shadow-lg hover:bg-[#2a2722]"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={recenterOnPlayer}
            aria-label="Center on player"
            title="Center on player"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-400/50 bg-[#1b1a17]/92 text-amber-300 shadow-lg hover:bg-[#2a2722]"
          >
            <Crosshair className="h-4 w-4" />
          </button>
        </div>

        {/* OpenStreetMap Attribution */}
        <div className="pointer-events-none absolute bottom-3 left-4 rounded bg-[#141311]/80 px-2 py-0.5 text-[10px] text-stone-400">
          Layout &amp; road bearings © OpenStreetMap contributors (ODbL)
        </div>
      </div>

      {/* Right/Bottom GPS Destination Selector Sidebar */}
      <aside className="flex max-h-[42vh] w-full flex-col border-t border-white/15 bg-[#1b1a17] md:max-h-none md:w-80 md:border-l md:border-t-0">
        <div className="flex items-center justify-between border-b border-white/12 px-4 py-3">
          <div className="flex items-center gap-2">
            <Navigation className="h-4 w-4 text-amber-300" />
            <span className="text-sm font-bold text-[#fdf9f0]">GPS Destinations</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close map"
            className="flex items-center gap-1 rounded-md bg-white/10 px-2.5 py-1 text-xs font-medium text-stone-100 hover:bg-white/20"
          >
            <X className="h-3.5 w-3.5" />
            <span>Close</span>
          </button>
        </div>

        {/* Active Route Banner */}
        {activeDest && (
          <div className="mx-3 mt-3 rounded-lg border border-amber-400/50 bg-amber-500/12 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                  Active GPS Route
                </div>
                <div className="truncate text-sm font-bold text-[#fdf9f0]">{activeDest.name}</div>
                <div className="mt-0.5 text-xs text-stone-300">
                  {activeRoute
                    ? `${formatDistance(activeRoute.remainingDistanceM)} · ${activeRoute.guidance}`
                    : 'Calculating route...'}
                </div>
              </div>
              <button
                type="button"
                onClick={onCancelGps}
                className="shrink-0 rounded-md bg-red-500/20 px-2.5 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/35"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Scrollable list of all 8 Jabalpur landmarks with live distance */}
        <div className="flex-1 overflow-y-auto p-3">
          <div className="space-y-1.5">
            {GPS_DESTINATIONS.map((dest) => {
              const dist = Math.hypot(dest.x - playerCoords.x, dest.z - playerCoords.z);
              const isSelected = dest.id === gpsDestinationId;
              return (
                <button
                  key={dest.id}
                  type="button"
                  onClick={() => onSelectDestination(dest.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                    isSelected
                      ? 'border-amber-400/70 bg-amber-500/15'
                      : 'border-white/8 bg-white/5 hover:bg-white/10'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border"
                      style={{ borderColor: dest.color, backgroundColor: '#141311' }}
                    >
                      <MapPin className="h-3.5 w-3.5" style={{ color: dest.color }} />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-stone-100">
                        {dest.name}
                      </div>
                      <div className="truncate text-[10px] text-stone-400">{dest.subtitle}</div>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-[11px] font-semibold text-amber-300">
                      {formatDistance(dist)}
                    </div>
                    <div className="text-[9px] uppercase text-stone-400">
                      {isSelected ? 'Routing' : 'Route'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          <p className="mt-3 px-1 text-[10px] leading-snug text-stone-400">
            Click any landmark icon on the map or choose from this list to calculate an A* route along the real Jabalpur road network. Drag to pan, scroll or pinch to zoom. Press <strong className="text-stone-200">M</strong> to toggle.
          </p>
        </div>
      </aside>
    </div>
  );
}
