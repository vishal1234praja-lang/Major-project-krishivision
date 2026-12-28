import * as THREE from 'three';

export type PlayerAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'sprint'
  | 'turnLeft'
  | 'turnRight'
  | 'startMove'
  | 'stopMove'
  | 'jump'
  | 'land'
  | 'enterVehicle'
  | 'exitVehicle';

const _euler = new THREE.Euler(0, 0, 0, 'XYZ');
const _quat = new THREE.Quaternion();

function qArr(rx: number, ry: number, rz: number): number[] {
  _euler.set(rx, ry, rz, 'XYZ');
  _quat.setFromEuler(_euler);
  return [_quat.x, _quat.y, _quat.z, _quat.w];
}

type PoseSample = {
  pelvisY?: number;
  pelvis?: [number, number, number];
  spine?: [number, number, number];
  chest?: [number, number, number];
  neck?: [number, number, number];
  head?: [number, number, number];
  leftShoulder?: [number, number, number];
  leftForearm?: [number, number, number];
  rightShoulder?: [number, number, number];
  rightForearm?: [number, number, number];
  leftHip?: [number, number, number];
  leftKnee?: [number, number, number];
  leftFoot?: [number, number, number];
  rightHip?: [number, number, number];
  rightKnee?: [number, number, number];
  rightFoot?: [number, number, number];
};

const ROT_BONES: Array<Exclude<keyof PoseSample, 'pelvisY'>> = [
  'pelvis',
  'spine',
  'chest',
  'neck',
  'head',
  'leftShoulder',
  'leftForearm',
  'rightShoulder',
  'rightForearm',
  'leftHip',
  'leftKnee',
  'leftFoot',
  'rightHip',
  'rightKnee',
  'rightFoot',
];

const BASE_PELVIS_Y = 0.9;

function buildClip(name: string, times: number[], poses: PoseSample[]): THREE.AnimationClip {
  const tracks: THREE.KeyframeTrack[] = [];

  // Pelvis vertical position track (keeps grounded feet flush with ground plane!)
  const pelvisPosValues: number[] = [];
  for (let i = 0; i < times.length; i++) {
    pelvisPosValues.push(0, poses[i].pelvisY ?? BASE_PELVIS_Y, 0);
  }
  tracks.push(new THREE.VectorKeyframeTrack('pelvis.position', times, pelvisPosValues));

  // Quaternion tracks for every articulated bone
  for (const bone of ROT_BONES) {
    let hasNonZero = false;
    const values: number[] = [];
    for (let i = 0; i < times.length; i++) {
      const r = poses[i][bone];
      if (r && (r[0] !== 0 || r[1] !== 0 || r[2] !== 0)) {
        hasNonZero = true;
      }
      const q = qArr(r?.[0] ?? 0, r?.[1] ?? 0, r?.[2] ?? 0);
      values.push(q[0], q[1], q[2], q[3]);
    }
    // Always keep key locomotion bones so crossfades cleanly reset them to neutral
    if (
      hasNonZero ||
      bone === 'spine' ||
      bone === 'chest' ||
      bone === 'leftShoulder' ||
      bone === 'rightShoulder' ||
      bone === 'leftForearm' ||
      bone === 'rightForearm' ||
      bone === 'leftHip' ||
      bone === 'rightHip' ||
      bone === 'leftKnee' ||
      bone === 'rightKnee'
    ) {
      tracks.push(new THREE.QuaternionKeyframeTrack(`${bone}.quaternion`, times, values));
    }
  }

  return new THREE.AnimationClip(name, times[times.length - 1], tracks);
}

/** Creates all 12 AnimationClips for the GTA Jabalpur protagonist. */
function createPlayerAnimationClips(): Record<PlayerAnimState, THREE.AnimationClip> {
  // 1. IDLE (2.8s calm street stance with subtle breathing & natural head scan)
  const idle = buildClip('idle', [0, 0.7, 1.4, 2.1, 2.8], [
    {
      pelvisY: 0.9,
      pelvis: [0, 0.04, 0],
      spine: [0.02, -0.02, 0],
      chest: [0.01, -0.02, 0],
      head: [-0.01, 0.05, 0],
      leftShoulder: [0.04, 0, -0.1],
      leftForearm: [-0.22, 0, 0],
      rightShoulder: [0.02, 0, 0.1],
      rightForearm: [-0.24, 0, 0],
      leftHip: [0, -0.05, -0.03],
      leftKnee: [0.04, 0, 0],
      rightHip: [0.03, 0.06, 0.03],
      rightKnee: [0.03, 0, 0],
    },
    {
      pelvisY: 0.903,
      pelvis: [0, 0.03, 0],
      spine: [-0.005, -0.02, 0],
      chest: [-0.015, -0.01, 0],
      head: [-0.02, 0.12, 0.01],
      leftShoulder: [0.06, 0, -0.11],
      leftForearm: [-0.24, 0, 0],
      rightShoulder: [0.01, 0, 0.11],
      rightForearm: [-0.26, 0, 0],
      leftHip: [0, -0.05, -0.03],
      leftKnee: [0.03, 0, 0],
      rightHip: [0.03, 0.06, 0.03],
      rightKnee: [0.02, 0, 0],
    },
    {
      pelvisY: 0.898,
      pelvis: [0, 0.04, 0],
      spine: [0.025, -0.01, 0],
      chest: [0.015, 0, 0],
      head: [0, -0.02, 0],
      leftShoulder: [0.03, 0, -0.095],
      leftForearm: [-0.2, 0, 0],
      rightShoulder: [0.03, 0, 0.095],
      rightForearm: [-0.22, 0, 0],
      leftHip: [0, -0.05, -0.03],
      leftKnee: [0.045, 0, 0],
      rightHip: [0.03, 0.06, 0.03],
      rightKnee: [0.04, 0, 0],
    },
    {
      pelvisY: 0.902,
      pelvis: [0, 0.03, 0],
      spine: [0, -0.02, 0],
      chest: [-0.01, -0.02, 0],
      head: [-0.015, -0.11, -0.01],
      leftShoulder: [0.05, 0, -0.105],
      leftForearm: [-0.23, 0, 0],
      rightShoulder: [0.02, 0, 0.105],
      rightForearm: [-0.25, 0, 0],
      leftHip: [0, -0.05, -0.03],
      leftKnee: [0.03, 0, 0],
      rightHip: [0.03, 0.06, 0.03],
      rightKnee: [0.025, 0, 0],
    },
    {
      pelvisY: 0.9,
      pelvis: [0, 0.04, 0],
      spine: [0.02, -0.02, 0],
      chest: [0.01, -0.02, 0],
      head: [-0.01, 0.05, 0],
      leftShoulder: [0.04, 0, -0.1],
      leftForearm: [-0.22, 0, 0],
      rightShoulder: [0.02, 0, 0.1],
      rightForearm: [-0.24, 0, 0],
      leftHip: [0, -0.05, -0.03],
      leftKnee: [0.04, 0, 0],
      rightHip: [0.03, 0.06, 0.03],
      rightKnee: [0.03, 0, 0],
    },
  ]);

  // 2. WALK (1.0s confident street stride — lower pelvis at contact so feet stay flush)
  const walk = buildClip('walk', [0, 0.25, 0.5, 0.75, 1.0], [
    {
      pelvisY: 0.865,
      pelvis: [0.04, 0.08, 0.02],
      spine: [0.04, -0.06, -0.02],
      chest: [0.03, -0.06, 0],
      head: [-0.04, 0.03, 0],
      leftShoulder: [0.42, 0, -0.09],
      leftForearm: [-0.28, 0, 0],
      rightShoulder: [-0.46, 0, 0.09],
      rightForearm: [-0.48, 0, 0],
      leftHip: [-0.48, 0, 0],
      leftKnee: [0.16, 0, 0],
      leftFoot: [0.16, 0, 0],
      rightHip: [0.42, 0, 0],
      rightKnee: [0.34, 0, 0],
      rightFoot: [-0.28, 0, 0],
    },
    {
      pelvisY: 0.905,
      pelvis: [0.03, 0, -0.02],
      spine: [0.04, 0, 0.015],
      chest: [0.03, 0, 0],
      head: [-0.03, 0, 0],
      leftShoulder: [0.0, 0, -0.1],
      leftForearm: [-0.34, 0, 0],
      rightShoulder: [0.0, 0, 0.1],
      rightForearm: [-0.34, 0, 0],
      leftHip: [-0.05, 0, 0],
      leftKnee: [0.06, 0, 0],
      leftFoot: [0.0, 0, 0],
      rightHip: [-0.18, 0, 0],
      rightKnee: [0.68, 0, 0],
      rightFoot: [-0.16, 0, 0],
    },
    {
      pelvisY: 0.865,
      pelvis: [0.04, -0.08, -0.02],
      spine: [0.04, 0.06, 0.02],
      chest: [0.03, 0.06, 0],
      head: [-0.04, -0.03, 0],
      leftShoulder: [-0.46, 0, -0.09],
      leftForearm: [-0.48, 0, 0],
      rightShoulder: [0.42, 0, 0.09],
      rightForearm: [-0.28, 0, 0],
      leftHip: [0.42, 0, 0],
      leftKnee: [0.34, 0, 0],
      leftFoot: [-0.28, 0, 0],
      rightHip: [-0.48, 0, 0],
      rightKnee: [0.16, 0, 0],
      rightFoot: [0.16, 0, 0],
    },
    {
      pelvisY: 0.905,
      pelvis: [0.03, 0, 0.02],
      spine: [0.04, 0, -0.015],
      chest: [0.03, 0, 0],
      head: [-0.03, 0, 0],
      leftShoulder: [0.0, 0, -0.1],
      leftForearm: [-0.34, 0, 0],
      rightShoulder: [0.0, 0, 0.1],
      rightForearm: [-0.34, 0, 0],
      leftHip: [-0.18, 0, 0],
      leftKnee: [0.68, 0, 0],
      leftFoot: [-0.16, 0, 0],
      rightHip: [-0.05, 0, 0],
      rightKnee: [0.06, 0, 0],
      rightFoot: [0.0, 0, 0],
    },
    {
      pelvisY: 0.865,
      pelvis: [0.04, 0.08, 0.02],
      spine: [0.04, -0.06, -0.02],
      chest: [0.03, -0.06, 0],
      head: [-0.04, 0.03, 0],
      leftShoulder: [0.42, 0, -0.09],
      leftForearm: [-0.28, 0, 0],
      rightShoulder: [-0.46, 0, 0.09],
      rightForearm: [-0.48, 0, 0],
      leftHip: [-0.48, 0, 0],
      leftKnee: [0.16, 0, 0],
      leftFoot: [0.16, 0, 0],
      rightHip: [0.42, 0, 0],
      rightKnee: [0.34, 0, 0],
      rightFoot: [-0.28, 0, 0],
    },
  ]);

  // 3. RUN (0.72s athletic jog with forward torso lean & stronger knee lift)
  const run = buildClip('run', [0, 0.18, 0.36, 0.54, 0.72], [
    {
      pelvisY: 0.855,
      pelvis: [0.1, 0.12, 0.03],
      spine: [0.11, -0.09, -0.02],
      chest: [0.07, -0.08, 0],
      head: [-0.18, 0.04, 0],
      leftShoulder: [0.68, 0, -0.1],
      leftForearm: [-0.95, 0, 0],
      rightShoulder: [-0.72, 0, 0.1],
      rightForearm: [-1.05, 0, 0],
      leftHip: [-0.76, 0, 0],
      leftKnee: [0.38, 0, 0],
      leftFoot: [0.15, 0, 0],
      rightHip: [0.58, 0, 0],
      rightKnee: [0.85, 0, 0],
      rightFoot: [-0.35, 0, 0],
    },
    {
      pelvisY: 0.925,
      pelvis: [0.08, 0, -0.02],
      spine: [0.12, 0, 0.015],
      chest: [0.06, 0, 0],
      head: [-0.16, 0, 0],
      leftShoulder: [0.04, 0, -0.11],
      leftForearm: [-1.05, 0, 0],
      rightShoulder: [-0.04, 0, 0.11],
      rightForearm: [-1.05, 0, 0],
      leftHip: [-0.12, 0, 0],
      leftKnee: [0.22, 0, 0],
      leftFoot: [0.05, 0, 0],
      rightHip: [-0.45, 0, 0],
      rightKnee: [1.18, 0, 0],
      rightFoot: [-0.25, 0, 0],
    },
    {
      pelvisY: 0.855,
      pelvis: [0.1, -0.12, -0.03],
      spine: [0.11, 0.09, 0.02],
      chest: [0.07, 0.08, 0],
      head: [-0.18, -0.04, 0],
      leftShoulder: [-0.72, 0, -0.1],
      leftForearm: [-1.05, 0, 0],
      rightShoulder: [0.68, 0, 0.1],
      rightForearm: [-0.95, 0, 0],
      leftHip: [0.58, 0, 0],
      leftKnee: [0.85, 0, 0],
      leftFoot: [-0.35, 0, 0],
      rightHip: [-0.76, 0, 0],
      rightKnee: [0.38, 0, 0],
      rightFoot: [0.15, 0, 0],
    },
    {
      pelvisY: 0.925,
      pelvis: [0.08, 0, 0.02],
      spine: [0.12, 0, -0.015],
      chest: [0.06, 0, 0],
      head: [-0.16, 0, 0],
      leftShoulder: [-0.04, 0, -0.11],
      leftForearm: [-1.05, 0, 0],
      rightShoulder: [0.04, 0, 0.11],
      rightForearm: [-1.05, 0, 0],
      leftHip: [-0.45, 0, 0],
      leftKnee: [1.18, 0, 0],
      leftFoot: [-0.25, 0, 0],
      rightHip: [-0.12, 0, 0],
      rightKnee: [0.22, 0, 0],
      rightFoot: [0.05, 0, 0],
    },
    {
      pelvisY: 0.855,
      pelvis: [0.1, 0.12, 0.03],
      spine: [0.11, -0.09, -0.02],
      chest: [0.07, -0.08, 0],
      head: [-0.18, 0.04, 0],
      leftShoulder: [0.68, 0, -0.1],
      leftForearm: [-0.95, 0, 0],
      rightShoulder: [-0.72, 0, 0.1],
      rightForearm: [-1.05, 0, 0],
      leftHip: [-0.76, 0, 0],
      leftKnee: [0.38, 0, 0],
      leftFoot: [0.15, 0, 0],
      rightHip: [0.58, 0, 0],
      rightKnee: [0.85, 0, 0],
      rightFoot: [-0.35, 0, 0],
    },
  ]);

  // 4. SPRINT (0.56s high-energy sprint with deep lean & sharp pump)
  const sprint = buildClip('sprint', [0, 0.14, 0.28, 0.42, 0.56], [
    {
      pelvisY: 0.84,
      pelvis: [0.16, 0.16, 0.04],
      spine: [0.17, -0.12, -0.03],
      chest: [0.11, -0.12, 0],
      head: [-0.28, 0.05, 0],
      leftShoulder: [0.95, 0, -0.12],
      leftForearm: [-1.25, 0, 0],
      rightShoulder: [-1.05, 0, 0.12],
      rightForearm: [-1.35, 0, 0],
      leftHip: [-0.98, 0, 0],
      leftKnee: [0.55, 0, 0],
      leftFoot: [0.22, 0, 0],
      rightHip: [0.76, 0, 0],
      rightKnee: [1.05, 0, 0],
      rightFoot: [-0.45, 0, 0],
    },
    {
      pelvisY: 0.94,
      pelvis: [0.14, 0, -0.03],
      spine: [0.17, 0, 0.02],
      chest: [0.1, 0, 0],
      head: [-0.25, 0, 0],
      leftShoulder: [0.08, 0, -0.12],
      leftForearm: [-1.32, 0, 0],
      rightShoulder: [-0.08, 0, 0.12],
      rightForearm: [-1.32, 0, 0],
      leftHip: [-0.18, 0, 0],
      leftKnee: [0.35, 0, 0],
      leftFoot: [0.08, 0, 0],
      rightHip: [-0.65, 0, 0],
      rightKnee: [1.45, 0, 0],
      rightFoot: [-0.3, 0, 0],
    },
    {
      pelvisY: 0.84,
      pelvis: [0.16, -0.16, -0.04],
      spine: [0.17, 0.12, 0.03],
      chest: [0.11, 0.12, 0],
      head: [-0.28, -0.05, 0],
      leftShoulder: [-1.05, 0, -0.12],
      leftForearm: [-1.35, 0, 0],
      rightShoulder: [0.95, 0, 0.12],
      rightForearm: [-1.25, 0, 0],
      leftHip: [0.76, 0, 0],
      leftKnee: [1.05, 0, 0],
      leftFoot: [-0.45, 0, 0],
      rightHip: [-0.98, 0, 0],
      rightKnee: [0.55, 0, 0],
      rightFoot: [0.22, 0, 0],
    },
    {
      pelvisY: 0.94,
      pelvis: [0.14, 0, 0.03],
      spine: [0.17, 0, -0.02],
      chest: [0.1, 0, 0],
      head: [-0.25, 0, 0],
      leftShoulder: [-0.08, 0, -0.12],
      leftForearm: [-1.32, 0, 0],
      rightShoulder: [0.08, 0, 0.12],
      rightForearm: [-1.32, 0, 0],
      leftHip: [-0.65, 0, 0],
      leftKnee: [1.45, 0, 0],
      leftFoot: [-0.3, 0, 0],
      rightHip: [-0.18, 0, 0],
      rightKnee: [0.35, 0, 0],
      rightFoot: [0.08, 0, 0],
    },
    {
      pelvisY: 0.84,
      pelvis: [0.16, 0.16, 0.04],
      spine: [0.17, -0.12, -0.03],
      chest: [0.11, -0.12, 0],
      head: [-0.28, 0.05, 0],
      leftShoulder: [0.95, 0, -0.12],
      leftForearm: [-1.25, 0, 0],
      rightShoulder: [-1.05, 0, 0.12],
      rightForearm: [-1.35, 0, 0],
      leftHip: [-0.98, 0, 0],
      leftKnee: [0.55, 0, 0],
      leftFoot: [0.22, 0, 0],
      rightHip: [0.76, 0, 0],
      rightKnee: [1.05, 0, 0],
      rightFoot: [-0.45, 0, 0],
    },
  ]);

  // 5. TURN LEFT (0.58s crisp pivot step leading with head & shoulders)
  const turnLeft = buildClip('turnLeft', [0, 0.29, 0.58], [
    {
      pelvisY: 0.89,
      pelvis: [0.02, 0.08, 0.04],
      spine: [0.02, 0.12, 0.03],
      chest: [0.02, 0.12, 0],
      head: [0, 0.22, 0],
      leftShoulder: [0.15, 0, -0.14],
      leftForearm: [-0.36, 0, 0],
      rightShoulder: [-0.15, 0, 0.12],
      rightForearm: [-0.3, 0, 0],
      leftHip: [-0.18, 0.14, -0.04],
      leftKnee: [0.28, 0, 0],
      rightHip: [0.05, -0.04, 0.02],
      rightKnee: [0.12, 0, 0],
    },
    {
      pelvisY: 0.875,
      pelvis: [0.02, 0.02, 0.02],
      spine: [0.02, 0.14, 0.04],
      chest: [0.02, 0.1, 0],
      head: [0, 0.18, 0],
      leftShoulder: [-0.1, 0, -0.12],
      leftForearm: [-0.32, 0, 0],
      rightShoulder: [0.12, 0, 0.14],
      rightForearm: [-0.35, 0, 0],
      leftHip: [0.04, 0.06, -0.02],
      leftKnee: [0.1, 0, 0],
      rightHip: [-0.16, -0.06, 0.04],
      rightKnee: [0.26, 0, 0],
    },
    {
      pelvisY: 0.89,
      pelvis: [0.02, 0.08, 0.04],
      spine: [0.02, 0.12, 0.03],
      chest: [0.02, 0.12, 0],
      head: [0, 0.22, 0],
      leftShoulder: [0.15, 0, -0.14],
      leftForearm: [-0.36, 0, 0],
      rightShoulder: [-0.15, 0, 0.12],
      rightForearm: [-0.3, 0, 0],
      leftHip: [-0.18, 0.14, -0.04],
      leftKnee: [0.28, 0, 0],
      rightHip: [0.05, -0.04, 0.02],
      rightKnee: [0.12, 0, 0],
    },
  ]);

  // 6. TURN RIGHT (mirror pivot step)
  const turnRight = buildClip('turnRight', [0, 0.29, 0.58], [
    {
      pelvisY: 0.89,
      pelvis: [0.02, -0.08, -0.04],
      spine: [0.02, -0.12, -0.03],
      chest: [0.02, -0.12, 0],
      head: [0, -0.22, 0],
      leftShoulder: [-0.15, 0, -0.12],
      leftForearm: [-0.3, 0, 0],
      rightShoulder: [0.15, 0, 0.14],
      rightForearm: [-0.36, 0, 0],
      leftHip: [0.05, 0.04, -0.02],
      leftKnee: [0.12, 0, 0],
      rightHip: [-0.18, -0.14, 0.04],
      rightKnee: [0.28, 0, 0],
    },
    {
      pelvisY: 0.875,
      pelvis: [0.02, -0.02, -0.02],
      spine: [0.02, -0.14, -0.04],
      chest: [0.02, -0.1, 0],
      head: [0, -0.18, 0],
      leftShoulder: [0.12, 0, -0.14],
      leftForearm: [-0.35, 0, 0],
      rightShoulder: [-0.1, 0, 0.12],
      rightForearm: [-0.32, 0, 0],
      leftHip: [-0.16, 0.06, -0.04],
      leftKnee: [0.26, 0, 0],
      rightHip: [0.04, -0.06, 0.02],
      rightKnee: [0.1, 0, 0],
    },
    {
      pelvisY: 0.89,
      pelvis: [0.02, -0.08, -0.04],
      spine: [0.02, -0.12, -0.03],
      chest: [0.02, -0.12, 0],
      head: [0, -0.22, 0],
      leftShoulder: [-0.15, 0, -0.12],
      leftForearm: [-0.3, 0, 0],
      rightShoulder: [0.15, 0, 0.14],
      rightForearm: [-0.36, 0, 0],
      leftHip: [0.05, 0.04, -0.02],
      leftKnee: [0.12, 0, 0],
      rightHip: [-0.18, -0.14, 0.04],
      rightKnee: [0.28, 0, 0],
    },
  ]);

  // 7. START MOVE (0.28s forward push-off from idle)
  const startMove = buildClip('startMove', [0, 0.13, 0.28], [
    {
      pelvisY: 0.885,
      pelvis: [0.02, 0.02, 0],
      spine: [0.04, 0, 0],
      chest: [0.03, 0, 0],
      head: [-0.04, 0, 0],
      leftShoulder: [0.08, 0, -0.1],
      leftForearm: [-0.28, 0, 0],
      rightShoulder: [-0.05, 0, 0.1],
      rightForearm: [-0.28, 0, 0],
      leftHip: [-0.05, 0, 0],
      leftKnee: [0.12, 0, 0],
      rightHip: [0.05, 0, 0],
      rightKnee: [0.12, 0, 0],
    },
    {
      pelvisY: 0.85,
      pelvis: [0.12, 0.08, 0],
      spine: [0.14, -0.06, 0],
      chest: [0.08, -0.06, 0],
      head: [-0.16, 0, 0],
      leftShoulder: [0.35, 0, -0.11],
      leftForearm: [-0.52, 0, 0],
      rightShoulder: [-0.42, 0, 0.11],
      rightForearm: [-0.62, 0, 0],
      leftHip: [-0.5, 0, 0],
      leftKnee: [0.46, 0, 0],
      rightHip: [0.36, 0, 0],
      rightKnee: [0.22, 0, 0],
      rightFoot: [-0.32, 0, 0],
    },
    {
      pelvisY: 0.865,
      pelvis: [0.05, 0.08, 0],
      spine: [0.06, -0.06, 0],
      chest: [0.04, -0.05, 0],
      head: [-0.06, 0, 0],
      leftShoulder: [0.42, 0, -0.09],
      leftForearm: [-0.32, 0, 0],
      rightShoulder: [-0.44, 0, 0.09],
      rightForearm: [-0.48, 0, 0],
      leftHip: [-0.46, 0, 0],
      leftKnee: [0.18, 0, 0],
      rightHip: [0.4, 0, 0],
      rightKnee: [0.32, 0, 0],
    },
  ]);

  // 8. STOP MOVE (0.34s crisp heel plant & settle back to idle)
  const stopMove = buildClip('stopMove', [0, 0.16, 0.34], [
    {
      pelvisY: 0.86,
      pelvis: [0.05, 0.04, 0],
      spine: [0.06, -0.04, 0],
      chest: [0.04, 0, 0],
      head: [-0.06, 0, 0],
      leftShoulder: [0.22, 0, -0.11],
      leftForearm: [-0.4, 0, 0],
      rightShoulder: [-0.22, 0, 0.11],
      rightForearm: [-0.4, 0, 0],
      leftHip: [-0.32, 0, 0],
      leftKnee: [0.32, 0, 0],
      rightHip: [0.24, 0, 0],
      rightKnee: [0.22, 0, 0],
    },
    {
      pelvisY: 0.855,
      pelvis: [-0.03, 0.02, 0],
      spine: [-0.04, -0.02, 0],
      chest: [-0.02, 0, 0],
      head: [0.03, 0, 0],
      leftShoulder: [-0.06, 0, -0.12],
      leftForearm: [-0.32, 0, 0],
      rightShoulder: [0.06, 0, 0.12],
      rightForearm: [-0.32, 0, 0],
      leftHip: [-0.12, -0.04, -0.03],
      leftKnee: [0.28, 0, 0],
      rightHip: [0.06, 0.04, 0.03],
      rightKnee: [0.22, 0, 0],
    },
    {
      pelvisY: 0.9,
      pelvis: [0, 0.04, 0],
      spine: [0.02, -0.02, 0],
      chest: [0.01, -0.02, 0],
      head: [-0.01, 0.04, 0],
      leftShoulder: [0.04, 0, -0.1],
      leftForearm: [-0.22, 0, 0],
      rightShoulder: [0.02, 0, 0.1],
      rightForearm: [-0.24, 0, 0],
      leftHip: [0, -0.05, -0.03],
      leftKnee: [0.04, 0, 0],
      rightHip: [0.03, 0.06, 0.03],
      rightKnee: [0.03, 0, 0],
    },
  ]);

  // 9. JUMP (0.46s anticipation -> airborne tucked arc)
  const jump = buildClip('jump', [0, 0.11, 0.28, 0.46], [
    {
      pelvisY: 0.78,
      pelvis: [0.1, 0, 0],
      spine: [0.14, 0, 0],
      chest: [0.08, 0, 0],
      head: [-0.14, 0, 0],
      leftShoulder: [0.45, 0, -0.16],
      leftForearm: [-0.55, 0, 0],
      rightShoulder: [0.45, 0, 0.16],
      rightForearm: [-0.55, 0, 0],
      leftHip: [-0.48, 0, 0],
      leftKnee: [0.76, 0, 0],
      leftFoot: [-0.2, 0, 0],
      rightHip: [-0.48, 0, 0],
      rightKnee: [0.76, 0, 0],
      rightFoot: [-0.2, 0, 0],
    },
    {
      pelvisY: 0.96,
      pelvis: [-0.05, 0, 0],
      spine: [-0.06, 0, 0],
      chest: [-0.05, 0, 0],
      head: [-0.06, 0, 0],
      leftShoulder: [-0.85, 0, -0.26],
      leftForearm: [-0.45, 0, 0],
      rightShoulder: [-0.75, 0, 0.26],
      rightForearm: [-0.5, 0, 0],
      leftHip: [-0.55, 0, 0],
      leftKnee: [0.62, 0, 0],
      leftFoot: [0.22, 0, 0],
      rightHip: [0.18, 0, 0],
      rightKnee: [0.35, 0, 0],
      rightFoot: [0.38, 0, 0],
    },
    {
      pelvisY: 0.95,
      pelvis: [0.05, 0, 0],
      spine: [0.06, 0, 0],
      chest: [0.04, 0, 0],
      head: [-0.05, 0, 0],
      leftShoulder: [-0.58, 0, -0.34],
      leftForearm: [-0.62, 0, 0],
      rightShoulder: [-0.46, 0, 0.34],
      rightForearm: [-0.58, 0, 0],
      leftHip: [-0.68, 0, 0],
      leftKnee: [0.88, 0, 0],
      leftFoot: [0.18, 0, 0],
      rightHip: [-0.25, 0, 0],
      rightKnee: [0.72, 0, 0],
      rightFoot: [0.22, 0, 0],
    },
    {
      pelvisY: 0.92,
      pelvis: [0.08, 0, 0],
      spine: [0.1, 0, 0],
      chest: [0.05, 0, 0],
      head: [-0.06, 0, 0],
      leftShoulder: [-0.36, 0, -0.32],
      leftForearm: [-0.48, 0, 0],
      rightShoulder: [-0.36, 0, 0.32],
      rightForearm: [-0.48, 0, 0],
      leftHip: [-0.45, 0, 0],
      leftKnee: [0.58, 0, 0],
      rightHip: [-0.2, 0, 0],
      rightKnee: [0.42, 0, 0],
    },
  ]);

  // 10. LAND (0.32s soft knee absorption then upright recovery)
  const land = buildClip('land', [0, 0.11, 0.32], [
    {
      pelvisY: 0.72,
      pelvis: [0.14, 0, 0],
      spine: [0.18, 0, 0],
      chest: [0.1, 0, 0],
      head: [-0.18, 0, 0],
      leftShoulder: [0.22, 0, -0.28],
      leftForearm: [-0.62, 0, 0],
      rightShoulder: [0.22, 0, 0.28],
      rightForearm: [-0.62, 0, 0],
      leftHip: [-0.62, -0.05, -0.06],
      leftKnee: [1.02, 0, 0],
      leftFoot: [-0.35, 0, 0],
      rightHip: [-0.62, 0.05, 0.06],
      rightKnee: [1.02, 0, 0],
      rightFoot: [-0.35, 0, 0],
    },
    {
      pelvisY: 0.84,
      pelvis: [0.06, 0, 0],
      spine: [0.08, 0, 0],
      chest: [0.04, 0, 0],
      head: [-0.08, 0, 0],
      leftShoulder: [0.08, 0, -0.16],
      leftForearm: [-0.38, 0, 0],
      rightShoulder: [0.08, 0, 0.16],
      rightForearm: [-0.38, 0, 0],
      leftHip: [-0.25, -0.04, -0.03],
      leftKnee: [0.46, 0, 0],
      leftFoot: [-0.18, 0, 0],
      rightHip: [-0.25, 0.04, 0.03],
      rightKnee: [0.46, 0, 0],
      rightFoot: [-0.18, 0, 0],
    },
    {
      pelvisY: 0.9,
      pelvis: [0, 0.04, 0],
      spine: [0.02, -0.02, 0],
      chest: [0.01, -0.02, 0],
      head: [-0.01, 0.04, 0],
      leftShoulder: [0.04, 0, -0.1],
      leftForearm: [-0.22, 0, 0],
      rightShoulder: [0.02, 0, 0.1],
      rightForearm: [-0.24, 0, 0],
      leftHip: [0, -0.05, -0.03],
      leftKnee: [0.04, 0, 0],
      rightHip: [0.03, 0.06, 0.03],
      rightKnee: [0.03, 0, 0],
    },
  ]);

  // 11. ENTER VEHICLE (0.40s mounting leg-swing over motorcycle saddle + reach to bars)
  const enterVehicle = buildClip('enterVehicle', [0, 0.18, 0.4], [
    {
      pelvisY: 0.88,
      pelvis: [0.06, 0, 0],
      spine: [0.08, -0.05, 0],
      chest: [0.06, -0.05, 0],
      head: [-0.06, 0, 0],
      leftShoulder: [-0.45, 0, -0.16],
      leftForearm: [-0.42, 0, 0],
      rightShoulder: [-0.5, 0, 0.14],
      rightForearm: [-0.48, 0, 0],
      leftHip: [-0.08, 0, -0.05],
      leftKnee: [0.16, 0, 0],
      rightHip: [-0.42, -0.15, 0.15],
      rightKnee: [0.85, 0, 0],
    },
    {
      pelvisY: 0.94,
      pelvis: [0.12, 0.12, -0.08],
      spine: [0.18, -0.08, 0.05],
      chest: [0.12, -0.05, 0],
      head: [-0.14, 0, 0],
      leftShoulder: [-0.88, 0, -0.18],
      leftForearm: [-0.45, 0, 0],
      rightShoulder: [-0.9, 0, 0.18],
      rightForearm: [-0.48, 0, 0],
      leftHip: [-0.28, 0, -0.18],
      leftKnee: [0.46, 0, 0],
      rightHip: [-0.92, -0.25, 0.55],
      rightKnee: [1.18, 0, 0],
    },
    {
      pelvisY: 0.78,
      pelvis: [0.14, 0, 0],
      spine: [0.24, 0, 0],
      chest: [0.12, 0, 0],
      head: [-0.22, 0, 0],
      leftShoulder: [-0.96, 0, -0.2],
      leftForearm: [-0.52, 0, 0],
      rightShoulder: [-0.96, 0, 0.2],
      rightForearm: [-0.52, 0, 0],
      leftHip: [-0.88, 0.18, -0.28],
      leftKnee: [1.15, 0, 0],
      rightHip: [-0.88, -0.18, 0.28],
      rightKnee: [1.15, 0, 0],
    },
  ]);

  // 12. EXIT VEHICLE (0.44s swing leg down from saddle & settle upright beside bike)
  const exitVehicle = buildClip('exitVehicle', [0, 0.16, 0.3, 0.44], [
    {
      pelvisY: 0.78,
      pelvis: [0.14, 0, 0],
      spine: [0.2, 0, 0],
      chest: [0.1, 0, 0],
      head: [-0.18, 0, 0],
      leftShoulder: [-0.85, 0, -0.2],
      leftForearm: [-0.5, 0, 0],
      rightShoulder: [-0.85, 0, 0.2],
      rightForearm: [-0.5, 0, 0],
      leftHip: [-0.84, 0.16, -0.26],
      leftKnee: [1.1, 0, 0],
      rightHip: [-0.84, -0.16, 0.26],
      rightKnee: [1.1, 0, 0],
    },
    {
      pelvisY: 0.9,
      pelvis: [0.08, -0.1, 0.08],
      spine: [0.1, 0.08, -0.05],
      chest: [0.06, 0.04, 0],
      head: [-0.08, 0, 0],
      leftShoulder: [-0.45, 0, -0.2],
      leftForearm: [-0.38, 0, 0],
      rightShoulder: [-0.45, 0, 0.2],
      rightForearm: [-0.38, 0, 0],
      leftHip: [-0.18, 0, -0.12],
      leftKnee: [0.35, 0, 0],
      rightHip: [-0.62, 0.18, 0.44],
      rightKnee: [0.92, 0, 0],
    },
    {
      pelvisY: 0.83,
      pelvis: [0.04, 0, 0],
      spine: [0.05, 0, 0],
      chest: [0.03, 0, 0],
      head: [-0.04, 0, 0],
      leftShoulder: [0.04, 0, -0.18],
      leftForearm: [-0.32, 0, 0],
      rightShoulder: [0.04, 0, 0.18],
      rightForearm: [-0.32, 0, 0],
      leftHip: [-0.22, -0.04, -0.04],
      leftKnee: [0.46, 0, 0],
      rightHip: [-0.22, 0.04, 0.04],
      rightKnee: [0.46, 0, 0],
    },
    {
      pelvisY: 0.9,
      pelvis: [0, 0.04, 0],
      spine: [0.02, -0.02, 0],
      chest: [0.01, -0.02, 0],
      head: [-0.01, 0.04, 0],
      leftShoulder: [0.04, 0, -0.1],
      leftForearm: [-0.22, 0, 0],
      rightShoulder: [0.02, 0, 0.1],
      rightForearm: [-0.24, 0, 0],
      leftHip: [0, -0.05, -0.03],
      leftKnee: [0.04, 0, 0],
      rightHip: [0.03, 0.06, 0.03],
      rightKnee: [0.03, 0, 0],
    },
  ]);

  return {
    idle,
    walk,
    run,
    sprint,
    turnLeft,
    turnRight,
    startMove,
    stopMove,
    jump,
    land,
    enterVehicle,
    exitVehicle,
  };
}

export interface PlayerAnimFrameInput {
  horizSpeed: number;
  walkSpeed: number;
  isGrounded: boolean;
  isSprinting: boolean;
  turnRate: number; // rad/s signed (+ left, - right)
  justJumped: boolean;
  justLanded: boolean;
}

const ONE_SHOT_STATES = new Set<PlayerAnimState>([
  'startMove',
  'stopMove',
  'jump',
  'land',
  'enterVehicle',
  'exitVehicle',
]);

/**
 * Manages Three.js AnimationMixer, smooth crossfades, velocity-matched stride speeds
 * (preventing foot sliding), start/stop/turn/jump/land transitions, and vehicle mount/dismount clips.
 */
export class PlayerAnimationController {
  private readonly root: THREE.Object3D;
  private readonly mixer: THREE.AnimationMixer;
  private readonly actions: Record<PlayerAnimState, THREE.AnimationAction>;
  private currentState: PlayerAnimState = 'idle';
  private oneShotTimer = 0;
  private wasMoving = false;
  private activeLockOneShot: PlayerAnimState | null = null;

  constructor(root: THREE.Object3D) {
    this.root = root;
    this.mixer = new THREE.AnimationMixer(root);
    const clips = createPlayerAnimationClips();

    const entries = Object.entries(clips) as Array<[PlayerAnimState, THREE.AnimationClip]>;
    const actions = {} as Record<PlayerAnimState, THREE.AnimationAction>;
    for (const [key, clip] of entries) {
      const action = this.mixer.clipAction(clip);
      if (ONE_SHOT_STATES.has(key)) {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = key === 'jump' || key === 'enterVehicle';
      } else {
        action.setLoop(THREE.LoopRepeat, Infinity);
      }
      actions[key] = action;
    }
    this.actions = actions;

    // Begin in calm idle stance
    this.actions.idle.reset().play();
  }

  public getState(): PlayerAnimState {
    return this.currentState;
  }

  public triggerEnterVehicle() {
    this.activeLockOneShot = 'enterVehicle';
    this.transitionTo('enterVehicle', 0.14, true);
    this.oneShotTimer = 0.42;
  }

  public triggerExitVehicle() {
    this.activeLockOneShot = 'exitVehicle';
    this.wasMoving = false;
    this.transitionTo('exitVehicle', 0.08, true);
    this.oneShotTimer = 0.44;
  }

  public forceIdle() {
    this.activeLockOneShot = null;
    this.oneShotTimer = 0;
    this.wasMoving = false;
    this.transitionTo('idle', 0.16, false);
  }

  private transitionTo(next: PlayerAnimState, fadeDuration: number, forceRestart: boolean) {
    if (next === this.currentState && !forceRestart) return;
    const prevAction = this.actions[this.currentState];
    const nextAction = this.actions[next];

    nextAction.enabled = true;
    nextAction.setEffectiveTimeScale(1);
    nextAction.setEffectiveWeight(1);
    nextAction.reset();
    nextAction.fadeIn(fadeDuration).play();
    if (prevAction !== nextAction) {
      prevAction.fadeOut(fadeDuration);
    }
    this.currentState = next;
  }

  public update(dt: number, input: PlayerAnimFrameInput) {
    if (this.oneShotTimer > 0) {
      this.oneShotTimer = Math.max(0, this.oneShotTimer - dt);
    }

    // Explicit vehicle enter/exit clips take priority while playing
    if (this.activeLockOneShot) {
      if (this.oneShotTimer <= 0) {
        if (this.activeLockOneShot === 'exitVehicle') {
          this.activeLockOneShot = null;
          this.transitionTo('idle', 0.18, false);
        }
      }
      this.mixer.update(dt);
      return;
    }

    const isMoving = input.horizSpeed > 0.35;

    // 1. Immediate jump / land one-shots
    if (input.justJumped) {
      this.transitionTo('jump', 0.1, true);
      this.oneShotTimer = 0.46;
    } else if (input.justLanded) {
      this.transitionTo('land', 0.08, true);
      this.oneShotTimer = 0.28;
    } else if (!input.isGrounded) {
      // Remain cleanly in airborne jump pose while falling off ledges/fort steps
      if (this.currentState !== 'jump') {
        this.transitionTo('jump', 0.16, false);
      }
    } else {
      // 2. Grounded locomotion state selection with smooth start/stop & turning
      const isPlayingLocomotionOneShot =
        (this.currentState === 'land' ||
          this.currentState === 'startMove' ||
          this.currentState === 'stopMove') &&
        this.oneShotTimer > 0;

      if (!isPlayingLocomotionOneShot) {
        if (isMoving && !this.wasMoving && input.horizSpeed < 4.8) {
          this.transitionTo('startMove', 0.1, true);
          this.oneShotTimer = 0.24;
        } else if (!isMoving && this.wasMoving) {
          this.transitionTo('stopMove', 0.12, true);
          this.oneShotTimer = 0.26;
        } else if (isMoving) {
          if (input.isSprinting && input.horizSpeed > input.walkSpeed * 1.25) {
            this.transitionTo('sprint', 0.18, false);
          } else if (input.horizSpeed > input.walkSpeed * 0.88) {
            this.transitionTo('run', 0.18, false);
          } else {
            this.transitionTo('walk', 0.18, false);
          }
        } else if (input.turnRate > 1.35) {
          this.transitionTo('turnLeft', 0.16, false);
        } else if (input.turnRate < -1.35) {
          this.transitionTo('turnRight', 0.16, false);
        } else {
          this.transitionTo('idle', 0.22, false);
        }
      }
    }

    this.wasMoving = isMoving;

    // Velocity-matched playback speed prevents foot sliding across transitions
    const action = this.actions[this.currentState];
    if (this.currentState === 'walk') {
      const ratio = THREE.MathUtils.clamp(input.horizSpeed / Math.max(input.walkSpeed * 0.72, 1), 0.72, 1.32);
      action.setEffectiveTimeScale(ratio);
    } else if (this.currentState === 'run') {
      const ratio = THREE.MathUtils.clamp(input.horizSpeed / Math.max(input.walkSpeed * 1.05, 1), 0.78, 1.28);
      action.setEffectiveTimeScale(ratio);
    } else if (this.currentState === 'sprint') {
      const ratio = THREE.MathUtils.clamp(input.horizSpeed / 8.8, 0.84, 1.22);
      action.setEffectiveTimeScale(ratio);
    } else if (this.currentState === 'turnLeft' || this.currentState === 'turnRight') {
      action.setEffectiveTimeScale(THREE.MathUtils.clamp(Math.abs(input.turnRate) / 3.2, 0.85, 1.45));
    }

    this.mixer.update(dt);
  }

  public dispose() {
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.root);
  }
}
