import { useEffect, useMemo, useRef } from 'react';
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import {
  createBarricadeTexture,
  createRoadTexture,
  createSidewalkTexture,
} from '../../../game/textures';
import {
  CHAUPATI_STALLS,
  CIVIC_BUILDINGS,
  CIVIC_CENTER,
  CIVIC_PARKED_VEHICLES,
  CIVIC_POLES,
  CIVIC_STREETLIGHTS,
  CIVIC_TREES,
  JDA_OFFICE_LOCAL,
  MARHATAL_LINK,
  civicLocalToWorld,
} from '../../../game/zones/civicCentreData';
import {
  createChaupatiSignTexture,
  createParkingLotTexture,
  createParkingSignTexture,
  createPlazaPaverTexture,
  createSamdariyaSignTexture,
} from '../../../game/zones/civicCentreTextures';
import { createGolBazarDirectionTexture } from '../../../game/zones/golBazarTextures';
import type { TimeOfDay } from '../../../game/types';
import { Building } from '../Building';
import { ParkedVehicleProp } from '../CityDetails';
import { SamdariyaMall } from '../landmarks/SamdariyaMall';

interface CivicCentreZoneProps {
  timeOfDay: TimeOfDay;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

/** Individual permanent street food kiosk inside Civic Centre Chaupati. */
function ChaupatiKiosk({
  lx,
  lz,
  rotationY,
  name,
  items,
  bg,
  accent,
  awning,
  isSunset,
}: {
  lx: number;
  lz: number;
  rotationY: number;
  name: string;
  items: string;
  bg: string;
  accent: string;
  awning: string;
  isSunset: boolean;
}) {
  const wp = civicLocalToWorld(lx, lz);
  const signTex = useMemo(
    () => createChaupatiSignTexture(name, items, bg, accent),
    [name, items, bg, accent],
  );
  useEffect(() => () => signTex.dispose(), [signTex]);

  return (
    <group position={[wp.x, 0.04, wp.z]} rotation={[0, rotationY, 0]}>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[2.6, 1.35, 1.55]} position={[0, 1.35, 0]} />
      </RigidBody>

      {/* Main stall enclosure */}
      <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[5.2, 2.7, 2.8]} />
        <meshStandardMaterial color="#e8dfd2" roughness={0.86} />
      </mesh>
      {/* Serving counter window opening */}
      <mesh position={[0, 1.0, 1.44]}>
        <boxGeometry args={[4.4, 0.16, 0.56]} />
        <meshStandardMaterial color="#78350f" roughness={0.78} />
      </mesh>
      <mesh position={[0, 1.72, 1.41]}>
        <planeGeometry args={[4.3, 1.15]} />
        <meshStandardMaterial
          color={isSunset ? '#fde68a' : '#262626'}
          emissive={isSunset ? '#f59e0b' : '#000000'}
          emissiveIntensity={isSunset ? 0.8 : 0}
          roughness={0.5}
        />
      </mesh>
      {/* Vibrant overhanging kiosk awning */}
      <mesh position={[0, 2.55, 1.65]} rotation={[0.25, 0, 0]} castShadow>
        <boxGeometry args={[5.6, 0.1, 1.55]} />
        <meshStandardMaterial color={awning} roughness={0.78} />
      </mesh>
      {/* Illuminated Chaupati stall signboard */}
      <mesh position={[0, 3.12, 1.38]}>
        <boxGeometry args={[5.3, 1.08, 0.16]} />
        <meshStandardMaterial color="#1f2937" roughness={0.6} />
      </mesh>
      <mesh position={[0, 3.12, 1.48]}>
        <planeGeometry args={[5.05, 0.94]} />
        <meshStandardMaterial
          map={signTex}
          roughness={0.44}
          emissive={isSunset ? bg : '#000000'}
          emissiveIntensity={isSunset ? 0.5 : 0}
        />
      </mesh>
    </group>
  );
}

/** Institutional JDA (Jabalpur Development Authority) civic office block flanking the park. */
function JdaOfficeBlock({ isSunset }: { isSunset: boolean }) {
  const { x: lx, z: lz, width: w, depth: d, height: h } = JDA_OFFICE_LOCAL;
  const wp = civicLocalToWorld(lx, lz);
  const signTex = useMemo(
    () =>
      createSamdariyaSignTexture(
        'JDA · CIVIC CENTRE',
        'JABALPUR DEVELOPMENT AUTHORITY',
        '#14532d',
        '#fde047',
      ),
    [],
  );
  useEffect(() => () => signTex.dispose(), [signTex]);

  return (
    <group name="jda-civic-office" position={[wp.x, 0, wp.z]}>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[w / 2, h / 2, d / 2]} position={[0, h / 2, 0]} />
      </RigidBody>

      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color="#ede2cf" roughness={0.9} />
      </mesh>
      {/* Sandstone institutional base & cornice bands */}
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[w + 0.3, 0.9, d + 0.3]} />
        <meshStandardMaterial color="#a67c52" roughness={0.86} />
      </mesh>
      {[5.0, 9.8, h].map((y, i) => (
        <mesh key={i} position={[0, y, 0]}>
          <boxGeometry args={[w + 0.38, 0.42, d + 0.38]} />
          <meshStandardMaterial color="#a67c52" roughness={0.86} />
        </mesh>
      ))}
      {/* Entrance colonnade pillars */}
      {[-7.5, -2.5, 2.5, 7.5].map((px, i) => (
        <mesh key={i} position={[px, 2.4, d / 2 + 0.55]} castShadow>
          <boxGeometry args={[0.72, 4.8, 0.72]} />
          <meshStandardMaterial color="#d8c3a5" roughness={0.84} />
        </mesh>
      ))}
      {/* Windows */}
      {[7.2, 12.2].map((wy, ri) =>
        [-8, -4, 0, 4, 8].map((wx, ci) => (
          <mesh key={`jw-${ri}-${ci}`} position={[wx, wy, d / 2 + 0.08]}>
            <planeGeometry args={[2.3, 1.9]} />
            <meshStandardMaterial
              color={isSunset ? '#e59d54' : '#334e60'}
              emissive={isSunset ? '#c97228' : '#000000'}
              emissiveIntensity={isSunset ? 0.35 : 0}
              roughness={0.24}
              metalness={0.55}
            />
          </mesh>
        )),
      )}
      {/* Roof nameplate */}
      <mesh position={[0, h + 1.25, d / 2 - 0.6]}>
        <boxGeometry args={[14.8, 2.2, 0.3]} />
        <meshStandardMaterial color="#14532d" roughness={0.55} />
      </mesh>
      <mesh position={[0, h + 1.25, d / 2 - 0.43]}>
        <planeGeometry args={[14.2, 2.0]} />
        <meshStandardMaterial map={signTex} roughness={0.44} />
      </mesh>
    </group>
  );
}

/** Instanced trees, streetlights, and electric poles for Civic Centre + Marhatal Link corridor. */
function CivicInstancedAssets({ timeOfDay }: { timeOfDay: TimeOfDay }) {
  const isSunset = timeOfDay === 'sunset';
  const baseY = CIVIC_CENTER.sidewalkHeight;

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

  useEffect(() => {
    if (planterRef.current) {
      CIVIC_TREES.forEach((t, i) => {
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
      CIVIC_TREES.forEach((t, i) => {
        _dummy.position.set(t.x, baseY + 1.38 * t.scale, t.z);
        _dummy.rotation.set(0, t.rotationY, 0.03);
        _dummy.scale.setScalar(t.scale);
        _dummy.updateMatrix();
        trunkRef.current!.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(t.x, baseY + 3.45 * t.scale, t.z);
        _dummy.rotation.set(0.1 * (i % 3), t.rotationY, 0);
        _dummy.scale.set(t.scale * 1.05, t.scale * 0.92, t.scale);
        _dummy.updateMatrix();
        canopyMainRef.current!.setMatrixAt(i, _dummy.matrix);
        _color.set(t.tint);
        canopyMainRef.current!.setColorAt(i, _color);

        const ox = Math.cos(t.rotationY) * 0.92 * t.scale;
        const oz = Math.sin(t.rotationY) * 0.92 * t.scale;
        _dummy.position.set(t.x + ox, baseY + 3.05 * t.scale, t.z + oz);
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
  }, [baseY]);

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

    CIVIC_STREETLIGHTS.forEach((sl, i) => {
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
    CIVIC_POLES.forEach((p, i) => {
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
        _dummy.position.set(p.x + offset * sinR, baseY + 7.36, p.z + offset * cosR);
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

  const wireGeom = useMemo(() => {
    const positions: number[] = [];
    const topY = baseY + 7.42;
    for (let i = 0; i < CIVIC_POLES.length - 1; i++) {
      const a = CIVIC_POLES[i];
      const b = CIVIC_POLES[i + 1];
      [-0.85, 0, 0.85].forEach((off) => {
        for (let s = 0; s < 5; s++) {
          const t0 = s / 5;
          const t1 = (s + 1) / 5;
          positions.push(
            a.x + (b.x - a.x) * t0,
            topY - Math.sin(t0 * Math.PI) * 0.4,
            a.z + off + (b.z - a.z) * t0,
            a.x + (b.x - a.x) * t1,
            topY - Math.sin(t1 * Math.PI) * 0.4,
            a.z + off + (b.z - a.z) * t1,
          );
        }
      });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    return g;
  }, [baseY]);

  useEffect(() => () => wireGeom.dispose(), [wireGeom]);

  return (
    <group name="civic-instanced-assets">
      <instancedMesh ref={planterRef} args={[undefined, undefined, CIVIC_TREES.length]} receiveShadow castShadow>
        <boxGeometry args={[1.38, 0.28, 1.38]} />
        <meshStandardMaterial color="#b0a48f" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, CIVIC_TREES.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.19, 0.34, 2.75, 6]} />
        <meshStandardMaterial color="#6c4d35" roughness={0.92} flatShading />
      </instancedMesh>
      <instancedMesh ref={canopyMainRef} args={[undefined, undefined, CIVIC_TREES.length]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.6, 0]} />
        <meshStandardMaterial roughness={0.86} flatShading />
      </instancedMesh>
      <instancedMesh ref={canopySubRef} args={[undefined, undefined, CIVIC_TREES.length]} castShadow>
        <dodecahedronGeometry args={[1.25, 0]} />
        <meshStandardMaterial roughness={0.86} flatShading />
      </instancedMesh>

      <RigidBody type="fixed" colliders={false}>
        {CIVIC_TREES.map((t) => (
          <CylinderCollider
            key={t.id}
            args={[1.4 * t.scale, 0.32 * t.scale]}
            position={[t.x, baseY + 1.4 * t.scale, t.z]}
          />
        ))}
        {CIVIC_POLES.map((p) => (
          <CylinderCollider
            key={p.id}
            args={[3.5, 0.14]}
            position={[p.x, baseY + 3.5, p.z]}
          />
        ))}
      </RigidBody>

      <instancedMesh ref={slBaseRef} args={[undefined, undefined, CIVIC_STREETLIGHTS.length]} castShadow>
        <cylinderGeometry args={[0.13, 0.18, 0.7, 6]} />
        <meshStandardMaterial color="#3c444a" roughness={0.62} metalness={0.5} />
      </instancedMesh>
      <instancedMesh ref={slMastRef} args={[undefined, undefined, CIVIC_STREETLIGHTS.length]} castShadow>
        <cylinderGeometry args={[0.06, 0.095, 5.6, 6]} />
        <meshStandardMaterial color="#596268" roughness={0.42} metalness={0.72} />
      </instancedMesh>
      <instancedMesh ref={slArmRef} args={[undefined, undefined, CIVIC_STREETLIGHTS.length]} castShadow>
        <cylinderGeometry args={[0.042, 0.052, 1.62, 5]} />
        <meshStandardMaterial color="#596268" roughness={0.42} metalness={0.72} />
      </instancedMesh>
      <instancedMesh ref={slHeadRef} args={[undefined, undefined, CIVIC_STREETLIGHTS.length]}>
        <boxGeometry args={[0.6, 0.16, 0.28]} />
        <meshStandardMaterial color="#2c3236" roughness={0.48} metalness={0.65} />
      </instancedMesh>
      <instancedMesh ref={slBulbRef} args={[undefined, undefined, CIVIC_STREETLIGHTS.length]}>
        <boxGeometry args={[0.44, 0.05, 0.2]} />
        <meshStandardMaterial
          color={isSunset ? '#ffe29a' : '#f1f5f9'}
          emissive={isSunset ? '#ffae3b' : '#ffffff'}
          emissiveIntensity={isSunset ? 2.8 : 0.12}
          roughness={0.2}
        />
      </instancedMesh>

      <instancedMesh ref={poleRef} args={[undefined, undefined, CIVIC_POLES.length]} castShadow>
        <cylinderGeometry args={[0.1, 0.16, 7.8, 6]} />
        <meshStandardMaterial color="#9c988f" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={crossArmRef} args={[undefined, undefined, CIVIC_POLES.length]}>
        <boxGeometry args={[0.12, 0.12, 2.1]} />
        <meshStandardMaterial color="#4b5563" roughness={0.55} metalness={0.6} />
      </instancedMesh>
      <instancedMesh ref={insRef} args={[undefined, undefined, CIVIC_POLES.length * 3]}>
        <cylinderGeometry args={[0.05, 0.07, 0.2, 5]} />
        <meshStandardMaterial color="#e5e7eb" roughness={0.35} />
      </instancedMesh>
      <lineSegments geometry={wireGeom}>
        <lineBasicMaterial color="#1f2428" transparent opacity={0.72} />
      </lineSegments>
    </group>
  );
}

/**
 * Civic Centre & Samdariya Mall Zone + seamless Marhatal Link Road connecting straight to Gol Bazar!
 */
export function CivicCentreZone({ timeOfDay }: CivicCentreZoneProps) {
  const isSunset = timeOfDay === 'sunset' || timeOfDay === 'night';

  const textures = useMemo(
    () => ({
      plaza: createPlazaPaverTexture(8),
      parking: createParkingLotTexture(8),
      parkingSign: createParkingSignTexture(),
      road: createRoadTexture(12, 8),
      connectorRoad: createRoadTexture(10, 8),
      sidewalk: createSidewalkTexture(10, 10, 8),
      barricade: createBarricadeTexture(),
      gantryBack: createGolBazarDirectionTexture(
        '← RUSSEL CHOWK',
        'GOL BAZAR',
        'STATION →',
        'SHAHEED SMARAK · 0.5 km',
      ),
      gantryEast: createGolBazarDirectionTexture(
        '← STATION',
        'RUSSEL CHOWK',
        'SADAR →',
        'TURN SOUTH · SADAR BAZAR',
      ),
    }),
    [],
  );

  useEffect(() => {
    return () => {
      Object.values(textures).forEach((t) => t.dispose());
    };
  }, [textures]);

  const cx = CIVIC_CENTER.x;
  const cz = CIVIC_CENTER.z;

  // Chaupati warm string lights overhead
  const stringBulbCoords = useMemo(() => {
    const out: [number, number][] = [];
    for (let z = 10; z <= 38; z += 4) {
      out.push([-40.5, z]);
      out.push([-37.5, z]);
    }
    return out;
  }, []);

  return (
    <group name="civic-centre-zone">
      {/* === MARHATAL LINK BOULEVARD (exact flush connector joining Gol Bazar <-> Civic Centre!) === */}
      <group
        name="marhatal-link-avenue"
        position={[MARHATAL_LINK.midX, 0, MARHATAL_LINK.midZ]}
        rotation={[0, MARHATAL_LINK.angleRad, 0]}
      >
        {/* Asphalt boulevard surface */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
          <planeGeometry args={[12.4, MARHATAL_LINK.length]} />
          <meshStandardMaterial map={textures.connectorRoad} roughness={0.86} metalness={0.04} />
        </mesh>
        {/* Flanking sidewalks */}
        {[-8.4, 8.4].map((sx, i) => (
          <mesh key={i} position={[sx, 0.02, 0]} receiveShadow>
            <boxGeometry args={[4.4, 0.04, MARHATAL_LINK.length]} />
            <meshStandardMaterial map={textures.sidewalk} roughness={0.9} />
          </mesh>
        ))}
        {/* Invisible corridor guardrails so players stay cleanly on the avenue */}
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[0.6, 4, MARHATAL_LINK.length / 2 - 6]} position={[-12.2, 4, 0]} />
          <CuboidCollider args={[0.6, 4, MARHATAL_LINK.length / 2 - 6]} position={[12.2, 4, 0]} />
        </RigidBody>
      </group>

      {/* Smooth asphalt junction turn aprons blending both ends of Marhatal Link seamlessly */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[MARHATAL_LINK.startX, 0.011, MARHATAL_LINK.startZ]}
        receiveShadow
      >
        <circleGeometry args={[8.2, 20]} />
        <meshStandardMaterial color="#3b3d40" roughness={0.86} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[MARHATAL_LINK.endX, 0.014, MARHATAL_LINK.endZ]}
        receiveShadow
      >
        <circleGeometry args={[8.2, 20]} />
        <meshStandardMaterial color="#3b3d40" roughness={0.86} />
      </mesh>

      {/* === CIVIC CENTRE MAIN URBAN BLOCK === */}
      <group name="civic-centre-block" position={[cx, 0, cz]}>
        {/* Outer containment perimeter leaving only the West Marhatal avenue mouth open! */}
        <RigidBody type="fixed" colliders={false}>
          {/* East wall */}
          <CuboidCollider args={[0.6, 4, 72]} position={[71.5, 4, 0]} />
          {/* North wall */}
          <CuboidCollider args={[72, 4, 0.6]} position={[0, 4, -68]} />
          {/* South wall split around Russel Chowk–Sadar Road opening (x ∈ [-14, +6]) */}
          <CuboidCollider args={[29, 4, 0.6]} position={[-43, 4, 68]} />
          <CuboidCollider args={[33, 4, 0.6]} position={[39, 4, 68]} />
          {/* West wall split cleanly around the incoming Gol Bazar road opening (z ∈ [14, 40]) */}
          <CuboidCollider args={[0.6, 4, 41]} position={[-71.5, 4, -27]} />
          <CuboidCollider args={[0.6, 4, 14]} position={[-71.5, 4, 54]} />
        </RigidBody>

        {/* Interlocking paved plaza base */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]} receiveShadow>
          <planeGeometry args={[142, 134]} />
          <meshStandardMaterial map={textures.plaza} roughness={0.9} />
        </mesh>

        {/* Main East-West Civic Centre boulevard (z = 27) */}
        <mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[0, 0.015, 27]} receiveShadow>
          <planeGeometry args={[12.4, 144]} />
          <meshStandardMaterial map={textures.road} roughness={0.86} metalness={0.04} />
        </mesh>

        {/* Cross North-South road feeding Samdariya Mall & Station Road (x = -4) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-4, 0.016, 0]} receiveShadow>
          <planeGeometry args={[11.2, 134]} />
          <meshStandardMaterial map={textures.road} roughness={0.86} metalness={0.04} />
        </mesh>

        {/* Zebra crossing at Civic Centre main intersection */}
        {[-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2].map((off, i) => (
          <mesh key={`ccz-${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[off - 4, 0.022, 19.6]}>
            <planeGeometry args={[0.6, 2.8]} />
            <meshStandardMaterial color="#ece7da" roughness={0.82} polygonOffset polygonOffsetFactor={-1} />
          </mesh>
        ))}

        {/* === SMART PARKING LOT (directly in front of Samdariya Mall!) === */}
        <group position={[17, 0.02, 6]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[28, 17]} />
            <meshStandardMaterial map={textures.parking} roughness={0.86} />
          </mesh>
          {/* Smart Parking Blue 'P' Signpost */}
          <group position={[-13.2, 0, 8.2]}>
            <RigidBody type="fixed" colliders={false}>
              <CylinderCollider args={[1.6, 0.14]} position={[0, 1.6, 0]} />
            </RigidBody>
            <mesh position={[0, 1.7, 0]} castShadow>
              <cylinderGeometry args={[0.06, 0.08, 3.4, 6]} />
              <meshStandardMaterial color="#4b5563" roughness={0.45} metalness={0.72} />
            </mesh>
            <mesh position={[0, 3.1, 0]}>
              <boxGeometry args={[1.25, 1.25, 0.1]} />
              <meshStandardMaterial color="#1d4ed8" roughness={0.45} />
            </mesh>
            <mesh position={[0, 3.1, 0.06]}>
              <planeGeometry args={[1.18, 1.18]} />
              <meshStandardMaterial map={textures.parkingSign} roughness={0.42} />
            </mesh>
          </group>
        </group>

        {/* === CIVIC CENTRE PARK & REFLECTIVE LAKE/FOUNTAIN === */}
        <group name="civic-centre-park" position={[-20, 0.02, 4]}>
          {/* Lush green park lawn patch */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[22, 24]} />
            <meshStandardMaterial color="#598a47" roughness={0.94} />
          </mesh>
          {/* Low sandstone border edging */}
          {[-11.1, 11.1].map((sx, i) => (
            <mesh key={`pe-x-${i}`} position={[sx, 0.16, 0]}>
              <boxGeometry args={[0.35, 0.32, 24.4]} />
              <meshStandardMaterial color="#c4a984" roughness={0.9} />
            </mesh>
          ))}
          {[-12.1, 12.1].map((sz, i) => (
            <mesh key={`pe-z-${i}`} position={[0, 0.16, sz]}>
              <boxGeometry args={[22.4, 0.32, 0.35]} />
              <meshStandardMaterial color="#c4a984" roughness={0.9} />
            </mesh>
          ))}
          {/* Reflective teal-blue water pond feature */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
            <circleGeometry args={[6.4, 28]} />
            <meshStandardMaterial
              color="#1e6f8c"
              roughness={0.14}
              metalness={0.55}
              emissive={isSunset ? '#3b5873' : '#000000'}
              emissiveIntensity={isSunset ? 0.25 : 0}
            />
          </mesh>
          {/* Stone coping ring around pond */}
          <mesh position={[0, 0.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[6.55, 0.26, 8, 28]} />
            <meshStandardMaterial color="#d2c3a7" roughness={0.86} />
          </mesh>
          {/* Center decorative stone fountain tiers */}
          <mesh position={[0, 0.55, 0]} castShadow>
            <cylinderGeometry args={[0.8, 1.15, 1.1, 10]} />
            <meshStandardMaterial color="#dfd4c0" roughness={0.82} />
          </mesh>
          <mesh position={[0, 1.25, 0]} castShadow>
            <cylinderGeometry args={[1.6, 0.9, 0.32, 12]} />
            <meshStandardMaterial color="#c9baa1" roughness={0.82} />
          </mesh>
          <mesh position={[0, 1.95, 0]}>
            <cylinderGeometry args={[0.16, 0.36, 1.1, 8]} />
            <meshStandardMaterial color="#bae6fd" transparent opacity={0.75} roughness={0.1} />
          </mesh>
        </group>

        {/* === CHAUPATI FOOD STREET TABLES & OVERHEAD WARM GARLANDS === */}
        <group name="chaupati-seating">
          {[-40, -34].map((tx, xi) =>
            [14, 24, 34].map((tz, zi) => (
              <group key={`tbl-${xi}-${zi}`} position={[tx, 0.04, tz]}>
                <mesh position={[0, 0.72, 0]} castShadow>
                  <boxGeometry args={[1.1, 0.08, 1.1]} />
                  <meshStandardMaterial color="#78350f" roughness={0.82} />
                </mesh>
                <mesh position={[0, 0.36, 0]}>
                  <cylinderGeometry args={[0.08, 0.12, 0.72, 6]} />
                  <meshStandardMaterial color="#374151" roughness={0.5} metalness={0.6} />
                </mesh>
              </group>
            )),
          )}
          {/* Warm string light bulbs glowing over Civic Centre Chaupati at sunset */}
          {stringBulbCoords.map(([bx, bz], i) => (
            <mesh key={`sb-${i}`} position={[bx, 3.85, bz]}>
              <sphereGeometry args={[0.1, 6, 6]} />
              <meshStandardMaterial
                color={isSunset ? '#fde68a' : '#fefce8'}
                emissive={isSunset ? '#f59e0b' : '#ffe8b5'}
                emissiveIntensity={isSunset ? 2.6 : 0.2}
                roughness={0.2}
              />
            </mesh>
          ))}
        </group>

        {/* West entrance directional gantry pointing back to Gol Bazar */}
        <group position={[-62, 0, 27]} rotation={[0, Math.PI / 2, 0]}>
          {[-7.2, 7.2].map((px, i) => (
            <mesh key={i} position={[px, 3.5, 0]} castShadow>
              <cylinderGeometry args={[0.15, 0.19, 7.0, 8]} />
              <meshStandardMaterial color="#6a7278" roughness={0.38} metalness={0.78} />
            </mesh>
          ))}
          <mesh position={[0, 6.5, 0]} castShadow>
            <boxGeometry args={[14.8, 0.26, 0.26]} />
            <meshStandardMaterial color="#6a7278" roughness={0.38} metalness={0.78} />
          </mesh>
          <mesh position={[0, 7.0, 0.22]} castShadow>
            <boxGeometry args={[10.8, 2.5, 0.16]} />
            <meshStandardMaterial color="#0f4c30" roughness={0.55} />
          </mesh>
          <mesh position={[0, 7.0, 0.32]}>
            <planeGeometry args={[10.4, 2.34]} />
            <meshStandardMaterial map={textures.gantryBack} roughness={0.44} />
          </mesh>
        </group>

        {/* East exit barricade & sign pointing toward Russel Chowk / Sadar (pending next phase) */}
        <group position={[66, 0, 27]} rotation={[0, -Math.PI / 2, 0]}>
          <RigidBody type="fixed" colliders={false}>
            <CuboidCollider args={[6.4, 0.85, 0.4]} position={[0, 0.85, 0]} />
          </RigidBody>
          {[-3.4, 0, 3.4].map((bx, i) => (
            <group key={i} position={[bx, 0, 0]}>
              <mesh position={[0, 0.94, 0]} castShadow>
                <boxGeometry args={[3.1, 0.42, 0.14]} />
                <meshStandardMaterial map={textures.barricade} roughness={0.68} />
              </mesh>
              <mesh position={[0, 0.42, 0]}>
                <boxGeometry args={[3.1, 0.26, 0.14]} />
                <meshStandardMaterial map={textures.barricade} roughness={0.68} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 6.8, 0]}>
            <boxGeometry args={[10.8, 2.4, 0.18]} />
            <meshStandardMaterial color="#0f4c30" roughness={0.55} />
          </mesh>
          <mesh position={[0, 6.8, 0.1]}>
            <planeGeometry args={[10.4, 2.25]} />
            <meshStandardMaterial map={textures.gantryEast} roughness={0.44} />
          </mesh>
        </group>
      </group>

      {/* === HERO LANDMARK: SAMDARIYA MALL === */}
      <SamdariyaMall timeOfDay={timeOfDay} />

      {/* === INSTITUTIONAL BLOCK: JDA OFFICE === */}
      <JdaOfficeBlock isSunset={isSunset} />

      {/* === CIVIC CENTRE CHAUPATI FOOD STALLS === */}
      <group name="civic-chaupati-stalls">
        {CHAUPATI_STALLS.map((st) => (
          <ChaupatiKiosk
            key={st.id}
            lx={st.lx}
            lz={st.lz}
            rotationY={st.rotationY}
            name={st.name}
            items={st.items}
            bg={st.bg}
            accent={st.accent}
            awning={st.awning}
            isSunset={isSunset}
          />
        ))}
      </group>

      {/* === SURROUNDING COMMERCIAL SHOPS & OFFICES === */}
      <group name="civic-commercial-buildings">
        {CIVIC_BUILDINGS.map((b) => (
          <Building key={b.id} spec={b} timeOfDay={timeOfDay} />
        ))}
      </group>

      {/* === PARKED CARS & AUTOS IN SMART PARKING === */}
      <group name="civic-parked-vehicles">
        {CIVIC_PARKED_VEHICLES.map((v) => (
          <ParkedVehicleProp key={v.id} spec={v} />
        ))}
      </group>

      {/* === INSTANCED TREES, STREETLIGHTS & OVERHEAD UTILITY POLES === */}
      <CivicInstancedAssets timeOfDay={timeOfDay} />
    </group>
  );
}
