import { bearingToLandmarkRad } from '../geoCoords';
import type { AABBCollider, TreeSpec } from '../types';

/**
 * Madan Mahal Fort & Balancing Rock District (real-world Jabalpur: 23.1483°N, 79.9017°E).
 * Positioned along the exact true SW bearing from Gol Bazar, scaled cleanly outside the
 * urban hub so both theBalancing Rock roadside marvel and the elevated 1116 AD Gond fort
 * perched atop massive granite boulders frame the skyline accurately.
 *
 * Layout © OpenStreetMap contributors.
 */

export const MADAN_BEARING_RAD = bearingToLandmarkRad(23.1483, 79.9017); // SW (~ -2.30 rad)
export const MADAN_DIST = 285;

export const MADAN_CENTER = {
  x: Math.sin(MADAN_BEARING_RAD) * MADAN_DIST, // ~ -212m West
  z: Math.cos(MADAN_BEARING_RAD) * MADAN_DIST, // ~ +190m South
  /** Quick-travel / visitor spawn on Deotal approach road facing Balancing Rock & Fort hill! */
  spawnLocal: { x: 0, y: 1.05, z: 46 },
  spawnYaw: 0,
};

export function madanLocalToWorld(lx: number, lz: number): { x: number; z: number } {
  return { x: MADAN_CENTER.x + lx, z: MADAN_CENTER.z + lz };
}

/** Balancing Rock sits directly beside the Deotal approach road on the SE shoulder of the hill. */
export const BALANCING_ROCK_LOCAL = {
  x: -16,
  z: 22,
};

/** Madan Mahal Fort crowns the elevated rocky granite summit directly North of the approach road. */
export const MADAN_FORT_LOCAL = {
  x: 4,
  z: -22,
  summitY: 11.2, // Elevated panoramic hill viewpoint!
};

/** Rocky scrub & neem trees dotting the volcanic Madan Mahal hill slopes (no overlapping road!). */
export const MADAN_TREES: TreeSpec[] = (() => {
  const tints = ['#4d6b38', '#5c7c41', '#425d30', '#697a44', '#4e693a'];
  const coords: Array<[number, number, number]> = [
    // Foreground around Balancing Rock & approach road
    [-34, 34, 1.1], [-28, 12, 0.95], [22, 32, 1.15], [32, 18, 1.05],
    [36, 40, 1.2], [-38, 44, 1.0], [28, 46, 0.92],
    // Mid-slope volcanic hillock shrubs/trees
    [-36, -6, 1.1], [-42, -24, 1.25], [38, -8, 1.15], [44, -26, 1.2],
    [-26, -42, 1.05], [26, -44, 1.15], [0, -56, 1.3], [-16, -54, 1.1],
    // Outer natural hillside backdrop
    [-54, 16, 1.35], [54, 6, 1.4], [-56, -40, 1.45], [58, -42, 1.35],
    [-30, -68, 1.4], [24, -68, 1.45],
  ];
  return coords.map(([lx, lz, sc], i) => {
    const wp = madanLocalToWorld(lx, lz);
    return {
      id: `mm_t_${i}`,
      x: wp.x,
      z: wp.z,
      scale: sc,
      rotationY: i * 1.3,
      tint: tints[i % tints.length],
      hasPlanter: false,
      hasCollider: Math.abs(lx) < 46 && Math.abs(lz) < 52,
    };
  });
})();

/** Camera anti-clip / dismount AABBs for Balancing Rock & Madan Mahal Fort summit core. */
export const MADAN_CAMERA_AABBS: AABBCollider[] = [
  {
    id: 'balancing_rock_formation',
    minX: MADAN_CENTER.x + BALANCING_ROCK_LOCAL.x - 4.2,
    maxX: MADAN_CENTER.x + BALANCING_ROCK_LOCAL.x + 4.2,
    minY: 0,
    maxY: 11,
    minZ: MADAN_CENTER.z + BALANCING_ROCK_LOCAL.z - 4.2,
    maxZ: MADAN_CENTER.z + BALANCING_ROCK_LOCAL.z + 4.2,
  },
  {
    id: 'madan_mahal_fort_keep',
    minX: MADAN_CENTER.x + MADAN_FORT_LOCAL.x - 12.6,
    maxX: MADAN_CENTER.x + MADAN_FORT_LOCAL.x + 11.2,
    minY: MADAN_FORT_LOCAL.summitY,
    maxY: MADAN_FORT_LOCAL.summitY + 11,
    minZ: MADAN_CENTER.z + MADAN_FORT_LOCAL.z - 6.8,
    maxZ: MADAN_CENTER.z + MADAN_FORT_LOCAL.z + 4.0,
  },
];

/** Zone name lookup inside Madan Mahal & Balancing Rock district. */
export function getMadanMahalZoneName(x: number, z: number): string | null {
  const lx = x - MADAN_CENTER.x;
  const lz = z - MADAN_CENTER.z;
  if (Math.hypot(lx, lz) > 78) return null;

  if (Math.hypot(lx - BALANCING_ROCK_LOCAL.x, lz - BALANCING_ROCK_LOCAL.z) < 16) {
    return 'Balancing Rock · Deotal';
  }
  if (Math.hypot(lx - MADAN_FORT_LOCAL.x, lz - MADAN_FORT_LOCAL.z) < 28) {
    return 'Madan Mahal Fort';
  }
  if (lz > 26 && Math.abs(lx) < 22) {
    return 'Madan Mahal Approach Road';
  }
  return 'Madan Mahal Hills · Deotal';
}
