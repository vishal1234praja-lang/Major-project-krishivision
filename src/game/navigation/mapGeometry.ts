import type { BuildingSpec } from '../types';
import { ADHARTAL_BUILDINGS, ADHARTAL_CENTER, ADHARTAL_TALAB_LOCAL } from '../zones/adhartalData';
import {
  CIVIC_BUILDINGS,
  CIVIC_CENTER,
  JDA_OFFICE_LOCAL,
  MARHATAL_LINK,
  SAMDARIYA_MALL_LOCAL,
} from '../zones/civicCentreData';
import { GOL_BAZAR_BUILDINGS, GOL_BAZAR_CONFIG, RADIATING_ROADS } from '../zones/golBazarData';
import { BALANCING_ROCK_LOCAL, MADAN_CENTER, MADAN_FORT_LOCAL } from '../zones/madanMahalData';
import { JABALPUR_HIGHWAYS } from '../zones/roadNetworkData';
import {
  CANTONMENT_BUNGALOW_LOCAL,
  SADAR_BUILDINGS,
  SADAR_CENTER,
  SADAR_CLOCK_TOWER_LOCAL,
  TAGORE_GARDEN_LOCAL,
} from '../zones/sadarData';
import {
  GPS_DESTINATIONS,
  type GpsDestination,
  type LandmarkIconKind,
} from './roadGraph';

/**
 * Shared 1:1 exact map geometry snapshot & Canvas 2D renderer used by BOTH
 * the rotating circular GTA mini-map and the full-screen interactive city map.
 */

interface MapRect {
  x: number;
  z: number;
  w: number;
  d: number;
  rotY: number;
  color: string;
}

function toRect(b: BuildingSpec, color = '#4c463d'): MapRect {
  return { x: b.x, z: b.z, w: b.width, d: b.depth, rotY: b.rotationY, color };
}

export const MAP_BUILDINGS: MapRect[] = [
  ...GOL_BAZAR_BUILDINGS.map((b) => toRect(b, '#574c3e')),
  ...CIVIC_BUILDINGS.map((b) => toRect(b, '#4c545e')),
  ...SADAR_BUILDINGS.map((b) => toRect(b, '#5c4a45')),
  ...ADHARTAL_BUILDINGS.map((b) => toRect(b, '#52524c')),
  // Hero architectural footprints
  {
    x: CIVIC_CENTER.x + SAMDARIYA_MALL_LOCAL.x,
    z: CIVIC_CENTER.z + SAMDARIYA_MALL_LOCAL.z,
    w: SAMDARIYA_MALL_LOCAL.width,
    d: SAMDARIYA_MALL_LOCAL.depth,
    rotY: 0,
    color: '#3b82f6',
  },
  {
    x: CIVIC_CENTER.x + JDA_OFFICE_LOCAL.x,
    z: CIVIC_CENTER.z + JDA_OFFICE_LOCAL.z,
    w: JDA_OFFICE_LOCAL.width,
    d: JDA_OFFICE_LOCAL.depth,
    rotY: 0,
    color: '#5f735e',
  },
  {
    x: SADAR_CENTER.x + CANTONMENT_BUNGALOW_LOCAL.x,
    z: SADAR_CENTER.z + CANTONMENT_BUNGALOW_LOCAL.z,
    w: CANTONMENT_BUNGALOW_LOCAL.width,
    d: CANTONMENT_BUNGALOW_LOCAL.depth,
    rotY: 0,
    color: '#8f4f3c',
  },
  {
    x: MADAN_CENTER.x + MADAN_FORT_LOCAL.x,
    z: MADAN_CENTER.z + MADAN_FORT_LOCAL.z - 1.5,
    w: 15,
    d: 10.5,
    rotY: 0,
    color: '#9c8664',
  },
];

export const MAP_DISTRICT_LABELS: Array<{ name: string; x: number; z: number }> = [
  { name: 'GOL BAZAR', x: 0, z: -72 },
  { name: 'CIVIC CENTRE', x: CIVIC_CENTER.x, z: CIVIC_CENTER.z - 52 },
  { name: 'MADAN MAHAL HILLS', x: MADAN_CENTER.x, z: MADAN_CENTER.z - 54 },
  { name: 'SADAR CANTONMENT', x: SADAR_CENTER.x, z: SADAR_CENTER.z - 52 },
  { name: 'ADHARTAL', x: ADHARTAL_CENTER.x, z: ADHARTAL_CENTER.z - 56 },
];

/** Draw crisp vector glyph for any Jabalpur landmark icon. */
export function drawLandmarkGlyph(
  ctx: CanvasRenderingContext2D,
  kind: LandmarkIconKind,
  x: number,
  y: number,
  r: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  // Dark halo badge
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = '#141311';
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, r * 0.22);
  ctx.strokeStyle = color;
  ctx.stroke();

  ctx.fillStyle = color;
  const s = r * 0.46;
  if (kind === 'monument') {
    // Dome silhouette
    ctx.beginPath();
    ctx.arc(0, s * 0.1, s * 0.85, Math.PI, 0);
    ctx.lineTo(s * 0.85, s * 0.7);
    ctx.lineTo(-s * 0.85, s * 0.7);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'fort') {
    // Battlement keep
    ctx.fillRect(-s, -s * 0.4, s * 2, s * 1.1);
    ctx.fillRect(-s, -s * 0.9, s * 0.5, s * 0.5);
    ctx.fillRect(-s * 0.25, -s * 0.9, s * 0.5, s * 0.5);
    ctx.fillRect(s * 0.5, -s * 0.9, s * 0.5, s * 0.5);
  } else if (kind === 'rock') {
    // Balancing rock ovals
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.42, s * 0.9, s * 0.46, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, s * 0.48, s * 0.65, s * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'mall') {
    ctx.fillRect(-s * 0.78, -s * 0.78, s * 1.56, s * 1.56);
    ctx.fillStyle = '#141311';
    ctx.fillRect(-s * 0.38, -s * 0.38, s * 0.76, s * 0.76);
  } else if (kind === 'clock') {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#141311';
    ctx.lineWidth = Math.max(1.2, r * 0.14);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -s * 0.52);
    ctx.moveTo(0, 0);
    ctx.lineTo(s * 0.42, 0);
    ctx.stroke();
  } else if (kind === 'lake') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s, 0, 0, s);
    ctx.quadraticCurveTo(-s, 0, 0, -s);
    ctx.fill();
  } else if (kind === 'plaza') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s, 0);
    ctx.lineTo(0, s);
    ctx.lineTo(-s, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    // Circular market ring
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.72, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(1.6, r * 0.2);
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  ctx.restore();
}

export interface DrawWorldOptions {
  /** Pixels per world meter */
  scale: number;
  /** Whether to draw district & landmark text labels */
  showLabels: boolean;
  /** Active GPS route waypoints in world space */
  routeWaypoints?: Array<{ x: number; z: number }>;
  /** Highlighted destination ID */
  activeDestinationId?: string | null;
  /** Counter-rotation applied to upright icons/text when radar rotates */
  uprightRotationRad?: number;
  /** Base landmark icon radius in pixels */
  iconRadius?: number;
  /** Player world pos (used on full map or if needed) */
  hoveredDest?: GpsDestination | null;
}

/**
 * Draw the entire exact Jabalpur world geometry in world coordinates
 * (caller must already apply center translation + rotation + scale transform so 1 unit = 1 meter).
 */
export function drawJabalpurWorldGeometry(
  ctx: CanvasRenderingContext2D,
  opts: DrawWorldOptions,
): void {
  const { scale, showLabels, routeWaypoints, activeDestinationId, uprightRotationRad = 0, iconRadius = 9 } = opts;

  // --- Parks, Gardens & Granite Hill ---
  // Gol Bazar circular gardens
  ctx.fillStyle = '#2d4a2b';
  ctx.beginPath();
  ctx.arc(0, 0, GOL_BAZAR_CONFIG.lawnOuterRadius, 0, Math.PI * 2);
  ctx.fill();

  // Civic Centre Park
  ctx.fillRect(CIVIC_CENTER.x - 31, CIVIC_CENTER.z - 8, 22, 24);

  // Tagore Garden (Sadar)
  ctx.fillRect(
    SADAR_CENTER.x + TAGORE_GARDEN_LOCAL.x - TAGORE_GARDEN_LOCAL.width / 2,
    SADAR_CENTER.z + TAGORE_GARDEN_LOCAL.z - TAGORE_GARDEN_LOCAL.depth / 2,
    TAGORE_GARDEN_LOCAL.width,
    TAGORE_GARDEN_LOCAL.depth,
  );

  // Madan Mahal Granite Hill footprint
  ctx.fillStyle = '#4f4638';
  ctx.beginPath();
  ctx.arc(MADAN_CENTER.x + MADAN_FORT_LOCAL.x, MADAN_CENTER.z + MADAN_FORT_LOCAL.z - 2, 34, 0, Math.PI * 2);
  ctx.fill();

  // District paved plazas
  ctx.fillStyle = '#2a2926';
  ctx.fillRect(CIVIC_CENTER.x - 71, CIVIC_CENTER.z - 67, 142, 134);
  ctx.fillRect(SADAR_CENTER.x - 68, SADAR_CENTER.z - 66, 136, 132);
  ctx.fillRect(ADHARTAL_CENTER.x - 68, ADHARTAL_CENTER.z - 66, 136, 132);

  // Water bodies (Civic Centre pond & Adhartal Talab)
  ctx.fillStyle = '#1b6d85';
  ctx.beginPath();
  ctx.arc(CIVIC_CENTER.x - 20, CIVIC_CENTER.z + 4, 6.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(
    ADHARTAL_CENTER.x + ADHARTAL_TALAB_LOCAL.x - ADHARTAL_TALAB_LOCAL.width / 2,
    ADHARTAL_CENTER.z + ADHARTAL_TALAB_LOCAL.z - ADHARTAL_TALAB_LOCAL.depth / 2,
    ADHARTAL_TALAB_LOCAL.width,
    ADHARTAL_TALAB_LOCAL.depth,
  );

  // --- Exact Playable Roads & Highways ---
  const roadColor = '#7d7a72';
  const roadBorder = '#1f1d1a';

  const drawRoadLine = (x1: number, z1: number, x2: number, z2: number, width: number) => {
    ctx.lineCap = 'round';
    ctx.strokeStyle = roadBorder;
    ctx.lineWidth = width + 3.2;
    ctx.beginPath();
    ctx.moveTo(x1, z1);
    ctx.lineTo(x2, z2);
    ctx.stroke();

    ctx.strokeStyle = roadColor;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, z1);
    ctx.lineTo(x2, z2);
    ctx.stroke();
  };

  // Inter-district highways
  drawRoadLine(MARHATAL_LINK.startX, MARHATAL_LINK.startZ, MARHATAL_LINK.endX, MARHATAL_LINK.endZ, 12.4);
  for (const seg of JABALPUR_HIGHWAYS) {
    drawRoadLine(seg.startX, seg.startZ, seg.endX, seg.endZ, seg.width);
  }

  // Gol Bazar Ring Road (exact r = 57m, 12m wide) + cardinal park walks + radiating spurs
  ctx.strokeStyle = roadBorder;
  ctx.lineWidth = 15.2;
  ctx.beginPath();
  ctx.arc(0, 0, 57, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = roadColor;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(0, 0, 57, 0, Math.PI * 2);
  ctx.stroke();

  // Gol Bazar cardinal avenues
  drawRoadLine(0, -48, 0, 48, 9.5);
  drawRoadLine(-48, 0, 48, 0, 9.5);
  for (const rd of RADIATING_ROADS) {
    drawRoadLine(
      Math.sin(rd.angleRad) * 57,
      Math.cos(rd.angleRad) * 57,
      Math.sin(rd.angleRad) * 95,
      Math.cos(rd.angleRad) * 95,
      rd.width,
    );
  }

  // Civic Centre internal streets
  drawRoadLine(CIVIC_CENTER.x - 71, CIVIC_CENTER.z + 27, CIVIC_CENTER.x + 71, CIVIC_CENTER.z + 27, 12.4);
  drawRoadLine(CIVIC_CENTER.x - 4, CIVIC_CENTER.z - 64, CIVIC_CENTER.x - 4, CIVIC_CENTER.z + 67, 11.2);
  // Smart Parking lot
  ctx.fillStyle = '#48494b';
  ctx.fillRect(CIVIC_CENTER.x + 3, CIVIC_CENTER.z - 2.5, 28, 17);

  // Madan Mahal Deotal approach road + Balancing Rock spur + Fort stone ramp
  drawRoadLine(MADAN_CENTER.x - 58, MADAN_CENTER.z + 42, MADAN_CENTER.x + 58, MADAN_CENTER.z + 42, 12.4);
  drawRoadLine(MADAN_CENTER.x - 4, MADAN_CENTER.z + 39, MADAN_CENTER.x - 16, MADAN_CENTER.z + 22, 6.2);
  drawRoadLine(MADAN_CENTER.x + 4, MADAN_CENTER.z + 36, MADAN_CENTER.x + 4, MADAN_CENTER.z - 8, 6.8);
  // Fort summit terrace
  ctx.fillStyle = '#8b7b63';
  ctx.fillRect(MADAN_CENTER.x - 14, MADAN_CENTER.z - 36, 36, 28);

  // Sadar Main Street, Cross Road & Clock Tower roundabout
  drawRoadLine(SADAR_CENTER.x, SADAR_CENTER.z - 64, SADAR_CENTER.x, SADAR_CENTER.z + 64, 18);
  drawRoadLine(SADAR_CENTER.x - 64, SADAR_CENTER.z, SADAR_CENTER.x + 64, SADAR_CENTER.z, 14);
  ctx.fillStyle = '#7d7a72';
  ctx.beginPath();
  ctx.arc(SADAR_CENTER.x + SADAR_CLOCK_TOWER_LOCAL.x, SADAR_CENTER.z + SADAR_CLOCK_TOWER_LOCAL.z, 15.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d4a017';
  ctx.beginPath();
  ctx.arc(SADAR_CENTER.x + SADAR_CLOCK_TOWER_LOCAL.x, SADAR_CENTER.z + SADAR_CLOCK_TOWER_LOCAL.z, 5.8, 0, Math.PI * 2);
  ctx.fill();

  // Adhartal Main Road & Colony galis
  drawRoadLine(ADHARTAL_CENTER.x, ADHARTAL_CENTER.z - 65, ADHARTAL_CENTER.x, ADHARTAL_CENTER.z + 65, 16);
  drawRoadLine(ADHARTAL_CENTER.x - 64, ADHARTAL_CENTER.z - 3, ADHARTAL_CENTER.x, ADHARTAL_CENTER.z - 3, 8.5);
  drawRoadLine(ADHARTAL_CENTER.x - 32, ADHARTAL_CENTER.z - 46, ADHARTAL_CENTER.x - 32, ADHARTAL_CENTER.z + 48, 8);

  // --- Building Footprints ---
  for (const b of MAP_BUILDINGS) {
    ctx.save();
    ctx.translate(b.x, b.z);
    ctx.rotate(-b.rotY);
    ctx.fillStyle = b.color;
    ctx.fillRect(-b.w / 2, -b.d / 2, b.w, b.d);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = Math.max(0.6, 1 / scale);
    ctx.strokeRect(-b.w / 2, -b.d / 2, b.w, b.d);
    ctx.restore();
  }

  // Shaheed Smarak central dome circle
  ctx.fillStyle = '#e5dac3';
  ctx.beginPath();
  ctx.arc(0, 0, 16.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#964b32';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Balancing Rock marker rock outline
  ctx.fillStyle = '#9e9180';
  ctx.beginPath();
  ctx.arc(MADAN_CENTER.x + BALANCING_ROCK_LOCAL.x, MADAN_CENTER.z + BALANCING_ROCK_LOCAL.z, 5.2, 0, Math.PI * 2);
  ctx.fill();

  // --- Active GPS Route Polyline ---
  if (routeWaypoints && routeWaypoints.length >= 2) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Dark outline
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.lineWidth = Math.max(6, 7.5 / scale);
    ctx.beginPath();
    ctx.moveTo(routeWaypoints[0].x, routeWaypoints[0].z);
    for (let i = 1; i < routeWaypoints.length; i++) {
      ctx.lineTo(routeWaypoints[i].x, routeWaypoints[i].z);
    }
    ctx.stroke();

    // Vibrant GTA GPS amber/magenta line
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = Math.max(3.6, 4.4 / scale);
    ctx.beginPath();
    ctx.moveTo(routeWaypoints[0].x, routeWaypoints[0].z);
    for (let i = 1; i < routeWaypoints.length; i++) {
      ctx.lineTo(routeWaypoints[i].x, routeWaypoints[i].z);
    }
    ctx.stroke();
    ctx.restore();
  }

  // --- District Names (Full-screen map) ---
  if (showLabels && scale >= 0.45) {
    ctx.save();
    ctx.font = `700 ${Math.max(10, 11.5 / scale)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const lbl of MAP_DISTRICT_LABELS) {
      ctx.save();
      ctx.translate(lbl.x, lbl.z);
      ctx.rotate(uprightRotationRad);
      ctx.fillStyle = 'rgba(20, 19, 17, 0.72)';
      const w = ctx.measureText(lbl.name).width + 8 / scale;
      ctx.fillRect(-w / 2, -7 / scale, w, 14 / scale);
      ctx.fillStyle = '#e7e2d5';
      ctx.fillText(lbl.name, 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  // --- Landmark Icons (drawn upright in screen pixels!) ---
  const invScale = 1 / scale;
  for (const dest of GPS_DESTINATIONS) {
    const isActive = dest.id === activeDestinationId;
    const r = (isActive ? iconRadius * 1.28 : iconRadius) * invScale;

    ctx.save();
    ctx.translate(dest.x, dest.z);
    ctx.rotate(uprightRotationRad);
    drawLandmarkGlyph(ctx, dest.icon, 0, 0, r, isActive ? '#fde047' : dest.color);

    if (showLabels && scale >= 0.55) {
      ctx.font = `600 ${11 * invScale}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const labelY = r + 3 * invScale;
      ctx.lineWidth = 3 * invScale;
      ctx.strokeStyle = 'rgba(15, 14, 12, 0.9)';
      ctx.strokeText(dest.name, 0, labelY);
      ctx.fillStyle = isActive ? '#fef08a' : '#f5f2ea';
      ctx.fillText(dest.name, 0, labelY);
    }
    ctx.restore();
  }
}
