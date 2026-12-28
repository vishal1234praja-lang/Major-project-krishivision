import { type MutableRefObject, useEffect, useState } from 'react';
import type { VehicleRuntimeState } from '../../../game/types';

interface SpeedometerProps {
  vehicleStateRef: MutableRefObject<VehicleRuntimeState>;
  compact?: boolean;
}

const MAX_DISPLAY_KMH = 90;

/**
 * Clean minimal speedometer readout showing km/h, gear state (R/N/1-5), and vehicle mode.
 * Polls mutable vehicleStateRef gently (~16 Hz) to avoid React re-renders on every WebGL frame.
 */
export function Speedometer({ vehicleStateRef, compact = false }: SpeedometerProps) {
  const [display, setDisplay] = useState({ speed: 0, gear: 'N', braking: false });

  useEffect(() => {
    const id = window.setInterval(() => {
      const vs = vehicleStateRef.current;
      const rounded = Math.round(vs.speedKmh);
      setDisplay((prev) =>
        prev.speed === rounded && prev.gear === vs.gear && prev.braking === vs.isBraking
          ? prev
          : { speed: rounded, gear: vs.gear, braking: vs.isBraking },
      );
    }, 60);
    return () => window.clearInterval(id);
  }, [vehicleStateRef]);

  const pct = Math.min(100, (display.speed / MAX_DISPLAY_KMH) * 100);

  return (
    <div
      className={`landscape-speedo pointer-events-none fixed left-[max(0.75rem,env(safe-area-inset-left))] top-[calc(max(0.65rem,env(safe-area-inset-top))+4.25rem)] z-20 rounded-lg border border-white/15 bg-[#161512]/84 text-stone-100 shadow-lg ${
        compact ? 'px-2.5 py-1.5 w-32' : 'px-3.5 py-2.5 w-40'
      }`}
    >
      <div className="flex items-center justify-between text-[11px] font-medium text-stone-300">
        <span>Motorcycle</span>
        <span className={display.braking ? 'text-red-400 font-semibold' : 'text-amber-300'}>
          {display.gear === 'R' ? 'Rev' : `G ${display.gear}`}
        </span>
      </div>

      <div className="mt-1 flex items-baseline gap-1.5">
        <span
          className={`font-display font-bold leading-none tabular-nums text-[#fdf9f0] ${
            compact ? 'text-3xl' : 'text-4xl'
          }`}
        >
          {display.speed}
        </span>
        <span className="text-xs font-medium text-stone-400">km/h</span>
      </div>

      {/* Slim speed progress bar */}
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/12">
        <div
          className={`h-full transition-all duration-75 ${
            display.braking ? 'bg-red-500' : 'bg-amber-400'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
