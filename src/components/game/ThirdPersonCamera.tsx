import { type MutableRefObject, useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CIVIC_CAMERA_AABBS } from '../../game/zones/civicCentreData';
import { GOL_BAZAR_CAMERA_AABBS, GOL_BAZAR_CONFIG } from '../../game/zones/golBazarData';
import { ADHARTAL_CAMERA_AABBS } from '../../game/zones/adhartalData';
import { MADAN_CAMERA_AABBS } from '../../game/zones/madanMahalData';
import { SADAR_CAMERA_AABBS } from '../../game/zones/sadarData';
import type { AABBCollider, InputState, VehicleRuntimeState } from '../../game/types';

const ALL_CAMERA_AABBS: AABBCollider[] = [
  ...GOL_BAZAR_CAMERA_AABBS,
  ...CIVIC_CAMERA_AABBS,
  ...MADAN_CAMERA_AABBS,
  ...SADAR_CAMERA_AABBS,
  ...ADHARTAL_CAMERA_AABBS,
];

interface ThirdPersonCameraProps {
  playerPosRef: MutableRefObject<THREE.Vector3>;
  vehiclePosRef: MutableRefObject<THREE.Vector3>;
  vehicleYawRef: MutableRefObject<number>;
  vehicleStateRef: MutableRefObject<VehicleRuntimeState>;
  isDriving: boolean;
  cameraYawRef: MutableRefObject<number>;
  inputRef: MutableRefObject<InputState>;
  resetCounter: number;
}

const _targetPos = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _currentLookAt = new THREE.Vector3();
const _rayDir = new THREE.Vector3();

const WALK_DISTANCE = 6.6;
const DRIVE_DISTANCE = 7.8;
const MIN_DISTANCE = 3.2;
const MAX_DISTANCE = 12.5;
const DEFAULT_PITCH = 0.2;
const DRIVE_PITCH = 0.22;
const MIN_PITCH = -0.18;
const MAX_PITCH = 0.92;
const WALK_LOOK_HEIGHT = 1.28;
const DRIVE_LOOK_HEIGHT = 1.52;
const MOUSE_SENSITIVITY = 0.0042;
const TOUCH_SENSITIVITY = 0.0062;

function shortestAngleDiff(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function rayAABB(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  box: AABBCollider,
  maxDist: number,
): number | null {
  let tmin = 0;
  let tmax = maxDist;

  if (Math.abs(dx) < 1e-6) {
    if (ox < box.minX || ox > box.maxX) return null;
  } else {
    let tx1 = (box.minX - ox) / dx;
    let tx2 = (box.maxX - ox) / dx;
    if (tx1 > tx2) {
      const tmp = tx1;
      tx1 = tx2;
      tx2 = tmp;
    }
    tmin = Math.max(tmin, tx1);
    tmax = Math.min(tmax, tx2);
    if (tmin > tmax) return null;
  }

  if (Math.abs(dy) < 1e-6) {
    if (oy < box.minY || oy > box.maxY) return null;
  } else {
    let ty1 = (box.minY - oy) / dy;
    let ty2 = (box.maxY - oy) / dy;
    if (ty1 > ty2) {
      const tmp = ty1;
      ty1 = ty2;
      ty2 = tmp;
    }
    tmin = Math.max(tmin, ty1);
    tmax = Math.min(tmax, ty2);
    if (tmin > tmax) return null;
  }

  if (Math.abs(dz) < 1e-6) {
    if (oz < box.minZ || oz > box.maxZ) return null;
  } else {
    let tz1 = (box.minZ - oz) / dz;
    let tz2 = (box.maxZ - oz) / dz;
    if (tz1 > tz2) {
      const tmp = tz1;
      tz1 = tz2;
      tz2 = tmp;
    }
    tmin = Math.max(tmin, tz1);
    tmax = Math.min(tmax, tz2);
    if (tmin > tmax) return null;
  }

  return tmin > 0 ? tmin : null;
}

export function ThirdPersonCamera({
  playerPosRef,
  vehiclePosRef,
  vehicleYawRef,
  vehicleStateRef,
  isDriving,
  cameraYawRef,
  inputRef,
  resetCounter,
}: ThirdPersonCameraProps) {
  const { camera, gl } = useThree();
  const pitchRef = useRef(DEFAULT_PITCH);
  const distanceRef = useRef(WALK_DISTANCE);
  const manualLookTimerRef = useRef(0);
  const initializedRef = useRef(false);
  const wasDrivingRef = useRef(false);

  // Reset camera framing when user resets position
  useEffect(() => {
    if (resetCounter === 0) return;
    cameraYawRef.current = GOL_BAZAR_CONFIG.spawnYaw;
    pitchRef.current = isDriving ? DRIVE_PITCH : DEFAULT_PITCH;
    distanceRef.current = isDriving ? DRIVE_DISTANCE : WALK_DISTANCE;
    manualLookTimerRef.current = 0;
  }, [resetCounter, cameraYawRef, isDriving]);

  // Smoothly align distance & pitch when switching between walking and riding
  useEffect(() => {
    if (isDriving !== wasDrivingRef.current) {
      wasDrivingRef.current = isDriving;
      distanceRef.current = isDriving ? DRIVE_DISTANCE : WALK_DISTANCE;
      pitchRef.current = isDriving ? DRIVE_PITCH : DEFAULT_PITCH;
      manualLookTimerRef.current = 0;
    }
  }, [isDriving]);

  // Attach mouse drag, pointer lock, wheel zoom, and fallback touch look listeners
  useEffect(() => {
    const dom = gl.domElement;
    const input = inputRef.current;

    let activeTouchId: number | null = null;
    let lastTouchX = 0;
    let lastTouchY = 0;
    let lastMouseX = 0;
    let lastMouseY = 0;

    const handlePointerLockChange = () => {
      input.isPointerLocked = document.pointerLockElement === dom;
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (e.button !== 0 && e.button !== 2) return;
      input.isDraggingLook = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    };

    const handleMouseUp = () => {
      input.isDraggingLook = false;
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (input.isPointerLocked) {
        input.lookDeltaX += e.movementX;
        input.lookDeltaY += e.movementY;
        input.hasInteracted = true;
      } else if (input.isDraggingLook) {
        input.lookDeltaX += e.clientX - lastMouseX;
        input.lookDeltaY += e.clientY - lastMouseY;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        input.hasInteracted = true;
      }
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      input.zoomDelta += e.deltaY * 0.006;
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.target !== dom) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (activeTouchId === null && t.clientX >= window.innerWidth * 0.35) {
          activeTouchId = t.identifier;
          lastTouchX = t.clientX;
          lastTouchY = t.clientY;
          input.hasInteracted = true;
          break;
        }
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (activeTouchId === null || e.target !== dom) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === activeTouchId) {
          e.preventDefault();
          const dx = t.clientX - lastTouchX;
          const dy = t.clientY - lastTouchY;
          lastTouchX = t.clientX;
          lastTouchY = t.clientY;
          input.lookDeltaX += dx * (TOUCH_SENSITIVITY / MOUSE_SENSITIVITY);
          input.lookDeltaY += dy * (TOUCH_SENSITIVITY / MOUSE_SENSITIVITY);
          break;
        }
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === activeTouchId) {
          activeTouchId = null;
          break;
        }
      }
    };

    const handleContextMenu = (e: MouseEvent) => e.preventDefault();

    document.addEventListener('pointerlockchange', handlePointerLockChange);
    dom.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('mousemove', handleMouseMove);
    dom.addEventListener('wheel', handleWheel, { passive: false });
    dom.addEventListener('touchstart', handleTouchStart, { passive: true });
    dom.addEventListener('touchmove', handleTouchMove, { passive: false });
    dom.addEventListener('touchend', handleTouchEnd);
    dom.addEventListener('touchcancel', handleTouchEnd);
    dom.addEventListener('contextmenu', handleContextMenu);

    return () => {
      document.removeEventListener('pointerlockchange', handlePointerLockChange);
      dom.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('mousemove', handleMouseMove);
      dom.removeEventListener('wheel', handleWheel);
      dom.removeEventListener('touchstart', handleTouchStart);
      dom.removeEventListener('touchmove', handleTouchMove);
      dom.removeEventListener('touchend', handleTouchEnd);
      dom.removeEventListener('touchcancel', handleTouchEnd);
      dom.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [gl, inputRef]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const input = inputRef.current;

    if (input.lookDeltaX !== 0 || input.lookDeltaY !== 0) {
      cameraYawRef.current -= input.lookDeltaX * MOUSE_SENSITIVITY;
      pitchRef.current = THREE.MathUtils.clamp(
        pitchRef.current + input.lookDeltaY * MOUSE_SENSITIVITY,
        MIN_PITCH,
        MAX_PITCH,
      );
      input.lookDeltaX = 0;
      input.lookDeltaY = 0;
      manualLookTimerRef.current = 1.4;
    } else if (manualLookTimerRef.current > 0) {
      manualLookTimerRef.current = Math.max(0, manualLookTimerRef.current - dt);
    }

    // While riding & moving forward without manual mouse orbiting, gently swing chase cam behind the bike
    if (isDriving && manualLookTimerRef.current <= 0) {
      const fwdSpeed = vehicleStateRef.current.forwardSpeed;
      if (fwdSpeed > 1.2) {
        const targetYaw = vehicleYawRef.current + Math.PI;
        const diff = shortestAngleDiff(cameraYawRef.current, targetYaw);
        cameraYawRef.current += diff * (1 - Math.exp(-3.4 * dt));
      }
    }

    if (input.zoomDelta !== 0) {
      distanceRef.current = THREE.MathUtils.clamp(
        distanceRef.current + input.zoomDelta,
        MIN_DISTANCE,
        MAX_DISTANCE,
      );
      input.zoomDelta = 0;
    }

    // Choose follow target (motorcycle or standing player)
    if (isDriving) {
      const vPos = vehiclePosRef.current;
      _targetPos.set(vPos.x, vPos.y + DRIVE_LOOK_HEIGHT - 0.52, vPos.z);
    } else {
      const pPos = playerPosRef.current;
      _targetPos.set(pPos.x, pPos.y + WALK_LOOK_HEIGHT - 0.55, pPos.z);
    }

    // Subtle dynamic FOV boost when speeding on the motorcycle
    if (camera instanceof THREE.PerspectiveCamera) {
      const speedNorm = isDriving
        ? THREE.MathUtils.clamp(Math.abs(vehicleStateRef.current.forwardSpeed) / 24, 0, 1)
        : 0;
      const targetFov = 56 + speedNorm * 8;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 5, dt);
        camera.updateProjectionMatrix();
      }
    }

    const yaw = cameraYawRef.current;
    const pitch = pitchRef.current;
    const cosPitch = Math.cos(pitch);
    const dist = distanceRef.current;

    _rayDir.set(
      Math.sin(yaw) * cosPitch,
      Math.sin(pitch),
      Math.cos(yaw) * cosPitch,
    );

    // Building, Shaheed Smarak & Samdariya Mall AABB anti-clip pullback
    let closestHit = dist;
    for (let i = 0; i < ALL_CAMERA_AABBS.length; i++) {
      const hit = rayAABB(
        _targetPos.x,
        _targetPos.y,
        _targetPos.z,
        _rayDir.x,
        _rayDir.y,
        _rayDir.z,
        ALL_CAMERA_AABBS[i],
        dist,
      );
      if (hit !== null && hit - 0.45 < closestHit) {
        closestHit = Math.max(1.8, hit - 0.45);
      }
    }

    _desiredCamPos.set(
      _targetPos.x + _rayDir.x * closestHit,
      Math.max(0.85, _targetPos.y + _rayDir.y * closestHit),
      _targetPos.z + _rayDir.z * closestHit,
    );

    if (!initializedRef.current) {
      camera.position.copy(_desiredCamPos);
      _currentLookAt.copy(_targetPos);
      camera.lookAt(_currentLookAt);
      initializedRef.current = true;
      return;
    }

    const posDamp = isDriving ? 8.5 : 10;
    const lookDamp = isDriving ? 12 : 14;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, _desiredCamPos.x, posDamp, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, _desiredCamPos.y, posDamp, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, _desiredCamPos.z, posDamp, dt);

    _currentLookAt.x = THREE.MathUtils.damp(_currentLookAt.x, _targetPos.x, lookDamp, dt);
    _currentLookAt.y = THREE.MathUtils.damp(_currentLookAt.y, _targetPos.y, lookDamp, dt);
    _currentLookAt.z = THREE.MathUtils.damp(_currentLookAt.z, _targetPos.z, lookDamp, dt);

    camera.lookAt(_currentLookAt);
  });

  return null;
}
