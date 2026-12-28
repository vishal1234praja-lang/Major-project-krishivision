import * as THREE from 'three';
import type { PedestrianAppearance, TrafficVehicleKind } from './types';

/**
 * Shared geometry & material pool + procedural composite low-poly builders
 * for authentic Indian traffic vehicles (car, bus, auto-rickshaw, motorcycle, scooter)
 * and animated pedestrians.
 *
 * Orientation convention: every vehicle & character faces local +Z, bottom-center pivot y = 0.
 */

export interface BuiltTrafficVehicle {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  brakeMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  wheelRadius: number;
  halfLen: number;
  halfWid: number;
}

export interface BuiltPedestrian {
  group: THREE.Group;
  bodyTilt: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
}

export interface TrafficAssetPool {
  // Shared low-poly vehicle geometries
  unitBox: THREE.BoxGeometry;
  wheelCar: THREE.CylinderGeometry;
  wheelBus: THREE.CylinderGeometry;
  wheelAuto: THREE.CylinderGeometry;
  wheelBike: THREE.CylinderGeometry;
  wheelScoot: THREE.CylinderGeometry;
  shadowPlane: THREE.PlaneGeometry;
  // Shared reusable materials
  tireMat: THREE.MeshStandardMaterial;
  rimMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshStandardMaterial;
  chromeMat: THREE.MeshStandardMaterial;
  darkTrimMat: THREE.MeshStandardMaterial;
  riderHelmetMat: THREE.MeshStandardMaterial;
  riderJeansMat: THREE.MeshStandardMaterial;
  contactShadowTex: THREE.CanvasTexture;
  contactShadowMat: THREE.MeshBasicMaterial;
  /** Materials created per instance (tracked for clean disposal). */
  disposableMaterials: THREE.Material[];
  dispose: () => void;
}

export function createTrafficAssetPool(): TrafficAssetPool {
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  const wheelCar = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 10);
  wheelCar.rotateZ(Math.PI / 2);

  const wheelBus = new THREE.CylinderGeometry(0.46, 0.46, 0.32, 12);
  wheelBus.rotateZ(Math.PI / 2);

  const wheelAuto = new THREE.CylinderGeometry(0.24, 0.24, 0.18, 10);
  wheelAuto.rotateZ(Math.PI / 2);

  const wheelBike = new THREE.CylinderGeometry(0.31, 0.31, 0.13, 10);
  wheelBike.rotateZ(Math.PI / 2);

  const wheelScoot = new THREE.CylinderGeometry(0.21, 0.21, 0.12, 10);
  wheelScoot.rotateZ(Math.PI / 2);

  const shadowPlane = new THREE.PlaneGeometry(1, 1);
  shadowPlane.rotateX(-Math.PI / 2);

  // Procedural radial contact shadow texture
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(0,0,0,0.48)');
  grad.addColorStop(0.6, 'rgba(0,0,0,0.2)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const contactShadowTex = new THREE.CanvasTexture(canvas);
  contactShadowTex.needsUpdate = true;

  const tireMat = new THREE.MeshStandardMaterial({ color: '#1f2328', roughness: 0.9, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.32, metalness: 0.78 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.15, metalness: 0.8 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.24, metalness: 0.86 });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: '#27272a', roughness: 0.78, metalness: 0.2 });
  const riderHelmetMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.3, metalness: 0.45 });
  const riderJeansMat = new THREE.MeshStandardMaterial({ color: '#2c4a6b', roughness: 0.88 });
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });

  const disposableMaterials: THREE.Material[] = [];

  return {
    unitBox,
    wheelCar,
    wheelBus,
    wheelAuto,
    wheelBike,
    wheelScoot,
    shadowPlane,
    tireMat,
    rimMat,
    glassMat,
    chromeMat,
    darkTrimMat,
    riderHelmetMat,
    riderJeansMat,
    contactShadowTex,
    contactShadowMat,
    disposableMaterials,
    dispose: () => {
      unitBox.dispose();
      wheelCar.dispose();
      wheelBus.dispose();
      wheelAuto.dispose();
      wheelBike.dispose();
      wheelScoot.dispose();
      shadowPlane.dispose();
      tireMat.dispose();
      rimMat.dispose();
      glassMat.dispose();
      chromeMat.dispose();
      darkTrimMat.dispose();
      riderHelmetMat.dispose();
      riderJeansMat.dispose();
      contactShadowTex.dispose();
      contactShadowMat.dispose();
      disposableMaterials.forEach((m) => m.dispose());
      disposableMaterials.length = 0;
    },
  };
}

function addBox(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
  castShadow = true,
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addWheel(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  tireMat: THREE.Material,
  rimGeo: THREE.BufferGeometry,
  rimMat: THREE.Material,
  x: number,
  y: number,
  z: number,
  rimScale = 0.56,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const tire = new THREE.Mesh(geo, tireMat);
  tire.castShadow = true;
  g.add(tire);
  const hub = new THREE.Mesh(rimGeo, rimMat);
  hub.scale.set(1.06, rimScale, rimScale);
  g.add(hub);
  parent.add(g);
  return g;
}

function makeLightMats(pool: TrafficAssetPool, isSunset: boolean) {
  const headlightMat = new THREE.MeshStandardMaterial({
    color: isSunset ? '#fff7d6' : '#fef9c3',
    emissive: '#fef08a',
    emissiveIntensity: isSunset ? 1.8 : 0.25,
    roughness: 0.2,
  });
  const brakeMat = new THREE.MeshStandardMaterial({
    color: '#b91c1c',
    emissive: '#ef4444',
    emissiveIntensity: isSunset ? 0.55 : 0.2,
    roughness: 0.24,
  });
  pool.disposableMaterials.push(headlightMat, brakeMat);
  return { headlightMat, brakeMat };
}

export function buildTrafficVehicle(
  kind: TrafficVehicleKind,
  primaryColor: string,
  accentColor: string,
  pool: TrafficAssetPool,
  isSunset: boolean,
): BuiltTrafficVehicle {
  const group = new THREE.Group();
  const wheels: THREE.Object3D[] = [];
  const bodyMat = new THREE.MeshStandardMaterial({
    color: primaryColor,
    roughness: kind === 'auto' ? 0.56 : 0.36,
    metalness: kind === 'bus' ? 0.25 : 0.38,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: kind === 'auto' ? 0.78 : 0.52,
    metalness: kind === 'auto' ? 0.05 : 0.22,
  });
  pool.disposableMaterials.push(bodyMat, accentMat);
  const { headlightMat, brakeMat } = makeLightMats(pool, isSunset);

  if (kind === 'car') {
    const shadow = new THREE.Mesh(pool.shadowPlane, pool.contactShadowMat);
    shadow.position.set(0, 0.04, 0);
    shadow.scale.set(2.3, 1, 4.7);
    group.add(shadow);

    // Lower body chassis + front/rear bumpers
    addBox(group, pool.unitBox, bodyMat, 0, 0.56, 0, 1.76, 0.56, 4.1);
    addBox(group, pool.unitBox, pool.darkTrimMat, 0, 0.34, 2.04, 1.74, 0.18, 0.16, false);
    addBox(group, pool.unitBox, pool.darkTrimMat, 0, 0.34, -2.04, 1.74, 0.18, 0.16, false);
    // Cabin greenhouse + tinted glass wrap
    addBox(group, pool.unitBox, bodyMat, 0, 1.07, -0.14, 1.5, 0.52, 2.18);
    addBox(group, pool.unitBox, pool.glassMat, 0, 1.05, -0.14, 1.54, 0.36, 1.94, false);
    // Roof rack accent strip & grille
    addBox(group, pool.unitBox, accentMat, 0, 1.34, -0.14, 1.1, 0.04, 1.3, false);
    addBox(group, pool.unitBox, pool.darkTrimMat, 0, 0.52, 2.06, 0.86, 0.2, 0.05, false);
    // Headlights & brake taillights
    addBox(group, pool.unitBox, headlightMat, -0.6, 0.6, 2.06, 0.32, 0.14, 0.05, false);
    addBox(group, pool.unitBox, headlightMat, 0.6, 0.6, 2.06, 0.32, 0.14, 0.05, false);
    addBox(group, pool.unitBox, brakeMat, -0.6, 0.62, -2.06, 0.36, 0.14, 0.05, false);
    addBox(group, pool.unitBox, brakeMat, 0.6, 0.62, -2.06, 0.36, 0.14, 0.05, false);

    wheels.push(
      addWheel(group, pool.wheelCar, pool.tireMat, pool.wheelCar, pool.rimMat, -0.84, 0.32, 1.34),
      addWheel(group, pool.wheelCar, pool.tireMat, pool.wheelCar, pool.rimMat, 0.84, 0.32, 1.34),
      addWheel(group, pool.wheelCar, pool.tireMat, pool.wheelCar, pool.rimMat, -0.84, 0.32, -1.32),
      addWheel(group, pool.wheelCar, pool.tireMat, pool.wheelCar, pool.rimMat, 0.84, 0.32, -1.32),
    );
    return { group, wheels, brakeMat, headlightMat, wheelRadius: 0.32, halfLen: 2.1, halfWid: 0.96 };
  }

  if (kind === 'bus') {
    const shadow = new THREE.Mesh(pool.shadowPlane, pool.contactShadowMat);
    shadow.position.set(0, 0.04, 0);
    shadow.scale.set(3.0, 1, 9.2);
    group.add(shadow);

    // Classic Jabalpur Metro city bus (red/orange or blue lower, cream upper)
    addBox(group, pool.unitBox, bodyMat, 0, 1.02, 0, 2.42, 1.18, 8.4);
    addBox(group, pool.unitBox, accentMat, 0, 2.12, 0, 2.42, 1.1, 8.38);
    // Dark tinted panoramic passenger windows wrap
    addBox(group, pool.unitBox, pool.glassMat, 0, 2.1, 0.1, 2.46, 0.72, 7.6, false);
    // Destination board above front windshield
    addBox(group, pool.unitBox, pool.darkTrimMat, 0, 2.74, 4.18, 1.68, 0.32, 0.12, false);
    addBox(group, pool.unitBox, headlightMat, 0, 2.74, 4.25, 1.4, 0.16, 0.04, false);
    // Roof AC pods & bumpers
    addBox(group, pool.unitBox, accentMat, 0, 2.86, 0.9, 1.5, 0.24, 2.1, false);
    addBox(group, pool.unitBox, accentMat, 0, 2.82, -2.0, 1.35, 0.2, 1.5, false);
    addBox(group, pool.unitBox, pool.darkTrimMat, 0, 0.44, 4.22, 2.46, 0.26, 0.22, false);
    addBox(group, pool.unitBox, pool.darkTrimMat, 0, 0.44, -4.22, 2.46, 0.26, 0.22, false);
    // Headlights & brake lamps
    addBox(group, pool.unitBox, headlightMat, -0.86, 0.72, 4.22, 0.38, 0.2, 0.06, false);
    addBox(group, pool.unitBox, headlightMat, 0.86, 0.72, 4.22, 0.38, 0.2, 0.06, false);
    addBox(group, pool.unitBox, brakeMat, -0.9, 0.78, -4.22, 0.4, 0.22, 0.06, false);
    addBox(group, pool.unitBox, brakeMat, 0.9, 0.78, -4.22, 0.4, 0.22, 0.06, false);

    wheels.push(
      addWheel(group, pool.wheelBus, pool.tireMat, pool.wheelBus, pool.rimMat, -1.16, 0.46, 2.55),
      addWheel(group, pool.wheelBus, pool.tireMat, pool.wheelBus, pool.rimMat, 1.16, 0.46, 2.55),
      addWheel(group, pool.wheelBus, pool.tireMat, pool.wheelBus, pool.rimMat, -1.16, 0.46, -2.55),
      addWheel(group, pool.wheelBus, pool.tireMat, pool.wheelBus, pool.rimMat, 1.16, 0.46, -2.55),
    );
    return { group, wheels, brakeMat, headlightMat, wheelRadius: 0.46, halfLen: 4.3, halfWid: 1.28 };
  }

  if (kind === 'auto') {
    const shadow = new THREE.Mesh(pool.shadowPlane, pool.contactShadowMat);
    shadow.position.set(0, 0.04, 0);
    shadow.scale.set(1.75, 1, 3.0);
    group.add(shadow);

    // Green lower chassis + curved front cowl
    addBox(group, pool.unitBox, bodyMat, 0, 0.5, -0.05, 1.28, 0.54, 2.35);
    addBox(group, pool.unitBox, bodyMat, 0, 0.72, 1.0, 0.92, 0.88, 0.45);
    // Windshield
    addBox(group, pool.unitBox, pool.glassMat, 0, 1.18, 0.88, 1.06, 0.46, 0.08, false);
    // Bright yellow canvas canopy roof
    addBox(group, pool.unitBox, accentMat, 0, 1.54, -0.1, 1.32, 0.24, 2.22);
    // Support posts + rear curtain
    addBox(group, pool.unitBox, pool.darkTrimMat, 0, 1.1, -1.16, 1.22, 0.75, 0.14);
    addBox(group, pool.unitBox, pool.darkTrimMat, -0.58, 1.1, 0.18, 0.06, 0.76, 0.06, false);
    addBox(group, pool.unitBox, pool.darkTrimMat, 0.58, 1.1, 0.18, 0.06, 0.76, 0.06, false);
    // Center headlight + dual brake lamps
    addBox(group, pool.unitBox, headlightMat, 0, 0.62, 1.24, 0.22, 0.16, 0.06, false);
    addBox(group, pool.unitBox, brakeMat, -0.45, 0.55, -1.24, 0.18, 0.12, 0.05, false);
    addBox(group, pool.unitBox, brakeMat, 0.45, 0.55, -1.24, 0.18, 0.12, 0.05, false);

    wheels.push(
      addWheel(group, pool.wheelAuto, pool.tireMat, pool.wheelAuto, pool.rimMat, 0, 0.24, 1.05),
      addWheel(group, pool.wheelAuto, pool.tireMat, pool.wheelAuto, pool.rimMat, -0.64, 0.24, -0.78),
      addWheel(group, pool.wheelAuto, pool.tireMat, pool.wheelAuto, pool.rimMat, 0.64, 0.24, -0.78),
    );
    return { group, wheels, brakeMat, headlightMat, wheelRadius: 0.24, halfLen: 1.38, halfWid: 0.76 };
  }

  if (kind === 'motorcycle') {
    const shadow = new THREE.Mesh(pool.shadowPlane, pool.contactShadowMat);
    shadow.position.set(0, 0.04, 0);
    shadow.scale.set(0.95, 1, 2.35);
    group.add(shadow);

    const riderShirtMat = new THREE.MeshStandardMaterial({ color: accentColor === '#1f2937' ? '#2563eb' : '#e5e7eb', roughness: 0.85 });
    pool.disposableMaterials.push(riderShirtMat);

    // Frame, fuel tank, seat, handlebar, exhaust
    addBox(group, pool.unitBox, bodyMat, 0, 0.74, 0.18, 0.28, 0.26, 0.62);
    addBox(group, pool.unitBox, pool.darkTrimMat, 0, 0.68, -0.35, 0.26, 0.16, 0.72);
    addBox(group, pool.unitBox, pool.darkTrimMat, 0, 0.48, 0.05, 0.22, 0.28, 0.56);
    addBox(group, pool.unitBox, pool.chromeMat, 0.18, 0.34, -0.45, 0.08, 0.08, 0.82, false);
    addBox(group, pool.unitBox, pool.chromeMat, 0, 0.96, 0.54, 0.64, 0.05, 0.05, false);
    // Headlight cowl & brake lamp
    addBox(group, pool.unitBox, bodyMat, 0, 0.88, 0.62, 0.24, 0.24, 0.2);
    addBox(group, pool.unitBox, headlightMat, 0, 0.88, 0.74, 0.18, 0.14, 0.05, false);
    addBox(group, pool.unitBox, brakeMat, 0, 0.72, -0.78, 0.16, 0.09, 0.05, false);
    // Stylized Indian rider wearing helmet
    addBox(group, pool.unitBox, riderShirtMat, 0, 1.18, -0.1, 0.36, 0.48, 0.26);
    addBox(group, pool.unitBox, pool.riderJeansMat, -0.17, 0.78, 0.02, 0.14, 0.38, 0.22, false);
    addBox(group, pool.unitBox, pool.riderJeansMat, 0.17, 0.78, 0.02, 0.14, 0.38, 0.22, false);
    addBox(group, pool.unitBox, pool.riderHelmetMat, 0, 1.56, -0.02, 0.26, 0.26, 0.28);

    wheels.push(
      addWheel(group, pool.wheelBike, pool.tireMat, pool.wheelBike, pool.rimMat, 0, 0.31, 0.68),
      addWheel(group, pool.wheelBike, pool.tireMat, pool.wheelBike, pool.rimMat, 0, 0.31, -0.64),
    );
    return { group, wheels, brakeMat, headlightMat, wheelRadius: 0.31, halfLen: 1.05, halfWid: 0.45 };
  }

  // Scooter (Activa-style Indian step-through)
  const shadow = new THREE.Mesh(pool.shadowPlane, pool.contactShadowMat);
  shadow.position.set(0, 0.04, 0);
  shadow.scale.set(0.9, 1, 2.05);
  group.add(shadow);

  const riderMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.85 });
  pool.disposableMaterials.push(riderMat);

  addBox(group, pool.unitBox, bodyMat, 0, 0.56, 0.48, 0.46, 0.68, 0.28); // Front apron
  addBox(group, pool.unitBox, pool.darkTrimMat, 0, 0.28, 0.05, 0.42, 0.1, 0.64); // Step floor
  addBox(group, pool.unitBox, bodyMat, 0, 0.52, -0.4, 0.48, 0.42, 0.72); // Rear cowling
  addBox(group, pool.unitBox, pool.darkTrimMat, 0, 0.76, -0.35, 0.36, 0.12, 0.68); // Seat
  addBox(group, pool.unitBox, pool.chromeMat, 0, 0.96, 0.48, 0.58, 0.05, 0.05, false);
  addBox(group, pool.unitBox, headlightMat, 0, 0.88, 0.62, 0.22, 0.14, 0.05, false);
  addBox(group, pool.unitBox, brakeMat, 0, 0.64, -0.78, 0.2, 0.09, 0.05, false);
  // Rider
  addBox(group, pool.unitBox, riderMat, 0, 1.16, -0.18, 0.34, 0.46, 0.24);
  addBox(group, pool.unitBox, pool.riderJeansMat, 0, 0.78, 0.12, 0.3, 0.28, 0.36, false);
  addBox(group, pool.unitBox, pool.riderHelmetMat, 0, 1.52, -0.14, 0.25, 0.25, 0.26);

  wheels.push(
    addWheel(group, pool.wheelScoot, pool.tireMat, pool.wheelScoot, pool.rimMat, 0, 0.21, 0.56),
    addWheel(group, pool.wheelScoot, pool.tireMat, pool.wheelScoot, pool.rimMat, 0, 0.21, -0.58),
  );
  return { group, wheels, brakeMat, headlightMat, wheelRadius: 0.21, halfLen: 0.95, halfWid: 0.42 };
}

/**
 * Articulated low-poly pedestrian mesh with Indian attire accents (saree drape, kurta,
 * shopping bag, cap/dupatta) and bottom-center pivot grounded at y = 0.
 */
export function buildPedestrianMesh(
  app: PedestrianAppearance,
  pool: TrafficAssetPool,
): BuiltPedestrian {
  const group = new THREE.Group();
  const bodyTilt = new THREE.Group();
  group.add(bodyTilt);

  // Soft contact shadow directly beneath feet
  const shadow = new THREE.Mesh(pool.shadowPlane, pool.contactShadowMat);
  shadow.position.set(0, 0.03, 0);
  shadow.scale.set(0.92, 1, 0.92);
  group.add(shadow);

  const skinMat = new THREE.MeshStandardMaterial({ color: app.skin, roughness: 0.78 });
  const topMat = new THREE.MeshStandardMaterial({ color: app.top, roughness: 0.88 });
  const bottomMat = new THREE.MeshStandardMaterial({ color: app.bottom, roughness: 0.9 });
  const hairMat = new THREE.MeshStandardMaterial({ color: app.hair, roughness: 0.92 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: app.accent ?? app.top,
    roughness: 0.82,
  });
  pool.disposableMaterials.push(skinMat, topMat, bottomMat, hairMat, accentMat);

  // Legs (pivot at hip y = 0.82)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.12, 0.82, 0);
  addBox(leftLeg, pool.unitBox, bottomMat, 0, -0.36, 0, 0.17, 0.72, 0.19);
  addBox(leftLeg, pool.unitBox, pool.darkTrimMat, 0, -0.76, 0.04, 0.18, 0.11, 0.27, false);
  bodyTilt.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.12, 0.82, 0);
  addBox(rightLeg, pool.unitBox, bottomMat, 0, -0.36, 0, 0.17, 0.72, 0.19);
  addBox(rightLeg, pool.unitBox, pool.darkTrimMat, 0, -0.76, 0.04, 0.18, 0.11, 0.27, false);
  bodyTilt.add(rightLeg);

  // Torso (saree skirt wrap / kurta tunic / casual shirt)
  if (app.style === 'saree') {
    addBox(bodyTilt, pool.unitBox, bottomMat, 0, 0.56, 0, 0.44, 0.56, 0.28);
    addBox(bodyTilt, pool.unitBox, topMat, 0, 1.12, 0, 0.44, 0.48, 0.26);
    // Diagonal saree pallu drape accent
    const pallu = addBox(bodyTilt, pool.unitBox, accentMat, 0.04, 1.14, 0.145, 0.24, 0.46, 0.05, false);
    pallu.rotation.z = 0.42;
  } else if (app.style === 'kurta') {
    addBox(bodyTilt, pool.unitBox, topMat, 0, 1.0, 0, 0.46, 0.72, 0.27);
    addBox(bodyTilt, pool.unitBox, accentMat, 0, 1.32, 0.08, 0.47, 0.09, 0.18, false);
  } else {
    addBox(bodyTilt, pool.unitBox, bottomMat, 0, 0.86, 0, 0.44, 0.16, 0.25);
    addBox(bodyTilt, pool.unitBox, topMat, 0, 1.16, 0, 0.45, 0.48, 0.26);
  }

  // Arms (pivot at shoulder y = 1.34)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.29, 1.34, 0);
  addBox(leftArm, pool.unitBox, topMat, 0, -0.09, 0, 0.15, 0.22, 0.16);
  addBox(leftArm, pool.unitBox, skinMat, 0, -0.34, 0, 0.13, 0.36, 0.13, false);
  bodyTilt.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.29, 1.34, 0);
  addBox(rightArm, pool.unitBox, topMat, 0, -0.09, 0, 0.15, 0.22, 0.16);
  addBox(rightArm, pool.unitBox, skinMat, 0, -0.34, 0, 0.13, 0.36, 0.13, false);
  if (app.hasBag) {
    // Market tote / shopping bag hanging from hand
    const bagMat = new THREE.MeshStandardMaterial({ color: app.accent ?? '#d97706', roughness: 0.8 });
    pool.disposableMaterials.push(bagMat);
    addBox(rightArm, pool.unitBox, bagMat, 0.06, -0.62, 0.04, 0.16, 0.26, 0.28, false);
  }
  bodyTilt.add(rightArm);

  // Head + hair + optional tourist cap
  addBox(bodyTilt, pool.unitBox, skinMat, 0, 1.62, 0, 0.26, 0.28, 0.26);
  addBox(bodyTilt, pool.unitBox, hairMat, 0, 1.74, -0.02, 0.28, 0.1, 0.28, false);
  addBox(bodyTilt, pool.unitBox, hairMat, 0, 1.64, -0.125, 0.26, 0.16, 0.05, false);
  if (app.hasCap) {
    addBox(bodyTilt, pool.unitBox, accentMat, 0, 1.79, 0.03, 0.29, 0.08, 0.32, false);
    addBox(bodyTilt, pool.unitBox, accentMat, 0, 1.76, 0.18, 0.26, 0.03, 0.14, false);
  }

  return { group, bodyTilt, leftArm, rightArm, leftLeg, rightLeg };
}
