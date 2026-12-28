import { useEffect, useMemo, useRef } from 'react';
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { createRoadTexture, createSidewalkTexture } from '../../../game/textures';
import {
  ADHARTAL_BUILDINGS,
  ADHARTAL_CENTER,
  ADHARTAL_PARKED_VEHICLES,
  ADHARTAL_POLES,
  ADHARTAL_STREETLIGHTS,
  ADHARTAL_TALAB_LOCAL,
  ADHARTAL_TREES,
  ADHARTAL_VENDORS,
} from '../../../game/zones/adhartalData';
import { createGolBazarDirectionTexture } from '../../../game/zones/golBazarTextures';
import type { TimeOfDay } from '../../../game/types';
import { Building } from '../Building';
import { MarketStall, ParkedVehicleProp } from '../CityDetails';

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

/**
 * Adhartal District (Jabalpur, M.P. — 23.2191°N, 79.9376°E).
 * Features NH-30 / Adhartal Main Road, intersecting colony galis, Adhartal Talab
 * with stepped stone ghat & lakeside shrine, Indian residential houses, bazaar shops,
 * street vendors, parked autos/cars, instanced trees, streetlights, electric poles & cables.
 */
export function AdhartalZone({ timeOfDay }: { timeOfDay: TimeOfDay }) {
  const isSunset = timeOfDay === 'sunset' || timeOfDay === 'night';
  const isNight = timeOfDay === 'night';
  const cx = ADHARTAL_CENTER.x;
  const cz = ADHARTAL_CENTER.z;
  const baseY = ADHARTAL_CENTER.sidewalkHeight;

  const roadTex = useMemo(() => createRoadTexture(10, 8), []);
  const galiTex = useMemo(() => createRoadTexture(6, 6), []);
  const sidewalkTex = useMemo(() => createSidewalkTexture(14, 14, 8), []);
  const dirTex = useMemo(
    () =>
      createGolBazarDirectionTexture(
        '← COLONY GALIS',
        'ADHARTAL',
        'TALAB GHAT →',
        'NH-30 · JABALPUR',
      ),
    [],
  );

  useEffect(() => {
    return () => {
      roadTex.dispose();
      galiTex.dispose();
      sidewalkTex.dispose();
      dirTex.dispose();
    };
  }, [roadTex, galiTex, sidewalkTex, dirTex]);

  // Instanced trees, streetlights, and concrete electric poles
  const planterRef = useRef<THREE.InstancedMesh>(null);
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const canopyRef = useRef<THREE.InstancedMesh>(null);
  const slMastRef = useRef<THREE.InstancedMesh>(null);
  const slBulbRef = useRef<THREE.InstancedMesh>(null);
  const poleRef = useRef<THREE.InstancedMesh>(null);
  const crossArmRef = useRef<THREE.InstancedMesh>(null);

  const planterTrees = useMemo(() => ADHARTAL_TREES.filter((t) => t.hasPlanter), []);
  const colliderTrees = useMemo(() => ADHARTAL_TREES.filter((t) => t.hasCollider), []);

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
      ADHARTAL_TREES.forEach((t, i) => {
        const yOff = t.hasPlanter ? baseY : 0;
        _dummy.position.set(t.x, yOff + 1.38 * t.scale, t.z);
        _dummy.rotation.set(0, t.rotationY, 0.03);
        _dummy.scale.setScalar(t.scale);
        _dummy.updateMatrix();
        trunkRef.current!.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(t.x, yOff + 3.45 * t.scale, t.z);
        _dummy.rotation.set(0.1 * (i % 3), t.rotationY, 0);
        _dummy.scale.set(t.scale * 1.1, t.scale * 0.88, t.scale);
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
    ADHARTAL_STREETLIGHTS.forEach((sl, i) => {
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
    if (!poleRef.current || !crossArmRef.current) return;
    ADHARTAL_POLES.forEach((p, i) => {
      _dummy.position.set(p.x, baseY + 3.9, p.z);
      _dummy.rotation.set(0, p.rotationY, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      poleRef.current!.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(p.x, baseY + 7.2, p.z);
      _dummy.rotation.set(0, p.rotationY, 0);
      _dummy.updateMatrix();
      crossArmRef.current!.setMatrixAt(i, _dummy.matrix);
    });
    poleRef.current.instanceMatrix.needsUpdate = true;
    crossArmRef.current.instanceMatrix.needsUpdate = true;
    poleRef.current.computeBoundingSphere();
    crossArmRef.current.computeBoundingSphere();
  }, [baseY]);

  // Overhead utility cables connecting poles along Adhartal Main Road
  const wireGeom = useMemo(() => {
    const positions: number[] = [];
    const topY = baseY + 7.25;
    for (let i = 0; i < ADHARTAL_POLES.length - 1; i++) {
      const a = ADHARTAL_POLES[i];
      const b = ADHARTAL_POLES[i + 1];
      [-0.7, 0, 0.7].forEach((off) => {
        for (let s = 0; s < 5; s++) {
          const t0 = s / 5;
          const t1 = (s + 1) / 5;
          positions.push(
            a.x + off + (b.x - a.x) * t0,
            topY - Math.sin(t0 * Math.PI) * 0.42,
            a.z + (b.z - a.z) * t0,
            a.x + off + (b.x - a.x) * t1,
            topY - Math.sin(t1 * Math.PI) * 0.42,
            a.z + (b.z - a.z) * t1,
          );
        }
      });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    return g;
  }, [baseY]);

  useEffect(() => () => wireGeom.dispose(), [wireGeom]);

  const { x: tlx, z: tlz, width: tw, depth: td } = ADHARTAL_TALAB_LOCAL;

  return (
    <group name="adhartal-zone">
      <group position={[cx, 0, cz]}>
        {/* Urban neighbourhood apron */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} receiveShadow>
          <planeGeometry args={[136, 132]} />
          <meshStandardMaterial map={sidewalkTex} roughness={0.92} color="#cdc2ac" />
        </mesh>

        {/* Adhartal Main Road / NH-30 corridor (North-South, 16m wide) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} receiveShadow>
          <planeGeometry args={[16, 132]} />
          <meshStandardMaterial map={roadTex} roughness={0.86} metalness={0.04} />
        </mesh>

        {/* Residential Cross Gali Street leading into Adhartal Colony (local z = -3) */}
        <mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[-30, 0.014, -3]} receiveShadow>
          <planeGeometry args={[8.5, 68]} />
          <meshStandardMaterial map={galiTex} roughness={0.88} />
        </mesh>

        {/* Secondary West Colony Lane (local x = -32) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-32, 0.013, 2]} receiveShadow>
          <planeGeometry args={[8.0, 96]} />
          <meshStandardMaterial map={galiTex} roughness={0.88} />
        </mesh>

        {/* Pedestrian zebra crossing near Bazaar & Talab */}
        {[-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2].map((sx, i) => (
          <mesh key={`adz-${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[sx, 0.02, 6.5]}>
            <planeGeometry args={[0.62, 2.8]} />
            <meshStandardMaterial color="#ece7da" roughness={0.82} />
          </mesh>
        ))}

        {/* === ADHARTAL TALAB (LAKE) WITH STEPPED STONE GHAT & CORNER SHRINE === */}
        <group name="adhartal-talab" position={[tlx, 0, tlz]}>
          {/* Solid perimeter edge walls around water so players/bikes stay safely on the ghat promenade */}
          <RigidBody type="fixed" colliders={false}>
            <CuboidCollider args={[0.45, 0.55, td / 2]} position={[-tw / 2, 0.55, 0]} />
            <CuboidCollider args={[0.45, 0.55, td / 2]} position={[tw / 2, 0.55, 0]} />
            <CuboidCollider args={[tw / 2, 0.55, 0.45]} position={[0, 0.55, -td / 2]} />
            <CuboidCollider args={[tw / 2, 0.55, 0.45]} position={[0, 0.55, td / 2]} />
          </RigidBody>

          {/* Reflective lake water surface */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]} receiveShadow>
            <planeGeometry args={[tw - 0.6, td - 0.6]} />
            <meshStandardMaterial
              color="#1b6b7e"
              roughness={0.14}
              metalness={0.58}
              emissive={isSunset ? '#3b5169' : '#000000'}
              emissiveIntensity={isSunset ? 0.25 : 0}
            />
          </mesh>

          {/* Stepped sandstone ghat tiers on the West & South lakefront */}
          {[0, 1, 2].map((s) => (
            <mesh key={`gh-w-${s}`} position={[-tw / 2 + s * 0.7, 0.28 - s * 0.1, 0]} receiveShadow>
              <boxGeometry args={[0.8, 0.24, td]} />
              <meshStandardMaterial color={s % 2 === 0 ? '#cdb899' : '#bba382'} roughness={0.9} />
            </mesh>
          ))}
          {[0, 1, 2].map((s) => (
            <mesh key={`gh-s-${s}`} position={[0, 0.28 - s * 0.1, td / 2 - s * 0.7]} receiveShadow>
              <boxGeometry args={[tw, 0.24, 0.8]} />
              <meshStandardMaterial color={s % 2 === 0 ? '#cdb899' : '#bba382'} roughness={0.9} />
            </mesh>
          ))}

          {/* Stone lakeside parapet walls on East & North banks */}
          <mesh position={[tw / 2, 0.45, 0]} castShadow>
            <boxGeometry args={[0.6, 0.9, td + 0.6]} />
            <meshStandardMaterial color="#b9a588" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.45, -td / 2]} castShadow>
            <boxGeometry args={[tw + 0.6, 0.9, 0.6]} />
            <meshStandardMaterial color="#b9a588" roughness={0.9} />
          </mesh>

          {/* Small Lakeside Corner Shrine Pavilion (Chhatri) */}
          <group position={[-tw / 2 - 2.6, 0.04, td / 2 - 4]}>
            <RigidBody type="fixed" colliders={false}>
              <CuboidCollider args={[1.9, 2.0, 1.9]} position={[0, 2.0, 0]} />
            </RigidBody>
            <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
              <boxGeometry args={[3.8, 0.7, 3.8]} />
              <meshStandardMaterial color="#e6d3b5" roughness={0.86} />
            </mesh>
            {[-1.3, 1.3].map((px) =>
              [-1.3, 1.3].map((pz) => (
                <mesh key={`sh-${px}-${pz}`} position={[px, 1.85, pz]} castShadow>
                  <cylinderGeometry args={[0.14, 0.16, 2.3, 6]} />
                  <meshStandardMaterial color="#faf3e3" roughness={0.8} />
                </mesh>
              )),
            )}
            <mesh position={[0, 3.15, 0]} castShadow>
              <boxGeometry args={[4.1, 0.28, 4.1]} />
              <meshStandardMaterial color="#c45c32" roughness={0.84} />
            </mesh>
            <mesh position={[0, 4.15, 0]} castShadow>
              <coneGeometry args={[2.1, 1.8, 4]} />
              <meshStandardMaterial color="#d97706" roughness={0.78} flatShading />
            </mesh>
          </group>
        </group>

        {/* Overhead green NH-30 / Adhartal directional gantry */}
        <group position={[0, 0, 20]} rotation={[0, Math.PI, 0]}>
          {[-8.8, 8.8].map((px, i) => (
            <mesh key={i} position={[px, 3.6, 0]} castShadow>
              <cylinderGeometry args={[0.15, 0.19, 7.2, 8]} />
              <meshStandardMaterial color="#6a7278" roughness={0.38} metalness={0.78} />
            </mesh>
          ))}
          <mesh position={[0, 6.8, 0]} castShadow>
            <boxGeometry args={[18.2, 0.26, 0.26]} />
            <meshStandardMaterial color="#6a7278" roughness={0.38} metalness={0.78} />
          </mesh>
          <mesh position={[0, 7.3, 0.2]} castShadow>
            <boxGeometry args={[11.6, 2.5, 0.16]} />
            <meshStandardMaterial color="#0f4c30" roughness={0.55} />
          </mesh>
          <mesh position={[0, 7.3, 0.3]}>
            <planeGeometry args={[11.2, 2.34]} />
            <meshStandardMaterial
              map={dirTex}
              roughness={0.44}
              emissive={isSunset ? '#0f6a3f' : '#000000'}
              emissiveIntensity={isSunset ? 0.16 : 0}
            />
          </mesh>
        </group>

        {/* Outer containment perimeter leaving SOUTH highway mouth (x in [-11, +11] at z=+64) wide OPEN! */}
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[0.6, 4, 68]} position={[-66, 4, 0]} />
          <CuboidCollider args={[0.6, 4, 68]} position={[66, 4, 0]} />
          <CuboidCollider args={[68, 4, 0.6]} position={[0, 4, -64]} />
          {/* South wall split around NH-30 Adhartal Road opening */}
          <CuboidCollider args={[28, 4, 0.6]} position={[-39, 4, 64]} />
          <CuboidCollider args={[28, 4, 0.6]} position={[39, 4, 64]} />
        </RigidBody>
      </group>

      {/* Residential homes & bazaar shops */}
      <group name="adhartal-buildings">
        {ADHARTAL_BUILDINGS.map((b) => (
          <Building key={b.id} spec={b} timeOfDay={timeOfDay} />
        ))}
      </group>

      {/* Street vendors */}
      <group name="adhartal-vendors">
        {ADHARTAL_VENDORS.map((v) => (
          <MarketStall key={v.id} spec={v} />
        ))}
      </group>

      {/* Static parked vehicles */}
      <group name="adhartal-parked-vehicles">
        {ADHARTAL_PARKED_VEHICLES.map((pv) => (
          <ParkedVehicleProp key={pv.id} spec={pv} />
        ))}
      </group>

      {/* Instanced trees, streetlights & electric poles */}
      <instancedMesh ref={planterRef} args={[undefined, undefined, planterTrees.length]} receiveShadow castShadow>
        <boxGeometry args={[1.38, 0.28, 1.38]} />
        <meshStandardMaterial color="#b0a48f" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, ADHARTAL_TREES.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.19, 0.34, 2.75, 6]} />
        <meshStandardMaterial color="#654932" roughness={0.92} flatShading />
      </instancedMesh>
      <instancedMesh ref={canopyRef} args={[undefined, undefined, ADHARTAL_TREES.length]} castShadow receiveShadow>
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

      <instancedMesh ref={slMastRef} args={[undefined, undefined, ADHARTAL_STREETLIGHTS.length]} castShadow>
        <cylinderGeometry args={[0.07, 0.11, 6.2, 6]} />
        <meshStandardMaterial color="#596268" roughness={0.42} metalness={0.72} />
      </instancedMesh>
      <instancedMesh ref={slBulbRef} args={[undefined, undefined, ADHARTAL_STREETLIGHTS.length]}>
        <boxGeometry args={[0.45, 0.08, 0.24]} />
        <meshStandardMaterial
          color={isSunset ? '#ffe29a' : '#f1f5f9'}
          emissive={isSunset ? '#ffae3b' : '#ffffff'}
          emissiveIntensity={isNight ? 3.2 : isSunset ? 2.1 : 0.12}
          roughness={0.2}
        />
      </instancedMesh>

      <instancedMesh ref={poleRef} args={[undefined, undefined, ADHARTAL_POLES.length]} castShadow>
        <cylinderGeometry args={[0.1, 0.16, 7.8, 6]} />
        <meshStandardMaterial color="#9c988f" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={crossArmRef} args={[undefined, undefined, ADHARTAL_POLES.length]}>
        <boxGeometry args={[2.0, 0.12, 0.12]} />
        <meshStandardMaterial color="#4b5563" roughness={0.55} metalness={0.6} />
      </instancedMesh>
      <lineSegments geometry={wireGeom}>
        <lineBasicMaterial color="#1f2428" transparent opacity={0.72} />
      </lineSegments>
    </group>
  );
}
