import { ADHARTAL_CENTER } from '../zones/adhartalData';
import { CIVIC_ORIGIN } from '../zones/roadNetworkData';
import { BALANCING_ROCK_LOCAL, MADAN_CENTER, MADAN_FORT_LOCAL } from '../zones/madanMahalData';
import { SADAR_CENTER } from '../zones/sadarData';
import type {
  InteractiveNpcSpec,
  PedestrianAppearance,
  PedestrianPath,
  PedestrianSpawnSpec,
  Waypoint,
} from './types';

/**
 * Sidewalk, promenade, and crosswalk pedestrian paths + neighborhood-authentic Indian
 * character appearances + 8 interactive Jabalpur NPCs spread across all 5 districts.
 */

function circlePts(cx: number, cz: number, r: number, count: number): Waypoint[] {
  const out: Waypoint[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    out.push({ x: cx + Math.sin(a) * r, z: cz + Math.cos(a) * r });
  }
  return out;
}

const ccX = CIVIC_ORIGIN.x;
const ccZ = CIVIC_ORIGIN.z;
const sdX = SADAR_CENTER.x;
const sdZ = SADAR_CENTER.z;
const adX = ADHARTAL_CENTER.x;
const adZ = ADHARTAL_CENTER.z;
const mmX = MADAN_CENTER.x;
const mmZ = MADAN_CENTER.z;

export const PEDESTRIAN_PATHS: PedestrianPath[] = [
  // Gol Bazar inner promenade (R = 48.8m — clear of trees at 47.4m & road at 51m!)
  {
    id: 'ped_gb_prom',
    district: 'gol_bazar',
    closed: true,
    waypoints: circlePts(0, 0, 48.8, 32),
  },
  // Gol Bazar outer market sidewalk (R = 64.9m — clear of road at 63m & vendor stalls at 66.8m!)
  {
    id: 'ped_gb_market',
    district: 'gol_bazar',
    closed: true,
    waypoints: circlePts(0, 0, 64.9, 36),
  },
  // Gol Bazar Shaheed Smarak parikrama walk (R = 20.0m — inside benches at 20.8m)
  {
    id: 'ped_gb_smarak',
    district: 'gol_bazar',
    closed: true,
    waypoints: circlePts(0, 0, 19.3, 20),
  },
  // Gol Bazar South zebra crosswalk (connects inner promenade <-> outer market across signalized road!)
  {
    id: 'ped_gb_cross_s',
    district: 'gol_bazar',
    closed: false,
    waypoints: [
      { x: -1.8, z: 48.6 },
      { x: -1.8, z: 51.4 },
      { x: -1.8, z: 62.8 },
      { x: -1.8, z: 65.2 },
    ],
    crossings: [{ fromIndex: 1, toIndex: 2, signalId: 'sig_gb_south', safeAxis: 'A' }],
  },
  // Civic Centre Mall & Smart Parking sidewalk promenade
  {
    id: 'ped_cc_mall',
    district: 'civic_centre',
    closed: true,
    waypoints: [
      { x: ccX - 2, z: ccZ + 17.5 },
      { x: ccX + 34, z: ccZ + 17.5 },
      { x: ccX + 34, z: ccZ - 8.5 },
      { x: ccX - 2, z: ccZ - 8.5 },
    ],
  },
  // Civic Centre Chaupati food street walkway
  {
    id: 'ped_cc_chaupati',
    district: 'civic_centre',
    closed: false,
    waypoints: [
      { x: ccX - 41.5, z: ccZ + 10 },
      { x: ccX - 41.5, z: ccZ + 36 },
      { x: ccX - 22, z: ccZ + 37.5 },
    ],
  },
  // Civic Centre Main Road crosswalk
  {
    id: 'ped_cc_cross',
    district: 'civic_centre',
    closed: false,
    waypoints: [
      { x: ccX - 8, z: ccZ + 19.5 },
      { x: ccX - 8, z: ccZ + 22.0 },
      { x: ccX - 8, z: ccZ + 32.5 },
      { x: ccX - 8, z: ccZ + 35.2 },
    ],
    crossings: [{ fromIndex: 1, toIndex: 2, signalId: 'sig_cc_main', safeAxis: 'A' }],
  },
  // Sadar Main Street West sidewalk (outside Indian Coffee House & Chaupati)
  {
    id: 'ped_sd_west',
    district: 'sadar',
    closed: false,
    waypoints: [
      { x: sdX - 15.6, z: sdZ + 44 },
      { x: sdX - 15.6, z: sdZ + 16 },
      { x: sdX - 15.6, z: sdZ - 14 },
    ],
  },
  // Sadar Main Street East sidewalk (outside Jain Sweets & Tagore Garden)
  {
    id: 'ped_sd_east',
    district: 'sadar',
    closed: false,
    waypoints: [
      { x: sdX + 15.6, z: sdZ + 44 },
      { x: sdX + 15.6, z: sdZ + 12 },
      { x: sdX + 15.6, z: sdZ - 12 },
    ],
  },
  // Sadar crosswalk
  {
    id: 'ped_sd_cross',
    district: 'sadar',
    closed: false,
    waypoints: [
      { x: sdX - 10.5, z: sdZ + 16.5 },
      { x: sdX - 8.2, z: sdZ + 16.5 },
      { x: sdX + 8.2, z: sdZ + 16.5 },
      { x: sdX + 10.5, z: sdZ + 16.5 },
    ],
    crossings: [{ fromIndex: 1, toIndex: 2, signalId: 'sig_sd_south', safeAxis: 'A' }],
  },
  // Adhartal bazaar & Talab lakeside ghat walk
  {
    id: 'ped_ad_talab',
    district: 'adhartal',
    closed: false,
    waypoints: [
      { x: adX + 14.0, z: adZ + 14 },
      { x: adX + 14.0, z: adZ - 16 },
      { x: adX + 14.0, z: adZ - 32 },
    ],
  },
  // Adhartal West commercial sidewalk
  {
    id: 'ped_ad_west',
    district: 'adhartal',
    closed: false,
    waypoints: [
      { x: adX - 11.2, z: adZ + 38 },
      { x: adX - 11.2, z: adZ + 4 },
      { x: adX - 11.2, z: adZ - 32 },
    ],
  },
  // Madan Mahal tourists strolling near Balancing Rock viewpoint
  {
    id: 'ped_mm_rock',
    district: 'madan_mahal',
    closed: false,
    waypoints: [
      { x: mmX + BALANCING_ROCK_LOCAL.x + 12, z: mmZ + BALANCING_ROCK_LOCAL.z + 10 },
      { x: mmX + BALANCING_ROCK_LOCAL.x + 9, z: mmZ + BALANCING_ROCK_LOCAL.z - 2 },
      { x: mmX + BALANCING_ROCK_LOCAL.x + 13, z: mmZ + BALANCING_ROCK_LOCAL.z - 9 },
    ],
  },
  // Madan Mahal Fort summit viewpoint stroll
  {
    id: 'ped_mm_fort',
    district: 'madan_mahal',
    closed: false,
    waypoints: [
      { x: mmX + MADAN_FORT_LOCAL.x - 5, z: mmZ + MADAN_FORT_LOCAL.z + 7 },
      { x: mmX + MADAN_FORT_LOCAL.x + 5, z: mmZ + MADAN_FORT_LOCAL.z + 7 },
      { x: mmX + MADAN_FORT_LOCAL.x + 7, z: mmZ + MADAN_FORT_LOCAL.z + 2 },
    ],
  },
];

export const PEDESTRIAN_PATH_MAP = new Map(PEDESTRIAN_PATHS.map((p) => [p.id, p]));

const SKIN_TONES = ['#a87046', '#c08b60', '#96613b', '#b87f54'];
const APPEARANCE_PRESETS: PedestrianAppearance[] = [
  { skin: SKIN_TONES[0], top: '#f59e0b', bottom: '#1e3a5f', hair: '#1c1917', style: 'kurta', accent: '#fef3c7' },
  { skin: SKIN_TONES[1], top: '#e11d48', bottom: '#be123c', hair: '#18181b', style: 'saree', accent: '#fde047', hasBag: true },
  { skin: SKIN_TONES[2], top: '#2563eb', bottom: '#334155', hair: '#1c1917', style: 'casual' },
  { skin: SKIN_TONES[3], top: '#16a34a', bottom: '#f8fafc', hair: '#27272a', style: 'kurta', accent: '#dcfce7', hasBag: true },
  { skin: SKIN_TONES[1], top: '#7c3aed', bottom: '#f1f5f9', hair: '#1c1917', style: 'saree', accent: '#f5d0fe' },
  { skin: SKIN_TONES[0], top: '#f8fafc', bottom: '#475569', hair: '#3f3f46', style: 'shopper', hasBag: true },
  { skin: SKIN_TONES[2], top: '#ea580c', bottom: '#1e293b', hair: '#18181b', style: 'tourist', hasCap: true, hasBag: true },
  { skin: SKIN_TONES[3], top: '#0284c7', bottom: '#3f3f46', hair: '#1c1917', style: 'casual', hasBag: true },
];

export const PEDESTRIAN_SPAWNS: PedestrianSpawnSpec[] = [
  // --- GOL BAZAR (Busy commercial ring & Shaheed Smarak visitors: 13 walkers) ---
  { id: 'pd_gb_1', pathId: 'ped_gb_prom', startIndex: 0, startT: 0.2, direction: 1, walkSpeed: 1.45, district: 'gol_bazar', appearance: APPEARANCE_PRESETS[0] },
  { id: 'pd_gb_2', pathId: 'ped_gb_prom', startIndex: 8, startT: 0.5, direction: -1, walkSpeed: 1.35, district: 'gol_bazar', appearance: APPEARANCE_PRESETS[1] },
  { id: 'pd_gb_3', pathId: 'ped_gb_prom', startIndex: 17, startT: 0.1, direction: 1, walkSpeed: 1.5, district: 'gol_bazar', appearance: APPEARANCE_PRESETS[2] },
  { id: 'pd_gb_4', pathId: 'ped_gb_prom', startIndex: 25, startT: 0.6, direction: -1, walkSpeed: 1.4, district: 'gol_bazar', appearance: APPEARANCE_PRESETS[4] },
  { id: 'pd_gb_5', pathId: 'ped_gb_market', startIndex: 2, startT: 0.3, direction: 1, walkSpeed: 1.32, district: 'gol_bazar', appearance: APPEARANCE_PRESETS[5] },
  { id: 'pd_gb_6', pathId: 'ped_gb_market', startIndex: 9, startT: 0.2, direction: -1, walkSpeed: 1.48, district: 'gol_bazar', appearance: APPEARANCE_PRESETS[3] },
  { id: 'pd_gb_7', pathId: 'ped_gb_market', startIndex: 16, startT: 0.7, direction: 1, walkSpeed: 1.3, district: 'gol_bazar', appearance: APPEARANCE_PRESETS[1] },
  { id: 'pd_gb_8', pathId: 'ped_gb_market', startIndex: 23, startT: 0.1, direction: -1, walkSpeed: 1.52, district: 'gol_bazar', appearance: APPEARANCE_PRESETS[7] },
  { id: 'pd_gb_9', pathId: 'ped_gb_market', startIndex: 31, startT: 0.5, direction: 1, walkSpeed: 1.38, district: 'gol_bazar', appearance: APPEARANCE_PRESETS[0] },
  { id: 'pd_gb_10', pathId: 'ped_gb_smarak', startIndex: 0, startT: 0.2, direction: 1, walkSpeed: 1.15, district: 'gol_bazar', appearance: APPEARANCE_PRESETS[6] },
  { id: 'pd_gb_11', pathId: 'ped_gb_smarak', startIndex: 10, startT: 0.4, direction: -1, walkSpeed: 1.18, district: 'gol_bazar', appearance: APPEARANCE_PRESETS[4] },
  { id: 'pd_gb_12', pathId: 'ped_gb_cross_s', startIndex: 0, startT: 0.0, direction: 1, walkSpeed: 1.42, district: 'gol_bazar', appearance: APPEARANCE_PRESETS[5] },
  { id: 'pd_gb_13', pathId: 'ped_gb_cross_s', startIndex: 3, startT: 0.0, direction: -1, walkSpeed: 1.36, district: 'gol_bazar', appearance: APPEARANCE_PRESETS[2] },

  // --- CIVIC CENTRE (Shoppers & Chaupati visitors: 7 walkers) ---
  { id: 'pd_cc_1', pathId: 'ped_cc_mall', startIndex: 0, startT: 0.2, direction: 1, walkSpeed: 1.42, district: 'civic_centre', appearance: APPEARANCE_PRESETS[5] },
  { id: 'pd_cc_2', pathId: 'ped_cc_mall', startIndex: 2, startT: 0.4, direction: -1, walkSpeed: 1.38, district: 'civic_centre', appearance: APPEARANCE_PRESETS[1] },
  { id: 'pd_cc_3', pathId: 'ped_cc_mall', startIndex: 1, startT: 0.7, direction: 1, walkSpeed: 1.5, district: 'civic_centre', appearance: APPEARANCE_PRESETS[7] },
  { id: 'pd_cc_4', pathId: 'ped_cc_chaupati', startIndex: 0, startT: 0.2, direction: 1, walkSpeed: 1.3, district: 'civic_centre', appearance: APPEARANCE_PRESETS[0] },
  { id: 'pd_cc_5', pathId: 'ped_cc_chaupati', startIndex: 1, startT: 0.5, direction: -1, walkSpeed: 1.25, district: 'civic_centre', appearance: APPEARANCE_PRESETS[4] },
  { id: 'pd_cc_6', pathId: 'ped_cc_cross', startIndex: 0, startT: 0.0, direction: 1, walkSpeed: 1.45, district: 'civic_centre', appearance: APPEARANCE_PRESETS[2] },
  { id: 'pd_cc_7', pathId: 'ped_cc_cross', startIndex: 3, startT: 0.0, direction: -1, walkSpeed: 1.35, district: 'civic_centre', appearance: APPEARANCE_PRESETS[3] },

  // --- SADAR BAZAR (Cantonment shopping street: 6 walkers) ---
  { id: 'pd_sd_1', pathId: 'ped_sd_west', startIndex: 0, startT: 0.2, direction: 1, walkSpeed: 1.36, district: 'sadar', appearance: APPEARANCE_PRESETS[2] },
  { id: 'pd_sd_2', pathId: 'ped_sd_west', startIndex: 1, startT: 0.4, direction: -1, walkSpeed: 1.42, district: 'sadar', appearance: APPEARANCE_PRESETS[1] },
  { id: 'pd_sd_3', pathId: 'ped_sd_east', startIndex: 0, startT: 0.3, direction: 1, walkSpeed: 1.4, district: 'sadar', appearance: APPEARANCE_PRESETS[5] },
  { id: 'pd_sd_4', pathId: 'ped_sd_east', startIndex: 1, startT: 0.6, direction: -1, walkSpeed: 1.3, district: 'sadar', appearance: APPEARANCE_PRESETS[0] },
  { id: 'pd_sd_5', pathId: 'ped_sd_cross', startIndex: 0, startT: 0.0, direction: 1, walkSpeed: 1.4, district: 'sadar', appearance: APPEARANCE_PRESETS[4] },
  { id: 'pd_sd_6', pathId: 'ped_sd_cross', startIndex: 3, startT: 0.0, direction: -1, walkSpeed: 1.38, district: 'sadar', appearance: APPEARANCE_PRESETS[7] },

  // --- ADHARTAL (Lakeside & local bazaar: 5 walkers) ---
  { id: 'pd_ad_1', pathId: 'ped_ad_talab', startIndex: 0, startT: 0.1, direction: 1, walkSpeed: 1.28, district: 'adhartal', appearance: APPEARANCE_PRESETS[0] },
  { id: 'pd_ad_2', pathId: 'ped_ad_talab', startIndex: 1, startT: 0.4, direction: -1, walkSpeed: 1.22, district: 'adhartal', appearance: APPEARANCE_PRESETS[1] },
  { id: 'pd_ad_3', pathId: 'ped_ad_west', startIndex: 0, startT: 0.2, direction: 1, walkSpeed: 1.38, district: 'adhartal', appearance: APPEARANCE_PRESETS[3] },
  { id: 'pd_ad_4', pathId: 'ped_ad_west', startIndex: 1, startT: 0.5, direction: -1, walkSpeed: 1.44, district: 'adhartal', appearance: APPEARANCE_PRESETS[2] },
  { id: 'pd_ad_5', pathId: 'ped_ad_west', startIndex: 2, startT: 0.0, direction: -1, walkSpeed: 1.32, district: 'adhartal', appearance: APPEARANCE_PRESETS[5] },

  // --- MADAN MAHAL (Tourists near Balancing Rock & Fort summit: 4 walkers) ---
  { id: 'pd_mm_1', pathId: 'ped_mm_rock', startIndex: 0, startT: 0.2, direction: 1, walkSpeed: 1.15, district: 'madan_mahal', appearance: APPEARANCE_PRESETS[6] },
  { id: 'pd_mm_2', pathId: 'ped_mm_rock', startIndex: 1, startT: 0.5, direction: -1, walkSpeed: 1.1, district: 'madan_mahal', appearance: APPEARANCE_PRESETS[7] },
  { id: 'pd_mm_3', pathId: 'ped_mm_fort', startIndex: 0, startT: 0.2, direction: 1, walkSpeed: 1.05, district: 'madan_mahal', appearance: APPEARANCE_PRESETS[6] },
  { id: 'pd_mm_4', pathId: 'ped_mm_fort', startIndex: 1, startT: 0.6, direction: -1, walkSpeed: 1.08, district: 'madan_mahal', appearance: APPEARANCE_PRESETS[4] },
];

// ============================================================
// INTERACTIVE NPCs (press F / tap Talk button to converse!)
// ============================================================
export const INTERACTIVE_NPCS: InteractiveNpcSpec[] = [
  {
    id: 'npc_gb_ramesh',
    name: 'Ramesh Pandit',
    role: 'Garland & Flower Vendor',
    district: 'gol_bazar',
    districtLabel: 'Gol Bazar · Memorial Gate',
    x: -7.8,
    y: 0.04,
    z: 42.2,
    rotationY: Math.PI * 0.35,
    appearance: { skin: '#9f6a42', top: '#f59e0b', bottom: '#f8fafc', hair: '#3f3f46', style: 'kurta', accent: '#dc2626' },
    greeting: 'Namaste! Welcome to Gol Bazar. Looking for fresh marigold garlands or directions?',
    lines: [
      {
        prompt: 'Tell me about Shaheed Smarak.',
        reply: 'It honours Jabalpur’s freedom fighters! Step inside the colonnade ring behind me—it is the heart of our city.',
      },
      {
        prompt: 'Where can I grab good food nearby?',
        reply: 'Head ESE along Civic Centre Road to Chaupati! Best pani puri, pav bhaji, and cold coffee after sunset.',
      },
      {
        prompt: 'How is the traffic today?',
        reply: 'Gol Bazar Ring Road stays busy all day. Mind the red lights at the three main highway gates!',
      },
    ],
  },
  {
    id: 'npc_gb_anita',
    name: 'Anita Verma',
    role: 'Local Shopper',
    district: 'gol_bazar',
    districtLabel: 'Gol Bazar Promenade',
    x: 12.2,
    y: 0.04,
    z: 47.4,
    rotationY: -Math.PI * 0.72,
    appearance: { skin: '#b87f54', top: '#e11d48', bottom: '#9f1239', hair: '#18181b', style: 'saree', accent: '#fde047', hasBag: true },
    greeting: 'Hello! Busy evening at Gol Bazar—every shop from Narmada Sweets to Garments is bustling.',
    lines: [
      {
        prompt: 'Any shortcuts to Samdariya Mall?',
        reply: 'Press M to open the city map and tap Samdariya Mall! The GPS draws the fastest ride right along Marhatal Link.',
      },
      {
        prompt: 'What is worth visiting on the hill?',
        reply: 'Ride south down Wright Town Road to Madan Mahal! The Balancing Rock beside the road looks impossible.',
      },
    ],
  },
  {
    id: 'npc_cc_vijay',
    name: 'Vijay Chaatwala',
    role: 'Chaupati Stall Owner',
    district: 'civic_centre',
    districtLabel: 'Civic Centre Chaupati',
    x: ccX - 42.4,
    y: 0.04,
    z: ccZ + 20.5,
    rotationY: Math.PI / 2,
    appearance: { skin: '#a87046', top: '#ea580c', bottom: '#1e293b', hair: '#1c1917', style: 'kurta', accent: '#fef08a' },
    greeting: 'Arre bhai, come try hot pav bhaji and crispy dahi papdi! Civic Centre Chaupati never disappoints.',
    lines: [
      {
        prompt: 'What is popular at Samdariya Mall?',
        reply: 'Cinema shows upstairs, shopping arcades inside, and Smart Parking right out front. Always packed on weekends!',
      },
      {
        prompt: 'Where does the south road lead?',
        reply: 'Straight down Russel Chowk–Sadar Road! You will hit the Clock Tower roundabout and Indian Coffee House.',
      },
    ],
  },
  {
    id: 'npc_cc_neha',
    name: 'Neha Tiwari',
    role: 'College Student',
    district: 'civic_centre',
    districtLabel: 'Samdariya Mall Forecourt',
    x: ccX + 12.0,
    y: 0.04,
    z: ccZ + 17.5,
    rotationY: 0,
    appearance: { skin: '#c08b60', top: '#38bdf8', bottom: '#1e3a5f', hair: '#18181b', style: 'shopper', hasBag: true },
    greeting: 'Hey! Just stepped out of Samdariya Mall. Have you checked the Sunset lighting mode yet?',
    lines: [
      {
        prompt: 'Best view in Jabalpur?',
        reply: 'Climb up to Madan Mahal Fort at sunset—you can see the whole city glowing from the granite ridge!',
      },
      {
        prompt: 'Is the park nearby nice?',
        reply: 'Yeah, Civic Centre Lake is right beside us to the west. Super calm spot away from the traffic.',
      },
    ],
  },
  {
    id: 'npc_sd_kapoor',
    name: 'Capt. R. S. Kapoor',
    role: 'Retired Cantonment Resident',
    district: 'sadar',
    districtLabel: 'Sadar Main Street',
    x: sdX - 15.8,
    y: 0.04,
    z: sdZ + 23.0,
    rotationY: Math.PI / 2,
    appearance: { skin: '#c08b60', top: '#e5e7eb', bottom: '#475569', hair: '#71717a', style: 'casual', hasCap: true },
    greeting: 'Good day! Nothing beats filter coffee and dosa at Indian Coffee House here in Sadar since 1957.',
    lines: [
      {
        prompt: 'Tell me about Sadar’s Clock Tower.',
        reply: 'The red-sandstone Clock Tower Chowk anchors our cantonment bazaar. Keep left as you loop around it!',
      },
      {
        prompt: 'What is inside Tagore Garden?',
        reply: 'Shaded lawns, gulmohar trees, and a peaceful bandstand gazebo right across the street to the northeast.',
      },
    ],
  },
  {
    id: 'npc_ad_patel',
    name: 'Suresh Patel',
    role: 'Kirana Merchant',
    district: 'adhartal',
    districtLabel: 'Adhartal NH-30 Bazaar',
    x: adX - 11.4,
    y: 0.04,
    z: adZ + 16.0,
    rotationY: Math.PI / 2,
    appearance: { skin: '#a87046', top: '#16a34a', bottom: '#f8fafc', hair: '#27272a', style: 'kurta', accent: '#dcfce7' },
    greeting: 'Ram Ram! Welcome to Adhartal. Calm mornings by the Talab, busy buses along NH-30 all afternoon.',
    lines: [
      {
        prompt: 'Where is the quietest spot here?',
        reply: 'Walk across to Adhartal Talab ghat on the east side! Nice breeze by the water and shaded neem trees.',
      },
      {
        prompt: 'What is west of the bazaar?',
        reply: 'Our residential colony galis—families living in classic terraced houses with rooftop water tanks.',
      },
    ],
  },
  {
    id: 'npc_mm_guide',
    name: 'Devendra Thakur',
    role: 'Heritage Guide',
    district: 'madan_mahal',
    districtLabel: 'Balancing Rock Viewpoint',
    x: mmX + BALANCING_ROCK_LOCAL.x + 12.6,
    y: 0.04,
    z: mmZ + BALANCING_ROCK_LOCAL.z + 6.5,
    rotationY: -Math.PI * 0.75,
    appearance: { skin: '#96613b', top: '#0284c7', bottom: '#3f3f46', hair: '#1c1917', style: 'tourist', hasCap: true },
    greeting: 'Welcome to Deotal! That giant granite boulder has stayed balanced through major earthquakes.',
    lines: [
      {
        prompt: 'How do I reach Madan Mahal Fort?',
        reply: 'Follow the stone ramp just north of the approach road—you can walk or ride right up to the 1116 AD lookout!',
      },
      {
        prompt: 'Why is traffic quieter up here?',
        reply: 'It is a protected rocky hill zone, mostly visited by tourists, autos, and scooters.',
      },
    ],
  },
];
