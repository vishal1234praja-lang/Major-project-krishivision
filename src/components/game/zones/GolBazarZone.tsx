import { type MutableRefObject, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  createBarricadeTexture,
  createGroundTexture,
  createRoadTexture,
  createSidewalkTexture,
} from '../../../game/textures';
import {
  GOL_BAZAR_BUILDINGS,
  GOL_BAZAR_CONFIG,
  GOL_BAZAR_DISTANT_BLOCKS,
  GOL_BAZAR_PARKED,
  GOL_BAZAR_POLES,
  GOL_BAZAR_STREETLIGHTS,
  GOL_BAZAR_TREES,
  GOL_BAZAR_VENDORS,
  RADIATING_ROADS,
} from '../../../game/zones/golBazarData';
import { CIVIC_BEARING_RAD } from '../../../game/zones/civicCentreData';
import {
  createGolBazarDirectionTexture,
  createMemorialStoneTexture,
  createParkLawnTexture,
  createRingRoadTexture,
} from '../../../game/zones/golBazarTextures';
import type { TimeOfDay } from '../../../game/types';
import { isTouchCapable } from '../../../game/webgl';
import { Building } from '../Building';
import { MarketStall, ParkedVehicleProp } from '../CityDetails';
import { ShaheedSmarak } from '../landmarks/ShaheedSmarak';

interface GolBazarZoneProps {
  timeOfDay: TimeOfDay;
  playerPosRef: MutableRefObject<THREE.Vector3>;
}

const SKY_VERTEX_SHADER = `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAGMENT_SHADER = `
  uniform vec3 uTopColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  varying vec3 vWorldPos;

  void main() {
    vec3 dir = normalize(vWorldPos);
    float h = clamp(dir.y, 0.0, 1.0);
    vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
    col = mix(col, uTopColor, smoothstep(0.24, 0.85, h));

    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    col += uSunColor * pow(sunDot, 220.0) * 1.15;
    col += uSunColor * pow(sunDot, 12.0) * 0.24;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

const GARDEN_OPENING_ANGLES = [0, Math.PI / 2, Math.PI, -Math.PI / 2];

function isAngleNearOpening(angle: number, halfWidthRad: number, openings: number[]): boolean {
  for (const op of openings) {
    let diff = Math.abs(((angle - op + Math.PI) % (Math.PI * 2)) - Math.PI);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff < halfWidthRad) return true;
  }
  return false;
}

/**
 * Instanced foliage, streetlights, and circular overhead utility poles tailored for Gol Bazar.
 */
function GolBazarInstancedAssets({ timeOfDay }: { timeOfDay: TimeOfDay }) {
  const isSunset = timeOfDay === 'sunset';
  const baseY = GOL_BAZAR_CONFIG.sidewalkHeight;

  const planterRef = useRef<THREE.InstancedMesh>(null);
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const canopyMainRef = useRef<THREE.InstancedMesh>(null);
  const canopySubRef = useRef<THREE.InstancedMesh>(null);

  const slBaseRef = useRef<THREE.InstancedMesh>(null);
  const slMastRef = useRef<THREE.InstancedMesh>(null);
  const slArmRef = useRef<THREE.InstancedMesh>(null);
  const slHeadRef = useRef<THREE.InstancedMesh>(null);
  const slBulbRef = useRef<THREE.InstancedMesh>(null);

  const poleRef = useRef<THREE.InstancedMesh>(null);
  const crossArmRef = useRef<THREE.InstancedMesh>(null);
  const insRef = useRef<THREE.InstancedMesh>(null);

  const planterTrees = useMemo(() => GOL_BAZAR_TREES.filter((t) => t.hasPlanter), []);
  const colliderTrees = useMemo(() => GOL_BAZAR_TREES.filter((t) => t.hasCollider), []);

  useEffect(() => {
    if (planterRef.current) {
      planterTrees.forEach((t, i) => {
        _dummy.position.set(t.x, baseY + 0.14, t.z);
        _dummy.rotation.set(0, t.rotationY, 0);
        _dummy.scale.setScalar(t.scale);
        _dummy.updateMatrix();
        planterRef.current!.setMatrixAt(i, _dummy.matrix);
      });
      planterRef.current.instanceMatrix.needsUpdate = true;
      planterRef.current.computeBoundingSphere();
    }

    if (trunkRef.current && canopyMainRef.current && canopySubRef.current) {
      GOL_BAZAR_TREES.forEach((t, i) => {
        const yOff = t.hasPlanter ? baseY : 0;

        _dummy.position.set(t.x, yOff + 1.38 * t.scale, t.z);
        _dummy.rotation.set(0, t.rotationY, (i % 2 === 0 ? 1 : -1) * 0.03);
        _dummy.scale.setScalar(t.scale);
        _dummy.updateMatrix();
        trunkRef.current!.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(t.x, yOff + 3.45 * t.scale, t.z);
        _dummy.rotation.set(0.1 * (i % 3), t.rotationY, 0);
        _dummy.scale.set(t.scale * 1.05, t.scale * 0.92, t.scale);
        _dummy.updateMatrix();
        canopyMainRef.current!.setMatrixAt(i, _dummy.matrix);
        _color.set(t.tint);
        canopyMainRef.current!.setColorAt(i, _color);

        const ox = Math.cos(t.rotationY) * 0.92 * t.scale;
        const oz = Math.sin(t.rotationY) * 0.92 * t.scale;
        _dummy.position.set(t.x + ox, yOff + 3.05 * t.scale, t.z + oz);
        _dummy.rotation.set(0.2, t.rotationY + 1.1, 0.15);
        _dummy.scale.setScalar(t.scale * 0.72);
        _dummy.updateMatrix();
        canopySubRef.current!.setMatrixAt(i, _dummy.matrix);
        _color.set(t.tint).offsetHSL(0.015, 0.02, 0.05);
        canopySubRef.current!.setColorAt(i, _color);
      });
      trunkRef.current.instanceMatrix.needsUpdate = true;
      canopyMainRef.current.instanceMatrix.needsUpdate = true;
      canopySubRef.current.instanceMatrix.needsUpdate = true;
      if (canopyMainRef.current.instanceColor) canopyMainRef.current.instanceColor.needsUpdate = true;
      if (canopySubRef.current.instanceColor) canopySubRef.current.instanceColor.needsUpdate = true;
      trunkRef.current.computeBoundingSphere();
      canopyMainRef.current.computeBoundingSphere();
      canopySubRef.current.computeBoundingSphere();
    }
  }, [planterTrees, baseY]);

  useEffect(() => {
    if (
      !slBaseRef.current ||
      !slMastRef.current ||
      !slArmRef.current ||
      !slHeadRef.current ||
      !slBulbRef.current
    ) {
      return;
    }

    GOL_BAZAR_STREETLIGHTS.forEach((sl, i) => {
      const cosR = Math.cos(sl.rotationY);
      const sinR = Math.sin(sl.rotationY);
      const dirX = cosR;
      const dirZ = -sinR;

      _dummy.position.set(sl.x, baseY + 0.35, sl.z);
      _dummy.rotation.set(0, sl.rotationY, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      slBaseRef.current!.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(sl.x, baseY + 3.45, sl.z);
      _dummy.rotation.set(0, sl.rotationY, 0);
      _dummy.updateMatrix();
      slMastRef.current!.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(sl.x + dirX * 0.72, baseY + 6.26, sl.z + dirZ * 0.72);
      _dummy.rotation.set(0, sl.rotationY, -Math.PI * 0.39);
      _dummy.updateMatrix();
      slArmRef.current!.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(sl.x + dirX * 1.48, baseY + 6.5, sl.z + dirZ * 1.48);
      _dummy.rotation.set(0, sl.rotationY, 0);
      _dummy.updateMatrix();
      slHeadRef.current!.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(sl.x + dirX * 1.48, baseY + 6.4, sl.z + dirZ * 1.48);
      _dummy.rotation.set(0, sl.rotationY, 0);
      _dummy.updateMatrix();
      slBulbRef.current!.setMatrixAt(i, _dummy.matrix);
    });

    slBaseRef.current.instanceMatrix.needsUpdate = true;
    slMastRef.current.instanceMatrix.needsUpdate = true;
    slArmRef.current.instanceMatrix.needsUpdate = true;
    slHeadRef.current.instanceMatrix.needsUpdate = true;
    slBulbRef.current.instanceMatrix.needsUpdate = true;
    slBaseRef.current.computeBoundingSphere();
    slMastRef.current.computeBoundingSphere();
    slArmRef.current.computeBoundingSphere();
    slHeadRef.current.computeBoundingSphere();
    slBulbRef.current.computeBoundingSphere();
  }, [baseY]);

  useEffect(() => {
    if (!poleRef.current || !crossArmRef.current || !insRef.current) return;

    let insIdx = 0;
    GOL_BAZAR_POLES.forEach((p, i) => {
      _dummy.position.set(p.x, baseY + 3.9, p.z);
      _dummy.rotation.set(0, p.rotationY, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      poleRef.current!.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(p.x, baseY + 7.2, p.z);
      _dummy.rotation.set(0, p.rotationY, 0);
      _dummy.updateMatrix();
      crossArmRef.current!.setMatrixAt(i, _dummy.matrix);

      const cosR = Math.cos(p.rotationY);
      const sinR = Math.sin(p.rotationY);
      [-0.85, 0, 0.85].forEach((offset) => {
        const ix = p.x + offset * sinR;
        const iz = p.z + offset * cosR;
        _dummy.position.set(ix, baseY + 7.36, iz);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        insRef.current!.setMatrixAt(insIdx++, _dummy.matrix);
      });
    });

    poleRef.current.instanceMatrix.needsUpdate = true;
    crossArmRef.current.instanceMatrix.needsUpdate = true;
    insRef.current.instanceMatrix.needsUpdate = true;
    poleRef.current.computeBoundingSphere();
    crossArmRef.current.computeBoundingSphere();
    insRef.current.computeBoundingSphere();
  }, [baseY]);

  // Closed circular loop of sagging overhead utility wires wrapping Gol Bazar market
  const wireGeometry = useMemo(() => {
    const sorted = [...GOL_BAZAR_POLES].sort((a, b) => a.rotationY - b.rotationY);
    const positions: number[] = [];
    const segs = 6;
    const topY = baseY + 7.42;

    for (let i = 0; i < sorted.length; i++) {
      const a = sorted[i];
      const b = sorted[(i + 1) % sorted.length];
      const sinA = Math.sin(a.rotationY);
      const cosA = Math.cos(a.rotationY);
      const sinB = Math.sin(b.rotationY);
      const cosB = Math.cos(b.rotationY);

      [-0.85, 0, 0.85].forEach((offset) => {
        const ax = a.x + offset * sinA;
        const az = a.z + offset * cosA;
        const bx = b.x + offset * sinB;
        const bz = b.z + offset * cosB;

        for (let s = 0; s < segs; s++) {
          const t0 = s / segs;
          const t1 = (s + 1) / segs;
          const sag0 = Math.sin(t0 * Math.PI) * 0.44;
          const sag1 = Math.sin(t1 * Math.PI) * 0.44;
          positions.push(
            ax + (bx - ax) * t0,
            topY - sag0,
            az + (bz - az) * t0,
            ax + (bx - ax) * t1,
            topY - sag1,
            az + (bz - az) * t1,
          );
        }
      });
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    return geom;
  }, [baseY]);

  useEffect(() => () => wireGeometry.dispose(), [wireGeometry]);

  return (
    <group name="gol-bazar-instanced-assets">
      {/* Planter bases */}
      <instancedMesh
        ref={planterRef}
        args={[undefined, undefined, planterTrees.length]}
        receiveShadow
        castShadow
      >
        <boxGeometry args={[1.38, 0.28, 1.38]} />
        <meshStandardMaterial color="#b0a48f" roughness={0.92} />
      </instancedMesh>

      {/* Tree trunks */}
      <instancedMesh
        ref={trunkRef}
        args={[undefined, undefined, GOL_BAZAR_TREES.length]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[0.19, 0.34, 2.75, 6]} />
        <meshStandardMaterial color="#6c4d35" roughness={0.92} flatShading />
      </instancedMesh>

      {/* Primary faceted canopies */}
      <instancedMesh
        ref={canopyMainRef}
        args={[undefined, undefined, GOL_BAZAR_TREES.length]}
        castShadow
        receiveShadow
      >
        <dodecahedronGeometry args={[1.6, 0]} />
        <meshStandardMaterial roughness={0.86} flatShading />
      </instancedMesh>

      {/* Secondary canopy puffs */}
      <instancedMesh
        ref={canopySubRef}
        args={[undefined, undefined, GOL_BAZAR_TREES.length]}
        castShadow
      >
        <dodecahedronGeometry args={[1.25, 0]} />
        <meshStandardMaterial roughness={0.86} flatShading />
      </instancedMesh>

      {/* Physics colliders for playable-zone trees and electric poles */}
      <RigidBody type="fixed" colliders={false} name="gol-bazar-asset-colliders">
        {colliderTrees.map((t) => (
          <CylinderCollider
            key={t.id}
            args={[1.4 * t.scale, 0.32 * t.scale]}
            position={[t.x, baseY + 1.4 * t.scale, t.z]}
          />
        ))}
        {GOL_BAZAR_POLES.map((p) => (
          <CylinderCollider
            key={p.id}
            args={[3.5, 0.14]}
            position={[p.x, baseY + 3.5, p.z]}
          />
        ))}
      </RigidBody>

      {/* Curved Indian streetlights */}
      <instancedMesh
        ref={slBaseRef}
        args={[undefined, undefined, GOL_BAZAR_STREETLIGHTS.length]}
        castShadow
      >
        <cylinderGeometry args={[0.13, 0.18, 0.7, 6]} />
        <meshStandardMaterial color="#3c444a" roughness={0.62} metalness={0.5} />
      </instancedMesh>
      <instancedMesh
        ref={slMastRef}
        args={[undefined, undefined, GOL_BAZAR_STREETLIGHTS.length]}
        castShadow
      >
        <cylinderGeometry args={[0.06, 0.095, 5.6, 6]} />
        <meshStandardMaterial color="#596268" roughness={0.42} metalness={0.72} />
      </instancedMesh>
      <instancedMesh
        ref={slArmRef}
        args={[undefined, undefined, GOL_BAZAR_STREETLIGHTS.length]}
        castShadow
      >
        <cylinderGeometry args={[0.042, 0.052, 1.62, 5]} />
        <meshStandardMaterial color="#596268" roughness={0.42} metalness={0.72} />
      </instancedMesh>
      <instancedMesh ref={slHeadRef} args={[undefined, undefined, GOL_BAZAR_STREETLIGHTS.length]}>
        <boxGeometry args={[0.6, 0.16, 0.28]} />
        <meshStandardMaterial color="#2c3236" roughness={0.48} metalness={0.65} />
      </instancedMesh>
      <instancedMesh ref={slBulbRef} args={[undefined, undefined, GOL_BAZAR_STREETLIGHTS.length]}>
        <boxGeometry args={[0.44, 0.05, 0.2]} />
        <meshStandardMaterial
          color={isSunset ? '#ffe29a' : '#f1f5f9'}
          emissive={isSunset ? '#ffae3b' : '#ffffff'}
          emissiveIntensity={isSunset ? 2.1 : 0.12}
          roughness={0.2}
        />
      </instancedMesh>

      {/* Overhead utility poles */}
      <instancedMesh ref={poleRef} args={[undefined, undefined, GOL_BAZAR_POLES.length]} castShadow>
        <cylinderGeometry args={[0.1, 0.16, 7.8, 6]} />
        <meshStandardMaterial color="#9c988f" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={crossArmRef} args={[undefined, undefined, GOL_BAZAR_POLES.length]}>
        <boxGeometry args={[0.12, 0.12, 2.1]} />
        <meshStandardMaterial color="#4b5563" roughness={0.55} metalness={0.6} />
      </instancedMesh>
      <instancedMesh ref={insRef} args={[undefined, undefined, GOL_BAZAR_POLES.length * 3]}>
        <cylinderGeometry args={[0.05, 0.07, 0.2, 5]} />
        <meshStandardMaterial color="#e5e7eb" roughness={0.35} />
      </instancedMesh>

      {/* Single draw-call circular sagging wires */}
      <lineSegments geometry={wireGeometry}>
        <lineBasicMaterial color="#1f2428" transparent opacity={0.72} />
      </lineSegments>
    </group>
  );
}

/**
 * Overhead green Indian directional gantry signboard spanning a radiating road leaving Gol Bazar.
 */
function RadiatingDirectionGantry({
  leftText,
  centerText,
  rightText,
  subText,
  width,
  isSunset,
}: {
  leftText: string;
  centerText: string;
  rightText: string;
  subText: string;
  width: number;
  isSunset: boolean;
}) {
  const tex = useMemo(
    () => createGolBazarDirectionTexture(leftText, centerText, rightText, subText),
    [leftText, centerText, rightText, subText],
  );
  useEffect(() => () => tex.dispose(), [tex]);

  const spanHalf = width / 2 + 1.1;

  return (
    <group position={[0, 0, 74.5]} rotation={[0, Math.PI, 0]}>
      {[-spanHalf, spanHalf].map((px, i) => (
        <group key={i} position={[px, 0, 0]}>
          <RigidBody type="fixed" colliders={false}>
            <CylinderCollider args={[3.4, 0.2]} position={[0, 3.4, 0]} />
          </RigidBody>
          <mesh position={[0, 0.35, 0]} castShadow>
            <boxGeometry args={[0.56, 0.7, 0.56]} />
            <meshStandardMaterial color="#a6a194" roughness={0.9} />
          </mesh>
          <mesh position={[0, 3.65, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.18, 6.5, 8]} />
            <meshStandardMaterial color="#6a7278" roughness={0.38} metalness={0.78} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 6.5, 0]} castShadow>
        <boxGeometry args={[spanHalf * 2 + 0.5, 0.26, 0.26]} />
        <meshStandardMaterial color="#6a7278" roughness={0.38} metalness={0.78} />
      </mesh>
      <mesh position={[0, 7.0, 0.22]} castShadow>
        <boxGeometry args={[Math.min(11.4, width - 0.6), 2.55, 0.16]} />
        <meshStandardMaterial color="#0f4c30" roughness={0.55} metalness={0.22} />
      </mesh>
      {/* Front face readable from inside Gol Bazar */}
      <mesh position={[0, 7.0, 0.32]}>
        <planeGeometry args={[Math.min(11.0, width - 1.0), 2.38]} />
        <meshStandardMaterial
          map={tex}
          roughness={0.44}
          emissive={isSunset ? '#0f6a3f' : '#000000'}
          emissiveIntensity={isSunset ? 0.16 : 0}
        />
      </mesh>
    </group>
  );
}

/**
 * Full Gol Bazar & Shaheed Smarak Zone (Jabalpur, Madhya Pradesh).
 * Built to real-world proportions around origin (23.1707° N, 79.9287° E).
 * Road geometry follows OpenStreetMap bearings; layout © OpenStreetMap contributors.
 */
export function GolBazarZone({ timeOfDay, playerPosRef }: GolBazarZoneProps) {
  const { gl, scene } = useThree();
  const isSunset = timeOfDay === 'sunset';
  const sunLightRef = useRef<THREE.DirectionalLight>(null);
  const sunTargetRef = useRef<THREE.Object3D>(new THREE.Object3D());

  const anisotropy = useMemo(
    () => Math.min(gl.capabilities.getMaxAnisotropy(), 8),
    [gl],
  );
  const shadowSize = useMemo(() => (isTouchCapable() ? 1024 : 2048), []);

  // Studio PMREM reflection environment for brass finial, metallic poles, motorcycle, glass
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    return () => {
      scene.environment = null;
      envTarget.dispose();
    };
  }, [gl, scene]);

  useEffect(() => {
    const target = sunTargetRef.current;
    scene.add(target);
    if (sunLightRef.current) {
      sunLightRef.current.target = target;
    }
    return () => {
      scene.remove(target);
    };
  }, [scene]);

  const textures = useMemo(() => {
    return {
      ringRoad: createRingRoadTexture(anisotropy),
      radRoad: createRoadTexture(7, anisotropy),
      parkLawn: createParkLawnTexture(anisotropy),
      stone: createMemorialStoneTexture(anisotropy),
      sidewalk: createSidewalkTexture(16, 16, anisotropy),
      ground: createGroundTexture(anisotropy),
      barricade: createBarricadeTexture(),
    };
  }, [anisotropy]);

  useEffect(() => {
    return () => {
      Object.values(textures).forEach((t) => t.dispose());
    };
  }, [textures]);

  const palette = useMemo(
    () =>
      isSunset
        ? {
            fogColor: '#e9ad76',
            topColor: '#2d4e78',
            midColor: '#cf7d54',
            horizonColor: '#f2ba7a',
            sunColor: '#ffd48a',
            sunOffset: [-48, 28, -56] as [number, number, number],
            keyColor: '#ffbe7a',
            keyIntensity: 2.35,
            hemiSky: '#a89ec9',
            hemiGround: '#8d5b3e',
            hemiIntensity: 0.92,
            ambientIntensity: 0.32,
            rimColor: '#7da1d4',
            rimIntensity: 0.42,
            hillColor: '#7c6252',
            farHillColor: '#9c7862',
          }
        : {
            fogColor: '#dce6df',
            topColor: '#3f84c5',
            midColor: '#8ec2e2',
            horizonColor: '#e6e8d9',
            sunColor: '#fff3c4',
            sunOffset: [-40, 58, -32] as [number, number, number],
            keyColor: '#fff1d2',
            keyIntensity: 2.45,
            hemiSky: '#98cbec',
            hemiGround: '#9f825b',
            hemiIntensity: 0.95,
            ambientIntensity: 0.34,
            rimColor: '#c4def5',
            rimIntensity: 0.35,
            hillColor: '#7f9174',
            farHillColor: '#9ba898',
          },
    [isSunset],
  );

  // Follow player/vehicle with snapped directional shadow camera to eliminate shadow shimmer
  useFrame(() => {
    const light = sunLightRef.current;
    if (!light) return;
    const snapX = Math.round(playerPosRef.current.x);
    const snapZ = Math.round(playerPosRef.current.z);
    sunTargetRef.current.position.set(snapX, 0, snapZ);
    light.position.set(
      snapX + palette.sunOffset[0],
      palette.sunOffset[1],
      snapZ + palette.sunOffset[2],
    );
  });

  const skyMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SKY_VERTEX_SHADER,
        fragmentShader: SKY_FRAGMENT_SHADER,
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTopColor: { value: new THREE.Color('#3f84c5') },
          uMidColor: { value: new THREE.Color('#8ec2e2') },
          uHorizonColor: { value: new THREE.Color('#e6e8d9') },
          uSunDir: { value: new THREE.Vector3(-40, 58, -32) },
          uSunColor: { value: new THREE.Color('#fff3c4') },
        },
      }),
    [],
  );

  useEffect(() => {
    skyMaterial.uniforms.uTopColor.value.set(palette.topColor);
    skyMaterial.uniforms.uMidColor.value.set(palette.midColor);
    skyMaterial.uniforms.uHorizonColor.value.set(palette.horizonColor);
    skyMaterial.uniforms.uSunDir.value.set(...palette.sunOffset);
    skyMaterial.uniforms.uSunColor.value.set(palette.sunColor);
  }, [palette, skyMaterial]);

  useEffect(() => () => skyMaterial.dispose(), [skyMaterial]);

  const clouds = useMemo(
    () => [
      { x: -64, y: 58, z: -98, s: 1.7 },
      { x: 26, y: 62, z: -112, s: 2.1 },
      { x: 84, y: 54, z: -64, s: 1.5 },
      { x: -88, y: 56, z: 22, s: 1.8 },
      { x: 52, y: 60, z: 78, s: 1.6 },
    ],
    [],
  );

  // Subtle distant granite ridge hills pushed outward clear of Civic Centre & Madan Mahal Fort
  const hills = useMemo(
    () => [
      { x: -340, z: 295, r: 78, h: 42, color: palette.hillColor },
      { x: -365, z: 120, r: 72, h: 32, color: palette.farHillColor },
      { x: -165, z: -420, r: 76, h: 34, color: palette.hillColor },
      { x: 45, z: -475, r: 84, h: 38, color: palette.farHillColor },
      { x: 245, z: -410, r: 74, h: 32, color: palette.hillColor },
      { x: 395, z: -48, r: 82, h: 32, color: palette.farHillColor },
      { x: 460, z: 390, r: 80, h: 32, color: palette.hillColor },
      { x: 82, z: 395, r: 74, h: 28, color: palette.farHillColor },
    ],
    [palette.hillColor, palette.farHillColor],
  );

  // Low ornamental circular park fence segments around R = 45.2m (with wide open cardinal gates!)
  const gardenWallSegments = useMemo(() => {
    const segs: { x: number; z: number; rotY: number; len: number }[] = [];
    const count = 36;
    const r = GOL_BAZAR_CONFIG.lawnOuterRadius;
    const arcLen = (2 * Math.PI * r) / count - 0.12;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 - Math.PI;
      if (isAngleNearOpening(a, 0.18, GARDEN_OPENING_ANGLES)) continue;
      segs.push({
        x: Math.sin(a) * r,
        z: Math.cos(a) * r,
        rotY: a,
        len: arcLen,
      });
    }
    return segs;
  }, []);

  // Circular 20-segment invisible boundary wall sealing Gol Bazar EXCEPT at the open Civic Centre Rd!
  const perimeterSegments = useMemo(() => {
    const segs: { x: number; z: number; rotY: number; halfW: number }[] = [];
    const count = 20;
    const r = GOL_BAZAR_CONFIG.playableExitRadius - 1.0;
    const halfW = r * Math.sin(Math.PI / count) + 0.8;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      if (isAngleNearOpening(a, 0.25, [CIVIC_BEARING_RAD, 0, Math.PI])) continue;
      segs.push({ x: Math.sin(a) * r, z: Math.cos(a) * r, rotY: a, halfW });
    }
    return segs;
  }, []);

  // Park benches along the inner Shaheed Smarak parikrama walkway & garden forecourt
  const benches = useMemo(() => {
    const list: { x: number; z: number; rotY: number }[] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      list.push({
        x: Math.sin(a) * 20.8,
        z: Math.cos(a) * 20.8,
        rotY: a + Math.PI, // Facing inward toward Shaheed Smarak
      });
    }
    return list;
  }, []);

  const {
    smarakPodiumRadius,
    walkwayOuterRadius,
    lawnOuterRadius,
    innerSidewalkOuterRadius,
    ringRoadInnerRadius,
    ringRoadOuterRadius,
    outerSidewalkOuterRadius,
    sidewalkHeight,
  } = GOL_BAZAR_CONFIG;

  return (
    <group name="gol-bazar-zone">
      {/* Sky background & atmospheric horizon fog */}
      <color attach="background" args={[palette.horizonColor]} />
      <fog attach="fog" args={[palette.fogColor, 200, 620]} />

      {/* Sky dome */}
      <mesh name="sky-dome" position={[20, 0, -10]} scale={[860, 860, 860]} material={skyMaterial}>
        <sphereGeometry args={[1, 24, 16]} />
      </mesh>

      {/* Low-poly clouds */}
      <group name="clouds">
        {clouds.map((c, idx) => (
          <group key={idx} position={[c.x, c.y, c.z]} scale={[c.s, c.s * 0.44, c.s * 0.8]}>
            <mesh>
              <dodecahedronGeometry args={[6, 0]} />
              <meshStandardMaterial color={isSunset ? '#fde1be' : '#f7f7f2'} roughness={0.95} />
            </mesh>
            <mesh position={[5.2, -0.8, 1.2]}>
              <dodecahedronGeometry args={[4.4, 0]} />
              <meshStandardMaterial color={isSunset ? '#f7cda3' : '#eceee8'} roughness={0.95} />
            </mesh>
            <mesh position={[-4.8, -1.0, -0.6]}>
              <dodecahedronGeometry args={[4.0, 0]} />
              <meshStandardMaterial color={isSunset ? '#f7cda3' : '#eceee8'} roughness={0.95} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Lighting rig with player/vehicle-tracking directional shadow camera */}
      <ambientLight intensity={palette.ambientIntensity} color={isSunset ? '#ffd8b0' : '#ffffff'} />
      <hemisphereLight
        args={[palette.hemiSky, palette.hemiGround, palette.hemiIntensity]}
        position={[0, 75, 0]}
      />
      <directionalLight
        ref={sunLightRef}
        position={palette.sunOffset}
        intensity={palette.keyIntensity}
        color={palette.keyColor}
        castShadow
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-left={-50}
        shadow-camera-right={50}
        shadow-camera-top={50}
        shadow-camera-bottom={-50}
        shadow-camera-near={8}
        shadow-camera-far={180}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
      />
      <directionalLight
        position={[38, 26, 42]}
        intensity={palette.rimIntensity}
        color={palette.rimColor}
      />

      {/* World physics ground plane + circular outer containment ring covering all 5 Jabalpur districts */}
      <RigidBody type="fixed" colliders={false} name="gol-bazar-ground-physics">
        <CuboidCollider args={[780, 0.5, 780]} position={[20, -0.5, -10]} friction={1.1} />
        {perimeterSegments.map((s, i) => (
          <CuboidCollider
            key={`perim-${i}`}
            args={[s.halfW, 4, 0.6]}
            position={[s.x, 4, s.z]}
            rotation={[0, s.rotY, 0]}
          />
        ))}
      </RigidBody>

      {/* Sun-baked outer ground extending to horizon fog across all 5 connected Jabalpur districts */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[20, -0.025, -10]} receiveShadow>
        <planeGeometry args={[1520, 1520]} />
        <meshStandardMaterial
          map={textures.ground}
          roughness={0.95}
          color={isSunset ? '#c6ad8e' : '#b7b398'}
        />
      </mesh>

      {/* Outer circular market pedestrian apron (R = 63m -> 88m) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} receiveShadow>
        <ringGeometry args={[ringRoadOuterRadius - 0.5, 89, 72]} />
        <meshStandardMaterial map={textures.sidewalk} roughness={0.92} />
      </mesh>

      {/* Inner circular promenade pedestrian ring (R = 45.2m -> 51.0m) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, sidewalkHeight * 0.5, 0]} receiveShadow>
        <ringGeometry args={[lawnOuterRadius - 0.2, innerSidewalkOuterRadius, 72]} />
        <meshStandardMaterial map={textures.sidewalk} roughness={0.9} />
      </mesh>

      {/* Subtle yellow/charcoal curb accent rings flanking the Gol Bazar Ring Road */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, sidewalkHeight * 0.85, 0]}>
        <ringGeometry args={[ringRoadInnerRadius - 0.36, ringRoadInnerRadius, 72]} />
        <meshStandardMaterial color="#d4a017" roughness={0.82} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, sidewalkHeight * 0.85, 0]}>
        <ringGeometry args={[ringRoadOuterRadius, ringRoadOuterRadius + 0.36, 72]} />
        <meshStandardMaterial color="#d4a017" roughness={0.82} />
      </mesh>

      {/* Concentric lush green park lawns surrounding Shaheed Smarak (R = 23.5m -> 45.2m) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} receiveShadow>
        <ringGeometry args={[walkwayOuterRadius - 0.3, lawnOuterRadius, 72]} />
        <meshStandardMaterial map={textures.parkLawn} roughness={0.94} />
      </mesh>

      {/* 4 wide cardinal paved axial pedestrian avenues connecting the gates to Shaheed Smarak */}
      {[0, Math.PI / 2].map((rot, idx) => (
        <mesh
          key={`ax-${idx}`}
          rotation={[-Math.PI / 2, 0, rot]}
          position={[0, 0.022, 0]}
          receiveShadow
        >
          <planeGeometry args={[10.4, lawnOuterRadius * 2 + 2]} />
          <meshStandardMaterial map={textures.stone} roughness={0.86} />
        </mesh>
      ))}

      {/* Inner circular sandstone parikrama walkway around Shaheed Smarak (R = 17.4m -> 23.5m) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.028, 0]} receiveShadow>
        <ringGeometry args={[smarakPodiumRadius - 0.2, walkwayOuterRadius, 56]} />
        <meshStandardMaterial map={textures.stone} roughness={0.86} />
      </mesh>

      {/* Low ornamental circular compound wall around the park gardens */}
      <group name="garden-compound-wall">
        {gardenWallSegments.map((s, i) => (
          <group key={`gw-${i}`} position={[s.x, 0, s.z]} rotation={[0, s.rotY, 0]}>
            <RigidBody type="fixed" colliders={false}>
              <CuboidCollider args={[s.len / 2, 0.52, 0.24]} position={[0, 0.52, 0]} />
            </RigidBody>
            <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
              <boxGeometry args={[s.len, 0.76, 0.34]} />
              <meshStandardMaterial color="#e8dcc6" roughness={0.88} />
            </mesh>
            <mesh position={[0, 0.82, 0]}>
              <boxGeometry args={[s.len + 0.06, 0.12, 0.42]} />
              <meshStandardMaterial color="#9f4a32" roughness={0.84} />
            </mesh>
          </group>
        ))}

        {/* Ornamental gate piers flanking each of the 4 cardinal park entrances */}
        {GARDEN_OPENING_ANGLES.map((a, i) =>
          [-0.145, 0.145].map((off, pi) => {
            const pa = a + off;
            return (
              <group
                key={`gp-${i}-${pi}`}
                position={[Math.sin(pa) * lawnOuterRadius, 0, Math.cos(pa) * lawnOuterRadius]}
              >
                <mesh position={[0, 0.95, 0]} castShadow>
                  <boxGeometry args={[0.92, 1.9, 0.92]} />
                  <meshStandardMaterial color="#e8dcc6" roughness={0.86} />
                </mesh>
                <mesh position={[0, 2.0, 0]} castShadow>
                  <boxGeometry args={[1.08, 0.2, 1.08]} />
                  <meshStandardMaterial color="#9f4a32" roughness={0.82} />
                </mesh>
                <mesh position={[0, 2.25, 0]}>
                  <sphereGeometry args={[0.24, 8, 6]} />
                  <meshStandardMaterial color="#c79f78" roughness={0.78} />
                </mesh>
              </group>
            );
          }),
        )}
      </group>

      {/* CIRCULAR GOL BAZAR RING ROAD (12m wide asphalt, R = 51m -> 63m) */}
      <mesh
        name="gol-bazar-ring-road"
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.012, 0]}
        receiveShadow
      >
        <ringGeometry args={[ringRoadInnerRadius, ringRoadOuterRadius, 72]} />
        <meshStandardMaterial map={textures.ringRoad} roughness={0.86} metalness={0.04} />
      </mesh>

      {/* 5 RADIATING APPROACH ROADS aligned to real Jabalpur bearings */}
      {RADIATING_ROADS.map((rd, idx) => {
        const nextRd = RADIATING_ROADS[(idx + 1) % RADIATING_ROADS.length];
        const prevRd = RADIATING_ROADS[(idx - 1 + RADIATING_ROADS.length) % RADIATING_ROADS.length];
        return (
          <group key={rd.id} name={rd.id} rotation={[0, rd.angleRad, 0]}>
            {/* Asphalt road strip running outward from ring road edge */}
            <mesh
              rotation={[-Math.PI / 2, 0, 0]}
              position={[0, 0.008, ringRoadOuterRadius + rd.length / 2 - 2.2]}
              receiveShadow
            >
              <planeGeometry args={[rd.width, rd.length]} />
              <meshStandardMaterial map={textures.radRoad} roughness={0.86} metalness={0.04} />
            </mesh>

            {/* Pedestrian zebra crossing near ring road mouth */}
            {[-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2].map((zx, zi) => (
              <mesh
                key={`rz-${zi}`}
                rotation={[-Math.PI / 2, 0, 0]}
                position={[zx, 0.018, ringRoadOuterRadius + 3.2]}
              >
                <planeGeometry args={[0.62, 2.8]} />
                <meshStandardMaterial
                  color="#ece7da"
                  roughness={0.82}
                  polygonOffset
                  polygonOffsetFactor={-1}
                />
              </mesh>
            ))}

            {/* Green Indian overhead directional signboard */}
            <RadiatingDirectionGantry
              leftText={`← ${prevRd.destination.split(' ')[0]}`}
              centerText={rd.destination}
              rightText={`${nextRd.destination.split(' ')[0]} →`}
              subText={rd.distanceLabel}
              width={rd.width}
              isSunset={isSunset}
            />

            {/* Road-exit safety barricade sealing only pending side spurs (OPEN for Civic Centre, Madan Mahal & Adhartal!) */}
            {rd.id !== 'rd_civic' && rd.id !== 'rd_south' && rd.id !== 'rd_north' && (
              <group position={[0, 0, 91.5]}>
                <RigidBody type="fixed" colliders={false}>
                  <CuboidCollider args={[rd.width * 0.48, 0.85, 0.4]} position={[0, 0.85, 0]} />
                </RigidBody>
                {[-3.4, 0, 3.4].map((bx, bi) => (
                  <group key={bi} position={[bx, 0, 0]}>
                    <mesh position={[-1.2, 0.62, 0]} castShadow>
                      <boxGeometry args={[0.14, 1.24, 0.14]} />
                      <meshStandardMaterial color="#3c3a36" roughness={0.55} metalness={0.5} />
                    </mesh>
                    <mesh position={[1.2, 0.62, 0]} castShadow>
                      <boxGeometry args={[0.14, 1.24, 0.14]} />
                      <meshStandardMaterial color="#3c3a36" roughness={0.55} metalness={0.5} />
                    </mesh>
                    <mesh position={[0, 0.94, 0]} castShadow>
                      <boxGeometry args={[3.1, 0.42, 0.14]} />
                      <meshStandardMaterial map={textures.barricade} roughness={0.68} />
                    </mesh>
                    <mesh position={[0, 0.42, 0]} castShadow>
                      <boxGeometry args={[3.1, 0.26, 0.14]} />
                      <meshStandardMaterial map={textures.barricade} roughness={0.68} />
                    </mesh>
                  </group>
                ))}
              </group>
            )}
          </group>
        );
      })}

      {/* Outer circular commercial Gol Bazar market ring buildings (facing inward!) */}
      <group name="gol-bazar-market-buildings">
        {GOL_BAZAR_BUILDINGS.map((b) => (
          <Building key={b.id} spec={b} timeOfDay={timeOfDay} />
        ))}
      </group>

      {/* Street vendors & flower stalls */}
      <group name="gol-bazar-vendors">
        {GOL_BAZAR_VENDORS.map((v) => (
          <MarketStall key={v.id} spec={v} />
        ))}
      </group>

      {/* Static parked autos & cars on ring road shoulders */}
      <group name="gol-bazar-parked-vehicles">
        {GOL_BAZAR_PARKED.map((pv) => (
          <ParkedVehicleProp key={pv.id} spec={pv} />
        ))}
      </group>

      {/* Park benches & green dustbins circling Shaheed Smarak parikrama */}
      <group name="gol-bazar-benches">
        {benches.map((b, i) => (
          <group key={`bn-${i}`} position={[b.x, 0.03, b.z]} rotation={[0, b.rotY, 0]}>
            <RigidBody type="fixed" colliders={false}>
              <CuboidCollider args={[0.95, 0.42, 0.32]} position={[0, 0.42, 0]} />
            </RigidBody>
            <mesh position={[-0.75, 0.22, 0]} castShadow>
              <boxGeometry args={[0.12, 0.44, 0.5]} />
              <meshStandardMaterial color="#34383b" roughness={0.5} metalness={0.65} />
            </mesh>
            <mesh position={[0.75, 0.22, 0]} castShadow>
              <boxGeometry args={[0.12, 0.44, 0.5]} />
              <meshStandardMaterial color="#34383b" roughness={0.5} metalness={0.65} />
            </mesh>
            <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.85, 0.09, 0.52]} />
              <meshStandardMaterial color="#8e5a34" roughness={0.86} />
            </mesh>
            <mesh position={[0, 0.78, -0.22]} rotation={[0.18, 0, 0]} castShadow>
              <boxGeometry args={[1.85, 0.36, 0.08]} />
              <meshStandardMaterial color="#8e5a34" roughness={0.86} />
            </mesh>
            {i % 2 === 0 && (
              <mesh position={[1.45, 0.4, 0]} castShadow>
                <cylinderGeometry args={[0.22, 0.18, 0.78, 8]} />
                <meshStandardMaterial color="#1f6f50" roughness={0.6} metalness={0.25} />
              </mesh>
            )}
          </group>
        ))}
      </group>

      {/* Subtle decorative outer curb border behind shops */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, sidewalkHeight * 0.4, 0]}>
        <ringGeometry args={[outerSidewalkOuterRadius, outerSidewalkOuterRadius + 0.35, 72]} />
        <meshStandardMaterial color="#b0a48f" roughness={0.9} />
      </mesh>

      {/* Instanced trees, curved streetlights, electric utility poles & circular sagging cables */}
      <GolBazarInstancedAssets timeOfDay={timeOfDay} />

      {/* CENTERPIECE LANDMARK: SHAHEED SMARAK */}
      <ShaheedSmarak timeOfDay={timeOfDay} />

      {/* Distant surrounding Jabalpur skyline blocks fading into haze */}
      <group name="gol-bazar-distant-city">
        {GOL_BAZAR_DISTANT_BLOCKS.map((blk, i) => (
          <mesh key={i} position={[blk.x, blk.h / 2, blk.z]}>
            <boxGeometry args={[blk.w, blk.h, blk.d]} />
            <meshStandardMaterial color={blk.color} roughness={0.95} />
          </mesh>
        ))}
      </group>

      {/* Distant Madan Mahal granite hills on the horizon */}
      <group name="distant-hills">
        {hills.map((h, i) => (
          <mesh key={i} position={[h.x, h.h * 0.28, h.z]}>
            <coneGeometry args={[h.r, h.h, 7]} />
            <meshStandardMaterial color={h.color} roughness={0.98} flatShading />
          </mesh>
        ))}
      </group>
    </group>
  );
}
