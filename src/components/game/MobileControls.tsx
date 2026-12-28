import { type MutableRefObject, useCallback, useRef, useState } from 'react';
import type { InputState } from '../../game/types';

interface MobileControlsProps {
  inputRef: MutableRefObject<InputState>;
}

const STICK_RADIUS = 46;
const LOOK_MULTIPLIER = 1.65;

/**
 * Multi-touch mobile controls:
 * - Left side: smooth virtual joystick for character movement
 * - Right side: dedicated transparent touch pad for camera rotation
 * - Bottom-right: large Jump and Run toggle buttons
 * Prevents browser scrolling/zooming cleanly while keeping simultaneous multi-touch responsive.
 */
export function MobileControls({ inputRef }: MobileControlsProps) {
  const baseRef = useRef<HTMLDivElement>(null);
  const stickPointerId = useRef<number | null>(null);
  const lookPointerId = useRef<number | null>(null);
  const lastLookPos = useRef({ x: 0, y: 0 });

  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [stickActive, setStickActive] = useState(false);
  const [sprintActive, setSprintActive] = useState(false);

  const updateStick = useCallback(
    (clientX: number, clientY: number) => {
      const el = baseRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > STICK_RADIUS) {
        dx = (dx / dist) * STICK_RADIUS;
        dy = (dy / dist) * STICK_RADIUS;
      }
      setKnobOffset({ x: dx, y: dy });

      // Apply slight inner deadzone for smooth thumb control
      const norm = Math.hypot(dx, dy) / STICK_RADIUS;
      if (norm < 0.1) {
        inputRef.current.touchX = 0;
        inputRef.current.touchY = 0;
      } else {
        inputRef.current.touchX = dx / STICK_RADIUS;
        inputRef.current.touchY = -dy / STICK_RADIUS;
      }
      inputRef.current.hasInteracted = true;
    },
    [inputRef],
  );

  // Left joystick pointer handlers
  const handleStickDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.stopPropagation();
      e.preventDefault();
      if (stickPointerId.current !== null) return;
      stickPointerId.current = e.pointerId;
      e.currentTarget.setPointerCapture(e.pointerId);
      setStickActive(true);
      updateStick(e.clientX, e.clientY);
    },
    [updateStick],
  );

  const handleStickMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (stickPointerId.current !== e.pointerId) return;
      e.stopPropagation();
      e.preventDefault();
      updateStick(e.clientX, e.clientY);
    },
    [updateStick],
  );

  const handleStickUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (stickPointerId.current !== e.pointerId) return;
      stickPointerId.current = null;
      setStickActive(false);
      setKnobOffset({ x: 0, y: 0 });
      inputRef.current.touchX = 0;
      inputRef.current.touchY = 0;
    },
    [inputRef],
  );

  // Dedicated right-side camera rotation touch area (supports simultaneous multi-touch!)
  const handleLookDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (lookPointerId.current !== null) return;
      e.stopPropagation();
      e.preventDefault();
      lookPointerId.current = e.pointerId;
      lastLookPos.current.x = e.clientX;
      lastLookPos.current.y = e.clientY;
      e.currentTarget.setPointerCapture(e.pointerId);
      inputRef.current.hasInteracted = true;
    },
    [inputRef],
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
      inputRef.current.lookDeltaX += dx * LOOK_MULTIPLIER;
      inputRef.current.lookDeltaY += dy * LOOK_MULTIPLIER;
    },
    [inputRef],
  );

  const handleLookUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    lookPointerId.current = null;
  }, []);

  const handleJump = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      e.preventDefault();
      inputRef.current.jumpQueued = true;
      inputRef.current.hasInteracted = true;
    },
    [inputRef],
  );

  const toggleSprint = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      e.preventDefault();
      setSprintActive((prev) => {
        const next = !prev;
        inputRef.current.touchSprint = next;
        return next;
      });
    },
    [inputRef],
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-15 touch-none select-none">
      {/* Right-half invisible touch camera look pad */}
      <div
        aria-label="Camera rotation touch area"
        onPointerDown={handleLookDown}
        onPointerMove={handleLookMove}
        onPointerUp={handleLookUp}
        onPointerCancel={handleLookUp}
        className="pointer-events-auto fixed inset-y-0 right-0 w-1/2 touch-none"
      />

      {/* Left Virtual Movement Joystick */}
      <div className="pointer-events-none fixed bottom-20 left-5 z-20 flex flex-col items-center">
        <div
          ref={baseRef}
          role="application"
          aria-label="Movement joystick"
          onPointerDown={handleStickDown}
          onPointerMove={handleStickMove}
          onPointerUp={handleStickUp}
          onPointerCancel={handleStickUp}
          className={`pointer-events-auto relative flex h-28 w-28 touch-none items-center justify-center rounded-full border transition-colors ${
            stickActive
              ? 'border-amber-300/75 bg-[#1b1a17]/70'
              : 'border-white/25 bg-[#1b1a17]/52'
          }`}
        >
          {/* Subtle inner directional ring */}
          <div className="pointer-events-none h-16 w-16 rounded-full border border-white/15" />
          <div
            className="pointer-events-none absolute h-12 w-12 rounded-full border border-amber-200/75 bg-amber-400/90 shadow-md"
            style={{
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
          />
        </div>
      </div>

      {/* Right Corner Action Buttons */}
      <div className="pointer-events-auto fixed bottom-20 right-5 z-20 flex items-center gap-3">
        <button
          type="button"
          onPointerDown={toggleSprint}
          aria-pressed={sprintActive}
          className={`flex h-14 w-14 touch-none items-center justify-center rounded-full border text-xs font-semibold tracking-wide transition-colors ${
            sprintActive
              ? 'border-amber-300 bg-amber-500 text-stone-950'
              : 'border-white/25 bg-[#1b1a17]/72 text-stone-100'
          }`}
        >
          Run
        </button>
        <button
          type="button"
          onPointerDown={handleJump}
          className="flex h-16 w-16 touch-none items-center justify-center rounded-full border border-white/30 bg-[#1b1a17]/78 text-xs font-semibold tracking-wide text-stone-100 active:bg-amber-500 active:text-stone-950"
        >
          Jump
        </button>
      </div>
    </div>
  );
}
