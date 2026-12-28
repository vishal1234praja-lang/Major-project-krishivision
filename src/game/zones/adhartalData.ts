import { bearingToLandmarkRad } from '../geoCoords';
import type {
  AABBCollider,
  BuildingSpec,
  ElectricPoleSpec,
  MarketStallSpec,
  ParkedVehicleSpec,
  StreetlightSpec,
  TreeSpec,
} from '../types';

/**
 * Adhartal Residential, Commercial & Talab District (real-world Jabalpur: 23.2191°N, 79.9376°E).
 * Anchored along the exact true NNE WGS84 bearing from Gol Bazar, linked via
 * Damoh Naka–Adhartal Road (NH-30 corridor).
 *
 * Authentic Adhartal elements:
 * - Adhartal Main Road (NH-30 commercial arterial) + intersecting residential gali streets
 * - Adhartal Talab (Lake) with stepped stone ghat, lakeside promenade & small corner shrine
 * - Mixed Indian residential houses (rooftop tanks, balconies, compound walls) & bazaar shops
 * - Street vendors, parked autos/cars, concrete electric poles & overhead cables
 *
 * Layout © OpenStreetMap contributors.
 */

export const ADHARTAL_BEARING_RAD = bearingToLandmarkRad(23.2191, 79.9376); // ~NNE (2.97 rad)
export const ADHARTAL_DIST = 340;

export const ADHARTAL_CENTER = {
  x: Math.sin(ADHARTAL_BEARING_RAD) * ADHARTAL_DIST, // ~ +56.6m East
  z: Math.cos(ADHARTAL_BEARING_RAD) * ADHARTAL_DIST, // ~ -335.2m North
  halfExtent: 68,
  sidewalkHeight: 0.04,
  /** Quick-travel / visitor spawn on Adhartal Main Road facing the Bazaar & Talab lakeside */
  spawnLocal: { x: 0, y: 1.05, z: 32 },
  spawnYaw: 0,
};

export function adhartalLocalToWorld(lx: number, lz: number): { x: number; z: number } {
  return { x: ADHARTAL_CENTER.x + lx, z: ADHARTAL_CENTER.z + lz };
}

/** Adhartal Talab (iconic lakeside reservoir on the East side of NH-30 / Main Road). */
export const ADHARTAL_TALAB_LOCAL = {
  x: 36,
  z: -14,
  width: 38,
  depth: 44,
};

/** Mixed commercial bazaar shops along Adhartal Main Road + Indian residential houses along West galis. */
const RAW_ADHARTAL_BUILDINGS: Array<{
  id: string;
  lx: number;
  lz: number;
  w: number;
  d: number;
  rotY: number;
  style: BuildingSpec['style'];
  floors: number;
  name: string;
  sub: string;
  wall: string;
  trim: string;
  awn: string;
  bg: string;
  txt: string;
}> = [
  // East side bazaar shops flanking Main Road (south of Talab, facing West -X)
  { id: 'ad_b1', lx: 22, lz: 28, w: 13.5, d: 10.5, rotY: -Math.PI / 2, style: 'shopHouse', floors: 2, name: 'ADHARTAL KRISHI MANDI', sub: 'Grains · Seeds · Fertilizers', wall: '#efe2ce', trim: '#8a6646', awn: '#16a34a', bg: '#14532d', txt: '#fef08a' },
  { id: 'ad_b2', lx: 22, lz: 44, w: 13.5, d: 10.5, rotY: -Math.PI / 2, style: 'cornerMarket', floors: 2, name: 'NH-30 HARDWARE & TILES', sub: 'Cement · Paint · Plumbing', wall: '#dde2e5', trim: '#54636e', awn: '#0284c7', bg: '#0c4a6e', txt: '#f8fafc' },
  // West side local commercial shops lining Main Road (facing East +X)
  { id: 'ad_b3', lx: -20, lz: 30, w: 13.5, d: 10.5, rotY: Math.PI / 2, style: 'shopHouse', floors: 3, name: 'SINDHI SWEETS & DAIRY', sub: 'Poha · Jalebi · Paneer · Milk', wall: '#f2e4cb', trim: '#8f5e39', awn: '#ea580c', bg: '#7c2d12', txt: '#fde68a' },
  { id: 'ad_b4', lx: -20, lz: 12, w: 13, d: 10.5, rotY: Math.PI / 2, style: 'shopHouse', floors: 2, name: 'PATEL KIRANA STORE', sub: 'Groceries · Spices · Daily Needs', wall: '#e2e9df', trim: '#566957', awn: '#15803d', bg: '#166534', txt: '#fefce8' },
  { id: 'ad_b5', lx: -20, lz: -18, w: 13.5, d: 10.5, rotY: Math.PI / 2, style: 'shopHouse', floors: 2, name: 'MAHARASHTRA MEDICAL', sub: 'Chemist · First Aid · Generic', wall: '#e6ebf0', trim: '#4b5c6b', awn: '#0f766e', bg: '#115e59', txt: '#fef9c3' },
  { id: 'ad_b6', lx: -20, lz: -36, w: 14, d: 10.5, rotY: Math.PI / 2, style: 'cornerMarket', floors: 3, name: 'ADHARTAL AUTOMOBILES', sub: 'Bike Repair · Tyres · Oil', wall: '#e8dcd0', trim: '#6f5c4e', awn: '#b91c1c', bg: '#7f1d1d', txt: '#fef08a' },
  // Indian Residential Homes tucked along West residential lanes (gali streets)
  { id: 'ad_r1', lx: -44, lz: 28, w: 11.5, d: 10, rotY: Math.PI / 2, style: 'residentialVilla', floors: 2, name: 'SHARMA NIWAS', sub: 'Adhartal Colony · Block A', wall: '#e9d2b0', trim: '#8b6546', awn: '#a16207', bg: '#713f12', txt: '#fef9c3' },
  { id: 'ad_r2', lx: -44, lz: 12, w: 11.5, d: 10, rotY: Math.PI / 2, style: 'residentialVilla', floors: 1, name: 'VERMA BHAWAN', sub: 'Adhartal Colony · Block A', wall: '#cfdfd4', trim: '#4c6d5c', awn: '#0f766e', bg: '#134e4a', txt: '#f0fdfa' },
  { id: 'ad_r3', lx: -44, lz: -18, w: 12, d: 10, rotY: Math.PI / 2, style: 'apartmentMidrise', floors: 3, name: 'SATPUDA ENCLAVE', sub: 'Family Flats · Adhartal', wall: '#e6c8b6', trim: '#7f5242', awn: '#9a3412', bg: '#7c2d12', txt: '#ffedd5' },
  { id: 'ad_r4', lx: -44, lz: -36, w: 11.5, d: 10, rotY: Math.PI / 2, style: 'residentialVilla', floors: 2, name: 'TIWARI HOUSE', sub: 'Talab Road · Adhartal', wall: '#d5dfea', trim: '#4b627a', awn: '#1d4ed8', bg: '#1e3a8a', txt: '#e0f2fe' },
  // North Adhartal residential flats facing South toward Talab
  { id: 'ad_r5', lx: 30, lz: -50, w: 14, d: 10, rotY: 0, style: 'apartmentMidrise', floors: 3, name: 'TALAB VIEW HOMES', sub: 'Lakeside Residency', wall: '#ede3d1', trim: '#7c6b54', awn: '#c2410c', bg: '#7c2d12', txt: '#fde68a' },
];

export const ADHARTAL_BUILDINGS: BuildingSpec[] = RAW_ADHARTAL_BUILDINGS.map((b, i) => {
  const wp = adhartalLocalToWorld(b.lx, b.lz);
  return {
    id: b.id,
    style: b.style,
    x: wp.x,
    z: wp.z,
    width: b.w,
    depth: b.d,
    rotationY: b.rotY,
    floors: b.floors,
    floorHeight: b.style === 'residentialVilla' ? 3.05 : 3.2,
    groundHeight: b.style === 'residentialVilla' ? 3.3 : 3.9,
    wallColor: b.wall,
    accentColor: b.awn,
    trimColor: b.trim,
    shutterColor: '#43515c',
    awningColor: b.awn,
    signBg: b.bg,
    signText: b.txt,
    shopName: b.name,
    shopSubtitle: b.sub,
    hasBalcony: i % 2 === 0,
    hasWaterTank: true,
    waterTankColor: i % 3 === 0 ? '#1f2937' : '#1d4ed8',
    hasDish: i % 2 === 1,
    signVariant: (['classic', 'bold', 'framed'] as const)[i % 3],
  };
});

/** Street vendor stalls along the bazaar & Talab promenade. */
export const ADHARTAL_VENDORS: MarketStallSpec[] = [
  { lx: 11.8, lz: 18, rotY: -Math.PI / 2, tarp: '#ea580c', crate: '#65a30d' },
  { lx: 11.8, lz: 24, rotY: -Math.PI / 2, tarp: '#2563eb', crate: '#f59e0b' },
  { lx: -11.8, lz: 20, rotY: Math.PI / 2, tarp: '#16a34a', crate: '#dc2626' },
  { lx: 15.2, lz: -6, rotY: -Math.PI / 2, tarp: '#ca8a04', crate: '#ea580c' },
].map((v, i) => {
  const wp = adhartalLocalToWorld(v.lx, v.lz);
  return {
    id: `ad_v_${i}`,
    x: wp.x,
    z: wp.z,
    rotationY: v.rotY,
    tarpColor: v.tarp,
    crateColor: v.crate,
    width: 3.1,
  };
});

/** Parked cars & autos lining Adhartal Main Road & lakeside shoulder. */
const RAW_ADHARTAL_PARKED: Array<{
  id: string;
  kind: ParkedVehicleSpec['kind'];
  lx: number;
  lz: number;
  rotY: number;
  color: string;
}> = [
  { id: 'ad_pv1', kind: 'auto', lx: 9.8, lz: 34, rotY: Math.PI, color: '#eab308' },
  { id: 'ad_pv2', kind: 'hatchback', lx: -9.8, lz: 38, rotY: 0, color: '#dc2626' },
  { id: 'ad_pv3', kind: 'sedan', lx: 9.8, lz: -2, rotY: Math.PI, color: '#e5e7eb' },
  { id: 'ad_pv4', kind: 'auto', lx: -9.8, lz: -24, rotY: 0, color: '#eab308' },
  { id: 'ad_pv5', kind: 'hatchback', lx: -32, lz: 2, rotY: Math.PI / 2, color: '#2563eb' },
];

export const ADHARTAL_PARKED_VEHICLES: ParkedVehicleSpec[] = RAW_ADHARTAL_PARKED.map((v) => {
  const wp = adhartalLocalToWorld(v.lx, v.lz);
  return {
    id: v.id,
    kind: v.kind,
    x: wp.x,
    z: wp.z,
    rotationY: v.rotY,
    color: v.color,
  };
});

/** Trees framing Adhartal Talab lakeside promenade, NH-30 road, and colony galis. */
export const ADHARTAL_TREES: TreeSpec[] = (() => {
  const tints = ['#3f7a38', '#4f8f3f', '#356b30', '#5a9443'];
  const coords: Array<[number, number, number, boolean]> = [
    // Lakeside promenade shade trees (around Talab)
    [15, -36, 1.15, true], [15, -20, 1.1, true], [15, 6, 1.15, true],
    [57, -34, 1.25, false], [57, -14, 1.2, false], [57, 6, 1.2, false],
    [32, 12, 1.05, true], [48, 12, 1.15, false],
    // Main Road & colony lanes
    [-11, 44, 1.0, true], [-11, -6, 1.05, true], [-11, -48, 1.1, true],
    [11, 48, 1.0, true], [11, -48, 1.1, true],
    [-32, 42, 1.15, false], [-32, -48, 1.15, false],
    [-56, 20, 1.25, false], [-56, -24, 1.2, false],
  ];
  return coords.map(([lx, lz, sc, planter], i) => {
    const wp = adhartalLocalToWorld(lx, lz);
    return {
      id: `ad_t_${i}`,
      x: wp.x,
      z: wp.z,
      scale: sc,
      rotationY: i * 1.2,
      tint: tints[i % tints.length],
      hasPlanter: planter,
      hasCollider: true,
    };
  });
})();

/** Streetlights along Adhartal Main Road (NH-30). */
export const ADHARTAL_STREETLIGHTS: StreetlightSpec[] = (() => {
  const list: StreetlightSpec[] = [];
  [-42, -22, 0, 22, 42].forEach((lz, i) => {
    const w = adhartalLocalToWorld(-9.4, lz);
    const e = adhartalLocalToWorld(9.4, lz);
    list.push({ id: `ad_sl_w_${i}`, x: w.x, z: w.z, rotationY: 0 });
    list.push({ id: `ad_sl_e_${i}`, x: e.x, z: e.z, rotationY: Math.PI });
  });
  return list;
})();

/** Overhead utility poles lining the West commercial-residential road edge. */
export const ADHARTAL_POLES: ElectricPoleSpec[] = [
  [-12.6, -40], [-12.6, -14], [-12.6, 12], [-12.6, 38],
].map(([lx, lz], i) => {
  const wp = adhartalLocalToWorld(lx, lz);
  return {
    id: `ad_ep_${i}`,
    x: wp.x,
    z: wp.z,
    rotationY: 0,
    group: 'adhartal_west',
  };
});

/** Camera anti-clip / dismount AABBs for Adhartal buildings. */
export const ADHARTAL_CAMERA_AABBS: AABBCollider[] = ADHARTAL_BUILDINGS.map((b) => {
  const height = b.groundHeight + b.floors * b.floorHeight + 0.8;
  const diag = Math.hypot(b.width, b.depth) * 0.45;
  return {
    id: b.id,
    minX: b.x - diag,
    maxX: b.x + diag,
    minY: 0,
    maxY: height,
    minZ: b.z - diag,
    maxZ: b.z + diag,
  };
});

/** Zone name lookup inside Adhartal. */
export function getAdhartalZoneName(x: number, z: number): string | null {
  const lx = x - ADHARTAL_CENTER.x;
  const lz = z - ADHARTAL_CENTER.z;
  if (Math.hypot(lx, lz) > 78) return null;

  if (lx > 14 && lx < 58 && lz > -38 && lz < 12) return 'Adhartal Talab · Ghat';
  if (lx < -28) return 'Adhartal Colony · Residential';
  if (Math.abs(lx) < 12) return 'Adhartal Main Road · NH-30';
  return 'Adhartal Bazaar';
}
