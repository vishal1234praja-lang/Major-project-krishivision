import { useEffect, useMemo, useRef } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { createRoadTexture, createSidewalkTexture } from '../../../game/textures';
import { JABALPUR_HIGHWAYS } from '../../../game/zones/roadNetworkData';
import type { TimeOfDay } from '../../../game/types';

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

/**
 * Connected real-world Jabalpur inter-district highway network linking:
 * - Gol Bazar <-> Madan Mahal Fort & Balancing Rock (Wright Town Road)
 * - Civic Centre <-> Sadar Bazar (Russel Chowk · Sadar Road)
 * - Gol Bazar <-> Adhartal & Talab (Damoh Naka · NH-30)
 * (Gol Bazar <-> Civic Centre uses MARHATAL_LINK inside CivicCentreZone.)
 */
export function RoadNetworkZone({ timeOfDay }: { timeOfDay: TimeOfDay }) {
  const isSunset = timeOfDay === 'sunset';
  const isNight = timeOfDay === 'night';
  const isLit = isSunset || isNight;
  const roadTex = useMemo(() => createRoadTexture(12, 8), []);
  const sidewalkTex = useMemo(() => createSidewalkTexture(14, 14, 8), []);

  useEffect(() => {
    return () => {
      roadTex.dispose();
      sidewalkTex.dispose();
    };
  }, [roadTex, sidewalkTex]);

  // Precompute instanced highway shade trees and streetlamps flanking all 3 highway corridors
  const { trees, lamps } = useMemo(() => {
    const tList: Array<{ x: number; z: number; s: number; c: string }> = [];
    const lList: Array<{ x: number; z: number; ry: number }> = [];
    const tints = ['#3f7a38', '#4f8f3f', '#366d32', '#528f42'];

    JABALPUR_HIGHWAYS.forEach((seg, si) => {
      const perpX = seg.dirZ;
      const perpZ = -seg.dirX;
      const steps = Math.max(2, Math.floor(seg.length / 42));
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const px = seg.startX + (seg.endX - seg.startX) * t;
        const pz = seg.startZ + (seg.endZ - seg.startZ) * t;

        [-9.2, 9.2].forEach((side, sideIdx) => {
          tList.push({
            x: px + perpX * side,
            z: pz + perpZ * side,
            s: 1.0 + ((i + si) % 3) * 0.14,
            c: tints[(i + si + sideIdx) % tints.length],
          });
        });
        lList.push({
          x: px + perpX * (seg.width / 2 + 1.1),
          z: pz + perpZ * (seg.width / 2 + 1.1),
          ry: seg.angleRad,
        });
      }
    });
    return { trees: tList, lamps: lList };
  }, []);

  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const canopyRef = useRef<THREE.InstancedMesh>(null);
  const lampMastRef = useRef<THREE.InstancedMesh>(null);
  const lampBulbRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    if (trunkRef.current && canopyRef.current) {
      trees.forEach((t, i) => {
        _dummy.position.set(t.x, 1.35 * t.s, t.z);
        _dummy.rotation.set(0, i * 0.7, 0);
        _dummy.scale.setScalar(t.s);
        _dummy.updateMatrix();
        trunkRef.current!.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(t.x, 3.35 * t.s, t.z);
        _dummy.scale.set(t.s * 1.1, t.s * 0.9, t.s);
        _dummy.updateMatrix();
        canopyRef.current!.setMatrixAt(i, _dummy.matrix);
        _color.set(t.c);
        canopyRef.current!.setColorAt(i, _color);
      });
      trunkRef.current.instanceMatrix.needsUpdate = true;
      canopyRef.current.instanceMatrix.needsUpdate = true;
      if (canopyRef.current.instanceColor) canopyRef.current.instanceColor.needsUpdate = true;
      trunkRef.current.computeBoundingSphere();
      canopyRef.current.computeBoundingSphere();
    }
    if (lampMastRef.current && lampBulbRef.current) {
      lamps.forEach((l, i) => {
        _dummy.position.set(l.x, 3.2, l.z);
        _dummy.rotation.set(0, l.ry, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        lampMastRef.current!.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(l.x, 6.45, l.z);
        _dummy.updateMatrix();
        lampBulbRef.current!.setMatrixAt(i, _dummy.matrix);
      });
      lampMastRef.current.instanceMatrix.needsUpdate = true;
      lampBulbRef.current.instanceMatrix.needsUpdate = true;
      lampMastRef.current.computeBoundingSphere();
      lampBulbRef.current.computeBoundingSphere();
    }
  }, [trees, lamps]);

  return (
    <group name="jabalpur-highway-network">
      {JABALPUR_HIGHWAYS.map((seg) => (
        <group key={seg.id} name={seg.id}>
          <group position={[seg.midX, 0, seg.midZ]} rotation={[0, seg.angleRad, 0]}>
            {/* Asphalt road surface */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
              <planeGeometry args={[seg.width, seg.length]} />
              <meshStandardMaterial map={roadTex} roughness={0.86} metalness={0.04} />
            </mesh>
            {/* Flanking sidewalks */}
            {[-(seg.width / 2 + 2.2), seg.width / 2 + 2.2].map((sx, i) => (
              <mesh key={i} position={[sx, 0.02, 0]} receiveShadow>
                <boxGeometry args={[4.4, 0.04, seg.length]} />
                <meshStandardMaterial map={sidewalkTex} roughness={0.9} />
              </mesh>
            ))}
            {/* Soft invisible highway edge rails keeping riders cleanly on the road network */}
            <RigidBody type="fixed" colliders={false}>
              <CuboidCollider
                args={[0.6, 4, seg.length / 2 - 10]}
                position={[-(seg.width / 2 + 6.4), 4, 0]}
              />
              <CuboidCollider
                args={[0.6, 4, seg.length / 2 - 10]}
                position={[seg.width / 2 + 6.4, 4, 0]}
              />
            </RigidBody>
          </group>

          {/* Smooth asphalt circular turn aprons at both ends of every highway segment */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[seg.startX, 0.011, seg.startZ]} receiveShadow>
            <circleGeometry args={[8.4, 20]} />
            <meshStandardMaterial color="#3b3d40" roughness={0.86} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[seg.endX, 0.011, seg.endZ]} receiveShadow>
            <circleGeometry args={[8.4, 20]} />
            <meshStandardMaterial color="#3b3d40" roughness={0.86} />
          </mesh>
        </group>
      ))}

      {/* Instanced highway roadside trees */}
      <instancedMesh ref={trunkRef} args={[undefined, undefined, trees.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.19, 0.34, 2.7, 6]} />
        <meshStandardMaterial color="#654932" roughness={0.92} flatShading />
      </instancedMesh>
      <instancedMesh ref={canopyRef} args={[undefined, undefined, trees.length]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.65, 0]} />
        <meshStandardMaterial roughness={0.86} flatShading />
      </instancedMesh>

      {/* Instanced highway streetlamps */}
      <instancedMesh ref={lampMastRef} args={[undefined, undefined, lamps.length]}>
        <cylinderGeometry args={[0.075, 0.115, 6.4, 6]} />
        <meshStandardMaterial color="#596268" roughness={0.42} metalness={0.72} />
      </instancedMesh>
      <instancedMesh ref={lampBulbRef} args={[undefined, undefined, lamps.length]}>
        <boxGeometry args={[0.5, 0.1, 0.28]} />
        <meshStandardMaterial
          color={isLit ? '#ffe8a8' : '#f1f5f9'}
          emissive={isLit ? '#ffb347' : '#ffffff'}
          emissiveIntensity={isNight ? 3.2 : isSunset ? 2.1 : 0.1}
          roughness={0.2}
        />
      </instancedMesh>
    </group>
  );
}
