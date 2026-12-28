import * as THREE from 'three';
import { createPlayerTextures, type PlayerTextureSet } from './playerTextures';

/** Exact named joint references targeted by AnimationMixer clips. */
export interface PlayerRigNodes {
  root: THREE.Group;
  pelvis: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftForearm: THREE.Group;
  rightShoulder: THREE.Group;
  rightForearm: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  leftFoot: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  rightFoot: THREE.Group;
}

export interface PlayerRig {
  root: THREE.Group;
  nodes: PlayerRigNodes;
  textures: PlayerTextureSet;
  dispose: () => void;
}

/**
 * Builds a stylized low-poly (GTA San Andreas-inspired) young Indian male character rig.
 * - Height: ~1.78m including styled hair
 * - Forward direction: local +Z
 * - Bottom-center pivot: y = 0 (sneaker soles sit flush on ground plane)
 * - Clean hierarchical joint naming compatible with Three.js AnimationMixer tracks
 */
export function buildYoungIndianMaleRig(): PlayerRig {
  const textures = createPlayerTextures();

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Shared materials (low draw overhead on mobile GPUs)
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#a87047', roughness: 0.76, metalness: 0.02 }),
  );
  const skinShadeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#99633d', roughness: 0.8, metalness: 0.02 }),
  );
  const faceMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.faceMap, roughness: 0.72, metalness: 0.02 }),
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.hairMap, roughness: 0.9, metalness: 0.05 }),
  );
  const teeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#ebe6dc', roughness: 0.88 }),
  );
  const overshirtMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.shirtMap, roughness: 0.84 }),
  );
  const overshirtDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#2f4238', roughness: 0.88 }),
  );
  const denimMat = trackMat(
    new THREE.MeshStandardMaterial({ map: textures.denimMap, roughness: 0.88 }),
  );
  const denimCuffMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#1c2f4b', roughness: 0.92 }),
  );
  const beltMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#241c17', roughness: 0.55, metalness: 0.15 }),
  );
  const metalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#bfc5cc', roughness: 0.28, metalness: 0.82 }),
  );
  const shoeUpperMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#eeece5', roughness: 0.68 }),
  );
  const shoeAccentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#c87d2e', roughness: 0.62 }),
  );
  const shoeSoleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#252627', roughness: 0.88 }),
  );
  const watchBandMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#272421', roughness: 0.55, metalness: 0.2 }),
  );

  const addMesh = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    pos: [number, number, number],
    rot?: [number, number, number],
    castShadow = true,
    receiveShadow = true,
  ) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(pos[0], pos[1], pos[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    parent.add(m);
    return m;
  };

  const makeJoint = (name: string, x: number, y: number, z: number, parent: THREE.Object3D) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };

  const root = new THREE.Group();
  root.name = 'player_character_root';

  // ---- PELVIS (world y = 0.90) ----
  const pelvis = makeJoint('pelvis', 0, 0.9, 0, root);
  const pelvisGeo = trackGeo(new THREE.CylinderGeometry(0.165, 0.17, 0.16, 10));
  pelvisGeo.scale(1.16, 1, 0.72);
  addMesh(pelvis, pelvisGeo, denimMat, [0, 0.02, 0]);

  // Leather belt & brushed buckle
  const beltGeo = trackGeo(new THREE.CylinderGeometry(0.168, 0.166, 0.045, 10));
  beltGeo.scale(1.17, 1, 0.73);
  addMesh(pelvis, beltGeo, beltMat, [0, 0.095, 0], undefined, false);
  const buckleGeo = trackGeo(new THREE.BoxGeometry(0.062, 0.044, 0.024));
  addMesh(pelvis, buckleGeo, metalMat, [0, 0.095, 0.125], undefined, false);

  // ---- SPINE (world y = 0.96) ----
  const spine = makeJoint('spine', 0, 0.06, 0, pelvis);
  // Lower torso — cream tee visible along center
  const waistGeo = trackGeo(new THREE.CylinderGeometry(0.17, 0.158, 0.25, 10));
  waistGeo.scale(1.12, 1, 0.68);
  addMesh(spine, waistGeo, teeMat, [0, 0.125, 0]);

  // Open overshirt lower side & back wrap
  const overshirtLowerGeo = trackGeo(
    new THREE.CylinderGeometry(0.184, 0.176, 0.26, 10, 1, true, Math.PI * 0.17, Math.PI * 1.66),
  );
  overshirtLowerGeo.scale(1.13, 1, 0.72);
  const lowerWrapMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.shirtMap,
      roughness: 0.84,
      side: THREE.DoubleSide,
    }),
  );
  addMesh(spine, overshirtLowerGeo, lowerWrapMat, [0, 0.125, 0]);

  // ---- CHEST (world y = 1.20) ----
  const chest = makeJoint('chest', 0, 0.24, 0, spine);
  // Inner cream t-shirt chest
  const teeChestGeo = trackGeo(new THREE.CylinderGeometry(0.205, 0.172, 0.27, 10));
  teeChestGeo.scale(1.14, 1, 0.68);
  addMesh(chest, teeChestGeo, teeMat, [0, 0.125, 0]);

  // Outer open overshirt upper back + sides
  const overshirtUpperGeo = trackGeo(
    new THREE.CylinderGeometry(0.218, 0.184, 0.27, 10, 1, true, Math.PI * 0.16, Math.PI * 1.68),
  );
  overshirtUpperGeo.scale(1.15, 1, 0.72);
  addMesh(chest, overshirtUpperGeo, lowerWrapMat, [0, 0.125, 0]);

  // Crisp left & right open overshirt front panels
  const panelGeo = trackGeo(new THREE.BoxGeometry(0.105, 0.48, 0.036));
  addMesh(chest, panelGeo, overshirtMat, [-0.118, 0.02, 0.122], [0, -0.22, 0]);
  addMesh(chest, panelGeo, overshirtMat, [0.118, 0.02, 0.122], [0, 0.22, 0]);

  // Left chest utility pocket & button placket
  const pocketGeo = trackGeo(new THREE.BoxGeometry(0.068, 0.072, 0.016));
  addMesh(chest, pocketGeo, overshirtDarkMat, [0.122, 0.125, 0.142], [0, 0.22, 0], false);
  const buttonGeo = trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 6));
  buttonGeo.rotateX(Math.PI / 2);
  for (const by of [-0.08, 0.02, 0.12]) {
    addMesh(chest, buttonGeo, teeMat, [-0.074, by, 0.148], undefined, false);
  }

  // Shoulders yoke / rounded upper back
  const yokeGeo = trackGeo(new THREE.SphereGeometry(0.215, 10, 8));
  yokeGeo.scale(1.18, 0.36, 0.7);
  addMesh(chest, yokeGeo, overshirtMat, [0, 0.23, -0.01]);

  // Shirt collar
  const collarGeo = trackGeo(new THREE.TorusGeometry(0.092, 0.024, 6, 12, Math.PI * 1.48));
  collarGeo.rotateX(Math.PI / 2);
  collarGeo.rotateY(Math.PI * 1.24);
  addMesh(chest, collarGeo, overshirtDarkMat, [0, 0.265, -0.005], undefined, false);

  // Inner crew tee neckline ring
  const crewGeo = trackGeo(new THREE.TorusGeometry(0.08, 0.014, 5, 12));
  crewGeo.rotateX(Math.PI / 2);
  addMesh(chest, crewGeo, teeMat, [0, 0.246, 0.014], undefined, false);

  // ---- NECK (world y = 1.48) ----
  const neck = makeJoint('neck', 0, 0.28, 0.005, chest);
  const neckGeo = trackGeo(new THREE.CylinderGeometry(0.056, 0.068, 0.11, 8));
  addMesh(neck, neckGeo, skinShadeMat, [0, 0.04, 0]);

  // ---- HEAD (world center y = 1.62) ----
  const head = makeJoint('head', 0, 0.14, 0.01, neck);

  // Cranium (slightly taller oval for natural adult male proportions)
  const skullGeo = trackGeo(new THREE.SphereGeometry(0.112, 12, 10));
  skullGeo.scale(0.92, 1.08, 0.98);
  addMesh(head, skullGeo, skinMat, [0, 0.015, -0.006]);

  // Sculpted jawline/chin taper
  const jawGeo = trackGeo(new THREE.CylinderGeometry(0.094, 0.064, 0.095, 9));
  jawGeo.scale(0.98, 1, 0.96);
  addMesh(head, jawGeo, skinMat, [0, -0.045, 0.014]);

  // Curved front face decal patch (maps procedural eyes, brows, lips, stubble cleanly)
  const facePatchGeo = trackGeo(
    new THREE.SphereGeometry(0.1145, 12, 10, -Math.PI * 0.34, Math.PI * 0.68, Math.PI * 0.2, Math.PI * 0.62),
  );
  // Rotate so the UV front center (-X before rotation) aligns cleanly with +Z forward
  facePatchGeo.rotateY(Math.PI / 2);
  facePatchGeo.scale(0.92, 1.07, 1.0);
  addMesh(head, facePatchGeo, faceMat, [0, 0.012, -0.002], undefined, false);

  // Subtle sculpted nose bridge & tip
  const noseGeo = trackGeo(new THREE.ConeGeometry(0.019, 0.054, 5));
  noseGeo.rotateX(Math.PI * 0.14);
  addMesh(head, noseGeo, skinMat, [0, -0.008, 0.116], undefined, false);

  // Ears
  const earGeo = trackGeo(new THREE.SphereGeometry(0.025, 6, 6));
  earGeo.scale(0.55, 1.15, 0.85);
  addMesh(head, earGeo, skinShadeMat, [-0.104, 0.005, -0.006], undefined, false);
  addMesh(head, earGeo, skinShadeMat, [0.104, 0.005, -0.006], undefined, false);

  // Styled thick dark hair — crown + textured front quiff + tapered back fade
  const hairCrownGeo = trackGeo(new THREE.SphereGeometry(0.118, 11, 8, 0, Math.PI * 2, 0, Math.PI * 0.56));
  hairCrownGeo.scale(0.97, 1.02, 1.04);
  addMesh(head, hairCrownGeo, hairMat, [0, 0.036, -0.014]);

  // Volumetric swept front hair tuft
  const quiffGeo = trackGeo(new THREE.BoxGeometry(0.165, 0.058, 0.095));
  quiffGeo.translate(0, 0.012, 0);
  addMesh(head, quiffGeo, hairMat, [0, 0.105, 0.055], [-0.28, 0.08, -0.04]);

  // Tapered back & side hair shell
  const hairBackGeo = trackGeo(
    new THREE.CylinderGeometry(0.11, 0.088, 0.125, 10, 1, false, Math.PI * 0.58, Math.PI * 0.84),
  );
  addMesh(head, hairBackGeo, hairMat, [0, 0.02, -0.026]);

  // ---- ARMS (shared geometry factories) ----
  const upperArmSleeveGeo = trackGeo(new THREE.CylinderGeometry(0.064, 0.06, 0.17, 8));
  const sleeveCuffGeo = trackGeo(new THREE.TorusGeometry(0.06, 0.012, 5, 10));
  sleeveCuffGeo.rotateX(Math.PI / 2);
  const shoulderCapGeo = trackGeo(new THREE.SphereGeometry(0.066, 8, 7));
  const upperArmSkinGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.046, 0.13, 8));
  const elbowGeo = trackGeo(new THREE.SphereGeometry(0.046, 7, 6));
  const forearmGeo = trackGeo(new THREE.CylinderGeometry(0.046, 0.036, 0.23, 8));
  const handGeo = trackGeo(new THREE.BoxGeometry(0.054, 0.088, 0.072));
  const thumbGeo = trackGeo(new THREE.BoxGeometry(0.024, 0.042, 0.026));
  const watchCaseGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.014, 10));
  watchCaseGeo.rotateZ(Math.PI / 2);
  const watchStrapGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.024, 10));

  const buildArm = (side: -1 | 1, prefix: 'left' | 'right') => {
    const shoulder = makeJoint(`${prefix}Shoulder`, side * 0.255, 0.2, 0, chest);
    // Shoulder cap + rolled half-sleeve
    addMesh(shoulder, shoulderCapGeo, overshirtMat, [0, -0.01, 0]);
    addMesh(shoulder, upperArmSleeveGeo, overshirtMat, [0, -0.095, 0]);
    addMesh(shoulder, sleeveCuffGeo, overshirtDarkMat, [0, -0.178, 0], undefined, false);
    // Exposed muscular upper arm leading to elbow
    addMesh(shoulder, upperArmSkinGeo, skinMat, [0, -0.215, 0]);
    addMesh(shoulder, elbowGeo, skinShadeMat, [0, -0.275, 0], undefined, false);

    // Forearm joint (local y = -0.275)
    const forearm = makeJoint(`${prefix}Forearm`, 0, -0.275, 0, shoulder);
    addMesh(forearm, forearmGeo, skinMat, [0, -0.115, 0]);

    // Watch on left wrist / subtle dark cord on right wrist
    if (side === -1) {
      addMesh(forearm, watchStrapGeo, watchBandMat, [0, -0.2, 0], undefined, false);
      addMesh(forearm, watchCaseGeo, metalMat, [-0.038, -0.2, 0.008], undefined, false);
    } else {
      addMesh(forearm, watchStrapGeo, beltMat, [0, -0.2, 0], undefined, false);
    }

    // Hand + thumb (slightly cupped forward)
    addMesh(forearm, handGeo, skinMat, [0, -0.268, 0.004]);
    addMesh(forearm, thumbGeo, skinShadeMat, [-side * 0.03, -0.25, 0.028], [0.35, 0, -side * 0.25], false);

    return { shoulder, forearm };
  };

  const leftArm = buildArm(-1, 'left');
  const rightArm = buildArm(1, 'right');

  // ---- LEGS (world hip y = 0.88, knee y = 0.45, ankle y = 0.05, sole y = 0.00) ----
  const thighGeo = trackGeo(new THREE.CylinderGeometry(0.088, 0.072, 0.44, 9));
  const kneeCapGeo = trackGeo(new THREE.SphereGeometry(0.068, 8, 6));
  const calfGeo = trackGeo(new THREE.CylinderGeometry(0.07, 0.055, 0.37, 9));
  const cuffGeo = trackGeo(new THREE.TorusGeometry(0.057, 0.015, 5, 10));
  cuffGeo.rotateX(Math.PI / 2);
  const shoeUpperGeo = trackGeo(new THREE.BoxGeometry(0.114, 0.068, 0.235));
  const shoeToeGeo = trackGeo(new THREE.SphereGeometry(0.058, 8, 6));
  shoeToeGeo.scale(0.98, 0.56, 1.05);
  const shoeHeelGeo = trackGeo(new THREE.BoxGeometry(0.118, 0.044, 0.075));
  const shoeMidsoleGeo = trackGeo(new THREE.BoxGeometry(0.122, 0.026, 0.255));
  const shoeOutsoleGeo = trackGeo(new THREE.BoxGeometry(0.124, 0.016, 0.258));
  const shoeTongueGeo = trackGeo(new THREE.BoxGeometry(0.068, 0.045, 0.075));

  const buildLeg = (side: -1 | 1, prefix: 'left' | 'right') => {
    const hip = makeJoint(`${prefix}Hip`, side * 0.105, -0.02, 0, pelvis);
    addMesh(hip, thighGeo, denimMat, [0, -0.215, 0]);
    addMesh(hip, kneeCapGeo, denimMat, [0, -0.425, 0.008], undefined, false);

    const knee = makeJoint(`${prefix}Knee`, 0, -0.43, 0, hip);
    addMesh(knee, calfGeo, denimMat, [0, -0.185, 0]);
    addMesh(knee, cuffGeo, denimCuffMat, [0, -0.365, 0], undefined, false);

    const foot = makeJoint(`${prefix}Foot`, 0, -0.4, 0, knee);
    // Low-top athletic sneaker sitting flush at local y = -0.05 (world y = 0.00)
    addMesh(foot, shoeOutsoleGeo, shoeSoleMat, [0, -0.042, 0.052], undefined, false);
    addMesh(foot, shoeMidsoleGeo, shoeUpperMat, [0, -0.021, 0.052], undefined, false);
    addMesh(foot, shoeUpperGeo, shoeUpperMat, [0, 0.018, 0.048]);
    addMesh(foot, shoeToeGeo, shoeUpperMat, [0, 0.01, 0.14], undefined, false);
    // Amber heel accent strip (matches Jabalpur warm palette)
    addMesh(foot, shoeHeelGeo, shoeAccentMat, [0, 0.022, -0.032], undefined, false);
    addMesh(foot, shoeTongueGeo, shoeAccentMat, [0, 0.05, 0.042], [0.35, 0, 0], false);

    return { hip, knee, foot };
  };

  const leftLeg = buildLeg(-1, 'left');
  const rightLeg = buildLeg(1, 'right');

  return {
    root,
    nodes: {
      root,
      pelvis,
      spine,
      chest,
      neck,
      head,
      leftShoulder: leftArm.shoulder,
      leftForearm: leftArm.forearm,
      rightShoulder: rightArm.shoulder,
      rightForearm: rightArm.forearm,
      leftHip: leftLeg.hip,
      leftKnee: leftLeg.knee,
      leftFoot: leftLeg.foot,
      rightHip: rightLeg.hip,
      rightKnee: rightLeg.knee,
      rightFoot: rightLeg.foot,
    },
    textures,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      textures.dispose();
    },
  };
}
