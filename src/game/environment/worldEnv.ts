import * as THREE from 'three';
import type { TimeOfDay } from '../types';
import { ADHARTAL_CENTER } from '../zones/adhartalData';
import { CIVIC_CENTER } from '../zones/civicCentreData';
import { BALANCING_ROCK_LOCAL, MADAN_CENTER } from '../zones/madanMahalData';
import { SADAR_CENTER } from '../zones/sadarData';

export type WeatherKind = 'clear' | 'cloudy' | 'light_rain' | 'heavy_rain' | 'foggy_morning';

export type MusicTrackId = 'off' | 'breeze' | 'evening';

export interface AudioSettings {
  master: number; // 0..1
  music: number; // 0..1
  environment: number; // 0..1
  vehicle: number; // 0..1
  muted: boolean;
  musicTrack: MusicTrackId;
}

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  master: 0.72,
  music: 0.35,
  environment: 0.65,
  vehicle: 0.62,
  muted: false,
  musicTrack: 'breeze',
};

const AUDIO_STORAGE_KEY = 'gta_jabalpur_audio_v1';

export function loadAudioSettings(): AudioSettings {
  try {
    const raw = window.localStorage.getItem(AUDIO_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_AUDIO_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    return {
      master: clamp01(parsed.master ?? DEFAULT_AUDIO_SETTINGS.master),
      music: clamp01(parsed.music ?? DEFAULT_AUDIO_SETTINGS.music),
      environment: clamp01(parsed.environment ?? DEFAULT_AUDIO_SETTINGS.environment),
      vehicle: clamp01(parsed.vehicle ?? DEFAULT_AUDIO_SETTINGS.vehicle),
      muted: Boolean(parsed.muted),
      musicTrack:
        parsed.musicTrack === 'off' ||
        parsed.musicTrack === 'breeze' ||
        parsed.musicTrack === 'evening'
          ? parsed.musicTrack
          : DEFAULT_AUDIO_SETTINGS.musicTrack,
    };
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

export function saveAudioSettings(settings: AudioSettings): void {
  try {
    window.localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
}

export interface WorldEnvState {
  /** 24-hour clock in decimal hours [0, 24). e.g. 9.5 = 09:30 AM. */
  clockHours: number;
  /** Game hours advanced per real second (0 = paused). */
  clockSpeedHoursPerSec: number;
  weather: WeatherKind;
  /** Smoothly damped active lighting/weather factors (updated in useFrame). */
  nightFactor: number; // 0 = full day, 1 = deep night
  rainIntensity: number; // 0..1
  fogFactor: number; // 0..1
  cloudFactor: number; // 0..1
  roadWetness: number; // 0..1
  lightningFlash: number; // 0..1 brief flash
  /** Trigger counter incremented whenever heavy rain triggers a thunder bolt. */
  thunderSeq: number;
  /** Active light/moon direction in world space (normalized). */
  sunDir: THREE.Vector3;
}

export function createInitialWorldEnvState(): WorldEnvState {
  return {
    clockHours: 9.5, // Pleasant bright Jabalpur morning
    clockSpeedHoursPerSec: 1 / 25, // 1 game hour every 25s (10 min full day-night cycle)
    weather: 'clear',
    nightFactor: 0,
    rainIntensity: 0,
    fogFactor: 0,
    cloudFactor: 0,
    roadWetness: 0,
    lightningFlash: 0,
    thunderSeq: 0,
    sunDir: new THREE.Vector3(-0.45, 0.78, -0.42).normalize(),
  };
}

export const WEATHER_OPTIONS: Array<{
  id: WeatherKind;
  label: string;
  shortLabel: string;
}> = [
  { id: 'clear', label: 'Clear Sunny', shortLabel: 'Clear' },
  { id: 'cloudy', label: 'Cloudy', shortLabel: 'Cloudy' },
  { id: 'light_rain', label: 'Light Rain', shortLabel: 'Rain' },
  { id: 'heavy_rain', label: 'Heavy Rain', shortLabel: 'Storm' },
  { id: 'foggy_morning', label: 'Foggy Morning', shortLabel: 'Fog' },
];

export const TIME_PRESETS: Array<{ id: string; label: string; hours: number }> = [
  { id: 'sunrise', label: 'Sunrise', hours: 6.2 },
  { id: 'day', label: 'Day', hours: 12.2 },
  { id: 'sunset', label: 'Sunset', hours: 18.1 },
  { id: 'night', label: 'Night', hours: 21.6 },
];

export function formatGameClock(hours: number): string {
  const hNorm = ((hours % 24) + 24) % 24;
  const totalMins = Math.floor(hNorm * 60);
  const h24 = Math.floor(totalMins / 60) % 24;
  const mins = totalMins % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${suffix}`;
}

export function getTimePhaseLabel(hours: number): string {
  const h = ((hours % 24) + 24) % 24;
  if (h >= 5.2 && h < 7.2) return 'Sunrise';
  if (h >= 7.2 && h < 11.5) return 'Morning';
  if (h >= 11.5 && h < 16.5) return 'Daytime';
  if (h >= 16.5 && h < 19.0) return 'Sunset';
  return 'Night';
}

export function getTimeOfDayBucket(hours: number): TimeOfDay {
  const h = ((hours % 24) + 24) % 24;
  if (h >= 19.0 || h < 5.75) return 'night';
  if (h >= 16.75 || h < 7.15) return 'sunset';
  return 'day';
}

export interface SkyLightingSample {
  topColor: THREE.Color;
  midColor: THREE.Color;
  horizonColor: THREE.Color;
  fogColor: THREE.Color;
  sunColor: THREE.Color;
  keyColor: THREE.Color;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  ambientColor: THREE.Color;
  cloudColor: THREE.Color;
  sunDir: THREE.Vector3;
  lightDir: THREE.Vector3; // sun by day, moon by night
  keyIntensity: number;
  hemiIntensity: number;
  ambientIntensity: number;
  rimIntensity: number;
  fogNear: number;
  fogFar: number;
  nightFactor: number;
  starOpacity: number;
  cloudOpacity: number;
  targetRain: number;
  targetFog: number;
  targetCloud: number;
  targetWetness: number;
}

export function createSkyLightingSample(): SkyLightingSample {
  return {
    topColor: new THREE.Color('#3f84c5'),
    midColor: new THREE.Color('#8ec2e2'),
    horizonColor: new THREE.Color('#e6e8d9'),
    fogColor: new THREE.Color('#dce6df'),
    sunColor: new THREE.Color('#fff3c4'),
    keyColor: new THREE.Color('#fff1d2'),
    hemiSky: new THREE.Color('#98cbec'),
    hemiGround: new THREE.Color('#9f825b'),
    ambientColor: new THREE.Color('#ffffff'),
    cloudColor: new THREE.Color('#f7f7f2'),
    sunDir: new THREE.Vector3(-0.4, 0.78, -0.4),
    lightDir: new THREE.Vector3(-0.4, 0.78, -0.4),
    keyIntensity: 2.35,
    hemiIntensity: 0.92,
    ambientIntensity: 0.34,
    rimIntensity: 0.35,
    fogNear: 195,
    fogFar: 610,
    nightFactor: 0,
    starOpacity: 0,
    cloudOpacity: 0.86,
    targetRain: 0,
    targetFog: 0,
    targetCloud: 0,
    targetWetness: 0,
  };
}

interface TimeStop {
  h: number;
  top: string;
  mid: string;
  hor: string;
  sunCol: string;
  keyCol: string;
  keyInt: number;
  hemiSky: string;
  hemiGnd: string;
  hemiInt: number;
  ambCol: string;
  ambInt: number;
  rimInt: number;
  cloudCol: string;
  night: number;
  stars: number;
}

const TIME_STOPS: TimeStop[] = [
  {
    h: 0,
    top: '#091124',
    mid: '#111e38',
    hor: '#1b273d',
    sunCol: '#c7d9f8',
    keyCol: '#8faee0',
    keyInt: 0.62,
    hemiSky: '#283d63',
    hemiGnd: '#1e1c1a',
    hemiInt: 0.42,
    ambCol: '#6d83a8',
    ambInt: 0.24,
    rimInt: 0.16,
    cloudCol: '#243045',
    night: 1,
    stars: 0.95,
  },
  {
    h: 5.0,
    top: '#121d38',
    mid: '#2b3254',
    hor: '#4f4048',
    sunCol: '#ffbe82',
    keyCol: '#d99e75',
    keyInt: 0.68,
    hemiSky: '#444b75',
    hemiGnd: '#2e2520',
    hemiInt: 0.48,
    ambCol: '#8a829c',
    ambInt: 0.26,
    rimInt: 0.2,
    cloudCol: '#594854',
    night: 0.82,
    stars: 0.55,
  },
  {
    h: 6.3,
    top: '#325a8c',
    mid: '#cb7b64',
    hor: '#f5be89',
    sunCol: '#ffd89b',
    keyCol: '#ffc285',
    keyInt: 1.95,
    hemiSky: '#b89ec4',
    hemiGnd: '#8c6148',
    hemiInt: 0.82,
    ambCol: '#ffe2c2',
    ambInt: 0.3,
    rimInt: 0.32,
    cloudCol: '#fad8bb',
    night: 0.22,
    stars: 0.05,
  },
  {
    h: 8.5,
    top: '#3c80c2',
    mid: '#8bc0e0',
    hor: '#e2eadc',
    sunCol: '#fff4cb',
    keyCol: '#fff1d4',
    keyInt: 2.38,
    hemiSky: '#98cbec',
    hemiGnd: '#9c835e',
    hemiInt: 0.94,
    ambCol: '#ffffff',
    ambInt: 0.33,
    rimInt: 0.34,
    cloudCol: '#f6f7f2',
    night: 0,
    stars: 0,
  },
  {
    h: 12.5,
    top: '#3278be',
    mid: '#81bce3',
    hor: '#e4ebe0',
    sunCol: '#fff9df',
    keyCol: '#fff7e5',
    keyInt: 2.55,
    hemiSky: '#9cd2f2',
    hemiGnd: '#a68c64',
    hemiInt: 0.98,
    ambCol: '#ffffff',
    ambInt: 0.35,
    rimInt: 0.38,
    cloudCol: '#ffffff',
    night: 0,
    stars: 0,
  },
  {
    h: 16.5,
    top: '#3c77b2',
    mid: '#97b7cf',
    hor: '#ebd8b8',
    sunCol: '#ffe8a8',
    keyCol: '#ffdfa8',
    keyInt: 2.28,
    hemiSky: '#a8c2d8',
    hemiGnd: '#967450',
    hemiInt: 0.9,
    ambCol: '#fff0da',
    ambInt: 0.32,
    rimInt: 0.36,
    cloudCol: '#f7ead6',
    night: 0.04,
    stars: 0,
  },
  {
    h: 18.1,
    top: '#2d4e78',
    mid: '#cf7d54',
    hor: '#f2ba7a',
    sunCol: '#ffd48a',
    keyCol: '#ffbe7a',
    keyInt: 2.05,
    hemiSky: '#a89ec9',
    hemiGnd: '#8d5b3e',
    hemiInt: 0.86,
    ambCol: '#ffd8b0',
    ambInt: 0.3,
    rimInt: 0.36,
    cloudCol: '#f7cfa5',
    night: 0.35,
    stars: 0.1,
  },
  {
    h: 19.3,
    top: '#132040',
    mid: '#393257',
    hor: '#70494f',
    sunCol: '#d48d72',
    keyCol: '#8da9d8',
    keyInt: 0.82,
    hemiSky: '#3b4570',
    hemiGnd: '#2c2426',
    hemiInt: 0.5,
    ambCol: '#7f8db2',
    ambInt: 0.26,
    rimInt: 0.2,
    cloudCol: '#423b4f',
    night: 0.86,
    stars: 0.65,
  },
  {
    h: 21.0,
    top: '#0a1226',
    mid: '#121f3a',
    hor: '#1c283f',
    sunCol: '#c7d9f8',
    keyCol: '#8faee0',
    keyInt: 0.65,
    hemiSky: '#293e66',
    hemiGnd: '#1e1c1a',
    hemiInt: 0.44,
    ambCol: '#6d83a8',
    ambInt: 0.24,
    rimInt: 0.17,
    cloudCol: '#243045',
    night: 1,
    stars: 0.95,
  },
  {
    h: 24,
    top: '#091124',
    mid: '#111e38',
    hor: '#1b273d',
    sunCol: '#c7d9f8',
    keyCol: '#8faee0',
    keyInt: 0.62,
    hemiSky: '#283d63',
    hemiGnd: '#1e1c1a',
    hemiInt: 0.42,
    ambCol: '#6d83a8',
    ambInt: 0.24,
    rimInt: 0.16,
    cloudCol: '#243045',
    night: 1,
    stars: 0.95,
  },
];

// Reusable temp colors for zero-allocation interpolation inside useFrame
const _cA = new THREE.Color();
const _cB = new THREE.Color();
const _overcastTop = new THREE.Color('#4a5562');
const _overcastMid = new THREE.Color('#6b7684');
const _overcastHor = new THREE.Color('#8e98a4');
const _fogTint = new THREE.Color('#cfd8d6');
const _nightFogTint = new THREE.Color('#1a2333');

function lerpHex(out: THREE.Color, a: string, b: string, t: number): void {
  _cA.set(a);
  _cB.set(b);
  out.copy(_cA).lerp(_cB, t);
}

/** Smoothly evaluates sky, sun/moon arc, shadow lighting, and weather modifiers into `out`. */
export function evaluateSkyAndLighting(
  hours: number,
  weather: WeatherKind,
  lightningFlash: number,
  out: SkyLightingSample,
): void {
  const h = ((hours % 24) + 24) % 24;

  let a = TIME_STOPS[0];
  let b = TIME_STOPS[TIME_STOPS.length - 1];
  for (let i = 0; i < TIME_STOPS.length - 1; i++) {
    if (h >= TIME_STOPS[i].h && h <= TIME_STOPS[i + 1].h) {
      a = TIME_STOPS[i];
      b = TIME_STOPS[i + 1];
      break;
    }
  }
  const span = Math.max(0.001, b.h - a.h);
  const t = clamp01((h - a.h) / span);
  const s = t * t * (3 - 2 * t); // smoothstep

  lerpHex(out.topColor, a.top, b.top, s);
  lerpHex(out.midColor, a.mid, b.mid, s);
  lerpHex(out.horizonColor, a.hor, b.hor, s);
  lerpHex(out.sunColor, a.sunCol, b.sunCol, s);
  lerpHex(out.keyColor, a.keyCol, b.keyCol, s);
  lerpHex(out.hemiSky, a.hemiSky, b.hemiSky, s);
  lerpHex(out.hemiGround, a.hemiGnd, b.hemiGnd, s);
  lerpHex(out.ambientColor, a.ambCol, b.ambCol, s);
  lerpHex(out.cloudColor, a.cloudCol, b.cloudCol, s);

  out.keyIntensity = THREE.MathUtils.lerp(a.keyInt, b.keyInt, s);
  out.hemiIntensity = THREE.MathUtils.lerp(a.hemiInt, b.hemiInt, s);
  out.ambientIntensity = THREE.MathUtils.lerp(a.ambInt, b.ambInt, s);
  out.rimIntensity = THREE.MathUtils.lerp(a.rimInt, b.rimInt, s);
  out.nightFactor = THREE.MathUtils.lerp(a.night, b.night, s);
  out.starOpacity = THREE.MathUtils.lerp(a.stars, b.stars, s);

  // Realistic sun arc rising in East (+X) at 06:00, zenith at 12:00, setting in West (-X) at 18:00
  const sunAngle = ((h - 6) / 12) * Math.PI; // 0 = sunrise East, PI/2 = noon, PI = sunset West
  const sy = Math.sin(sunAngle);
  const sx = Math.cos(sunAngle);
  const sz = -0.34;
  out.sunDir.set(sx, sy, sz).normalize();

  // Active shadow-casting light switches gracefully to Moon when sun dips below horizon
  if (sy > 0.08) {
    out.lightDir.copy(out.sunDir);
  } else {
    out.lightDir.set(-sx * 0.72, Math.max(0.28, -sy * 0.85), 0.42).normalize();
  }

  // Weather target factors
  let wCloud = 0;
  let wRain = 0;
  let wFog = 0;
  let wWet = 0;
  if (weather === 'cloudy') {
    wCloud = 0.78;
    wFog = 0.16;
  } else if (weather === 'light_rain') {
    wCloud = 0.9;
    wRain = 0.45;
    wFog = 0.34;
    wWet = 0.65;
  } else if (weather === 'heavy_rain') {
    wCloud = 1.0;
    wRain = 1.0;
    wFog = 0.56;
    wWet = 1.0;
  } else if (weather === 'foggy_morning') {
    wCloud = 0.55;
    wFog = 0.92;
    wWet = 0.28;
  }

  out.targetRain = wRain;
  out.targetFog = wFog;
  out.targetCloud = wCloud;
  out.targetWetness = wWet;

  // Apply overcast dimming & storm tint
  if (wCloud > 0.01) {
    const nightDark = 1 - out.nightFactor * 0.72;
    _cA.copy(_overcastTop).multiplyScalar(nightDark);
    out.topColor.lerp(_cA, wCloud * 0.78);
    _cA.copy(_overcastMid).multiplyScalar(nightDark);
    out.midColor.lerp(_cA, wCloud * 0.74);
    _cA.copy(_overcastHor).multiplyScalar(nightDark);
    out.horizonColor.lerp(_cA, wCloud * 0.68);
    out.cloudColor.lerp(_overcastMid, wCloud * 0.55);
    out.starOpacity *= Math.max(0, 1 - wCloud * 1.15);
    out.keyIntensity *= 1 - wCloud * 0.44;
    out.hemiIntensity *= 1 - wCloud * 0.16;
  }

  // Fog color blends horizon & mist tint
  out.fogColor.copy(out.horizonColor);
  if (wFog > 0.01) {
    _cA.copy(_fogTint).lerp(_nightFogTint, out.nightFactor);
    out.fogColor.lerp(_cA, wFog * 0.62);
    out.horizonColor.lerp(_cA, wFog * 0.42);
  }

  // Lightning flash during heavy rain
  if (lightningFlash > 0.01) {
    const f = lightningFlash * 0.65;
    _cB.setHex(0xdbeafe);
    out.topColor.lerp(_cB, f);
    out.midColor.lerp(_cB, f * 0.9);
    out.ambientIntensity += lightningFlash * 1.15;
    out.hemiIntensity += lightningFlash * 0.9;
  }

  // Fog distance tightens noticeably in foggy morning & heavy storms
  out.fogNear = THREE.MathUtils.lerp(195, 22, wFog);
  out.fogFar = THREE.MathUtils.lerp(610, 145, wFog);
  if (weather === 'heavy_rain') {
    out.fogNear = Math.min(out.fogNear, 38);
    out.fogFar = Math.min(out.fogFar, 210);
  }

  out.cloudOpacity = THREE.MathUtils.lerp(0.84, 0.97, wCloud);
}

export type AudioZoneId =
  | 'gol_bazar'
  | 'civic_centre'
  | 'sadar'
  | 'adhartal'
  | 'madan_mahal'
  | 'balancing_rock'
  | 'highway';

export interface DistrictAudioMix {
  zone: AudioZoneId;
  label: string;
  traffic: number; // 0..1
  market: number; // 0..1
  birds: number; // 0..1
  wind: number; // 0..1
  horns: number; // 0..1
}

export function getDistrictAudioMix(x: number, z: number): DistrictAudioMix {
  const dGol = Math.hypot(x, z);
  const dCivic = Math.hypot(x - CIVIC_CENTER.x, z - CIVIC_CENTER.z);
  const dSadar = Math.hypot(x - SADAR_CENTER.x, z - SADAR_CENTER.z);
  const dAdhartal = Math.hypot(x - ADHARTAL_CENTER.x, z - ADHARTAL_CENTER.z);
  const dMadan = Math.hypot(x - MADAN_CENTER.x, z - MADAN_CENTER.z);
  const dRock = Math.hypot(
    x - (MADAN_CENTER.x + BALANCING_ROCK_LOCAL.x),
    z - (MADAN_CENTER.z + BALANCING_ROCK_LOCAL.z),
  );

  if (dRock < 48) {
    return {
      zone: 'balancing_rock',
      label: 'Balancing Rock',
      traffic: 0.08,
      market: 0.02,
      birds: 0.95,
      wind: 0.9,
      horns: 0.04,
    };
  }
  if (dMadan < 125) {
    return {
      zone: 'madan_mahal',
      label: 'Madan Mahal Fort',
      traffic: 0.14,
      market: 0.05,
      birds: 0.9,
      wind: 0.78,
      horns: 0.08,
    };
  }
  if (dGol < 110) {
    return {
      zone: 'gol_bazar',
      label: 'Gol Bazar',
      traffic: 0.92,
      market: 1.0,
      birds: 0.1,
      wind: 0.15,
      horns: 0.95,
    };
  }
  if (dCivic < 125) {
    return {
      zone: 'civic_centre',
      label: 'Civic Centre',
      traffic: 0.85,
      market: 0.84,
      birds: 0.18,
      wind: 0.22,
      horns: 0.78,
    };
  }
  if (dSadar < 130) {
    return {
      zone: 'sadar',
      label: 'Sadar Bazar',
      traffic: 0.76,
      market: 0.78,
      birds: 0.24,
      wind: 0.22,
      horns: 0.68,
    };
  }
  if (dAdhartal < 135) {
    return {
      zone: 'adhartal',
      label: 'Adhartal',
      traffic: 0.42,
      market: 0.28,
      birds: 0.66,
      wind: 0.35,
      horns: 0.34,
    };
  }
  return {
    zone: 'highway',
    label: 'City Road',
    traffic: 0.62,
    market: 0.12,
    birds: 0.35,
    wind: 0.48,
    horns: 0.46,
  };
}
