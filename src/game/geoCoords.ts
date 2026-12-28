/**
 * Real-world WGS84 (latitude, longitude) -> Game World (X, Z meters) projection.
 * Origin (0, 0) is anchored at Gol Bazar / Shaheed Smarak, Jabalpur, M.P., India.
 * Coordinate convention: +X = East, -Z = North, +Z = South, -X = West.
 *
 * Geographical reference data & road bearings derived from © OpenStreetMap contributors
 * (ODbL) and public historical/civic references.
 */

export const WORLD_ORIGIN = {
  name: 'Gol Bazar / Shaheed Smarak',
  lat: 23.1707,
  lon: 79.9287,
};

const METERS_PER_DEG_LAT = 111320;
const METERS_PER_DEG_LON = METERS_PER_DEG_LAT * Math.cos((WORLD_ORIGIN.lat * Math.PI) / 180);

export function latLonToWorld(lat: number, lon: number): { x: number; z: number } {
  return {
    x: (lon - WORLD_ORIGIN.lon) * METERS_PER_DEG_LON,
    z: -(lat - WORLD_ORIGIN.lat) * METERS_PER_DEG_LAT,
  };
}

/** Inverse conversion from game-world (X, Z meters) back to approximate real-world WGS84 (lat, lon). */
export function worldToLatLon(x: number, z: number): { lat: number; lon: number } {
  return {
    lat: WORLD_ORIGIN.lat - z / METERS_PER_DEG_LAT,
    lon: WORLD_ORIGIN.lon + x / METERS_PER_DEG_LON,
  };
}

export interface LandmarkAnchor {
  id: string;
  name: string;
  lat: number;
  lon: number;
  worldX: number;
  worldZ: number;
  status: 'active' | 'pending';
  phase: number;
}

const RAW_LANDMARKS: Array<{
  id: string;
  name: string;
  lat: number;
  lon: number;
  status: 'active' | 'pending';
  phase: number;
}> = [
  { id: 'gol_bazar', name: 'Gol Bazar & Shaheed Smarak', lat: 23.1707, lon: 79.9287, status: 'active', phase: 1 },
  { id: 'civic_centre', name: 'Civic Centre & Samdariya Mall', lat: 23.1687, lon: 79.9333, status: 'active', phase: 2 },
  { id: 'madan_mahal', name: 'Madan Mahal Fort', lat: 23.1483, lon: 79.9017, status: 'active', phase: 3 },
  { id: 'balancing_rock', name: 'Balancing Rock', lat: 23.1478, lon: 79.9011, status: 'active', phase: 3 },
  { id: 'sadar', name: 'Sadar Bazar', lat: 23.1515, lon: 79.9482, status: 'active', phase: 4 },
  { id: 'adhartal', name: 'Adhartal', lat: 23.2191, lon: 79.9376, status: 'active', phase: 5 },
];

export const LANDMARK_ANCHORS: LandmarkAnchor[] = RAW_LANDMARKS.map((lm) => {
  const { x, z } = latLonToWorld(lm.lat, lm.lon);
  return {
    ...lm,
    worldX: Math.round(x),
    worldZ: Math.round(z),
  };
});

/** Bearing in radians from Gol Bazar origin to any real-world lat/lon landmark. */
export function bearingToLandmarkRad(lat: number, lon: number): number {
  const { x, z } = latLonToWorld(lat, lon);
  return Math.atan2(x, z);
}
