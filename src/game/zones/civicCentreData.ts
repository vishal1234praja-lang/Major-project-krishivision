import { ADHARTAL_CENTER, getAdhartalZoneName } from './adhartalData';
import { MADAN_CENTER, getMadanMahalZoneName } from './madanMahalData';
import {
  CIVIC_BEARING_RAD,
  CIVIC_CENTER_DIST,
  CIVIC_ORIGIN,
  getHighwayZoneName,
  isOnAnyHighway,
} from './roadNetworkData';
import { SADAR_CENTER, getSadarZoneName } from './sadarData';
import type {
  AABBCollider,
  BuildingSpec,
  ElectricPoleSpec,
  ParkedVehicleSpec,
  StreetlightSpec,
  TreeSpec,
} from '../types';

/**
 * Civic Centre & Samdariya Mall layout (real-world Jabalpur: 23.1687°N, 79.9333°E).
 * Positioned along the EXACT true WGS84 ESE bearing from Gol Bazar (`rd_civic`),
 * scaled to ~215m center-to-center so players can ride seamlessly straight down
 * Civic Centre Road / Marhatal Link from Gol Bazar into Civic Centre in seconds!
 *
 * Layout © OpenStreetMap contributors.
 */

export { CIVIC_BEARING_RAD, CIVIC_CENTER_DIST };

export const CIVIC_CENTER = {
  x: CIVIC_ORIGIN.x, // ~194.2m East
  z: CIVIC_ORIGIN.z, // ~92.0m South
  rotationY: 0, // Local grid aligned cleanly N-S / E-W for authentic Civic Centre block layout
  halfExtent: 74,
  sidewalkHeight: 0.04,
  /** Quick-travel / spawn point right on Civic Centre Plaza facing Samdariya Mall */
  spawnPosition: { x: 0, y: 1.05, z: 22 }, // Local offset from CIVIC_CENTER
  spawnYaw: 0,
};

/** Exact geometry of Marhatal Link Boulevard joining Gol Bazar rd_civic exit flush to Civic Centre west road. */
export const MARHATAL_LINK = (() => {
  const startX = Math.sin(CIVIC_BEARING_RAD) * 82;
  const startZ = Math.cos(CIVIC_BEARING_RAD) * 82;
  const endX = CIVIC_CENTER.x - 68;
  const endZ = CIVIC_CENTER.z + 27;
  const dx = endX - startX;
  const dz = endZ - startZ;
  const length = Math.hypot(dx, dz) + 6;
  const angleRad = Math.atan2(dx, dz);
  return {
    startX,
    startZ,
    endX,
    endZ,
    midX: (startX + endX) / 2,
    midZ: (startZ + endZ) / 2,
    length,
    angleRad,
    dirX: dx / Math.hypot(dx, dz),
    dirZ: dz / Math.hypot(dx, dz),
  };
})();

/** Helper: convert Civic Centre local (lx, lz) into world (x, z). */
export function civicLocalToWorld(lx: number, lz: number): { x: number; z: number } {
  return { x: CIVIC_CENTER.x + lx, z: CIVIC_CENTER.z + lz };
}

/** Samdariya Mall hero landmark placement (local to Civic Centre). */
export const SAMDARIYA_MALL_LOCAL = {
  x: 16,
  z: -24,
  width: 34,
  depth: 22,
  height: 30.5,
  rotationY: 0, // Faces South (+Z) directly over Civic Centre Plaza & Smart Parking!
};

/** JDA Civic Office building opposite Samdariya Mall across the plaza. */
export const JDA_OFFICE_LOCAL = {
  x: -36,
  z: -24,
  width: 24,
  depth: 16,
  height: 15.5,
};

/** Chaupati street food stalls lining the West/South side of Civic Centre Plaza. */
export interface ChaupatiStallSpec {
  id: string;
  lx: number;
  lz: number;
  rotationY: number;
  name: string;
  items: string;
  bg: string;
  accent: string;
  awning: string;
}

export const CHAUPATI_STALLS: ChaupatiStallSpec[] = [
  { id: 'cc_ch_1', lx: -46, lz: 12, rotationY: Math.PI / 2, name: 'AGGARWAL CHAAT', items: 'Pani Puri · Aloo Tikki · Dahi Papdi', bg: '#991b1b', accent: '#fde047', awning: '#dc2626' },
  { id: 'cc_ch_2', lx: -46, lz: 20, rotationY: Math.PI / 2, name: 'VIJAY COFFEE HOUSE', items: 'Cold Coffee · Sandwiches · Shake', bg: '#451a03', accent: '#fcd34d', awning: '#d97706' },
  { id: 'cc_ch_3', lx: -46, lz: 28, rotationY: Math.PI / 2, name: 'CIVIC PAV BHAJI', items: 'Butter Pav Bhaji · Masala Dosa', bg: '#14532d', accent: '#fef08a', awning: '#16a34a' },
  { id: 'cc_ch_4', lx: -46, lz: 36, rotationY: Math.PI / 2, name: 'MOMO & NOODLES', items: 'Veg Momos · Hakka · Manchurian', bg: '#1e3a8a', accent: '#facc15', awning: '#2563eb' },
  { id: 'cc_ch_5', lx: -34, lz: 42, rotationY: Math.PI, name: 'NARMADA JUICE & SHAKE', items: 'Mango · Sugarcane · Lassi', bg: '#7c2d12', accent: '#fde68a', awning: '#ea580c' },
  { id: 'cc_ch_6', lx: -24, lz: 42, rotationY: Math.PI, name: 'PIZZA & SNACKS', items: 'Farmhouse · Fries · Burgers', bg: '#581c87', accent: '#f5d0fe', awning: '#7c3aed' },
];

/** Surrounding commercial buildings around Civic Centre (in WORLD coordinates so <Building /> works directly). */
const LOCAL_SHOPS: Array<{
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
  { id: 'cc_b1', lx: 46, lz: 18, w: 14, d: 11, rotY: -Math.PI / 2, style: 'apartmentMidrise', floors: 4, name: 'MARHATAL ARCADE', sub: 'Offices · Coaching · Banks', wall: '#e2dbd0', trim: '#6b675b', awn: '#2563eb', bg: '#1e3a8a', txt: '#fef08a' },
  { id: 'cc_b2', lx: 46, lz: 34, w: 13.5, d: 11, rotY: -Math.PI / 2, style: 'shopHouse', floors: 3, name: 'JABALPUR MOBILES', sub: 'Smartphones · Service · Sims', wall: '#d8e2dc', trim: '#4f645d', awn: '#0f766e', bg: '#115e59', txt: '#fef9c3' },
  { id: 'cc_b3', lx: 22, lz: 48, w: 14, d: 10.5, rotY: Math.PI, style: 'cornerMarket', floors: 2, name: 'RUSSEL CHOWK MART', sub: 'Supermarket · Home Needs', wall: '#efe2ce', trim: '#8a6646', awn: '#b94e2c', bg: '#7c2d12', txt: '#fde68a' },
  { id: 'cc_b4', lx: 4, lz: 48, w: 13.5, d: 10.5, rotY: Math.PI, style: 'shopHouse', floors: 3, name: 'SANSKAR DIAGNOSTICS', sub: 'Pathology · X-Ray · Pharmacy', wall: '#e5e7eb', trim: '#52606d', awn: '#0284c7', bg: '#0c4a6e', txt: '#f8fafc' },
  { id: 'cc_b5', lx: 46, lz: -22, w: 13, d: 12, rotY: -Math.PI / 2, style: 'apartmentMidrise', floors: 5, name: 'HOTEL GRAND WING', sub: 'Rooms · Banquet · Dining', wall: '#e8e0d2', trim: '#786c58', awn: '#78350f', bg: '#451a03', txt: '#fde047' },
  { id: 'cc_b6', lx: -16, lz: -48, w: 14, d: 10, rotY: 0, style: 'shopHouse', floors: 3, name: 'CENTRAL COMMERCIAL', sub: 'Insurance · Legal · Travels', wall: '#ded7cb', trim: '#6f6659', awn: '#4d7c0f', bg: '#365314', txt: '#fef9c3' },
  { id: 'cc_b7', lx: 18, lz: -48, w: 15, d: 10, rotY: 0, style: 'apartmentMidrise', floors: 4, name: 'CIVIC PLAZA TOWER', sub: 'Showrooms · Corporate Suites', wall: '#d5dde2', trim: '#4b5c68', awn: '#1d4ed8', bg: '#1e293b', txt: '#fde68a' },
  { id: 'cc_b8', lx: -56, lz: -22, w: 12, d: 11, rotY: Math.PI / 2, style: 'shopHouse', floors: 2, name: 'AWADHPURI BOOKS', sub: 'Textbooks · Printing · Xerox', wall: '#e6dccb', trim: '#7a624a', awn: '#c2410c', bg: '#7c2d12', txt: '#fef3c7' },
];

export const CIVIC_BUILDINGS: BuildingSpec[] = LOCAL_SHOPS.map((b, i) => {
  const wp = civicLocalToWorld(b.lx, b.lz);
  return {
    id: b.id,
    style: b.style,
    x: wp.x,
    z: wp.z,
    width: b.w,
    depth: b.d,
    rotationY: b.rotY,
    floors: b.floors,
    floorHeight: b.style === 'apartmentMidrise' ? 3.1 : 3.25,
    groundHeight: b.style === 'apartmentMidrise' ? 3.6 : 4.0,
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
    hasWaterTank: i % 2 === 1,
    waterTankColor: i % 3 === 0 ? '#1d4ed8' : '#1f2937',
    hasDish: i % 3 === 0,
    signVariant: (['classic', 'bold', 'framed'] as const)[i % 3],
  };
});

/** Static parked cars & auto-rickshaws in Civic Centre Smart Parking & Mall forecourt. */
const RAW_CIVIC_PARKED: Array<{
  id: string;
  kind: ParkedVehicleSpec['kind'];
  lx: number;
  lz: number;
  rotY: number;
  color: string;
}> = [
  // Organized Smart Parking north row (in front of Samdariya Mall)
  { id: 'cc_pv1', kind: 'sedan', lx: 6, lz: 0.5, rotY: 0, color: '#e5e7eb' },
  { id: 'cc_pv2', kind: 'hatchback', lx: 11.5, lz: 0.5, rotY: 0, color: '#dc2626' },
  { id: 'cc_pv3', kind: 'sedan', lx: 22.5, lz: 0.5, rotY: 0, color: '#3b82f6' },
  { id: 'cc_pv4', kind: 'hatchback', lx: 28, lz: 0.5, rotY: 0, color: '#64748b' },
  // Smart Parking south row
  { id: 'cc_pv5', kind: 'auto', lx: 8, lz: 11.5, rotY: Math.PI, color: '#eab308' },
  { id: 'cc_pv6', kind: 'auto', lx: 14, lz: 11.5, rotY: Math.PI, color: '#eab308' },
  { id: 'cc_pv7', kind: 'hatchback', lx: 24, lz: 11.5, rotY: Math.PI, color: '#16a34a' },
  // Side street parking near Chaupati
  { id: 'cc_pv8', kind: 'auto', lx: -38, lz: 18, rotY: 0, color: '#eab308' },
];

export const CIVIC_PARKED_VEHICLES: ParkedVehicleSpec[] = RAW_CIVIC_PARKED.map((v) => {
  const wp = civicLocalToWorld(v.lx, v.lz);
  return {
    id: v.id,
    kind: v.kind,
    x: wp.x,
    z: wp.z,
    rotationY: v.rotY,
    color: v.color,
  };
});

/** Trees framing Civic Centre Park, Plaza, Mall forecourt, and Marhatal Link Road. */
export const CIVIC_TREES: TreeSpec[] = (() => {
  const trees: TreeSpec[] = [];
  const tints = ['#3f7a38', '#4d8d3f', '#366d32', '#528f42', '#44823a'];

  // Trees around Civic Centre Park & Pond (local x: -18..-8, z: -2..24)
  const parkSpots = [
    [-26, -6], [-10, -6], [-26, 28], [-10, 28], [-32, 6], [-32, 20],
    [-4, -10], [34, -10], [36, 14], [36, 28], [-12, 42], [12, 34],
    [-54, 4], [-54, 34], [54, -8], [54, 16],
  ];
  parkSpots.forEach(([lx, lz], i) => {
    const wp = civicLocalToWorld(lx, lz);
    trees.push({
      id: `cc_t_${i}`,
      x: wp.x,
      z: wp.z,
      scale: 0.95 + (i % 3) * 0.14,
      rotationY: i * 1.1,
      tint: tints[i % tints.length],
      hasPlanter: true,
      hasCollider: true,
    });
  });

  // Roadside shade trees lining the exact Marhatal Link corridor connecting Gol Bazar <-> Civic Centre!
  const perpX = MARHATAL_LINK.dirZ;
  const perpZ = -MARHATAL_LINK.dirX;
  for (let t = 0.18; t <= 0.85; t += 0.32) {
    const px = MARHATAL_LINK.startX + (MARHATAL_LINK.endX - MARHATAL_LINK.startX) * t;
    const pz = MARHATAL_LINK.startZ + (MARHATAL_LINK.endZ - MARHATAL_LINK.startZ) * t;
    [-8.6, 8.6].forEach((side, si) => {
      trees.push({
        id: `cor_t_${Math.round(t * 100)}_${si}`,
        x: px + perpX * side,
        z: pz + perpZ * side,
        scale: 1.0 + (si % 2) * 0.12,
        rotationY: t * 4 + si,
        tint: tints[(Math.round(t * 10) + si) % tints.length],
        hasPlanter: true,
        hasCollider: true,
      });
    });
  }
  return trees;
})();

/** Streetlights along Civic Centre central plaza roads and the connecting Marhatal Avenue. */
export const CIVIC_STREETLIGHTS: StreetlightSpec[] = (() => {
  const lights: StreetlightSpec[] = [];
  // Central Civic Centre East-West boulevard (local z = 25)
  [-32, -14, 4, 22, 38].forEach((lx, i) => {
    const wp = civicLocalToWorld(lx, 20.5);
    lights.push({ id: `cc_sl_n_${i}`, x: wp.x, z: wp.z, rotationY: -Math.PI / 2 });
    const wp2 = civicLocalToWorld(lx, 33.5);
    lights.push({ id: `cc_sl_s_${i}`, x: wp2.x, z: wp2.z, rotationY: Math.PI / 2 });
  });

  // Connector avenue lamps
  const perpX = MARHATAL_LINK.dirZ;
  const perpZ = -MARHATAL_LINK.dirX;
  for (let t = 0.22; t <= 0.82; t += 0.28) {
    const px = MARHATAL_LINK.startX + (MARHATAL_LINK.endX - MARHATAL_LINK.startX) * t;
    const pz = MARHATAL_LINK.startZ + (MARHATAL_LINK.endZ - MARHATAL_LINK.startZ) * t;
    lights.push({
      id: `cor_sl_${Math.round(t * 100)}`,
      x: px + perpX * 7.2,
      z: pz + perpZ * 7.2,
      rotationY: MARHATAL_LINK.angleRad + Math.PI,
    });
  }
  return lights;
})();

/** Concrete electric poles lining the south/west commercial edge of Civic Centre. */
export const CIVIC_POLES: ElectricPoleSpec[] = [
  [-42, 39], [-20, 39], [2, 39], [24, 39], [40, 39],
].map(([lx, lz], i) => {
  const wp = civicLocalToWorld(lx, lz);
  return {
    id: `cc_ep_${i}`,
    x: wp.x,
    z: wp.z,
    rotationY: Math.PI / 2,
    group: 'civic_south',
  };
});

/** Shared live zone resolver covering Gol Bazar, Civic Centre, Marhatal Link, and Madan Mahal! */
export function getJabalpurZoneName(x: number, z: number): string {
  // Check Madan Mahal & Balancing Rock first
  const mmZone = getMadanMahalZoneName(x, z);
  if (mmZone) return mmZone;

  // Check Sadar Bazar / Cantonment
  const sdZone = getSadarZoneName(x, z);
  if (sdZone) return sdZone;

  // Check Adhartal / Talab
  const adZone = getAdhartalZoneName(x, z);
  if (adZone) return adZone;

  // Check connecting inter-district highways
  const hwZone = getHighwayZoneName(x, z);
  if (hwZone) return hwZone;

  // Check Civic Centre
  const lx = x - CIVIC_CENTER.x;
  const lz = z - CIVIC_CENTER.z;
  if (Math.hypot(lx, lz) <= 78) {
    if (lx > -4 && lx < 36 && lz > -38 && lz < -8) return 'Samdariya Mall';
    if (lx > -2 && lx < 34 && lz >= -8 && lz < 16) return 'Civic Centre Smart Parking';
    if (lx < -32 && lz > 6 && lz < 46) return 'Civic Centre Chaupati';
    if (lx <= -16 && lz > 34 && lz < 48) return 'Civic Centre Chaupati';
    if (lx >= -32 && lx <= -4 && lz >= -10 && lz <= 26) return 'Civic Centre Park & Lake';
    if (lx < -22 && lz <= -10) return 'JDA Civic Complex';
    if (lz >= 20 && lz <= 34) return 'Civic Centre Main Road';
    return 'Civic Centre · Marhatal';
  }

  // Check Gol Bazar radial zones
  const r = Math.hypot(x, z);
  if (r <= 17.8) return 'Shaheed Smarak';
  if (r <= 24.5) return 'Shaheed Smarak Parikrama';
  if (r <= 45.8) {
    if (z > 14 && Math.abs(x) < 14) return 'Memorial Forecourt';
    if (x < -10 && z > 0) return 'Gol Bazar Children’s Park';
    if (x > 10 && z > 0) return 'Gol Bazar Public Ground';
    return 'Shaheed Smarak Gardens';
  }
  if (r <= 51.5) return 'Gol Bazar Promenade';
  if (r <= 63.5) return 'Gol Bazar Ring Road';
  if (r <= 90.0) return 'Gol Bazar Market Ring';

  // Connector avenue between Gol Bazar and Civic Centre
  const proj = x * Math.sin(CIVIC_BEARING_RAD) + z * Math.cos(CIVIC_BEARING_RAD);
  if (proj > 70 && proj < 155) {
    return 'Civic Centre Road · Marhatal';
  }

  return 'Central Jabalpur';
}

/** Combined camera anti-clip / dismount AABBs for Civic Centre buildings + Samdariya Mall + JDA. */
export const CIVIC_CAMERA_AABBS: AABBCollider[] = [
  // Samdariya Mall
  {
    id: 'samdariya_mall',
    minX: CIVIC_CENTER.x + SAMDARIYA_MALL_LOCAL.x - SAMDARIYA_MALL_LOCAL.width / 2,
    maxX: CIVIC_CENTER.x + SAMDARIYA_MALL_LOCAL.x + SAMDARIYA_MALL_LOCAL.width / 2,
    minY: 0,
    maxY: SAMDARIYA_MALL_LOCAL.height,
    minZ: CIVIC_CENTER.z + SAMDARIYA_MALL_LOCAL.z - SAMDARIYA_MALL_LOCAL.depth / 2,
    maxZ: CIVIC_CENTER.z + SAMDARIYA_MALL_LOCAL.z + SAMDARIYA_MALL_LOCAL.depth / 2,
  },
  // JDA Office
  {
    id: 'jda_office',
    minX: CIVIC_CENTER.x + JDA_OFFICE_LOCAL.x - JDA_OFFICE_LOCAL.width / 2,
    maxX: CIVIC_CENTER.x + JDA_OFFICE_LOCAL.x + JDA_OFFICE_LOCAL.width / 2,
    minY: 0,
    maxY: JDA_OFFICE_LOCAL.height,
    minZ: CIVIC_CENTER.z + JDA_OFFICE_LOCAL.z - JDA_OFFICE_LOCAL.depth / 2,
    maxZ: CIVIC_CENTER.z + JDA_OFFICE_LOCAL.z + JDA_OFFICE_LOCAL.depth / 2,
  },
  // Commercial shops
  ...CIVIC_BUILDINGS.map((b) => {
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

/** Fast helper to check whether a world point lies inside the playable Gol Bazar + Marhatal Link + Civic Centre footprint. */
export function isOutsidePlayableJabalpur(x: number, z: number, pad = 2.0): boolean {
  // Inside Gol Bazar disk
  if (Math.hypot(x, z) <= 95 - pad) return false;
  // Inside Civic Centre square
  const lx = x - CIVIC_CENTER.x;
  const lz = z - CIVIC_CENTER.z;
  if (Math.abs(lx) <= 72 - pad && Math.abs(lz) <= 70 - pad) return false;
  // Inside exact Marhatal Link Boulevard segment
  const relX = x - MARHATAL_LINK.startX;
  const relZ = z - MARHATAL_LINK.startZ;
  const along = relX * MARHATAL_LINK.dirX + relZ * MARHATAL_LINK.dirZ;
  const across = Math.abs(relX * MARHATAL_LINK.dirZ - relZ * MARHATAL_LINK.dirX);
  if (along >= -6 && along <= MARHATAL_LINK.length && across <= 13.5 - pad) return false;

  // Inside Madan Mahal Hills district
  if (Math.hypot(x - MADAN_CENTER.x, z - MADAN_CENTER.z) <= 68 - pad) return false;

  // Inside Sadar Bazar / Cantonment district
  if (Math.abs(x - SADAR_CENTER.x) <= 66 - pad && Math.abs(z - SADAR_CENTER.z) <= 64 - pad) return false;

  // Inside Adhartal / Talab district
  if (Math.abs(x - ADHARTAL_CENTER.x) <= 66 - pad && Math.abs(z - ADHARTAL_CENTER.z) <= 64 - pad) return false;

  // On any connected inter-district highway
  if (isOnAnyHighway(x, z, pad)) return false;

  return true;
}
