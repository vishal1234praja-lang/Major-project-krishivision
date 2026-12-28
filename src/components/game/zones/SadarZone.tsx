import { useEffect, useMemo, useRef } from 'react';
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { createRoadTexture, createSidewalkTexture } from '../../../game/textures';
import { createGolBazarDirectionTexture } from '../../../game/zones/golBazarTextures';
import {
  SADAR_BUILDINGS,
  SADAR_CENTER,
  SADAR_PARKED_VEHICLES,
  SADAR_POLES,
  SADAR_STREETLIGHTS,
  SADAR_TREES,
} from '../../../game/zones/sadarData';
import type { TimeOfDay } from '../../../game/types';
import { Building } from '../Building';
import { ParkedVehicleProp } from '../CityDetails';
import { SadarClockTower } from '../landmarks/SadarClockTower';
import { TagoreGardenAndBungalow } from '../landmarks/TagoreGarden';

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

/**
 * Sadar Bazar & Cantonment Board District (Jabalpur, M.P.).
 * Anchored along true SE WGS84 bearing from Gol Bazar, featuring Sadar Main Street,
 * Heritage Clock Tower Chowk roundabout, Tagore Garden, Cantonment Bungalow,
 * Indian Coffee House, Sadar Chaupati, and classic colonnaded market shops.
 */
export function SadarZone({ timeOfDay }: { timeOfDay: TimeOfDay }) {
  const isSunset = timeOfDay === 'sunset' || timeOfDay === 'night';
  const isNight = timeOfDay === 'night';
  const cx = SADAR_CENTER.x;
  const cz = SADAR_CENTER.z;
  const baseY = SADAR_CENTER.sidewalkHeight;

  const roadTex = useMemo(() => createRoadTexture(8, 8), []);
  const sidewalkTex = useMemo(() => createSidewalkTexture(14, 14, 8), []);
  const dirTex = useMemo(
    () =>
      createGolBazarDirectionTexture(
        '← CIVIC CENTRE',
        'SADAR BAZAR',
        'TAGORE GARDEN →',
        'CANTONMENT BOARD · JABALPUR',
      ),
    [],
  );

  useEffect(() => {
    return () => {
      roadTex.dispose();
      sidewalkTex.dispose();
      dirTex.dispose();
    };
  }, [roadTex, sidewalkTex, dirTex]);

  // Instanced foliage, streetlights, and utility poles
  const planterRef = useRef<THREE.InstancedMesh>(null);
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const canopyRef = useRef<THREE.InstancedMesh>(null);
  const slMastRef = useRef<THREE.InstancedMesh>(null);
  const slBulbRef = useRef<THREE.InstancedMesh>(null);
  const poleRef = useRef<THREE.InstancedMesh>(null);

  const planterTrees = useMemo(() => SADAR_TREES.filter((t) => t.hasPlanter), []);
  const colliderTrees = useMemo(() => SADAR_TREES.filter((t) => t.hasCollider), []);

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

    if (trunkRef.current && canopyRef.current) {
      SADAR_TREES.forEach((t, i) => {
        const yOff = t.hasPlanter ? baseY : 0;
        _dummy.position.set(t.x, yOff + 1.38 * t.scale, t.z);
        _dummy.rotation.set(0, t.rotationY, 0.03);
        _dummy.scale.setScalar(t.scale);
        _dummy.updateMatrix();
        trunkRef.current!.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(t.x, yOff + 3.45 * t.scale, t.z);
        _dummy.rotation.set(0.1 * (i % 3), t.rotationY, 0);
        _dummy.scale.set(t.scale * 1.12, t.scale * 0.9, t.scale);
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
    }
  }, [planterTrees, baseY]);

  useEffect(() => {
    if (!slMastRef.current || !slBulbRef.current) return;
    SADAR_STREETLIGHTS.forEach((sl, i) => {
      _dummy.position.set(sl.x, baseY + 3.1, sl.z);
      _dummy.rotation.set(0, sl.rotationY, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      slMastRef.current!.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(sl.x, baseY + 6.3, sl.z);
      _dummy.rotation.set(0, sl.rotationY, 0);
      _dummy.updateMatrix();
      slBulbRef.current!.setMatrixAt(i, _dummy.matrix);
    });
    slMastRef.current.instanceMatrix.needsUpdate = true;
    slBulbRef.current.instanceMatrix.needsUpdate = true;
    slMastRef.current.computeBoundingSphere();
    slBulbRef.current.computeBoundingSphere();
  }, [baseY]);

  useEffect(() => {
    if (!poleRef.current) return;
    SADAR_POLES.forEach((p, i) => {
      _dummy.position.set(p.x, baseY + 3.9, p.z);
      _dummy.rotation.set(0, p.rotationY, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      poleRef.current!.setMatrixAt(i, _dummy.matrix);
    });
    poleRef.current.instanceMatrix.needsUpdate = true;
    poleRef.current.computeBoundingSphere();
  }, [baseY]);

  return (
    <group name="sadar-bazar-zone">
      <group position={[cx, 0, cz]}>
        {/* Paved cantonment district apron */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} receiveShadow>
          <planeGeometry args={[136, 132]} />
          <meshStandardMaterial map={sidewalkTex} roughness={0.92} color="#cdc0a9" />
        </mesh>

        {/* Sadar Main Street (North-South boulevard, 18m wide) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} receiveShadow>
          <planeGeometry args={[18, 128]} />
          <meshStandardMaterial map={roadTex} roughness={0.86} metalness={0.04} />
        </mesh>

        {/* Cantonment Cross Road (East-West avenue past Tagore Garden & Bungalow) */}
        <mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[0, 0.014, 0]} receiveShadow>
          <planeGeometry args={[14, 128]} />
          <meshStandardMaterial map={roadTex} roughness={0.86} metalness={0.04} />
        </mesh>

        {/* Asphalt roundabout ring around Clock Tower Chowk */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, 0]} receiveShadow>
          <circleGeometry args={[15.2, 48]} />
          <meshStandardMaterial color="#373c41" roughness={0.88} />
        </mesh>

        {/* Crisp white pedestrian zebra crossings framing the roundabout approaches */}
        {[
          { x: 0, z: 18.2, ry: 0 },
          { x: 0, z: -18.2, ry: 0 },
          { x: -18.2, z: 0, ry: Math.PI / 2 },
          { x: 18.2, z: 0, ry: Math.PI / 2 },
        ].map((zc, zi) => (
          <group key={`sd-z-${zi}`} position={[zc.x, 0.024, zc.z]} rotation={[0, zc.ry, 0]}>
            {[-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2].map((sx, si) => (
              <mesh key={si} rotation={[-Math.PI / 2, 0, 0]} position={[sx, 0, 0]}>
                <planeGeometry args={[0.65, 2.8]} />
                <meshStandardMaterial color="#ece7da" roughness={0.82} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Green Cantonment overhead directional gantry over South entry to Sadar Main Street */}
        <group position={[0, 0, 26]} rotation={[0, Math.PI, 0]}>
          {[-9.8, 9.8].map((px, i) => (
            <mesh key={i} position={[px, 3.6, 0]} castShadow>
              <cylinderGeometry args={[0.15, 0.19, 7.2, 8]} />
              <meshStandardMaterial color="#6a7278" roughness={0.38} metalness={0.78} />
            </mesh>
          ))}
          <mesh position={[0, 6.8, 0]} castShadow>
            <boxGeometry args={[20.2, 0.26, 0.26]} />
            <meshStandardMaterial color="#6a7278" roughness={0.38} metalness={0.78} />
          </mesh>
          <mesh position={[0, 7.3, 0.2]} castShadow>
            <boxGeometry args={[12.2, 2.55, 0.16]} />
            <meshStandardMaterial color="#0f4c30" roughness={0.55} />
          </mesh>
          <mesh position={[0, 7.3, 0.3]}>
            <planeGeometry args={[11.8, 2.4]} />
            <meshStandardMaterial
              map={dirTex}
              roughness={0.44}
              emissive={isSunset ? '#0f6a3f' : '#000000'}
              emissiveIntensity={isSunset ? 0.16 : 0}
            />
          </mesh>
        </group>

        {/* Soft invisible outer perimeter keeping exploration inside Sadar Bazar (NORTH open for Civic Centre link!) */}
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[0.6, 4, 68]} position={[-66, 4, 0]} />
          <CuboidCollider args={[0.6, 4, 68]} position={[66, 4, 0]} />
          {/* North wall split around Russel Chowk–Sadar Road entry */}
          <CuboidCollider args={[27.5, 4, 0.6]} position={[-38.5, 4, -64]} />
          <CuboidCollider args={[27.5, 4, 0.6]} position={[38.5, 4, -64]} />
          <CuboidCollider args={[68, 4, 0.6]} position={[0, 4, 64]} />
        </RigidBody>
      </group>

      {/* Sadar Bazar shops & famous landmarks (world coordinates) */}
      <group name="sadar-buildings">
        {SADAR_BUILDINGS.map((b) => (
          <Building key={b.id} spec={b} timeOfDay={timeOfDay} />
        ))}
      </group>

      <group name="sadar-parked-vehicles">
        {SADAR_PARKED_VEHICLES.map((pv) => (
          <ParkedVehicleProp key={pv.id} spec={pv} />
        ))}
      </group>

      {/* Instanced neem/gulmohar trees */}
      <instancedMesh ref={planterRef} args={[undefined, undefined, planterTrees.length]} receiveShadow castShadow>
        <boxGeometry args={[1.38, 0.28, 1.38]} />
        <meshStandardMaterial color="#b0a48f" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, SADAR_TREES.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.19, 0.34, 2.75, 6]} />
        <meshStandardMaterial color="#654932" roughness={0.92} flatShading />
      </instancedMesh>
      <instancedMesh ref={canopyRef} args={[undefined, undefined, SADAR_TREES.length]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.65, 0]} />
        <meshStandardMaterial roughness={0.86} flatShading />
      </instancedMesh>
      <RigidBody type="fixed" colliders={false}>
        {colliderTrees.map((t) => (
          <CylinderCollider
            key={t.id}
            args={[1.4 * t.scale, 0.32 * t.scale]}
            position={[t.x, baseY + 1.4 * t.scale, t.z]}
          />
        ))}
      </RigidBody>

      {/* Instanced heritage globe streetlamps */}
      <instancedMesh ref={slMastRef} args={[undefined, undefined, SADAR_STREETLIGHTS.length]} castShadow>
        <cylinderGeometry args={[0.075, 0.12, 6.2, 6]} />
        <meshStandardMaterial color="#2f3b32" roughness={0.48} metalness={0.62} />
      </instancedMesh>
      <instancedMesh ref={slBulbRef} args={[undefined, undefined, SADAR_STREETLIGHTS.length]}>
        <sphereGeometry args={[0.28, 8, 6]} />
        <meshStandardMaterial
          color={isSunset ? '#ffe5a3' : '#f8fafc'}
          emissive={isSunset ? '#ffb347' : '#ffffff'}
          emissiveIntensity={isNight ? 3.2 : isSunset ? 2.1 : 0.12}
          roughness={0.22}
        />
      </instancedMesh>

      {/* Instanced utility poles */}
      <instancedMesh ref={poleRef} args={[undefined, undefined, SADAR_POLES.length]} castShadow>
        <cylinderGeometry args={[0.1, 0.16, 7.8, 6]} />
        <meshStandardMaterial color="#9c988f" roughness={0.9} />
      </instancedMesh>

      {/* === LANDMARKS: CLOCK TOWER CHOWK, TAGORE GARDEN & CANTONMENT BUNGALOW === */}
      <SadarClockTower timeOfDay={timeOfDay} />
      <TagoreGardenAndBungalow />
    </group>
  );
}
