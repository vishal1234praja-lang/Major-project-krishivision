import { type MutableRefObject, type ReactNode, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';

interface DistrictVisibilityProps {
  centerX: number;
  centerZ: number;
  viewerPosRef: MutableRefObject<THREE.Vector3>;
  /** Hide district visual rendering smoothly beyond this radius (in meters). Physics stays active safely! */
  cullDistance?: number;
  children: ReactNode;
}

/**
 * Lightweight zero-re-render distance-based chunk visibility wrapper.
 * Toggles Three.js group.visible cleanly inside useFrame so mid-range mobile devices
 * skip drawing far-away district meshes beyond fog range without disabling Rapier ground safety.
 */
export function DistrictVisibility({
  centerX,
  centerZ,
  viewerPosRef,
  cullDistance = 540,
  children,
}: DistrictVisibilityProps) {
  const groupRef = useRef<THREE.Group>(null);
  const cullSq = cullDistance * cullDistance;

  useFrame(() => {
    const g = groupRef.current;
    if (!g) return;
    const dx = viewerPosRef.current.x - centerX;
    const dz = viewerPosRef.current.z - centerZ;
    const shouldShow = dx * dx + dz * dz <= cullSq;
    if (g.visible !== shouldShow) {
      g.visible = shouldShow;
    }
  });

  return <group ref={groupRef}>{children}</group>;
}
