export type TrafficVehicleKind = 'car' | 'bus' | 'auto' | 'motorcycle' | 'scooter';

export type DistrictId = 'gol_bazar' | 'civic_centre' | 'sadar' | 'adhartal' | 'madan_mahal';

export interface Waypoint {
  x: number;
  z: number;
}

export type SignalAxis = 'A' | 'B';

export type SignalColor = 'green' | 'amber' | 'red';

export interface TrafficSignalStop {
  id: string;
  /** World coordinate of the stop line where vehicles halt on red/amber. */
  x: number;
  z: number;
  /** Normalized direction of travel that this stop bar applies to. */
  dirX: number;
  dirZ: number;
  /** Signal controller ID owning this stop bar. */
  signalId: string;
  /** Which phase grants green to this approach ('A' or 'B'). */
  axis: SignalAxis;
}

export interface TrafficSignalPoleSpec {
  id: string;
  signalId: string;
  axis: SignalAxis;
  x: number;
  z: number;
  /** Rotation around Y so signal heads face oncoming traffic (+Z local faces oncoming). */
  rotationY: number;
  district: DistrictId;
  hasCrosswalk?: boolean;
}

export interface TrafficSignalState {
  id: string;
  district: DistrictId;
  phase: SignalAxis;
  colorA: SignalColor;
  colorB: SignalColor;
  cycleTime: number;
  greenDuration: number;
  amberDuration: number;
}

export interface TrafficRoute {
  id: string;
  district: DistrictId;
  closed: boolean;
  speedLimit: number; // m/s
  waypoints: Waypoint[];
  /** Signal stop lines encountered along this route. */
  stops: TrafficSignalStop[];
}

export interface TrafficSpawnSpec {
  id: string;
  kind: TrafficVehicleKind;
  routeId: string;
  startIndex: number;
  startT: number; // 0..1 interpolation along segment [startIndex, startIndex+1]
  primaryColor: string;
  accentColor: string;
  baseSpeed: number; // m/s
  district: DistrictId;
}

export interface TrafficVehicleRuntime {
  id: string;
  kind: TrafficVehicleKind;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  halfLen: number;
  halfWid: number;
  isBraking: boolean;
  active: boolean;
}

export interface PedestrianPath {
  id: string;
  district: DistrictId;
  closed: boolean;
  waypoints: Waypoint[];
  /** Optional signal/axis gate for indices where pedestrians cross asphalt. */
  crossings?: Array<{
    fromIndex: number;
    toIndex: number;
    signalId?: string;
    safeAxis?: SignalAxis; // Pedestrian walks when this vehicle axis is RED (i.e. opposite axis green)
  }>;
}

export interface PedestrianAppearance {
  skin: string;
  top: string;
  bottom: string;
  hair: string;
  accent?: string;
  style: 'casual' | 'kurta' | 'saree' | 'shopper' | 'tourist';
  hasBag?: boolean;
  hasCap?: boolean;
}

export interface PedestrianSpawnSpec {
  id: string;
  pathId: string;
  startIndex: number;
  startT: number;
  direction: 1 | -1;
  walkSpeed: number; // m/s
  district: DistrictId;
  appearance: PedestrianAppearance;
}

export interface NpcDialogueLine {
  prompt: string;
  reply: string;
}

export interface InteractiveNpcSpec {
  id: string;
  name: string;
  role: string;
  district: DistrictId;
  districtLabel: string;
  x: number;
  y: number;
  z: number;
  rotationY: number;
  appearance: PedestrianAppearance;
  greeting: string;
  lines: NpcDialogueLine[];
}

export interface LiveSignalMap {
  [signalId: string]: {
    colorA: SignalColor;
    colorB: SignalColor;
    timer: number;
  };
}
