import { ADHARTAL_CENTER } from '../zones/adhartalData';
import { MADAN_CENTER } from '../zones/madanMahalData';
import { CIVIC_BEARING_RAD, CIVIC_ORIGIN } from '../zones/roadNetworkData';
import { SADAR_CENTER } from '../zones/sadarData';

/**
 * Exact playable road-network graph & A* GPS pathfinding engine for GTA Jabalpur.
 * Every node and edge aligns 1:1 with actual walkable/drivable roads, ring road lanes,
 * park pathways, ramp approaches, and inter-district highways inside the 3D world.
 */

export type GpsDestinationId =
  | 'gol_bazar'
  | 'shaheed_smarak'
  | 'civic_centre'
  | 'samdariya_mall'
  | 'madan_mahal'
  | 'balancing_rock'
  | 'sadar'
  | 'adhartal';

export type LandmarkIconKind =
  | 'circle'
  | 'monument'
  | 'plaza'
  | 'mall'
  | 'fort'
  | 'rock'
  | 'clock'
  | 'lake';

export interface GpsDestination {
  id: GpsDestinationId;
  name: string;
  subtitle: string;
  icon: LandmarkIconKind;
  color: string;
  nodeId: string;
  x: number;
  z: number;
}

export interface RoadGraphNode {
  id: string;
  x: number;
  z: number;
  label?: string;
}

interface AdjacencyEntry {
  to: string;
  weight: number;
}

export interface GpsRouteResult {
  destinationId: GpsDestinationId;
  waypoints: Array<{ x: number; z: number }>;
  totalDistanceM: number;
  remainingDistanceM: number;
  guidance: string;
  turnKind: 'straight' | 'left' | 'right' | 'uturn' | 'arrive';
  arrived: boolean;
}

// --- Build exact 3D-world-aligned nodes & edges ---
const NODES_MAP = new Map<string, RoadGraphNode>();
const ADJ = new Map<string, AdjacencyEntry[]>();

function addNode(id: string, x: number, z: number, label?: string): void {
  NODES_MAP.set(id, { id, x, z, label });
  if (!ADJ.has(id)) ADJ.set(id, []);
}

function connect(a: string, b: string, weightMult = 1): void {
  const na = NODES_MAP.get(a);
  const nb = NODES_MAP.get(b);
  if (!na || !nb) return;
  const dist = Math.hypot(na.x - nb.x, na.z - nb.z) * weightMult;
  ADJ.get(a)!.push({ to: b, weight: dist });
  ADJ.get(b)!.push({ to: a, weight: dist });
}

// 1. Gol Bazar Ring Road (r = 57m) — 12 evenly spaced nodes + exact connectors for S (0), ESE (civic), N (PI)
const RING_R = 57;
const RING_ANGLES = [
  { id: 'gb_r_s', a: 0 }, // South exit to Madan Mahal
  { id: 'gb_r_sse', a: 0.55 },
  { id: 'gb_r_civic', a: CIVIC_BEARING_RAD }, // Exact ESE exit to Civic Centre!
  { id: 'gb_r_e', a: Math.PI / 2 },
  { id: 'gb_r_ne', a: Math.PI * 0.72 },
  { id: 'gb_r_n', a: Math.PI }, // Exact North exit to Adhartal!
  { id: 'gb_r_nw', a: -Math.PI * 0.75 },
  { id: 'gb_r_w', a: -Math.PI / 2 },
  { id: 'gb_r_sw', a: -Math.PI * 0.25 },
].sort((u, v) => u.a - v.a);

RING_ANGLES.forEach(({ id, a }) => {
  addNode(id, Math.sin(a) * RING_R, Math.cos(a) * RING_R);
});
for (let i = 0; i < RING_ANGLES.length; i++) {
  connect(RING_ANGLES[i].id, RING_ANGLES[(i + 1) % RING_ANGLES.length].id);
}

// Shaheed Smarak inner parikrama walkways (cardinal gates -> memorial)
addNode('sm_s', 0, 22, 'Shaheed Smarak');
addNode('sm_n', 0, -22);
addNode('sm_e', 22, 0);
addNode('sm_w', -22, 0);
connect('gb_r_s', 'sm_s');
connect('gb_r_n', 'sm_n');
connect('gb_r_e', 'sm_e');
connect('gb_r_w', 'sm_w');
connect('sm_s', 'sm_e');
connect('sm_e', 'sm_n');
connect('sm_n', 'sm_w');
connect('sm_w', 'sm_s');

// 2. Gol Bazar radiating mouths & Marhatal Link Boulevard <-> Civic Centre
const civicMouthX = Math.sin(CIVIC_BEARING_RAD) * 82;
const civicMouthZ = Math.cos(CIVIC_BEARING_RAD) * 82;
addNode('gb_out_civic', civicMouthX, civicMouthZ);
connect('gb_r_civic', 'gb_out_civic');

const ccX = CIVIC_ORIGIN.x;
const ccZ = CIVIC_ORIGIN.z;
addNode('cc_west', ccX - 68, ccZ + 27);
addNode('cc_main', ccX - 4, ccZ + 27, 'Civic Centre');
addNode('cc_east', ccX + 17, ccZ + 27);
addNode('cc_park_n', ccX - 4, ccZ + 6);
addNode('cc_mall', ccX + 17, ccZ + 6, 'Samdariya Mall');
addNode('cc_south', ccX - 4, ccZ + 64);

connect('gb_out_civic', 'cc_west');
connect('cc_west', 'cc_main');
connect('cc_main', 'cc_east');
connect('cc_east', 'cc_mall');
connect('cc_main', 'cc_park_n');
connect('cc_park_n', 'cc_mall');
connect('cc_main', 'cc_south');

// 3. Gol Bazar South <-> Madan Mahal Fort & Balancing Rock (Wright Town Road)
const mmX = MADAN_CENTER.x;
const mmZ = MADAN_CENTER.z;
addNode('gb_out_s', 0, 82);
addNode('mm_east', mmX + 56, mmZ + 42);
addNode('mm_base', mmX + 4, mmZ + 42);
addNode('mm_br_spur', mmX - 10, mmZ + 28, 'Balancing Rock');
addNode('mm_ramp_bot', mmX + 4, mmZ + 32);
addNode('mm_summit', mmX + 4, mmZ - 8, 'Madan Mahal Fort');

connect('gb_r_s', 'gb_out_s');
connect('gb_out_s', 'mm_east');
connect('mm_east', 'mm_base');
connect('mm_base', 'mm_ramp_bot');
connect('mm_base', 'mm_br_spur');
connect('mm_ramp_bot', 'mm_summit');

// 4. Civic Centre South <-> Sadar Bazar (Russel Chowk–Sadar Road)
const sdX = SADAR_CENTER.x;
const sdZ = SADAR_CENTER.z;
addNode('sd_north', sdX, sdZ - 62);
addNode('sd_rb_n', sdX, sdZ - 11.5);
addNode('sd_rb_e', sdX + 11.5, sdZ);
addNode('sd_rb_w', sdX - 11.5, sdZ);
addNode('sd_rb_s', sdX, sdZ + 11.5);
addNode('sd_main', sdX, sdZ + 22, 'Sadar Bazar');
addNode('sd_south', sdX, sdZ + 48);

connect('cc_south', 'sd_north');
connect('sd_north', 'sd_rb_n');
connect('sd_rb_n', 'sd_rb_e');
connect('sd_rb_e', 'sd_rb_s');
connect('sd_rb_s', 'sd_rb_w');
connect('sd_rb_w', 'sd_rb_n');
connect('sd_rb_s', 'sd_main');
connect('sd_main', 'sd_south');

// 5. Gol Bazar North <-> Adhartal & Talab (Damoh Naka–Adhartal Rd / NH-30)
const adX = ADHARTAL_CENTER.x;
const adZ = ADHARTAL_CENTER.z;
addNode('gb_out_n', 0, -82);
addNode('ad_south', adX, adZ + 62);
addNode('ad_bazaar', adX, adZ + 8, 'Adhartal');
addNode('ad_gali', adX, adZ - 3);
addNode('ad_north', adX, adZ - 42);
addNode('ad_colony', adX - 32, adZ - 3);

connect('gb_r_n', 'gb_out_n');
connect('gb_out_n', 'ad_south');
connect('ad_south', 'ad_bazaar');
connect('ad_bazaar', 'ad_gali');
connect('ad_gali', 'ad_north');
connect('ad_gali', 'ad_colony');

export const ROAD_GRAPH_NODES: RoadGraphNode[] = Array.from(NODES_MAP.values());

export const GPS_DESTINATIONS: GpsDestination[] = [
  { id: 'gol_bazar', name: 'Gol Bazar', subtitle: 'Circular Market Ring', icon: 'circle', color: '#f59e0b', nodeId: 'gb_r_s', x: 0, z: RING_R },
  { id: 'shaheed_smarak', name: 'Shaheed Smarak', subtitle: 'Memorial Pavilion', icon: 'monument', color: '#fbbf24', nodeId: 'sm_s', x: 0, z: 22 },
  { id: 'civic_centre', name: 'Civic Centre', subtitle: 'Commercial Plaza & Chaupati', icon: 'plaza', color: '#38bdf8', nodeId: 'cc_main', x: ccX - 4, z: ccZ + 27 },
  { id: 'samdariya_mall', name: 'Samdariya Mall', subtitle: 'Multiplex & Smart Parking', icon: 'mall', color: '#0ea5e9', nodeId: 'cc_mall', x: ccX + 17, z: ccZ + 6 },
  { id: 'madan_mahal', name: 'Madan Mahal Fort', subtitle: '1116 AD Gond Fortress', icon: 'fort', color: '#10b981', nodeId: 'mm_summit', x: mmX + 4, z: mmZ - 8 },
  { id: 'balancing_rock', name: 'Balancing Rock', subtitle: 'Deotal Granite Monolith', icon: 'rock', color: '#84cc16', nodeId: 'mm_br_spur', x: mmX - 10, z: mmZ + 28 },
  { id: 'sadar', name: 'Sadar', subtitle: 'Clock Tower & Tagore Garden', icon: 'clock', color: '#fb7185', nodeId: 'sd_main', x: sdX, z: sdZ + 22 },
  { id: 'adhartal', name: 'Adhartal', subtitle: 'NH-30 Bazaar & Talab Ghat', icon: 'lake', color: '#a78bfa', nodeId: 'ad_bazaar', x: adX, z: adZ + 8 },
];

export function getGpsDestination(id: GpsDestinationId): GpsDestination {
  return GPS_DESTINATIONS.find((d) => d.id === id) ?? GPS_DESTINATIONS[0];
}

/** Find nearest road node to any world (x, z) point. */
function findNearestNodeId(x: number, z: number): string {
  let bestId = 'gb_r_s';
  let bestDistSq = Infinity;
  NODES_MAP.forEach((n, id) => {
    const dx = n.x - x;
    const dz = n.z - z;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestId = id;
    }
  });
  return bestId;
}

/** Shortest perpendicular distance from point (px, pz) to polyline. */
export function distanceToRoute(
  px: number,
  pz: number,
  waypoints: Array<{ x: number; z: number }>,
): number {
  if (waypoints.length === 0) return Infinity;
  if (waypoints.length === 1) return Math.hypot(px - waypoints[0].x, pz - waypoints[0].z);

  let minD = Infinity;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const lenSq = abx * abx + abz * abz;
    const t = lenSq > 1e-4 ? Math.max(0, Math.min(1, ((px - a.x) * abx + (pz - a.z) * abz) / lenSq)) : 0;
    const cx = a.x + abx * t;
    const cz = a.z + abz * t;
    const d = Math.hypot(px - cx, pz - cz);
    if (d < minD) minD = d;
  }
  return minD;
}

/** Sum polyline length in meters. */
function computePathLength(pts: Array<{ x: number; z: number }>): number {
  let len = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    len += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z);
  }
  return len;
}

/** Compute cardinal compass word from a vector (dx = East, dz = South). */
function cardinalDirection(dx: number, dz: number): string {
  const angle = Math.atan2(dx, -dz); // 0 = North, +PI/2 = East
  const deg = ((angle * 180) / Math.PI + 360) % 360;
  if (deg < 22.5 || deg >= 337.5) return 'North';
  if (deg < 67.5) return 'NE';
  if (deg < 112.5) return 'East';
  if (deg < 157.5) return 'SE';
  if (deg < 202.5) return 'South';
  if (deg < 247.5) return 'SW';
  if (deg < 292.5) return 'West';
  return 'NW';
}

/**
 * Compute A* optimal walkable/drivable route from live player position (px, pz)
 * along actual Jabalpur road network edges to the selected destination.
 */
export function findGpsRoute(
  px: number,
  pz: number,
  forwardX: number,
  forwardZ: number,
  destinationId: GpsDestinationId,
): GpsRouteResult {
  const dest = getGpsDestination(destinationId);
  const directDist = Math.hypot(dest.x - px, dest.z - pz);

  if (directDist <= 14) {
    return {
      destinationId,
      waypoints: [{ x: px, z: pz }, { x: dest.x, z: dest.z }],
      totalDistanceM: directDist,
      remainingDistanceM: directDist,
      guidance: `Arrived at ${dest.name}`,
      turnKind: 'arrive',
      arrived: true,
    };
  }

  const startId = findNearestNodeId(px, pz);
  const goalId = dest.nodeId;

  // Classic A* over road graph
  const openSet = new Set<string>([startId]);
  const cameFrom = new Map<string, string>();
  const gScore = new Map<string, number>([[startId, 0]]);
  const goalNode = NODES_MAP.get(goalId)!;
  const fScore = new Map<string, number>([
    [startId, Math.hypot(NODES_MAP.get(startId)!.x - goalNode.x, NODES_MAP.get(startId)!.z - goalNode.z)],
  ]);

  while (openSet.size > 0) {
    let current = '';
    let bestF = Infinity;
    openSet.forEach((id) => {
      const f = fScore.get(id) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        current = id;
      }
    });

    if (current === goalId) break;
    openSet.delete(current);

    const neighbors = ADJ.get(current) ?? [];
    for (const edge of neighbors) {
      const tentativeG = (gScore.get(current) ?? Infinity) + edge.weight;
      if (tentativeG < (gScore.get(edge.to) ?? Infinity)) {
        cameFrom.set(edge.to, current);
        gScore.set(edge.to, tentativeG);
        const nb = NODES_MAP.get(edge.to)!;
        const h = Math.hypot(nb.x - goalNode.x, nb.z - goalNode.z);
        fScore.set(edge.to, tentativeG + h);
        openSet.add(edge.to);
      }
    }
  }

  // Reconstruct node sequence
  const nodeIds: string[] = [];
  let cur: string | undefined = goalId;
  while (cur) {
    nodeIds.unshift(cur);
    cur = cameFrom.get(cur);
  }

  const waypoints: Array<{ x: number; z: number }> = [{ x: px, z: pz }];
  for (let i = 0; i < nodeIds.length; i++) {
    const n = NODES_MAP.get(nodeIds[i]);
    if (!n) continue;
    // Skip redundant start node if player is already past it toward node 1
    if (i === 0 && nodeIds.length > 1) {
      const n1 = NODES_MAP.get(nodeIds[1])!;
      const dPlayerToN1 = Math.hypot(n1.x - px, n1.z - pz);
      const dN0ToN1 = Math.hypot(n1.x - n.x, n1.z - n.z);
      if (dPlayerToN1 < dN0ToN1) continue;
    }
    waypoints.push({ x: n.x, z: n.z });
  }

  const totalDist = computePathLength(waypoints);

  // Determine immediate directional turn guidance relative to player's current facing vector
  const next = waypoints[Math.min(1, waypoints.length - 1)];
  const dx = next.x - px;
  const dz = next.z - pz;
  const segLen = Math.hypot(dx, dz) || 1;
  const tx = dx / segLen;
  const tz = dz / segLen;

  const fwdLen = Math.hypot(forwardX, forwardZ) || 1;
  const fx = forwardX / fwdLen;
  const fz = forwardZ / fwdLen;

  // 2D cross product (Y-up world: +X East, +Z South) => fx*tz - fz*tx > 0 means target is to the RIGHT
  const dot = fx * tx + fz * tz;
  const cross = fx * tz - fz * tx;
  const dirWord = cardinalDirection(dx, dz);

  let turnKind: GpsRouteResult['turnKind'] = 'straight';
  let guidance = `Head ${dirWord} toward ${dest.name}`;
  if (destinationId === 'madan_mahal' && Math.hypot(px - (mmX + 4), pz - (mmZ + 32)) < 16) {
    guidance = 'Ascend stone ramp to Fort';
  } else if (dot < -0.35) {
    turnKind = 'uturn';
    guidance = `Turn around · Head ${dirWord}`;
  } else if (cross > 0.42) {
    turnKind = 'right';
    guidance = `Turn right · ${dirWord}`;
  } else if (cross < -0.42) {
    turnKind = 'left';
    guidance = `Turn left · ${dirWord}`;
  } else {
    guidance = `Continue ${dirWord}`;
  }

  return {
    destinationId,
    waypoints,
    totalDistanceM: totalDist,
    remainingDistanceM: totalDist,
    guidance,
    turnKind,
    arrived: false,
  };
}

export function formatDistance(meters: number): string {
  if (meters >= 1000) return `${(meters / 1000).toFixed(2)} km`;
  return `${Math.max(0, Math.round(meters))} m`;
}
