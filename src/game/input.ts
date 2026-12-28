import type { InputState } from './types';

export function createInitialInputState(): InputState {
  return {
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    jumpQueued: false,
    handbrake: false,
    interactQueued: false,
    touchX: 0,
    touchY: 0,
    touchSprint: false,
    vehSteerLeft: false,
    vehSteerRight: false,
    vehThrottle: false,
    vehBrake: false,
    lookDeltaX: 0,
    lookDeltaY: 0,
    zoomDelta: 0,
    isPointerLocked: false,
    isDraggingLook: false,
    hasInteracted: false,
  };
}

export function bindKeyboardInput(
  input: InputState,
  onReset?: () => void,
  onToggleHud?: () => void,
  onToggleMap?: () => void,
  onTalk?: () => void,
): () => void {
  const handleKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        input.forward = true;
        input.hasInteracted = true;
        break;
      case 'KeyS':
      case 'ArrowDown':
        input.backward = true;
        input.hasInteracted = true;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        input.left = true;
        input.hasInteracted = true;
        break;
      case 'KeyD':
      case 'ArrowRight':
        input.right = true;
        input.hasInteracted = true;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        input.sprint = true;
        break;
      case 'Space':
        e.preventDefault();
        input.handbrake = true;
        if (!e.repeat) {
          input.jumpQueued = true;
          input.hasInteracted = true;
        }
        break;
      case 'KeyE':
        if (!e.repeat) {
          input.interactQueued = true;
          input.hasInteracted = true;
        }
        break;
      case 'KeyR':
        if (!e.repeat) onReset?.();
        break;
      case 'KeyH':
        if (!e.repeat) onToggleHud?.();
        break;
      case 'KeyM':
        if (!e.repeat) onToggleMap?.();
        break;
      case 'KeyF':
        if (!e.repeat) onTalk?.();
        break;
    }
  };

  const handleKeyUp = (e: KeyboardEvent) => {
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        input.forward = false;
        break;
      case 'KeyS':
      case 'ArrowDown':
        input.backward = false;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        input.left = false;
        break;
      case 'KeyD':
      case 'ArrowRight':
        input.right = false;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        input.sprint = false;
        break;
      case 'Space':
        input.handbrake = false;
        break;
    }
  };

  const handleBlur = () => {
    input.forward = false;
    input.backward = false;
    input.left = false;
    input.right = false;
    input.sprint = false;
    input.handbrake = false;
    input.touchX = 0;
    input.touchY = 0;
    input.touchSprint = false;
    input.vehSteerLeft = false;
    input.vehSteerRight = false;
    input.vehThrottle = false;
    input.vehBrake = false;
    input.isDraggingLook = false;
  };

  window.addEventListener('keydown', handleKeyDown, { passive: false });
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', handleBlur);

  return () => {
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('keyup', handleKeyUp);
    window.removeEventListener('blur', handleBlur);
  };
}
