/**
 * Browser Fullscreen, Screen Orientation, and mobile viewport detection helpers.
 * All calls degrade gracefully when browsers restrict fullscreen or orientation lock
 * (for example iOS Safari, embedded iframes, or desktop windowed environments).
 */

interface WebkitFullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

interface WebkitDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

type LockableScreenOrientation = {
  lock?: (orientation: string) => Promise<void>;
  unlock?: () => void;
};

/**
 * Returns true for likely mobile phones/tablets with coarse touch input.
 * Desktop browsers with wide fine-pointer viewports always return false so
 * the "ROTATE YOUR PHONE" overlay never blocks desktop play.
 */
export function isMobileTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const touchPoints = (navigator.maxTouchPoints ?? 0) > 0 || 'ontouchstart' in window;
  const uaMobile = /Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile/i.test(
    navigator.userAgent || '',
  );
  const smallestSide = Math.min(window.innerWidth, window.innerHeight);
  // Treat as mobile only if it has touch/mobile signals AND isn't a large desktop monitor
  return (uaMobile || (coarsePointer && touchPoints)) && smallestSide <= 1024;
}

export function isPortraitViewport(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia) {
    const mq = window.matchMedia('(orientation: portrait)');
    if (typeof mq.matches === 'boolean') return mq.matches;
  }
  return window.innerHeight > window.innerWidth;
}

export function isFullscreenActive(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as WebkitDocument;
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

export function isFullscreenSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const el = document.documentElement as WebkitFullscreenElement;
  return Boolean(el.requestFullscreen || el.webkitRequestFullscreen);
}

export interface ImmersiveEnterResult {
  fullscreenEntered: boolean;
  orientationLocked: boolean;
  fallbackNote: string | null;
}

/**
 * Must be invoked directly from a user gesture (e.g. tapping "Play Game").
 * Requests Fullscreen API first, then attempts Screen Orientation landscape lock.
 */
export async function enterImmersiveLandscape(
  target: HTMLElement = document.documentElement,
): Promise<ImmersiveEnterResult> {
  let fullscreenEntered = false;
  let orientationLocked = false;

  const fsEl = target as WebkitFullscreenElement;
  try {
    if (fsEl.requestFullscreen) {
      await fsEl.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
      fullscreenEntered = true;
    } else if (fsEl.webkitRequestFullscreen) {
      await fsEl.webkitRequestFullscreen();
      fullscreenEntered = true;
    }
  } catch {
    fullscreenEntered = false;
  }

  // Only attempt orientation lock on mobile touch devices when supported
  if (isMobileTouchDevice()) {
    try {
      const ori = window.screen?.orientation as LockableScreenOrientation | undefined;
      if (ori && typeof ori.lock === 'function') {
        await ori.lock('landscape');
        orientationLocked = true;
      }
    } catch {
      orientationLocked = false;
    }
  }

  let fallbackNote: string | null = null;
  if (!fullscreenEntered && isMobileTouchDevice()) {
    fallbackNote =
      'Fullscreen is restricted by this browser. Rotate your phone horizontally for the best view.';
  } else if (!fullscreenEntered && !isFullscreenSupported()) {
    fallbackNote = 'Your browser does not allow automatic fullscreen. Playing in full viewport mode.';
  }

  return { fullscreenEntered, orientationLocked, fallbackNote };
}

export async function exitImmersiveFullscreen(): Promise<void> {
  const doc = document as WebkitDocument;
  try {
    if (doc.fullscreenElement && doc.exitFullscreen) {
      await doc.exitFullscreen();
    } else if (doc.webkitFullscreenElement && doc.webkitExitFullscreen) {
      await doc.webkitExitFullscreen();
    }
  } catch {
    // Graceful no-op
  }

  try {
    const ori = window.screen?.orientation as LockableScreenOrientation | undefined;
    ori?.unlock?.();
  } catch {
    // Graceful no-op
  }
}
