import { useEffect, useMemo, useRef } from 'react';
import { CylinderCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import {
  BOLLARDS,
  ELECTRIC_POLES,
  STREET_CONFIG,
  STREETLIGHTS,
  TREES,
} from '../../game/cityLayout';
import type { TimeOfDay } from '../../game/types';

interface InstancedStreetAssetsProps {
  timeOfDay: TimeOfDay;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

/**
 * High-performance InstancedMesh renderer for all repeated city assets:
 * - Neem/Peepal trees (planter, trunk, faceted dual canopy with color tinting)
 * - Curved Indian streetlights (plinth, mast, overhang arm, housing, glowing bulb)
 * - Concrete electric utility poles + cross-arms + overhead wire network (LineSegments)
 * - Intersection corner bollards + yellow reflector bands
 * Keeps draw calls ultra-low for smooth mid-range Android performance.
 */
export function InstancedStreetAssets({ timeOfDay }: InstancedStreetAssetsProps) {
  const isSunset = timeOfDay === 'sunset';
  const baseY = STREET_CONFIG.sidewalkHeight;

  // Tree refs
  const planterRef = useRef<THREE.InstancedMesh>(null);
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const canopyMainRef = useRef<THREE.InstancedMesh>(null);
  const canopySubRef = useRef<THREE.InstancedMesh>(null);

  // Streetlight refs
  const slBaseRef = useRef<THREE.InstancedMesh>(null);
  const slMastRef = useRef<THREE.InstancedMesh>(null);
  const slArmRef = useRef<THREE.InstancedMesh>(null);
  const slHeadRef = useRef<THREE.InstancedMesh>(null);
  const slBulbRef = useRef<THREE.InstancedMesh>(null);

  // Electric pole refs
  const poleRef = useRef<THREE.InstancedMesh>(null);
  const crossArmRef = useRef<THREE.InstancedMesh>(null);
  const insRef = useRef<THREE.InstancedMesh>(null);

  // Bollard refs
  const bolPoleRef = useRef<THREE.InstancedMesh>(null);
  const bolBandRef = useRef<THREE.InstancedMesh>(null);

  const planterTrees = useMemo(() => TREES.filter((t) => t.hasPlanter), []);
  const colliderTrees = useMemo(() => TREES.filter((t) => t.hasCollider), []);

  // Populate tree instances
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
      TREES.forEach((t, i) => {
        const yOff = t.hasPlanter ? baseY : 0;

        // Trunk
        _dummy.position.set(t.x, yOff + 1.38 * t.scale, t.z);
        _dummy.rotation.set(0, t.rotationY, (i % 2 === 0 ? 1 : -1) * 0.03);
        _dummy.scale.setScalar(t.scale);
        _dummy.updateMatrix();
        trunkRef.current!.setMatrixAt(i, _dummy.matrix);

        // Primary faceted canopy
        _dummy.position.set(t.x, yOff + 3.45 * t.scale, t.z);
        _dummy.rotation.set(0.1 * (i % 3), t.rotationY, 0);
        _dummy.scale.set(t.scale * 1.05, t.scale * 0.92, t.scale);
        _dummy.updateMatrix();
        canopyMainRef.current!.setMatrixAt(i, _dummy.matrix);
        _color.set(t.tint);
        canopyMainRef.current!.setColorAt(i, _color);

        // Secondary offset foliage puff for lush organic silhouette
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

  // Populate streetlight instances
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

    STREETLIGHTS.forEach((sl, i) => {
      const cosR = Math.cos(sl.rotationY);
      const sinR = Math.sin(sl.rotationY);
      // Local +X rotated by rotationY around Y is (cosR, 0, -sinR)
      const dirX = cosR;
      const dirZ = -sinR;

      // Plinth base
      _dummy.position.set(sl.x, baseY + 0.35, sl.z);
      _dummy.rotation.set(0, sl.rotationY, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      slBaseRef.current!.setMatrixAt(i, _dummy.matrix);

      // Vertical mast
      _dummy.position.set(sl.x, baseY + 3.45, sl.z);
      _dummy.rotation.set(0, sl.rotationY, 0);
      _dummy.updateMatrix();
      slMastRef.current!.setMatrixAt(i, _dummy.matrix);

      // Overhang arm
      _dummy.position.set(sl.x + dirX * 0.72, baseY + 6.26, sl.z + dirZ * 0.72);
      _dummy.rotation.set(0, sl.rotationY, -Math.PI * 0.39);
      _dummy.updateMatrix();
      slArmRef.current!.setMatrixAt(i, _dummy.matrix);

      // Lamp head
      _dummy.position.set(sl.x + dirX * 1.48, baseY + 6.5, sl.z + dirZ * 1.48);
      _dummy.rotation.set(0, sl.rotationY, 0);
      _dummy.updateMatrix();
      slHeadRef.current!.setMatrixAt(i, _dummy.matrix);

      // Emissive bulb lens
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

  // Populate electric poles + overhead insulators
  useEffect(() => {
    if (!poleRef.current || !crossArmRef.current || !insRef.current) return;

    let insIdx = 0;
    ELECTRIC_POLES.forEach((p, i) => {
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
        // Cross arm extends along local Z (-sinR, cosR)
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

  // Populate corner bollards
  useEffect(() => {
    if (!bolPoleRef.current || !bolBandRef.current) return;
    BOLLARDS.forEach((b, i) => {
      _dummy.position.set(b.x, baseY + 0.38, b.z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      bolPoleRef.current!.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(b.x, baseY + 0.62, b.z);
      _dummy.updateMatrix();
      bolBandRef.current!.setMatrixAt(i, _dummy.matrix);
    });
    bolPoleRef.current.instanceMatrix.needsUpdate = true;
    bolBandRef.current.instanceMatrix.needsUpdate = true;
    bolPoleRef.current.computeBoundingSphere();
    bolBandRef.current.computeBoundingSphere();
  }, [baseY]);

  // Single LineSegments buffer for all overhead sagging electric wires (1 draw call!)
  const wireGeometry = useMemo(() => {
    const groups = new Map<string, typeof ELECTRIC_POLES>();
    ELECTRIC_POLES.forEach((p) => {
      const arr = groups.get(p.group) ?? [];
      arr.push(p);
      groups.set(p.group, arr);
    });

    const positions: number[] = [];
    const segs = 6;
    groups.forEach((poles) => {
      for (let i = 0; i < poles.length - 1; i++) {
        const a = poles[i];
        const b = poles[i + 1];
        const sinA = Math.sin(a.rotationY);
        const cosA = Math.cos(a.rotationY);
        const sinB = Math.sin(b.rotationY);
        const cosB = Math.cos(b.rotationY);

        [-0.85, 0, 0.85].forEach((offset) => {
          const ax = a.x + offset * sinA;
          const az = a.z + offset * cosA;
          const bx = b.x + offset * sinB;
          const bz = b.z + offset * cosB;
          const topY = baseY + 7.42;

          for (let s = 0; s < segs; s++) {
            const t0 = s / segs;
            const t1 = (s + 1) / segs;
            const sag0 = Math.sin(t0 * Math.PI) * 0.42;
            const sag1 = Math.sin(t1 * Math.PI) * 0.42;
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
    });

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    return geom;
  }, [baseY]);

  useEffect(() => {
    return () => {
      wireGeometry.dispose();
    };
  }, [wireGeometry]);

  return (
    <group name="instanced-street-assets">
      {/* Tree planter bases (instanced) */}
      <instancedMesh
        ref={planterRef}
        args={[undefined, undefined, planterTrees.length]}
        receiveShadow
        castShadow
      >
        <boxGeometry args={[1.38, 0.28, 1.38]} />
        <meshStandardMaterial color="#a89e8c" roughness={0.92} />
      </instancedMesh>

      {/* Tree trunks (instanced) */}
      <instancedMesh
        ref={trunkRef}
        args={[undefined, undefined, TREES.length]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[0.19, 0.34, 2.75, 6]} />
        <meshStandardMaterial color="#6c4d35" roughness={0.92} flatShading />
      </instancedMesh>

      {/* Primary faceted canopies (instanced with per-instance green tints) */}
      <instancedMesh
        ref={canopyMainRef}
        args={[undefined, undefined, TREES.length]}
        castShadow
        receiveShadow
      >
        <dodecahedronGeometry args={[1.6, 0]} />
        <meshStandardMaterial roughness={0.86} flatShading />
      </instancedMesh>

      {/* Secondary offset foliage clusters */}
      <instancedMesh
        ref={canopySubRef}
        args={[undefined, undefined, TREES.length]}
        castShadow
      >
        <dodecahedronGeometry args={[1.25, 0]} />
        <meshStandardMaterial roughness={0.86} flatShading />
      </instancedMesh>

      {/* Playable-zone tree trunk colliders */}
      <RigidBody type="fixed" colliders={false} name="tree-colliders">
        {colliderTrees.map((t) => (
          <CylinderCollider
            key={t.id}
            args={[1.4 * t.scale, 0.32 * t.scale]}
            position={[t.x, baseY + 1.4 * t.scale, t.z]}
          />
        ))}
        {/* Electric pole slim colliders */}
        {ELECTRIC_POLES.map((p) => (
          <CylinderCollider
            key={p.id}
            args={[3.5, 0.14]}
            position={[p.x, baseY + 3.5, p.z]}
          />
        ))}
      </RigidBody>

      {/* Streetlight instances */}
      <instancedMesh ref={slBaseRef} args={[undefined, undefined, STREETLIGHTS.length]} castShadow>
        <cylinderGeometry args={[0.13, 0.18, 0.7, 6]} />
        <meshStandardMaterial color="#3c444a" roughness={0.62} metalness={0.5} />
      </instancedMesh>
      <instancedMesh ref={slMastRef} args={[undefined, undefined, STREETLIGHTS.length]} castShadow>
        <cylinderGeometry args={[0.06, 0.095, 5.6, 6]} />
        <meshStandardMaterial color="#596268" roughness={0.42} metalness={0.72} />
      </instancedMesh>
      <instancedMesh ref={slArmRef} args={[undefined, undefined, STREETLIGHTS.length]} castShadow>
        <cylinderGeometry args={[0.042, 0.052, 1.62, 5]} />
        <meshStandardMaterial color="#596268" roughness={0.42} metalness={0.72} />
      </instancedMesh>
      <instancedMesh ref={slHeadRef} args={[undefined, undefined, STREETLIGHTS.length]}>
        <boxGeometry args={[0.6, 0.16, 0.28]} />
        <meshStandardMaterial color="#2c3236" roughness={0.48} metalness={0.65} />
      </instancedMesh>
      <instancedMesh ref={slBulbRef} args={[undefined, undefined, STREETLIGHTS.length]}>
        <boxGeometry args={[0.44, 0.05, 0.2]} />
        <meshStandardMaterial
          color={isSunset ? '#ffe29a' : '#f1f5f9'}
          emissive={isSunset ? '#ffae3b' : '#ffffff'}
          emissiveIntensity={isSunset ? 2.1 : 0.12}
          roughness={0.2}
        />
      </instancedMesh>

      {/* Concrete Indian electric poles + cross-arms + insulators */}
      <instancedMesh ref={poleRef} args={[undefined, undefined, ELECTRIC_POLES.length]} castShadow>
        <cylinderGeometry args={[0.1, 0.16, 7.8, 6]} />
        <meshStandardMaterial color="#9c988f" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={crossArmRef} args={[undefined, undefined, ELECTRIC_POLES.length]}>
        <boxGeometry args={[0.12, 0.12, 2.1]} />
        <meshStandardMaterial color="#4b5563" roughness={0.55} metalness={0.6} />
      </instancedMesh>
      <instancedMesh ref={insRef} args={[undefined, undefined, ELECTRIC_POLES.length * 3]}>
        <cylinderGeometry args={[0.05, 0.07, 0.2, 5]} />
        <meshStandardMaterial color="#e5e7eb" roughness={0.35} />
      </instancedMesh>

      {/* Overhead electric cables (single draw call) */}
      <lineSegments geometry={wireGeometry}>
        <lineBasicMaterial color="#1f2428" transparent opacity={0.72} />
      </lineSegments>

      {/* Intersection corner bollards */}
      <instancedMesh ref={bolPoleRef} args={[undefined, undefined, BOLLARDS.length]} castShadow>
        <cylinderGeometry args={[0.1, 0.12, 0.76, 6]} />
        <meshStandardMaterial color="#2a2926" roughness={0.6} metalness={0.35} />
      </instancedMesh>
      <instancedMesh ref={bolBandRef} args={[undefined, undefined, BOLLARDS.length]}>
        <cylinderGeometry args={[0.106, 0.106, 0.12, 6]} />
        <meshStandardMaterial color="#eab308" roughness={0.45} />
      </instancedMesh>
    </group>
  );
}
