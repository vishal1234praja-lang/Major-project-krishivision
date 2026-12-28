import { Compass, Maximize, Play, Smartphone } from 'lucide-react';

interface LaunchOverlayProps {
  onPlayFullscreen: () => void;
  onPlayWindowed: () => void;
  isMobile: boolean;
}

/**
 * Clean GTA-Jabalpur launch overlay triggered on first load so tapping "Play Game"
 * provides the required user gesture for the browser Fullscreen API and landscape lock.
 */
export function LaunchOverlay({
  onPlayFullscreen,
  onPlayWindowed,
  isMobile,
}: LaunchOverlayProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#12110e]/82 p-5 text-[#fdf9f0]">
      <div className="safe-pad flex w-full max-w-md flex-col items-center rounded-2xl border border-amber-400/35 bg-[#1b1a17]/96 px-6 py-7 text-center shadow-2xl">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-amber-300/40 bg-amber-500/15 text-amber-300">
          <Compass className="h-6 w-6" />
        </div>
        <h1 className="text-4xl font-bold leading-none tracking-tight text-[#fdf9f0]">
          GTA Jabalpur
        </h1>
        <p className="mt-1.5 text-xs font-medium uppercase tracking-[0.18em] text-amber-300/90">
          City Explorer · Open World
        </p>
        <p className="mt-3 max-w-xs text-xs leading-relaxed text-stone-300">
          Explore Gol Bazar, Civic Centre, Sadar, Adhartal, and Madan Mahal Fort in
          {isMobile ? ' full-screen landscape.' : ' an interactive 3D city.'}
        </p>

        <div className="mt-5 flex w-full flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={onPlayFullscreen}
            className="flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-stone-950 shadow-lg transition-colors hover:bg-amber-400 active:bg-amber-300"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Play Game</span>
          </button>

          <button
            type="button"
            onClick={onPlayWindowed}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/18 bg-white/8 px-4 py-3 text-xs font-semibold text-stone-200 transition-colors hover:bg-white/15"
          >
            <Maximize className="h-3.5 w-3.5" />
            <span>Windowed</span>
          </button>
        </div>

        <p className="mt-4 text-[10px] leading-snug text-stone-400">
          {isMobile
            ? 'Tap Play Game to enter fullscreen & lock landscape if your browser supports it.'
            : 'WASD Move · Mouse Look · E Ride · F Talk · M Map'}
        </p>
      </div>
    </div>
  );
}

/**
 * Mobile-only portrait blocker pausing gameplay until the user rotates their phone
 * into landscape orientation. Never rendered on desktop devices.
 */
export function RotatePhoneOverlay() {
  return (
    <div
      role="dialog"
      aria-live="assertive"
      aria-label="Rotate your phone to landscape"
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[#141310]/96 px-6 text-center text-[#fdf9f0]"
    >
      <div className="relative mb-6 flex h-24 w-24 items-center justify-center rounded-full border border-amber-400/30 bg-amber-500/10">
        <Smartphone className="animate-rotate-phone h-11 w-11 text-amber-300" />
      </div>
      <h2 className="text-3xl font-bold tracking-wide text-[#fdf9f0]">
        ROTATE YOUR PHONE
      </h2>
      <p className="mt-2 max-w-xs text-sm leading-relaxed text-stone-300">
        Switch to landscape mode for full-screen gameplay. Your game is paused and resumes automatically when rotated.
      </p>
    </div>
  );
}

interface FullscreenNoticeToastProps {
  message: string;
  onDismiss: () => void;
}

/** Non-blocking banner explaining graceful fallback when a browser blocks fullscreen. */
export function FullscreenNoticeToast({ message, onDismiss }: FullscreenNoticeToastProps) {
  return (
    <div className="pointer-events-auto fixed left-1/2 top-3 z-40 flex max-w-[min(420px,90vw)] -translate-x-1/2 items-center gap-3 rounded-lg border border-amber-300/35 bg-[#1b1a17]/95 px-3.5 py-2 text-[11px] text-stone-200 shadow-xl">
      <span className="leading-snug">{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 rounded bg-white/12 px-2 py-0.5 text-[10px] font-semibold text-amber-200 hover:bg-white/20"
      >
        OK
      </button>
    </div>
  );
}
