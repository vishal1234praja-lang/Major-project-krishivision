export type TimeOfDay = 'day' | 'sunset' | 'night';

export type BuildingStyle =
  | 'shopHouse'
  | 'residentialVilla'
  | 'apartmentMidrise'
  | 'cornerMarket';

export interface BuildingSpec {
  id: string;
  style: BuildingStyle;
  x: number;
  z: number;
  width: number; // span along local X (facade width)
  depth: number; // span along local Z (building depth)
  rotationY: number; // 0 faces +Z, PI/2 faces +X, -PI/2 faces -X, PI faces -Z
  floors: number;
  floorHeight: number;
  groundHeight: number;
  wallColor: string;
  accentColor: string;
  trimColor: string;
  shutterColor: string;
  awningColor: string;
  signBg: string;
  signText: string;
  shopName: string;
  shopSubtitle: string;
  hasBalcony: boolean;
  hasWaterTank: boolean;
  waterTankColor: string;
  hasDish: boolean;
  signVariant: 'classic' | 'bold' | 'framed';
}

export interface TreeSpec {
  id: string;
  x: number;
  z: number;
  scale: number;
  rotationY: number;
  tint: string;
  hasPlanter: boolean;
  hasCollider: boolean;
}

export interface StreetlightSpec {
  id: string;
  x: number;
  z: number;
  rotationY: number; // arm points toward local +X
}

export interface ElectricPoleSpec {
  id: string;
  x: number;
  z: number;
  rotationY: number; // cross-arm orientation
  group: string; // connects overhead wires sequentially within group
}

export interface BoundaryWallSpec {
  id: string;
  x: number;
  z: number;
  length: number;
  height: number;
  thickness: number;
  rotationY: number; // 0 runs along X, PI/2 runs along Z
  color: string;
  pillarSpacing?: number;
}

export interface MarketStallSpec {
  id: string;
  x: number;
  z: number;
  rotationY: number;
  tarpColor: string;
  crateColor: string;
  width: number;
}

export interface ParkedVehicleSpec {
  id: string;
  kind: 'hatchback' | 'sedan' | 'auto';
  x: number;
  z: number;
  rotationY: number;
  color: string;
}

export interface PropSpec {
  id: string;
  kind: 'bollard' | 'junctionBox' | 'milestone' | 'barricade' | 'bench' | 'dustbin' | 'gantry';
  x: number;
  z: number;
  rotationY?: number;
  label?: string;
}

export interface SidewalkBlockSpec {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
}

export interface AABBCollider {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface InputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  jumpQueued: boolean;
  handbrake: boolean;
  interactQueued: boolean;
  touchX: number; // -1..1
  touchY: number; // -1..1 (positive = forward)
  touchSprint: boolean;
  // Touch driving inputs (multi-touch safe)
  vehSteerLeft: boolean;
  vehSteerRight: boolean;
  vehThrottle: boolean;
  vehBrake: boolean;
  lookDeltaX: number;
  lookDeltaY: number;
  zoomDelta: number;
  isPointerLocked: boolean;
  isDraggingLook: boolean;
  hasInteracted: boolean;
}

export interface PlayerRuntimeState {
  position: { x: number; y: number; z: number };
  heading: number;
  speed: number;
  isGrounded: boolean;
  isMoving: boolean;
  isSprinting: boolean;
}

export interface VehicleRuntimeState {
  id: string;
  position: { x: number; y: number; z: number };
  yaw: number;
  forwardSpeed: number; // m/s (negative when reversing)
  speedKmh: number;
  gear: string; // 'R', 'N', '1'..'5'
  steerAngle: number; // radians
  isBraking: boolean;
  isOccupied: boolean;
}
