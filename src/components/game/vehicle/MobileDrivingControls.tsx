import { type MutableRefObject, useCallback, useRef } from 'react';
import { ArrowLeft, ArrowRight, LogOut } from 'lucide-react';
import type { InputState } from '../../../game/types';

interface MobileDrivingControlsProps {
  inputRef: MutableRefObject<InputState>;
}

/**
 * Multi-touch mobile driving controls:
 * - Bottom-left: Left / Right steering buttons
 * - Bottom-right: Brake/Reverse and Gas pedals
 * - Right upper/mid screen: invisible touch camera look pad
 * - Clear Exit button positioned comfortably above pedals
 */
export function MobileDrivingControls({ inputRef }: MobileDrivingControlsProps) {
  const lookPointerId = useRef<number | null>(null);
  const lastLookPos = useRef({ x: 0, y: 0 });

  const setField = useCallback(
    (field: 'vehSteerLeft' | 'vehSteerRight' | 'vehThrottle' | 'vehBrake', active: boolean) =>
      (e: React.PointerEvent<HTMLButtonElement>) => {
        e.stopPropagation();
        e.preventDefault();
        if (active) {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Safe fallback if pointer capture unavailable
          }
          inputRef.current.hasInteracted = true;
        }
        inputRef.current[field] = active;
      },
    [inputRef],
  );

  const handleExit = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      e.preventDefault();
      inputRef.current.interactQueued = true;
      inputRef.current.hasInteracted = true;
    },
    [inputRef],
  );

  const handleLookDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (lookPointerId.current !== null) return;
      e.stopPropagation();
      e.preventDefault();
      lookPointerId.current = e.pointerId;
      lastLookPos.current.x = e.clientX;
      lastLookPos.current.y = e.clientY;
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [],
  );

  const handleLookMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (lookPointerId.current !== e.pointerId) return;
      e.stopPropagation();
      e.preventDefault();
      const dx = e.clientX - lastLookPos.current.x;
      const dy = e.clientY - lastLookPos.current.y;
      lastLookPos.current.x = e.clientX;
      lastLookPos.current.y = e.clientY;
      inputRef.current.lookDeltaX += dx * 1.65;
      inputRef.current.lookDeltaY += dy * 1.65;
    },
    [inputRef],
  );

  const handleLookUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    lookPointerId.current = null;
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-15 touch-none select-none">
      {/* Right-half invisible touch camera look pad */}
      <div
        aria-label="Vehicle camera rotation touch area"
        onPointerDown={handleLookDown}
        onPointerMove={handleLookMove}
        onPointerUp={handleLookUp}
        onPointerCancel={handleLookUp}
        className="pointer-events-auto fixed inset-y-0 right-0 w-1/2 touch-none"
      />

      {/* Exit Vehicle button positioned safely above left steering pads (clear of right Mini-Map!) */}
      <button
        type="button"
        onPointerDown={handleExit}
        className="pointer-events-auto fixed bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4.5rem)] left-[max(0.9rem,env(safe-area-inset-left))] z-20 flex touch-none items-center gap-1.5 rounded-full border border-white/25 bg-[#1b1a17]/86 px-3.5 py-2 text-xs font-semibold text-stone-100 active:bg-red-500"
      >
        <LogOut className="h-3.5 w-3.5 text-amber-300" />
        <span>Exit</span>
      </button>

      {/* Bottom-left Steering Buttons */}
      <div className="safe-bottom-left pointer-events-auto fixed z-20 flex items-center gap-2.5">
        <button
          type="button"
          aria-label="Steer Left"
          onPointerDown={setField('vehSteerLeft', true)}
          onPointerUp={setField('vehSteerLeft', false)}
          onPointerCancel={setField('vehSteerLeft', false)}
          onPointerLeave={setField('vehSteerLeft', false)}
          className="flex h-14 w-14 touch-none items-center justify-center rounded-full border border-white/25 bg-[#1b1a17]/74 text-stone-100 active:bg-amber-500 active:text-stone-950 sm:h-16 sm:w-16"
        >
          <ArrowLeft className="h-6 w-6" />
        </button>
        <button
          type="button"
          aria-label="Steer Right"
          onPointerDown={setField('vehSteerRight', true)}
          onPointerUp={setField('vehSteerRight', false)}
          onPointerCancel={setField('vehSteerRight', false)}
          onPointerLeave={setField('vehSteerRight', false)}
          className="flex h-14 w-14 touch-none items-center justify-center rounded-full border border-white/25 bg-[#1b1a17]/74 text-stone-100 active:bg-amber-500 active:text-stone-950 sm:h-16 sm:w-16"
        >
          <ArrowRight className="h-6 w-6" />
        </button>
      </div>

      {/* Bottom-right Brake/Reverse and Gas Pedals */}
      <div className="safe-bottom-right pointer-events-auto fixed z-20 flex items-end gap-2.5">
        <button
          type="button"
          onPointerDown={setField('vehBrake', true)}
          onPointerUp={setField('vehBrake', false)}
          onPointerCancel={setField('vehBrake', false)}
          onPointerLeave={setField('vehBrake', false)}
          className="flex h-14 w-14 touch-none items-center justify-center rounded-xl border border-red-300/35 bg-[#2a1919]/82 text-xs font-semibold text-red-100 active:bg-red-500 active:text-white sm:h-16 sm:w-16"
        >
          Brake
        </button>
        <button
          type="button"
          onPointerDown={setField('vehThrottle', true)}
          onPointerUp={setField('vehThrottle', false)}
          onPointerCancel={setField('vehThrottle', false)}
          onPointerLeave={setField('vehThrottle', false)}
          className="flex h-[4.5rem] w-16 touch-none items-center justify-center rounded-xl border border-amber-300/50 bg-amber-500/86 text-xs font-bold text-stone-950 active:bg-amber-400 sm:h-20 sm:w-[4.5rem]"
        >
          Gas
        </button>
      </div>
    </div>
  );
}
