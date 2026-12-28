import { useEffect, useMemo, useRef } from 'react';
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { createRoadTexture } from '../../../game/textures';
import { createGolBazarDirectionTexture } from '../../../game/zones/golBazarTextures';
import {
  MADAN_CENTER,
  MADAN_FORT_LOCAL,
  MADAN_TREES,
} from '../../../game/zones/madanMahalData';
import {
  createGraniteBoulderTexture,
  createHillPathTexture,
} from '../../../game/zones/madanMahalTextures';
import { BalancingRock } from '../landmarks/BalancingRock';
import { MadanMahalFort } from '../landmarks/MadanMahalFort';

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

/**
 * Madan Mahal Granite Hill, Balancing Rock & Deotal Approach Road Zone.
 * Positioned along the exact true SW bearing from Gol Bazar, with a walkable/rideable
 * gently sloped stone ramp climbing up to the elevated panoramic Madan Mahal Fort viewpoint!
 */
export function MadanMahalZone() {
  const cx = MADAN_CENTER.x;
  const cz = MADAN_CENTER.z;
  const summitY = MADAN_FORT_LOCAL.summitY;

  const graniteTex = useMemo(() => createGraniteBoulderTexture(8), []);
  const pathTex = useMemo(() => createHillPathTexture(8), []);
  const roadTex = useMemo(() => createRoadTexture(8, 8), []);
  const dirTex = useMemo(
    () =>
      createGolBazarDirectionTexture(
        '← BALANCING ROCK',
        'MADAN MAHAL FORT',
        'GOL BAZAR →',
        'DEOTAL · HERITAGE ZONE · 1116 AD',
      ),
    [],
  );

  useEffect(() => {
    return () => {
      graniteTex.dispose();
      pathTex.dispose();
      roadTex.dispose();
      dirTex.dispose();
    };
  }, [graniteTex, pathTex, roadTex, dirTex]);

  // Instanced hillside neem/scrub trees
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const canopyRef = useRef<THREE.InstancedMesh>(null);
  const colliderTrees = useMemo(() => MADAN_TREES.filter((t) => t.hasCollider), []);

  useEffect(() => {
    if (!trunkRef.current || !canopyRef.current) return;
    MADAN_TREES.forEach((t, i) => {
      _dummy.position.set(t.x, 1.3 * t.scale, t.z);
      _dummy.rotation.set(0, t.rotationY, 0.05);
      _dummy.scale.setScalar(t.scale);
      _dummy.updateMatrix();
      trunkRef.current!.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(t.x, 3.25 * t.scale, t.z);
      _dummy.rotation.set(0.12 * (i % 3), t.rotationY, 0);
      _dummy.scale.set(t.scale * 1.1, t.scale * 0.85, t.scale);
      _dummy.updateMatrix();
      canopyRef.current!.setMatrixAt(i, _dummy.matrix);
      _color.set(t.tint);
      canopyRef.current!.setColorAt(i, _color);
    });
    trunkRef.current.instanceMatrix.needsUpdate = true;
    canopyRef.current.instanceMatrix.needsUpdate = true;
    if (canopyRef.current.instanceColor) canopyRef.current.instanceColor.needsUpdate = true;
    trunkRef.current.computeBoundingSphere();
    canopyRef.current.computeBoundingSphere();
  }, []);

  // Walkable/rideable sloped stone ramp climbing cleanly from approach road (z=+32, y=0) to summit (z=-8, y=11.2)
  const rampRise = summitY;
  const rampRun = 40;
  const rampLen = Math.hypot(rampRun, rampRise);
  const rampSlope = Math.atan2(rampRise, rampRun); // +X rotation lifts -Z upward!
  const rampThickness = 1.0;
  const rampMidZ = (32 + -8) / 2; // +12
  const rampMidY = rampRise / 2 - (Math.cos(rampSlope) * rampThickness) / 2;

  // Massive clustered hillside granite boulders sculpting the rugged Madan Mahal mountain
  const hillBoulders = useMemo(
    () => [
      { x: -18, y: 3.4, z: -18, r: 9.8, sx: 1.4, sy: 0.95, sz: 1.3, c: '#7c7063' },
      { x: 22, y: 3.2, z: -20, r: 10.2, sx: 1.45, sy: 0.9, sz: 1.25, c: '#86786a' },
      { x: 4, y: 4.0, z: -38, r: 12.0, sx: 1.5, sy: 1.0, sz: 1.2, c: '#746a5d' },
      { x: -24, y: 2.8, z: -34, r: 9.5, sx: 1.35, sy: 0.92, sz: 1.3, c: '#837567' },
      { x: 26, y: 3.5, z: -36, r: 10.4, sx: 1.4, sy: 0.96, sz: 1.25, c: '#7a6f62' },
      { x: -16, y: 6.2, z: -26, r: 7.4, sx: 1.3, sy: 0.88, sz: 1.2, c: '#8c7e6e' },
      { x: 20, y: 6.5, z: -25, r: 7.6, sx: 1.35, sy: 0.85, sz: 1.15, c: '#857868' },
      { x: -11.5, y: 1.8, z: -6, r: 6.4, sx: 1.25, sy: 0.82, sz: 1.1, c: '#897c6d' },
      { x: 19.0, y: 2.0, z: -4, r: 6.6, sx: 1.3, sy: 0.85, sz: 1.15, c: '#7e7264' },
    ],
    [],
  );

  return (
    <group name="madan-mahal-zone">
      <group position={[cx, 0, cz]}>
        {/* Natural volcanic rocky terrain base disc */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -8]} receiveShadow>
          <circleGeometry args={[76, 36]} />
          <meshStandardMaterial color="#8f8167" roughness={0.96} />
        </mesh>

        {/* Paved Deotal approach road running East-West along the base of the hill */}
        <mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[0, 0.015, 42]} receiveShadow>
          <planeGeometry args={[12.4, 118]} />
          <meshStandardMaterial map={roadTex} roughness={0.86} metalness={0.04} />
        </mesh>

        {/* Paved spur path connecting approach road to Balancing Rock viewpoint */}
        <mesh rotation={[-Math.PI / 2, 0, -0.58]} position={[-8, 0.02, 31]} receiveShadow>
          <planeGeometry args={[6.2, 22]} />
          <meshStandardMaterial map={pathTex} roughness={0.9} />
        </mesh>

        {/* Green Tourism Directional Signboard over Deotal approach road */}
        <group position={[0, 0, 35]}>
          {[-7.4, 7.4].map((px, i) => (
            <mesh key={i} position={[px, 3.5, 0]} castShadow>
              <cylinderGeometry args={[0.15, 0.19, 7.0, 8]} />
              <meshStandardMaterial color="#6a7278" roughness={0.38} metalness={0.78} />
            </mesh>
          ))}
          <mesh position={[0, 6.5, 0]} castShadow>
            <boxGeometry args={[15.2, 0.24, 0.24]} />
            <meshStandardMaterial color="#6a7278" roughness={0.38} metalness={0.78} />
          </mesh>
          <mesh position={[0, 7.0, 0.2]} castShadow>
            <boxGeometry args={[11.2, 2.5, 0.16]} />
            <meshStandardMaterial color="#0f4c30" roughness={0.55} />
          </mesh>
          <mesh position={[0, 7.0, 0.3]}>
            <planeGeometry args={[10.8, 2.34]} />
            <meshStandardMaterial map={dirTex} roughness={0.44} />
          </mesh>
        </group>

        {/* Main granite hill mass + clustered volcanic boulders (solid trimesh so player stands on & collides accurately with every rock!) */}
        <RigidBody type="fixed" colliders="trimesh" friction={0.85} name="madan-hill-rocks">
          <mesh position={[MADAN_FORT_LOCAL.x, summitY / 2 - 0.6, MADAN_FORT_LOCAL.z - 4]} receiveShadow castShadow>
            <cylinderGeometry args={[17.5, 34, summitY + 0.4, 14]} />
            <meshStandardMaterial map={graniteTex} color="#827564" roughness={0.96} flatShading />
          </mesh>

          {hillBoulders.map((b, i) => (
            <mesh
              key={`hb-${i}`}
              position={[b.x, b.y, b.z]}
              rotation={[0.2 * i, 0.7 * i, 0.1 * (i % 3)]}
              scale={[b.sx, b.sy, b.sz]}
              castShadow
              receiveShadow
            >
              <dodecahedronGeometry args={[b.r, 1]} />
              <meshStandardMaterial map={graniteTex} color={b.c} roughness={0.96} flatShading />
            </mesh>
          ))}
        </RigidBody>

        {/* === WALKABLE & RIDEABLE STONE RAMP PATHWAY UP TO THE FORT VIEWPOINT === */}
        <group position={[MADAN_FORT_LOCAL.x, rampMidY, rampMidZ]} rotation={[rampSlope, 0, 0]}>
          <RigidBody type="fixed" colliders={false}>
            <CuboidCollider args={[3.4, rampThickness / 2, rampLen / 2]} friction={0.6} />
            <CuboidCollider args={[0.19, 0.22, rampLen / 2]} position={[-3.25, rampThickness / 2 + 0.22, 0]} />
            <CuboidCollider args={[0.19, 0.22, rampLen / 2]} position={[3.25, rampThickness / 2 + 0.22, 0]} />
          </RigidBody>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[6.8, rampThickness, rampLen]} />
            <meshStandardMaterial map={pathTex} roughness={0.9} />
          </mesh>
          {/* Low stone edge curbs along the hill walkway */}
          {[-3.25, 3.25].map((sx, i) => (
            <mesh key={i} position={[sx, rampThickness / 2 + 0.22, 0]} castShadow>
              <boxGeometry args={[0.38, 0.44, rampLen]} />
              <meshStandardMaterial color="#8d7c64" roughness={0.92} />
            </mesh>
          ))}
        </group>

        {/* === ELEVATED FLAT FORT COURTYARD & PANORAMIC VIEWPOINT DECK === */}
        <group position={[MADAN_FORT_LOCAL.x, summitY - 0.5, MADAN_FORT_LOCAL.z]}>
          <RigidBody type="fixed" colliders={false}>
            <CuboidCollider args={[18, 0.5, 14]} friction={0.8} />
            <CuboidCollider args={[5.5, 0.5, 0.28]} position={[-11.5, 1.0, 13.7]} />
            <CuboidCollider args={[5.5, 0.5, 0.28]} position={[11.5, 1.0, 13.7]} />
          </RigidBody>
          <mesh receiveShadow castShadow>
            <boxGeometry args={[36, 1.0, 28]} />
            <meshStandardMaterial map={pathTex} color="#bca98b" roughness={0.92} />
          </mesh>
          {/* Panoramic low stone parapet along South viewpoint edge */}
          {[-11.5, 11.5].map((px, i) => (
            <mesh key={`vp-${i}`} position={[px, 1.0, 13.7]} castShadow>
              <boxGeometry args={[11, 1.0, 0.55]} />
              <meshStandardMaterial color="#8c7a62" roughness={0.92} />
            </mesh>
          ))}
        </group>

        {/* Soft invisible outer perimeter keeping exploration inside Deotal / Madan Mahal Hills (EAST open at z=42!) */}
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[0.6, 4, 70]} position={[-66, 4, 0]} />
          {/* East wall split around incoming Wright Town–Madan Mahal Road */}
          <CuboidCollider args={[0.6, 4, 50]} position={[66, 4, -18]} />
          <CuboidCollider args={[0.6, 4, 5]} position={[66, 4, 57]} />
          <CuboidCollider args={[70, 4, 0.6]} position={[0, 4, 62]} />
          <CuboidCollider args={[70, 4, 0.6]} position={[0, 4, -68]} />
        </RigidBody>
      </group>

      {/* Instanced hillside neem & dry scrub trees */}
      <instancedMesh ref={trunkRef} args={[undefined, undefined, MADAN_TREES.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.18, 0.32, 2.6, 6]} />
        <meshStandardMaterial color="#5c4632" roughness={0.94} flatShading />
      </instancedMesh>
      <instancedMesh ref={canopyRef} args={[undefined, undefined, MADAN_TREES.length]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.65, 0]} />
        <meshStandardMaterial roughness={0.88} flatShading />
      </instancedMesh>
      <RigidBody type="fixed" colliders={false}>
        {colliderTrees.map((t) => (
          <CylinderCollider
            key={t.id}
            args={[1.3 * t.scale, 0.3 * t.scale]}
            position={[t.x, 1.3 * t.scale, t.z]}
          />
        ))}
      </RigidBody>

      {/* === LANDMARKS: BALANCING ROCK & MADAN MAHAL FORT === */}
      <BalancingRock />
      <MadanMahalFort />
    </group>
  );
}
