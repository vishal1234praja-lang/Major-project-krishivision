import { ADHARTAL_CENTER } from '../zones/adhartalData';
import { CIVIC_BEARING_RAD, CIVIC_ORIGIN } from '../zones/roadNetworkData';
import { MADAN_CENTER } from '../zones/madanMahalData';
import { SADAR_CENTER } from '../zones/sadarData';
import type {
  TrafficRoute,
  TrafficSignalPoleSpec,
  TrafficSignalStop,
  TrafficSpawnSpec,
  Waypoint,
} from './types';

/**
 * Real-geometry-aligned traffic routes, signalized intersections, and vehicle spawns
 * across all 5 Jabalpur districts. Every lane respects left-hand Indian traffic flow
 * and clears parked vehicles, medians, trees, and buildings.
 */

function makeCircleWaypoints(radius: number, count: number, clockwise: boolean): Waypoint[] {
  const pts: Waypoint[] = [];
  for (let i = 0; i < count; i++) {
    const t = i / count;
    // clockwise in XZ (top-down North = -Z, East = +X): angle decreases
    const angle = clockwise ? -t * Math.PI * 2 : t * Math.PI * 2;
    pts.push({ x: Math.sin(angle) * radius, z: Math.cos(angle) * radius });
  }
  return pts;
}

function shiftPolylineLeft(pts: Waypoint[], offset: number): Waypoint[] {
  return pts.map((p, i) => {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    const len = Math.hypot(dx, dz) || 1;
    // Forward = (dx/len, dz/len). Left-hand normal in XZ (+X East, -Z North) is (dz/len, -dx/len).
    const lx = dz / len;
    const lz = -dx / len;
    return { x: p.x + lx * offset, z: p.z + lz * offset };
  });
}

// ============================================================
// 1. TRAFFIC SIGNALS (synchronized phase controllers + poles)
// ============================================================
export const SIGNAL_CONFIGS: Array<{
  id: string;
  district: 'gol_bazar' | 'civic_centre' | 'sadar' | 'adhartal';
  greenDuration: number;
  amberDuration: number;
  offsetSec: number;
}> = [
  { id: 'sig_gb_south', district: 'gol_bazar', greenDuration: 11, amberDuration: 2.5, offsetSec: 0 },
  { id: 'sig_gb_civic', district: 'gol_bazar', greenDuration: 10, amberDuration: 2.5, offsetSec: 6 },
  { id: 'sig_gb_north', district: 'gol_bazar', greenDuration: 10, amberDuration: 2.5, offsetSec: 3 },
  { id: 'sig_cc_main', district: 'civic_centre', greenDuration: 10, amberDuration: 2.5, offsetSec: 2 },
  { id: 'sig_sd_south', district: 'sadar', greenDuration: 9, amberDuration: 2.5, offsetSec: 4 },
  { id: 'sig_ad_main', district: 'adhartal', greenDuration: 9, amberDuration: 2.5, offsetSec: 1 },
];

const civicSin = Math.sin(CIVIC_BEARING_RAD);
const civicCos = Math.cos(CIVIC_BEARING_RAD);

export const TRAFFIC_SIGNAL_POLES: TrafficSignalPoleSpec[] = [
  // Gol Bazar South (Wright Town Rd junction)
  { id: 'pole_gb_s_1', signalId: 'sig_gb_south', axis: 'A', x: -7.2, z: 64.4, rotationY: -Math.PI * 0.5, district: 'gol_bazar' },
  { id: 'pole_gb_s_2', signalId: 'sig_gb_south', axis: 'B', x: 7.2, z: 64.8, rotationY: 0, district: 'gol_bazar' },
  // Gol Bazar ESE (Civic Centre Rd junction)
  { id: 'pole_gb_c_1', signalId: 'sig_gb_civic', axis: 'A', x: civicSin * 64.4 - civicCos * 7.2, z: civicCos * 64.4 + civicSin * 7.2, rotationY: CIVIC_BEARING_RAD - Math.PI / 2, district: 'gol_bazar' },
  { id: 'pole_gb_c_2', signalId: 'sig_gb_civic', axis: 'B', x: civicSin * 64.6 + civicCos * 7.2, z: civicCos * 64.6 - civicSin * 7.2, rotationY: CIVIC_BEARING_RAD, district: 'gol_bazar' },
  // Gol Bazar North (Lordganj / Adhartal NH-30 junction)
  { id: 'pole_gb_n_1', signalId: 'sig_gb_north', axis: 'A', x: 7.2, z: -64.4, rotationY: Math.PI * 0.5, district: 'gol_bazar' },
  { id: 'pole_gb_n_2', signalId: 'sig_gb_north', axis: 'B', x: -7.2, z: -64.8, rotationY: Math.PI, district: 'gol_bazar' },
  // Civic Centre main plaza intersection (local x = -4, z = 27)
  { id: 'pole_cc_1', signalId: 'sig_cc_main', axis: 'A', x: CIVIC_ORIGIN.x - 12.2, z: CIVIC_ORIGIN.z + 34.4, rotationY: -Math.PI / 2, district: 'civic_centre' },
  { id: 'pole_cc_2', signalId: 'sig_cc_main', axis: 'B', x: CIVIC_ORIGIN.x + 3.2, z: CIVIC_ORIGIN.z + 34.4, rotationY: 0, district: 'civic_centre' },
  // Sadar Bazar main street approach south of Clock Tower (local x = 0, z = 22)
  { id: 'pole_sd_1', signalId: 'sig_sd_south', axis: 'A', x: SADAR_CENTER.x + 8.6, z: SADAR_CENTER.z + 21.5, rotationY: 0, district: 'sadar' },
  { id: 'pole_sd_2', signalId: 'sig_sd_south', axis: 'A', x: SADAR_CENTER.x - 8.6, z: SADAR_CENTER.z + 11.5, rotationY: Math.PI, district: 'sadar' },
  // Adhartal NH-30 bazaar junction (local x = 0, z = 6)
  { id: 'pole_ad_1', signalId: 'sig_ad_main', axis: 'A', x: ADHARTAL_CENTER.x + 8.6, z: ADHARTAL_CENTER.z + 10.5, rotationY: 0, district: 'adhartal' },
  { id: 'pole_ad_2', signalId: 'sig_ad_main', axis: 'A', x: ADHARTAL_CENTER.x - 8.6, z: ADHARTAL_CENTER.z - 2.5, rotationY: Math.PI, district: 'adhartal' },
];

// ============================================================
// 2. TRAFFIC ROUTES (exact lanes clear of parked vehicles!)
// ============================================================

// Gol Bazar Ring Road inner (R=53.8m clockwise) & outer (R=57.8m counter-clockwise)
const gbInnerStops: TrafficSignalStop[] = [
  { id: 'st_gbi_s', x: 8.5, z: 53.1, dirX: -1, dirZ: 0, signalId: 'sig_gb_south', axis: 'A' },
  { id: 'st_gbi_n', x: -8.5, z: -53.1, dirX: 1, dirZ: 0, signalId: 'sig_gb_north', axis: 'A' },
];

const gbOuterStops: TrafficSignalStop[] = [
  { id: 'st_gbo_s', x: -8.5, z: 57.2, dirX: 1, dirZ: 0, signalId: 'sig_gb_south', axis: 'A' },
  { id: 'st_gbo_c', x: Math.sin(CIVIC_BEARING_RAD - 0.16) * 57.8, z: Math.cos(CIVIC_BEARING_RAD - 0.16) * 57.8, dirX: Math.cos(CIVIC_BEARING_RAD), dirZ: -Math.sin(CIVIC_BEARING_RAD), signalId: 'sig_gb_civic', axis: 'A' },
  { id: 'st_gbo_n', x: 8.5, z: -57.2, dirX: -1, dirZ: 0, signalId: 'sig_gb_north', axis: 'A' },
];

// Civic Centre East-West boulevard loop (turns cleanly via South/West shoulders, avoiding Samdariya Mall & Smart Parking!)
const ccX = CIVIC_ORIGIN.x;
const ccZ = CIVIC_ORIGIN.z;
const ccEwForward: Waypoint[] = [
  { x: ccX - 64, z: ccZ + 29.6 },
  { x: ccX - 18, z: ccZ + 29.6 },
  { x: ccX + 4, z: ccZ + 29.6 },
  { x: ccX + 34, z: ccZ + 29.6 },
  { x: ccX + 36, z: ccZ + 38 },
  { x: ccX + 36, z: ccZ + 24.4 },
  { x: ccX + 4, z: ccZ + 24.4 },
  { x: ccX - 18, z: ccZ + 24.4 },
  { x: ccX - 64, z: ccZ + 24.4 },
  { x: ccX - 66, z: ccZ + 27 },
];

// Highway link: Gol Bazar ESE <-> Civic Centre West (left-hand traffic offset)
const marhatalCore: Waypoint[] = [
  { x: civicSin * 66, z: civicCos * 66 },
  { x: civicSin * 88, z: civicCos * 88 },
  { x: ccX - 66, z: ccZ + 27 },
  { x: ccX - 4, z: ccZ + 27 },
  { x: ccX + 26, z: ccZ + 27 },
];
const marhatalOut = shiftPolylineLeft(marhatalCore, -2.5);
const marhatalIn = shiftPolylineLeft([...marhatalCore].reverse(), -2.5);
const marhatalLoop: Waypoint[] = [...marhatalOut, ...marhatalIn];

// Sadar Main Street + Clock Tower roundabout loop (Indian left-hand flow, clear of parked cars at x=±12!)
const sdX = SADAR_CENTER.x;
const sdZ = SADAR_CENTER.z;
const sadarLoop: Waypoint[] = [
  { x: sdX + 3.0, z: sdZ + 50 },
  { x: sdX + 3.0, z: sdZ + 24 },
  { x: sdX + 3.0, z: sdZ + 11.8 },
  // Roundabout clockwise around Clock Tower plinth (radius ~8.6m)
  { x: sdX - 5.2, z: sdZ + 7.2 },
  { x: sdX - 8.6, z: sdZ },
  { x: sdX - 5.2, z: sdZ - 7.2 },
  { x: sdX + 3.0, z: sdZ - 11.8 },
  { x: sdX + 3.0, z: sdZ - 46 },
  { x: sdX - 3.0, z: sdZ - 48 },
  { x: sdX - 3.0, z: sdZ - 11.8 },
  { x: sdX + 5.2, z: sdZ - 7.2 },
  { x: sdX + 8.6, z: sdZ },
  { x: sdX + 5.2, z: sdZ + 7.2 },
  { x: sdX - 3.0, z: sdZ + 11.8 },
  { x: sdX - 3.0, z: sdZ + 24 },
  { x: sdX - 3.0, z: sdZ + 50 },
];

// Adhartal NH-30 arterial loop (clear of parked cars at local x=±9.8!)
const adX = ADHARTAL_CENTER.x;
const adZ = ADHARTAL_CENTER.z;
const adhartalLoop: Waypoint[] = [
  { x: adX + 2.8, z: adZ + 54 },
  { x: adX + 2.8, z: adZ + 12 },
  { x: adX + 2.8, z: adZ - 12 },
  { x: adX + 2.8, z: adZ - 48 },
  { x: adX - 2.8, z: adZ - 48 },
  { x: adX - 2.8, z: adZ - 12 },
  { x: adX - 2.8, z: adZ + 12 },
  { x: adX - 2.8, z: adZ + 54 },
];

// Madan Mahal quiet scenic approach road loop (Wright Town Rd entry -> base of fort -> loop)
const mmX = MADAN_CENTER.x;
const mmZ = MADAN_CENTER.z;
const madanLoop: Waypoint[] = [
  { x: mmX + 50, z: mmZ + 44.6 },
  { x: mmX + 18, z: mmZ + 44.6 },
  { x: mmX - 6, z: mmZ + 44.6 },
  { x: mmX - 6, z: mmZ + 39.4 },
  { x: mmX + 18, z: mmZ + 39.4 },
  { x: mmX + 50, z: mmZ + 39.4 },
];

export const TRAFFIC_ROUTES: TrafficRoute[] = [
  {
    id: 'rt_gb_inner',
    district: 'gol_bazar',
    closed: true,
    speedLimit: 8.6,
    waypoints: makeCircleWaypoints(53.8, 36, true),
    stops: gbInnerStops,
  },
  {
    id: 'rt_gb_outer',
    district: 'gol_bazar',
    closed: true,
    speedLimit: 9.2,
    waypoints: makeCircleWaypoints(57.8, 36, false),
    stops: gbOuterStops,
  },
  {
    id: 'rt_marhatal',
    district: 'civic_centre',
    closed: true,
    speedLimit: 10.5,
    waypoints: marhatalLoop,
    stops: [
      { id: 'st_m_cc', x: ccX - 14, z: ccZ + 29.6, dirX: 1, dirZ: 0, signalId: 'sig_cc_main', axis: 'A' },
      { id: 'st_m_gb', x: civicSin * 70 + civicCos * 2.5, z: civicCos * 70 - civicSin * 2.5, dirX: -civicSin, dirZ: -civicCos, signalId: 'sig_gb_civic', axis: 'B' },
    ],
  },
  {
    id: 'rt_cc_boulevard',
    district: 'civic_centre',
    closed: true,
    speedLimit: 7.4,
    waypoints: ccEwForward,
    stops: [
      { id: 'st_cc_e', x: ccX - 12, z: ccZ + 29.6, dirX: 1, dirZ: 0, signalId: 'sig_cc_main', axis: 'A' },
      { id: 'st_cc_w', x: ccX + 4, z: ccZ + 24.4, dirX: -1, dirZ: 0, signalId: 'sig_cc_main', axis: 'A' },
    ],
  },
  {
    id: 'rt_sadar_main',
    district: 'sadar',
    closed: true,
    speedLimit: 8.0,
    waypoints: sadarLoop,
    stops: [
      { id: 'st_sd_n', x: sdX + 3.0, z: sdZ + 20.5, dirX: 0, dirZ: -1, signalId: 'sig_sd_south', axis: 'A' },
      { id: 'st_sd_s', x: sdX - 3.0, z: sdZ + 12.5, dirX: 0, dirZ: 1, signalId: 'sig_sd_south', axis: 'A' },
    ],
  },
  {
    id: 'rt_adhartal_nh30',
    district: 'adhartal',
    closed: true,
    speedLimit: 9.0,
    waypoints: adhartalLoop,
    stops: [
      { id: 'st_ad_n', x: adX + 2.8, z: adZ + 10.5, dirX: 0, dirZ: -1, signalId: 'sig_ad_main', axis: 'A' },
      { id: 'st_ad_s', x: adX - 2.8, z: adZ - 1.5, dirX: 0, dirZ: 1, signalId: 'sig_ad_main', axis: 'A' },
    ],
  },
  {
    id: 'rt_madan_quiet',
    district: 'madan_mahal',
    closed: true,
    speedLimit: 7.2,
    waypoints: madanLoop,
    stops: [],
  },
];

export const ROUTE_MAP = new Map<string, TrafficRoute>(TRAFFIC_ROUTES.map((r) => [r.id, r]));

// ============================================================
// 3. VEHICLE SPAWNS (neighborhood-weighted density & Indian mix)
// ============================================================
export const TRAFFIC_SPAWNS: TrafficSpawnSpec[] = [
  // --- GOL BAZAR (Busy commercial ring road: 10 diverse vehicles) ---
  { id: 'tr_gb_bus_1', kind: 'bus', routeId: 'rt_gb_inner', startIndex: 2, startT: 0.2, primaryColor: '#c2410c', accentColor: '#fef3c7', baseSpeed: 6.2, district: 'gol_bazar' },
  { id: 'tr_gb_auto_1', kind: 'auto', routeId: 'rt_gb_inner', startIndex: 7, startT: 0.4, primaryColor: '#15803d', accentColor: '#eab308', baseSpeed: 6.8, district: 'gol_bazar' },
  { id: 'tr_gb_car_1', kind: 'car', routeId: 'rt_gb_inner', startIndex: 13, startT: 0.1, primaryColor: '#e5e7eb', accentColor: '#334155', baseSpeed: 8.2, district: 'gol_bazar' },
  { id: 'tr_gb_moto_1', kind: 'motorcycle', routeId: 'rt_gb_inner', startIndex: 20, startT: 0.5, primaryColor: '#b91c1c', accentColor: '#1f2937', baseSpeed: 9.2, district: 'gol_bazar' },
  { id: 'tr_gb_scoot_1', kind: 'scooter', routeId: 'rt_gb_inner', startIndex: 28, startT: 0.3, primaryColor: '#38bdf8', accentColor: '#e2e8f0', baseSpeed: 7.6, district: 'gol_bazar' },

  { id: 'tr_gb_car_2', kind: 'car', routeId: 'rt_gb_outer', startIndex: 4, startT: 0.1, primaryColor: '#2563eb', accentColor: '#1e293b', baseSpeed: 8.6, district: 'gol_bazar' },
  { id: 'tr_gb_auto_2', kind: 'auto', routeId: 'rt_gb_outer', startIndex: 11, startT: 0.6, primaryColor: '#15803d', accentColor: '#eab308', baseSpeed: 7.0, district: 'gol_bazar' },
  { id: 'tr_gb_scoot_2', kind: 'scooter', routeId: 'rt_gb_outer', startIndex: 18, startT: 0.2, primaryColor: '#f43f5e', accentColor: '#f8fafc', baseSpeed: 7.8, district: 'gol_bazar' },
  { id: 'tr_gb_car_3', kind: 'car', routeId: 'rt_gb_outer', startIndex: 24, startT: 0.5, primaryColor: '#64748b', accentColor: '#0f172a', baseSpeed: 8.8, district: 'gol_bazar' },
  { id: 'tr_gb_moto_2', kind: 'motorcycle', routeId: 'rt_gb_outer', startIndex: 31, startT: 0.3, primaryColor: '#111827', accentColor: '#f59e0b', baseSpeed: 9.4, district: 'gol_bazar' },

  // --- CIVIC CENTRE & MARHATAL LINK (Active shopping district: 6 vehicles) ---
  { id: 'tr_mh_car_1', kind: 'car', routeId: 'rt_marhatal', startIndex: 1, startT: 0.2, primaryColor: '#f8fafc', accentColor: '#1e293b', baseSpeed: 9.6, district: 'civic_centre' },
  { id: 'tr_mh_bus_1', kind: 'bus', routeId: 'rt_marhatal', startIndex: 5, startT: 0.5, primaryColor: '#1d4ed8', accentColor: '#f8fafc', baseSpeed: 6.8, district: 'civic_centre' },
  { id: 'tr_cc_auto_1', kind: 'auto', routeId: 'rt_cc_boulevard', startIndex: 0, startT: 0.3, primaryColor: '#15803d', accentColor: '#eab308', baseSpeed: 6.4, district: 'civic_centre' },
  { id: 'tr_cc_scoot_1', kind: 'scooter', routeId: 'rt_cc_boulevard', startIndex: 2, startT: 0.5, primaryColor: '#f59e0b', accentColor: '#f8fafc', baseSpeed: 7.2, district: 'civic_centre' },
  { id: 'tr_cc_car_1', kind: 'car', routeId: 'rt_cc_boulevard', startIndex: 5, startT: 0.2, primaryColor: '#dc2626', accentColor: '#1f2937', baseSpeed: 7.6, district: 'civic_centre' },
  { id: 'tr_cc_moto_1', kind: 'motorcycle', routeId: 'rt_cc_boulevard', startIndex: 7, startT: 0.6, primaryColor: '#0f766e', accentColor: '#18181b', baseSpeed: 8.1, district: 'civic_centre' },

  // --- SADAR BAZAR & CLOCK TOWER (Active shopping street: 4 vehicles) ---
  { id: 'tr_sd_auto_1', kind: 'auto', routeId: 'rt_sadar_main', startIndex: 0, startT: 0.2, primaryColor: '#15803d', accentColor: '#eab308', baseSpeed: 6.6, district: 'sadar' },
  { id: 'tr_sd_car_1', kind: 'car', routeId: 'rt_sadar_main', startIndex: 4, startT: 0.3, primaryColor: '#334155', accentColor: '#f1f5f9', baseSpeed: 7.8, district: 'sadar' },
  { id: 'tr_sd_scoot_1', kind: 'scooter', routeId: 'rt_sadar_main', startIndex: 9, startT: 0.4, primaryColor: '#a855f7', accentColor: '#f8fafc', baseSpeed: 7.2, district: 'sadar' },
  { id: 'tr_sd_moto_1', kind: 'motorcycle', routeId: 'rt_sadar_main', startIndex: 13, startT: 0.1, primaryColor: '#991b1b', accentColor: '#09090b', baseSpeed: 8.4, district: 'sadar' },

  // --- ADHARTAL NH-30 & BAZAAR (Mixed arterial + local: 4 vehicles) ---
  { id: 'tr_ad_bus_1', kind: 'bus', routeId: 'rt_adhartal_nh30', startIndex: 0, startT: 0.2, primaryColor: '#b91c1c', accentColor: '#fde68a', baseSpeed: 6.8, district: 'adhartal' },
  { id: 'tr_ad_auto_1', kind: 'auto', routeId: 'rt_adhartal_nh30', startIndex: 2, startT: 0.4, primaryColor: '#15803d', accentColor: '#eab308', baseSpeed: 6.8, district: 'adhartal' },
  { id: 'tr_ad_car_1', kind: 'car', routeId: 'rt_adhartal_nh30', startIndex: 4, startT: 0.3, primaryColor: '#f8fafc', accentColor: '#475569', baseSpeed: 8.8, district: 'adhartal' },
  { id: 'tr_ad_moto_1', kind: 'motorcycle', routeId: 'rt_adhartal_nh30', startIndex: 6, startT: 0.5, primaryColor: '#2563eb', accentColor: '#18181b', baseSpeed: 9.0, district: 'adhartal' },

  // --- MADAN MAHAL (Quiet tourist hillside road: 2 vehicles) ---
  { id: 'tr_mm_auto_1', kind: 'auto', routeId: 'rt_madan_quiet', startIndex: 0, startT: 0.2, primaryColor: '#15803d', accentColor: '#eab308', baseSpeed: 6.0, district: 'madan_mahal' },
  { id: 'tr_mm_car_1', kind: 'car', routeId: 'rt_madan_quiet', startIndex: 3, startT: 0.4, primaryColor: '#eab308', accentColor: '#1c1917', baseSpeed: 7.0, district: 'madan_mahal' },
];
