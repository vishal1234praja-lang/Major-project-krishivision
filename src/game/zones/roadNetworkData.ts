import { bearingToLandmarkRad } from '../geoCoords';
import { ADHARTAL_CENTER } from './adhartalData';
import { MADAN_CENTER } from './madanMahalData';
import { SADAR_CENTER } from './sadarData';

/** Shared Civic Centre origin anchor (single source of truth without circular import). */
export const CIVIC_BEARING_RAD = bearingToLandmarkRad(23.1687, 79.9333); // ~1.128 rad (ESE)
export const CIVIC_CENTER_DIST = 215;
export const CIVIC_ORIGIN = {
  x: Math.sin(CIVIC_BEARING_RAD) * CIVIC_CENTER_DIST,
  z: Math.cos(CIVIC_BEARING_RAD) * CIVIC_CENTER_DIST,
};

/**
 * Inter-district Jabalpur Highway & Link Road Network connecting all 5 active districts
 * seamlessly so players can ride continuously between EVERY landmark!
 *
 * All segments align flush with each district's open perimeter gate:
 * - Wright Town–Madan Mahal Link: Gol Bazar South (rd_south) <-> Madan Mahal Deotal Approach Rd
 * - Russel Chowk–Sadar Road: Civic Centre South Road <-> Sadar Main Street North
 * - Damoh Naka–Adhartal Road (NH-30): Gol Bazar North (rd_north) <-> Adhartal Main Road South
 * (Marhatal Link between Gol Bazar and Civic Centre is already defined in civicCentreData.ts.)
 */

export interface HighwaySegment {
  id: string;
  name: string;
  startX: number;
  startZ: number;
  endX: number;
  endZ: number;
  midX: number;
  midZ: number;
  width: number;
  length: number;
  angleRad: number;
  dirX: number;
  dirZ: number;
}

function makeSegment(
  id: string,
  name: string,
  startX: number,
  startZ: number,
  endX: number,
  endZ: number,
  width = 12.4,
): HighwaySegment {
  const dx = endX - startX;
  const dz = endZ - startZ;
  const rawLen = Math.hypot(dx, dz);
  return {
    id,
    name,
    startX,
    startZ,
    endX,
    endZ,
    midX: (startX + endX) / 2,
    midZ: (startZ + endZ) / 2,
    width,
    length: rawLen + 8,
    angleRad: Math.atan2(dx, dz),
    dirX: dx / rawLen,
    dirZ: dz / rawLen,
  };
}

export const JABALPUR_HIGHWAYS: HighwaySegment[] = [
  // Gol Bazar South (rd_south) <-> Madan Mahal Deotal Approach Rd (East end)
  makeSegment(
    'hw_madan_mahal',
    'Wright Town · Madan Mahal Road',
    0,
    82,
    MADAN_CENTER.x + 56,
    MADAN_CENTER.z + 42,
    12.4,
  ),
  // Civic Centre South Road (local x=-4) <-> Sadar Main Street North
  makeSegment(
    'hw_sadar',
    'Russel Chowk · Sadar Road',
    CIVIC_ORIGIN.x - 4,
    CIVIC_ORIGIN.z + 64,
    SADAR_CENTER.x,
    SADAR_CENTER.z - 62,
    13.0,
  ),
  // Gol Bazar North (rd_north) <-> Adhartal Main Road South (NH-30 corridor)
  makeSegment(
    'hw_adhartal',
    'Damoh Naka · Adhartal Rd (NH-30)',
    0,
    -82,
    ADHARTAL_CENTER.x,
    ADHARTAL_CENTER.z + 62,
    13.0,
  ),
];

/** Check if a world (x,z) point lies on one of the inter-district highway segments (for bounds & HUD zone names). */
export function getHighwayZoneName(x: number, z: number): string | null {
  for (const seg of JABALPUR_HIGHWAYS) {
    const rx = x - seg.startX;
    const rz = z - seg.startZ;
    const along = rx * seg.dirX + rz * seg.dirZ;
    const across = Math.abs(rx * seg.dirZ - rz * seg.dirX);
    if (along >= -6 && along <= seg.length && across <= 14) {
      return seg.name;
    }
  }
  return null;
}

export function isOnAnyHighway(x: number, z: number, pad = 2.0): boolean {
  for (const seg of JABALPUR_HIGHWAYS) {
    const rx = x - seg.startX;
    const rz = z - seg.startZ;
    const along = rx * seg.dirX + rz * seg.dirZ;
    const across = Math.abs(rx * seg.dirZ - rz * seg.dirX);
    if (along >= -8 && along <= seg.length + 2 && across <= seg.width / 2 + 8 - pad) {
      return true;
    }
  }
  return false;
}
