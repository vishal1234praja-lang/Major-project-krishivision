import { bearingToLandmarkRad } from '../geoCoords';
import type {
  AABBCollider,
  BuildingSpec,
  ElectricPoleSpec,
  ParkedVehicleSpec,
  StreetlightSpec,
  TreeSpec,
} from '../types';

/**
 * Sadar Bazar & Cantonment Board District (real-world Jabalpur: 23.1515°N, 79.9482°E).
 * Positioned along the exact true WGS84 SE bearing from Gol Bazar, clear of Civic Centre
 * and Madan Mahal Hills.
 *
 * Authentic Sadar features:
 * - Wide tree-lined Sadar Main Street (Cantonment Bazaar Road)
 * - Heritage red-sandstone Clock Tower Chowk roundabout
 * - Tagore Garden (walled green park, arched entry gate, central bandstand gazebo)
 * - Classic colonnaded cantonment shops (Indian Coffee House, Sadar Chaupati, Jain Sweets)
 * - Colonial-era Mangalore-tile roof Cantonment Bungalow with pillared verandah
 *
 * Layout © OpenStreetMap contributors.
 */

export const SADAR_BEARING_RAD = bearingToLandmarkRad(23.1515, 79.9482); // SE (~0.751 rad)
export const SADAR_DIST = 370;

export const SADAR_CENTER = {
  x: Math.sin(SADAR_BEARING_RAD) * SADAR_DIST, // ~ +252m East
  z: Math.cos(SADAR_BEARING_RAD) * SADAR_DIST, // ~ +271m South
  halfExtent: 68,
  sidewalkHeight: 0.04,
  /** Quick-travel / visitor spawn on Sadar Main Street looking straight at Clock Tower Chowk & Tagore Garden */
  spawnLocal: { x: 0, y: 1.05, z: 36 },
  spawnYaw: 0,
};

export function sadarLocalToWorld(lx: number, lz: number): { x: number; z: number } {
  return { x: SADAR_CENTER.x + lx, z: SADAR_CENTER.z + lz };
}

/** Central heritage Clock Tower roundabout sitting at the intersection of Sadar Main Street & Cross Road. */
export const SADAR_CLOCK_TOWER_LOCAL = {
  x: 0,
  z: 0,
  plinthRadius: 5.8,
  height: 18.5,
};

/** Tagore Garden park grounds occupying the NE quadrant of Sadar Bazar. */
export const TAGORE_GARDEN_LOCAL = {
  x: 34,
  z: -32,
  width: 44,
  depth: 38,
};

/** Colonial Cantonment Heritage Bungalow on the NW quadrant overlooking Tagore Garden & Main Street. */
export const CANTONMENT_BUNGALOW_LOCAL = {
  x: -36,
  z: -32,
  width: 24,
  depth: 16,
  height: 9.2,
};

/** Famous Sadar Main Street & Market commercial buildings (converted to world coords for <Building />). */
const LOCAL_SADAR_SHOPS: Array<{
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
  // West row lining Sadar Main Street (facing East +X)
  { id: 'sd_b1', lx: -24, lz: 20, w: 14, d: 11, rotY: Math.PI / 2, style: 'shopHouse', floors: 2, name: 'INDIAN COFFEE HOUSE', sub: 'Filter Coffee · Masala Dosa · Est. 1957', wall: '#f2e8d5', trim: '#7c4e32', awn: '#991b1b', bg: '#7f1d1d', txt: '#fef3c7' },
  { id: 'sd_b2', lx: -24, lz: 38, w: 14, d: 11, rotY: Math.PI / 2, style: 'cornerMarket', floors: 2, name: 'SADAR CHAUPATI', sub: 'Chaat · Momos · Cold Coffee', wall: '#eadbc2', trim: '#78563a', awn: '#d97706', bg: '#78350f', txt: '#fef08a' },
  { id: 'sd_b3', lx: -24, lz: -14, w: 13.5, d: 10.5, rotY: Math.PI / 2, style: 'shopHouse', floors: 3, name: 'CANTONMENT BAKERY', sub: 'Fresh Bread · Cakes · Pastries', wall: '#e9e1d4', trim: '#6b5e4c', awn: '#0f766e', bg: '#115e59', txt: '#fef9c3' },
  // East row lining Sadar Main Street south of Tagore Garden (facing West -X)
  { id: 'sd_b4', lx: 24, lz: 20, w: 14, d: 11, rotY: -Math.PI / 2, style: 'shopHouse', floors: 2, name: 'JAIN SWEETS & NAMKEEN', sub: 'Samosa · Jalebi · Dry Fruits', wall: '#f3e5cf', trim: '#8b5e3c', awn: '#c2410c', bg: '#7c2d12', txt: '#fde68a' },
  { id: 'sd_b5', lx: 24, lz: 38, w: 14, d: 11, rotY: -Math.PI / 2, style: 'apartmentMidrise', floors: 3, name: 'ARMY CANTEEN & STORES', sub: 'Provisions · Uniforms · Shoes', wall: '#dde1d5', trim: '#4b5b43', awn: '#3f6212', bg: '#1a2e05', txt: '#f7fee7' },
  // South & West Cantonment Cross Road shops
  { id: 'sd_b6', lx: -46, lz: 20, w: 13, d: 10.5, rotY: 0, style: 'shopHouse', floors: 2, name: 'GUPTA BOOK DEPOT', sub: 'Books · Stationery · Magazines', wall: '#e5dfd3', trim: '#685f52', awn: '#1d4ed8', bg: '#1e3a8a', txt: '#fef08a' },
  { id: 'sd_b7', lx: 46, lz: 20, w: 13, d: 10.5, rotY: 0, style: 'shopHouse', floors: 2, name: 'KAPOOR OPTICIANS', sub: 'Eyewear · Watch Repair · Gifts', wall: '#e2e8f0', trim: '#475569', awn: '#0284c7', bg: '#0c4a6e', txt: '#f8fafc' },
  { id: 'sd_b8', lx: -46, lz: 42, w: 14, d: 10.5, rotY: Math.PI, style: 'shopHouse', floors: 3, name: 'SHREE RAM TEXTILES', sub: 'Sarees · Suiting · Tailoring', wall: '#f0dfcc', trim: '#7f4f32', awn: '#be123c', bg: '#881337', txt: '#fef3c7' },
  { id: 'sd_b9', lx: 46, lz: 42, w: 14, d: 10.5, rotY: Math.PI, style: 'cornerMarket', floors: 2, name: 'MILITARY TAILORS', sub: 'Bespoke Suits · Uniforms · Caps', wall: '#e4ddd0', trim: '#635c50', awn: '#4338ca', bg: '#312e81', txt: '#e0e7ff' },
];

export const SADAR_BUILDINGS: BuildingSpec[] = LOCAL_SADAR_SHOPS.map((b, i) => {
  const wp = sadarLocalToWorld(b.lx, b.lz);
  return {
    id: b.id,
    style: b.style,
    x: wp.x,
    z: wp.z,
    width: b.w,
    depth: b.d,
    rotationY: b.rotY,
    floors: b.floors,
    floorHeight: 3.15,
    groundHeight: 3.9,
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
    hasWaterTank: i % 3 === 1,
    waterTankColor: i % 2 === 0 ? '#1d4ed8' : '#1f2937',
    hasDish: i % 2 === 1,
    signVariant: (['classic', 'framed', 'bold'] as const)[i % 3],
  };
});

/** Parked cars & auto-rickshaws along Sadar Main Street shoulders. */
const RAW_SADAR_PARKED: Array<{
  id: string;
  kind: ParkedVehicleSpec['kind'];
  lx: number;
  lz: number;
  rotY: number;
  color: string;
}> = [
  { id: 'sd_pv1', kind: 'sedan', lx: -12, lz: 18, rotY: 0, color: '#e5e7eb' },
  { id: 'sd_pv2', kind: 'hatchback', lx: -12, lz: 32, rotY: 0, color: '#1d4ed8' },
  { id: 'sd_pv3', kind: 'auto', lx: 12, lz: 18, rotY: Math.PI, color: '#eab308' },
  { id: 'sd_pv4', kind: 'hatchback', lx: 12, lz: 30, rotY: Math.PI, color: '#b91c1c' },
  { id: 'sd_pv5', kind: 'sedan', lx: 12, lz: 42, rotY: Math.PI, color: '#475569' },
  { id: 'sd_pv6', kind: 'auto', lx: -34, lz: 6.5, rotY: Math.PI / 2, color: '#eab308' },
];

export const SADAR_PARKED_VEHICLES: ParkedVehicleSpec[] = RAW_SADAR_PARKED.map((v) => {
  const wp = sadarLocalToWorld(v.lx, v.lz);
  return {
    id: v.id,
    kind: v.kind,
    x: wp.x,
    z: wp.z,
    rotationY: v.rotY,
    color: v.color,
  };
});

/** Trees framing Cantonment Main Street, Tagore Garden lawns & Heritage Bungalow grounds. */
export const SADAR_TREES: TreeSpec[] = (() => {
  const tints = ['#3e7a34', '#4a8b3d', '#316a2c', '#549241', '#c2512d']; // Includes flowering gulmohar accent!
  const spots: Array<[number, number, number, boolean]> = [
    // Sadar Main Street avenue shade trees
    [-14.5, 12, 1.05, true], [-14.5, 26, 1.0, true], [-14.5, 42, 1.05, true],
    [14.5, 12, 1.05, true], [14.5, 26, 1.0, true], [14.5, 42, 1.05, true],
    [-14.5, -18, 1.1, true], [-14.5, -34, 1.05, true],
    // Tagore Garden interior lush canopy
    [22, -44, 1.25, false], [46, -44, 1.3, false],
    [22, -20, 1.15, false], [46, -20, 1.2, false],
    [34, -46, 1.2, false], [49, -32, 1.15, false],
    // Colonial Bungalow compound garden
    [-50, -42, 1.25, false], [-24, -44, 1.15, false],
    [-52, -22, 1.15, false], [-54, -2, 1.2, false],
    // Outer avenue backdrops
    [-56, 30, 1.25, false], [56, 30, 1.25, false],
    [-18, 56, 1.15, false], [18, 56, 1.15, false],
  ];
  return spots.map(([lx, lz, sc, planter], i) => {
    const wp = sadarLocalToWorld(lx, lz);
    return {
      id: `sd_t_${i}`,
      x: wp.x,
      z: wp.z,
      scale: sc,
      rotationY: i * 1.15,
      tint: i === 5 || i === 11 ? tints[4] : tints[i % 4], // Gulmohar blooms!
      hasPlanter: planter,
      hasCollider: true,
    };
  });
})();

/** Heritage streetlamps lining Sadar Main Street and Cross Road. */
export const SADAR_STREETLIGHTS: StreetlightSpec[] = (() => {
  const list: StreetlightSpec[] = [];
  [-36, -16, 16, 34, 48].forEach((lz, i) => {
    const w = sadarLocalToWorld(-10.2, lz);
    const e = sadarLocalToWorld(10.2, lz);
    list.push({ id: `sd_sl_w_${i}`, x: w.x, z: w.z, rotationY: 0 });
    list.push({ id: `sd_sl_e_${i}`, x: e.x, z: e.z, rotationY: Math.PI });
  });
  [-42, -24, 24, 42].forEach((lx, i) => {
    const n = sadarLocalToWorld(lx, -8.5);
    list.push({ id: `sd_sl_n_${i}`, x: n.x, z: n.z, rotationY: -Math.PI / 2 });
  });
  return list;
})();

/** Utility poles behind the South Cantonment shops. */
export const SADAR_POLES: ElectricPoleSpec[] = [
  [-48, 52], [-22, 52], [22, 52], [48, 52],
].map(([lx, lz], i) => {
  const wp = sadarLocalToWorld(lx, lz);
  return {
    id: `sd_ep_${i}`,
    x: wp.x,
    z: wp.z,
    rotationY: Math.PI / 2,
    group: 'sadar_south',
  };
});

/** Camera anti-clip / dismount AABBs for Sadar Clock Tower, Bungalow & shops. */
export const SADAR_CAMERA_AABBS: AABBCollider[] = [
  // Clock Tower central column
  {
    id: 'sadar_clock_tower',
    minX: SADAR_CENTER.x + SADAR_CLOCK_TOWER_LOCAL.x - 3.6,
    maxX: SADAR_CENTER.x + SADAR_CLOCK_TOWER_LOCAL.x + 3.6,
    minY: 0,
    maxY: SADAR_CLOCK_TOWER_LOCAL.height,
    minZ: SADAR_CENTER.z + SADAR_CLOCK_TOWER_LOCAL.z - 3.6,
    maxZ: SADAR_CENTER.z + SADAR_CLOCK_TOWER_LOCAL.z + 3.6,
  },
  // Cantonment Bungalow
  {
    id: 'cantonment_bungalow',
    minX: SADAR_CENTER.x + CANTONMENT_BUNGALOW_LOCAL.x - CANTONMENT_BUNGALOW_LOCAL.width / 2,
    maxX: SADAR_CENTER.x + CANTONMENT_BUNGALOW_LOCAL.x + CANTONMENT_BUNGALOW_LOCAL.width / 2,
    minY: 0,
    maxY: CANTONMENT_BUNGALOW_LOCAL.height,
    minZ: SADAR_CENTER.z + CANTONMENT_BUNGALOW_LOCAL.z - CANTONMENT_BUNGALOW_LOCAL.depth / 2,
    maxZ: SADAR_CENTER.z + CANTONMENT_BUNGALOW_LOCAL.z + CANTONMENT_BUNGALOW_LOCAL.depth / 2,
  },
  // Market shops
  ...SADAR_BUILDINGS.map((b) => {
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
  }),
];

/** Zone name lookup inside Sadar Bazar / Cantonment. */
export function getSadarZoneName(x: number, z: number): string | null {
  const lx = x - SADAR_CENTER.x;
  const lz = z - SADAR_CENTER.z;
  if (Math.hypot(lx, lz) > 78) return null;

  if (Math.hypot(lx, lz) < 10.5) return 'Sadar Clock Tower Chowk';
  if (lx > 11 && lx < 57 && lz < -12 && lz > -52) return 'Tagore Garden · Sadar';
  if (lx < -20 && lx > -52 && lz < -18 && lz > -46) return 'Cantonment Bungalow';
  if (lx < -14 && lz > 12 && lz < 46) return 'Indian Coffee House · Sadar';
  if (Math.abs(lx) < 12) return 'Sadar Main Street';
  return 'Sadar Bazar · Cantonment';
}
