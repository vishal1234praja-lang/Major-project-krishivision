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
 * Real-world-proportioned Gol Bazar circular layout (centered at 23.1707°N, 79.9287°E).
 * Radii in meters:
 *  - Shaheed Smarak inner drum wall: 12.6m
 *  - Shaheed Smarak outer colonnade ring: 16.5m (walkable verandah inside!)
 *  - Stone parikrama walkway: 17.5m -> 23.5m
 *  - Concentric public ground & garden lawns: 23.5m -> 45.2m
 *  - Inner pedestrian promenade sidewalk: 45.2m -> 51.0m
 *  - Gol Bazar Circular Ring Road (asphalt): 51.0m -> 63.0m (12m wide!)
 *  - Outer market pedestrian sidewalk: 63.0m -> 71.0m
 *  - Curved ring of commercial Gol Bazar shops: ~78m radius facing inward toward Shaheed Smarak
 *  - Outer playable containment perimeter: 96m radius along exit roads
 */
export const GOL_BAZAR_CONFIG = {
  smarakPodiumRadius: 17.6,
  smarakColonnadeRadius: 16.2,
  smarakInnerWallRadius: 12.4,
  walkwayOuterRadius: 23.5,
  lawnOuterRadius: 45.2,
  innerSidewalkOuterRadius: 51.0,
  ringRoadInnerRadius: 51.0,
  ringRoadOuterRadius: 63.0,
  outerSidewalkOuterRadius: 71.5,
  buildingRingRadius: 78.2,
  playableExitRadius: 96.0,
  sidewalkHeight: 0.04,
  spawnPosition: { x: 0, y: 1.05, z: 40.5 }, // South Memorial Forecourt facing North at Shaheed Smarak!
  spawnYaw: 0,
  motorcycleSpawn: { position: [5.5, 0.56, 47.2] as [number, number, number], yaw: Math.PI * 0.55 },
};

export interface RadiatingRoadSpec {
  id: string;
  name: string;
  /** Angle in radians measured from +Z (South = 0, East = +PI/2, North = PI, West = -PI/2). */
  angleRad: number;
  width: number;
  length: number;
  destination: string;
  distanceLabel: string;
}

/**
 * Radiating roads leaving Gol Bazar ring road along real Jabalpur bearings.
 * Bearing from origin to Civic Centre (23.1687, 79.9333) is computed directly from WGS84!
 */
export const RADIATING_ROADS: RadiatingRoadSpec[] = [
  {
    id: 'rd_south',
    name: 'Wright Town Road',
    angleRad: 0, // South
    width: 12,
    length: 44,
    destination: 'WRIGHT TOWN',
    distanceLabel: 'STADIUM · 0.6 km',
  },
  {
    id: 'rd_civic',
    name: 'Civic Centre Road',
    angleRad: bearingToLandmarkRad(23.1687, 79.9333), // True ESE bearing toward Samdariya Mall!
    width: 12,
    length: 44,
    destination: 'CIVIC CENTRE',
    distanceLabel: 'SAMDARIYA · 0.5 km',
  },
  {
    id: 'rd_ranital',
    name: 'Ranital Link Road',
    angleRad: Math.PI * 0.72, // NE
    width: 11,
    length: 44,
    destination: 'RANITAL',
    distanceLabel: 'GARHA PHATAK · 1.2 km',
  },
  {
    id: 'rd_north',
    name: 'Lordganj / Fuhara Road',
    angleRad: Math.PI, // North
    width: 12,
    length: 44,
    destination: 'LORDGANJ',
    distanceLabel: 'FUHARA · 0.7 km',
  },
  {
    id: 'rd_malviya',
    name: 'Malviya Chowk Road',
    angleRad: -Math.PI * 0.56, // WNW
    width: 12,
    length: 44,
    destination: 'MALVIYA CHOWK',
    distanceLabel: 'CITY CENTRE · 0.4 km',
  },
];

/** Check if an angle around the Gol Bazar circle lies inside a radiating road opening. */
function isAngleNearRoad(angle: number, halfWidthRad: number): boolean {
  for (const r of RADIATING_ROADS) {
    let diff = Math.abs(((angle - r.angleRad + Math.PI) % (Math.PI * 2)) - Math.PI);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff < halfWidthRad) return true;
  }
  return false;
}

/** Real-time zone label based on player position inside Gol Bazar. */
export function getGolBazarZoneName(x: number, z: number): string {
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
  if (r <= 74.0) return 'Gol Bazar Market Ring';
  // Check radiating road names
  const angle = Math.atan2(x, z);
  for (const rd of RADIATING_ROADS) {
    let diff = Math.abs(((angle - rd.angleRad + Math.PI) % (Math.PI * 2)) - Math.PI);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff < 0.22) return rd.name;
  }
  return 'Wright Town · Gol Bazar';
}

const SHOP_CATALOG = [
  { name: 'GOL BAZAR GARMENTS', sub: 'Sarees · Ethnic · Kurtas', bg: '#991b1b', txt: '#fde68a', wall: '#ebd5b6', trim: '#8d5b3e', awn: '#b8422c', style: 'shopHouse' as const, floors: 2 },
  { name: 'WRIGHT TOWN FOOTWEAR', sub: 'Shoes · Sandals · Belts', bg: '#1e3a5f', txt: '#f8fafc', wall: '#d8e0d2', trim: '#566957', awn: '#2a6f86', style: 'cornerMarket' as const, floors: 2 },
  { name: 'NARMADA SWEET HOUSE', sub: 'Khova Jalebi · Poha · Chai', bg: '#78350f', txt: '#fef3c7', wall: '#f0dfca', trim: '#926740', awn: '#c97a1d', style: 'shopHouse' as const, floors: 3 },
  { name: 'MAHAL TEXTILES', sub: 'Dress Material · Suitings', bg: '#4c1d3d', txt: '#fef08a', wall: '#e4c8b6', trim: '#7f4e38', awn: '#9f3b32', style: 'shopHouse' as const, floors: 2 },
  { name: 'JABALPUR OPTICALS', sub: 'Frames · Lenses · Eye Care', bg: '#1e293b', txt: '#facc15', wall: '#e5dfd0', trim: '#6d6958', awn: '#3b7350', style: 'shopHouse' as const, floors: 3 },
  { name: 'SANSKAR BOOK DEPOT', sub: 'Books · Stationery · Prints', bg: '#14532d', txt: '#fef9c3', wall: '#cfe0d4', trim: '#4d6a56', awn: '#1f6f5b', style: 'cornerMarket' as const, floors: 2 },
  { name: 'LORDGANJ JEWELLERS', sub: 'Gold · Silver · Hallmarked', bg: '#451a03', txt: '#fde047', wall: '#ecdbb9', trim: '#8e6c3f', awn: '#b94e2c', style: 'apartmentMidrise' as const, floors: 4 },
  { name: 'SHREE MEDICAL STORE', sub: 'Chemists & Druggists · 24 Hrs', bg: '#115e59', txt: '#fef9c3', wall: '#dce4de', trim: '#4f6b64', awn: '#0f766e', style: 'shopHouse' as const, floors: 2 },
  { name: 'KASHMIR SHAWL HOUSE', sub: 'Woollens · Curtains · Handloom', bg: '#3b0764', txt: '#f3e8ff', wall: '#e3d2c5', trim: '#6e5c6b', awn: '#6d5e7a', style: 'shopHouse' as const, floors: 3 },
  { name: 'KUMAR ELECTRONICS', sub: 'Mobiles · Repair · Accessories', bg: '#1e3a8a', txt: '#fef08a', wall: '#d2dbe0', trim: '#4a6572', awn: '#2f6f95', style: 'cornerMarket' as const, floors: 2 },
  { name: 'BHEDAGHAT BAKERY', sub: 'Cakes · Biscuits · Pastries', bg: '#9a3412', txt: '#ffedd5', wall: '#ecd4be', trim: '#8f5d42', awn: '#c26925', style: 'shopHouse' as const, floors: 2 },
  { name: 'GUPTA GENERAL STORE', sub: 'Groceries · Daily Needs', bg: '#166534', txt: '#fefce8', wall: '#ded8ca', trim: '#665e52', awn: '#3b7350', style: 'shopHouse' as const, floors: 3 },
];

/**
 * Curved ring of authentic Gol Bazar commercial shop-house buildings encircling the ring road,
 * leaving clean wide openings for all 5 radiating roads! Every building faces INWARD toward (0,0).
 */
export const GOL_BAZAR_BUILDINGS: BuildingSpec[] = (() => {
  const buildings: BuildingSpec[] = [];
  const totalSlots = 28;
  const r = GOL_BAZAR_CONFIG.buildingRingRadius;
  let catalogIdx = 0;

  for (let i = 0; i < totalSlots; i++) {
    const angle = (i / totalSlots) * Math.PI * 2 - Math.PI;
    // Skip openings where radiating roads cut through the outer ring
    if (isAngleNearRoad(angle, 0.21)) continue;

    const shop = SHOP_CATALOG[catalogIdx % SHOP_CATALOG.length];
    catalogIdx++;

    const bx = Math.sin(angle) * r;
    const bz = Math.cos(angle) * r;
    // Local +Z points outward in default rotationY=0 -> add PI so storefront faces inward toward Shaheed Smarak!
    const rotationY = angle + Math.PI;

    buildings.push({
      id: `gb_b_${i}`,
      style: shop.style,
      x: bx,
      z: bz,
      width: 12.6,
      depth: 10.6,
      rotationY,
      floors: shop.floors,
      floorHeight: shop.style === 'apartmentMidrise' ? 3.0 : 3.25,
      groundHeight: shop.style === 'apartmentMidrise' ? 3.5 : 4.0,
      wallColor: shop.wall,
      accentColor: shop.awn,
      trimColor: shop.trim,
      shutterColor: '#43515c',
      awningColor: shop.awn,
      signBg: shop.bg,
      signText: shop.txt,
      shopName: shop.name,
      shopSubtitle: shop.sub,
      hasBalcony: i % 3 !== 0,
      hasWaterTank: i % 2 === 0,
      waterTankColor: i % 4 === 0 ? '#1d4ed8' : '#1f2937',
      hasDish: i % 3 === 1,
      signVariant: (['classic', 'bold', 'framed'] as const)[i % 3],
    });
  }
  return buildings;
})();

/** Vibrant Gol Bazar street vendor stalls tucked along the outer pedestrian promenade & near park edge. */
export const GOL_BAZAR_VENDORS: MarketStallSpec[] = (() => {
  const stalls: MarketStallSpec[] = [];
  const colors = ['#2563eb', '#dc2626', '#16a34a', '#ea580c', '#0284c7', '#ca8a04'];
  const crates = ['#ea580c', '#65a30d', '#f59e0b', '#dc2626'];
  const total = 16;
  const r = 66.8;
  for (let i = 0; i < total; i++) {
    const angle = (i / total) * Math.PI * 2 - Math.PI + 0.14;
    if (isAngleNearRoad(angle, 0.24)) continue;
    stalls.push({
      id: `gb_v_${i}`,
      x: Math.sin(angle) * r,
      z: Math.cos(angle) * r,
      rotationY: angle + Math.PI, // Facing inward toward ring road / plaza
      tarpColor: colors[i % colors.length],
      crateColor: crates[i % crates.length],
      width: 3.3,
    });
  }
  // Extra flower & garland vendor stalls flanking the South Memorial Entrance gate
  stalls.push(
    { id: 'gb_flower_w', x: -10.5, z: 42.5, rotationY: Math.PI * 0.45, tarpColor: '#f59e0b', crateColor: '#ea580c', width: 3.0 },
    { id: 'gb_flower_e', x: 10.5, z: 42.5, rotationY: -Math.PI * 0.45, tarpColor: '#dc2626', crateColor: '#facc15', width: 3.0 },
  );
  return stalls;
})();

/** Instanced neem/ashoka shade trees in the circular gardens, promenade & outer backdrop. */
export const GOL_BAZAR_TREES: TreeSpec[] = (() => {
  const trees: TreeSpec[] = [];
  const tints = ['#3f7a38', '#4d8d3f', '#366d32', '#528f42', '#44823a'];

  // Inner garden ring trees (R = 32m–38m, avoiding the 4 wide cardinal axial pathways!)
  const gardenCount = 16;
  for (let i = 0; i < gardenCount; i++) {
    const angle = (i / gardenCount) * Math.PI * 2 + 0.19;
    // Keep cardinal memorial approach paths wide open
    const modHalfPi = Math.abs(Math.sin(angle * 2));
    if (modHalfPi < 0.26) continue;
    const rad = i % 2 === 0 ? 31.5 : 39.0;
    trees.push({
      id: `gb_tg_${i}`,
      x: Math.sin(angle) * rad,
      z: Math.cos(angle) * rad,
      scale: 0.96 + (i % 3) * 0.14,
      rotationY: i * 1.1,
      tint: tints[i % tints.length],
      hasPlanter: true,
      hasCollider: true,
    });
  }

  // Outer promenade ring trees framing the inner park edge (R = 47.4m, avoiding road gates)
  const promCount = 18;
  for (let i = 0; i < promCount; i++) {
    const angle = (i / promCount) * Math.PI * 2 - Math.PI;
    if (isAngleNearRoad(angle, 0.2)) continue;
    trees.push({
      id: `gb_tp_${i}`,
      x: Math.sin(angle) * 47.4,
      z: Math.cos(angle) * 47.4,
      scale: 0.92 + (i % 2) * 0.16,
      rotationY: i * 0.8,
      tint: tints[(i + 1) % tints.length],
      hasPlanter: true,
      hasCollider: true,
    });
  }

  // Outer skyline backdrop trees beyond the market buildings (clear Civic Centre, Madan Mahal & Adhartal corridors)
  const civicAngle = bearingToLandmarkRad(23.1687, 79.9333);
  const blockedCorridors = [civicAngle, 0, Math.PI];
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const tooClose = blockedCorridors.some((ca) => {
      let diff = Math.abs(((angle - ca + Math.PI) % (Math.PI * 2)) - Math.PI);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      return diff < 0.45;
    });
    if (tooClose) continue;
    const rad = 104 + (i % 3) * 14;
    trees.push({
      id: `gb_tb_${i}`,
      x: Math.sin(angle) * rad,
      z: Math.cos(angle) * rad,
      scale: 1.3 + (i % 3) * 0.24,
      rotationY: i * 1.4,
      tint: tints[(i + 2) % tints.length],
      hasPlanter: false,
      hasCollider: false,
    });
  }
  return trees;
})();

/** Curved streetlights ringing both edges of Gol Bazar Ring Road & inner parikrama walkway. */
export const GOL_BAZAR_STREETLIGHTS: StreetlightSpec[] = (() => {
  const lights: StreetlightSpec[] = [];
  // Inner ring road edge (R = 50.2m, arm pointing OUTWARD onto asphalt)
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2 - Math.PI;
    if (isAngleNearRoad(angle, 0.18)) continue;
    lights.push({
      id: `gb_sl_in_${i}`,
      x: Math.sin(angle) * 50.2,
      z: Math.cos(angle) * 50.2,
      // Local +X points to world (cos(ry), -sin(ry)); outward radial is (sin(a), cos(a))
      rotationY: angle - Math.PI / 2,
    });
  }
  // Outer ring road edge (R = 63.8m, arm pointing INWARD onto asphalt)
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2 - Math.PI + 0.17;
    if (isAngleNearRoad(angle, 0.18)) continue;
    lights.push({
      id: `gb_sl_out_${i}`,
      x: Math.sin(angle) * 63.8,
      z: Math.cos(angle) * 63.8,
      rotationY: angle + Math.PI / 2,
    });
  }
  // Inner Shaheed Smarak parikrama heritage lamps (R = 22.0m)
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
    lights.push({
      id: `gb_sl_sm_${i}`,
      x: Math.sin(angle) * 22.2,
      z: Math.cos(angle) * 22.2,
      rotationY: angle + Math.PI / 2,
    });
  }
  return lights;
})();

/** Concrete electric poles forming an authentic Indian circular overhead utility line around the market. */
export const GOL_BAZAR_POLES: ElectricPoleSpec[] = (() => {
  const poles: ElectricPoleSpec[] = [];
  const count = 16;
  const r = 68.8;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 - Math.PI;
    if (isAngleNearRoad(angle, 0.16)) continue;
    poles.push({
      id: `gb_ep_${i}`,
      x: Math.sin(angle) * r,
      z: Math.cos(angle) * r,
      rotationY: angle,
      group: 'ring_util',
    });
  }
  return poles;
})();

/** Static parked cars & auto-rickshaws tucked along the outer curb shoulder of the circular ring road (clear of traffic lanes). */
export const GOL_BAZAR_PARKED: ParkedVehicleSpec[] = [
  { id: 'gb_pv1', kind: 'auto', x: 35.1, z: 50.1, rotationY: -Math.PI * 0.3, color: '#eab308' },
  { id: 'gb_pv2', kind: 'hatchback', x: -33.2, z: 51.4, rotationY: Math.PI * 0.32, color: '#e5e7eb' },
  { id: 'gb_pv3', kind: 'sedan', x: -58.9, z: 16.5, rotationY: Math.PI * 0.08, color: '#3b82f6' },
  { id: 'gb_pv4', kind: 'auto', x: 57.6, z: -20.6, rotationY: -Math.PI * 0.88, color: '#eab308' },
  { id: 'gb_pv5', kind: 'hatchback', x: 18.6, z: -58.4, rotationY: Math.PI * 0.56, color: '#dc2626' },
  { id: 'gb_pv6', kind: 'sedan', x: -24.8, z: -55.9, rotationY: Math.PI * 0.38, color: '#94a3b8' },
];

/** Outer Jabalpur city blocks fading into haze (clear Civic Centre, Madan Mahal & Adhartal highway corridors). */
export const GOL_BAZAR_DISTANT_BLOCKS = (() => {
  const civicAngle = bearingToLandmarkRad(23.1687, 79.9333);
  const blockedCorridors = [civicAngle, 0, Math.PI];
  const blocks: Array<{ x: number; z: number; w: number; h: number; d: number; color: string }> = [];
  for (let i = 0; i < 22; i++) {
    const angle = (i / 22) * Math.PI * 2;
    const tooClose = blockedCorridors.some((ca) => {
      let diff = Math.abs(((angle - ca + Math.PI) % (Math.PI * 2)) - Math.PI);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      return diff < 0.5;
    });
    if (tooClose) continue;
    const r = 114 + (i % 3) * 14;
    blocks.push({
      x: Math.sin(angle) * r,
      z: Math.cos(angle) * r,
      w: 16 + (i % 3) * 4,
      h: 12 + (i % 4) * 5,
      d: 14 + (i % 2) * 5,
      color: ['#c9beb0', '#bcc5c2', '#cbb7a4', '#c5c7bd'][i % 4],
    });
  }
  return blocks;
})();

/** Building AABBs + Shaheed Smarak central drum for camera pullback anti-clip. */
export const GOL_BAZAR_CAMERA_AABBS: AABBCollider[] = [
  // Shaheed Smarak central hall cylinder approximated as conservative square AABB
  {
    id: 'shaheed_smarak_drum',
    minX: -12.0,
    maxX: 12.0,
    minY: 0,
    maxY: 18,
    minZ: -12.0,
    maxZ: 12.0,
  },
  ...GOL_BAZAR_BUILDINGS.map((b) => {
    const height = b.groundHeight + b.floors * b.floorHeight + 0.8;
    // Conservative bounding box for rotated radial buildings
    const diag = Math.hypot(b.width, b.depth) * 0.42;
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
