import { useEffect, useMemo } from 'react';
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import { createParkLawnTexture } from '../../../game/zones/golBazarTextures';
import {
  CANTONMENT_BUNGALOW_LOCAL,
  SADAR_CENTER,
  TAGORE_GARDEN_LOCAL,
} from '../../../game/zones/sadarData';
import {
  createSadarPlazaTileTexture,
  createTagoreGardenSignTexture,
  createTerracottaRoofTexture,
} from '../../../game/zones/sadarTextures';

/**
 * Tagore Garden (iconic Cantonment Board park in Sadar Bazar, Jabalpur)
 * plus the neighbouring colonial Mangalore-tile Cantonment Heritage Bungalow.
 */
export function TagoreGardenAndBungalow() {
  const lawnTex = useMemo(() => createParkLawnTexture(8), []);
  const tileTex = useMemo(() => createSadarPlazaTileTexture(8), []);
  const signTex = useMemo(() => createTagoreGardenSignTexture(), []);
  const roofTex = useMemo(() => createTerracottaRoofTexture(8), []);

  useEffect(() => {
    return () => {
      lawnTex.dispose();
      tileTex.dispose();
      signTex.dispose();
      roofTex.dispose();
    };
  }, [lawnTex, tileTex, signTex, roofTex]);

  const tx = SADAR_CENTER.x + TAGORE_GARDEN_LOCAL.x;
  const tz = SADAR_CENTER.z + TAGORE_GARDEN_LOCAL.z;
  const { width: gw, depth: gd } = TAGORE_GARDEN_LOCAL;

  const bx = SADAR_CENTER.x + CANTONMENT_BUNGALOW_LOCAL.x;
  const bz = SADAR_CENTER.z + CANTONMENT_BUNGALOW_LOCAL.z;

  return (
    <group name="tagore-garden-and-bungalow">
      {/* === TAGORE GARDEN (NE QUADRANT) === */}
      <group position={[tx, 0, tz]}>
        {/* Lush green lawn base */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} receiveShadow>
          <planeGeometry args={[gw, gd]} />
          <meshStandardMaterial map={lawnTex} roughness={0.94} />
        </mesh>

        {/* Crossed paved footpaths leading to central bandstand */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]} receiveShadow>
          <planeGeometry args={[4.4, gd - 1]} />
          <meshStandardMaterial map={tileTex} roughness={0.9} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.026, 0]} receiveShadow>
          <planeGeometry args={[gw - 1, 4.4]} />
          <meshStandardMaterial map={tileTex} roughness={0.9} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.028, 0]} receiveShadow>
          <circleGeometry args={[8.5, 28]} />
          <meshStandardMaterial map={tileTex} roughness={0.88} />
        </mesh>

        {/* Central White & Sandstone Heritage Bandstand Gazebo */}
        <RigidBody type="fixed" colliders={false}>
          <CylinderCollider args={[0.25, 4.2]} position={[0, 0.25, 0]} />
        </RigidBody>
        <mesh position={[0, 0.22, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[4.2, 4.4, 0.44, 8]} />
          <meshStandardMaterial color="#e5dac6" roughness={0.88} />
        </mesh>
        {Array.from({ length: 8 }).map((_, i) => {
          const a = (i / 8) * Math.PI * 2;
          return (
            <mesh key={`gz-p-${i}`} position={[Math.sin(a) * 3.6, 1.9, Math.cos(a) * 3.6]} castShadow>
              <cylinderGeometry args={[0.16, 0.19, 3.0, 8]} />
              <meshStandardMaterial color="#f5f0e6" roughness={0.78} />
            </mesh>
          );
        })}
        <mesh position={[0, 3.55, 0]} castShadow>
          <cylinderGeometry args={[4.8, 5.0, 0.28, 8]} />
          <meshStandardMaterial color="#f5f0e6" roughness={0.8} />
        </mesh>
        <mesh position={[0, 4.6, 0]} castShadow>
          <coneGeometry args={[4.6, 2.0, 8]} />
          <meshStandardMaterial map={roofTex} roughness={0.86} flatShading />
        </mesh>

        {/* Colorful corner flowerbeds */}
        {[
          [-12, -10], [12, -10], [-12, 10], [12, 10],
        ].map(([fx, fz], i) => (
          <group key={`fb-${i}`} position={[fx, 0, fz]}>
            <mesh position={[0, 0.14, 0]} receiveShadow>
              <boxGeometry args={[6.4, 0.28, 4.2]} />
              <meshStandardMaterial color="#a69780" roughness={0.92} />
            </mesh>
            <mesh position={[0, 0.3, 0]}>
              <boxGeometry args={[5.8, 0.18, 3.6]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#dc2626' : '#eab308'} roughness={0.9} />
            </mesh>
          </group>
        ))}

        {/* Wooden park benches inside Tagore Garden */}
        {[
          { x: -6.8, z: -2.2, ry: Math.PI / 2 },
          { x: 6.8, z: 2.2, ry: -Math.PI / 2 },
          { x: 0, z: -10.5, ry: 0 },
        ].map((bn, i) => (
          <group key={`tg-bn-${i}`} position={[bn.x, 0, bn.z]} rotation={[0, bn.ry, 0]}>
            <mesh position={[0, 0.45, 0]} castShadow>
              <boxGeometry args={[1.9, 0.1, 0.55]} />
              <meshStandardMaterial color="#78472a" roughness={0.86} />
            </mesh>
            <mesh position={[0, 0.78, -0.22]} rotation={[0.16, 0, 0]} castShadow>
              <boxGeometry args={[1.9, 0.36, 0.08]} />
              <meshStandardMaterial color="#78472a" roughness={0.86} />
            </mesh>
          </group>
        ))}

        {/* Ornamental Cantonment Compound Wall (leaving wide South & West arched gates open!) */}
        <RigidBody type="fixed" colliders={false}>
          {/* North wall */}
          <CuboidCollider args={[gw / 2, 0.65, 0.24]} position={[0, 0.65, -gd / 2]} />
          {/* East wall */}
          <CuboidCollider args={[0.24, 0.65, gd / 2]} position={[gw / 2, 0.65, 0]} />
          {/* South wall segments leaving x in [-3.5, +3.5] open */}
          <CuboidCollider args={[(gw / 2 - 3.5) / 2, 0.65, 0.24]} position={[-(gw / 2 + 3.5) / 2, 0.65, gd / 2]} />
          <CuboidCollider args={[(gw / 2 - 3.5) / 2, 0.65, 0.24]} position={[(gw / 2 + 3.5) / 2, 0.65, gd / 2]} />
          {/* West wall segments leaving z in [-3.5, +3.5] open */}
          <CuboidCollider args={[0.24, 0.65, (gd / 2 - 3.5) / 2]} position={[-gw / 2, 0.65, -(gd / 2 + 3.5) / 2]} />
          <CuboidCollider args={[0.24, 0.65, (gd / 2 - 3.5) / 2]} position={[-gw / 2, 0.65, (gd / 2 + 3.5) / 2]} />
        </RigidBody>

        {/* Visual compound walls */}
        <mesh position={[0, 0.55, -gd / 2]} castShadow>
          <boxGeometry args={[gw, 1.1, 0.36]} />
          <meshStandardMaterial color="#f0e5cf" roughness={0.88} />
        </mesh>
        <mesh position={[gw / 2, 0.55, 0]} castShadow>
          <boxGeometry args={[0.36, 1.1, gd]} />
          <meshStandardMaterial color="#f0e5cf" roughness={0.88} />
        </mesh>
        <mesh position={[-(gw / 2 + 3.5) / 2, 0.55, gd / 2]} castShadow>
          <boxGeometry args={[gw / 2 - 3.5, 1.1, 0.36]} />
          <meshStandardMaterial color="#f0e5cf" roughness={0.88} />
        </mesh>
        <mesh position={[(gw / 2 + 3.5) / 2, 0.55, gd / 2]} castShadow>
          <boxGeometry args={[gw / 2 - 3.5, 1.1, 0.36]} />
          <meshStandardMaterial color="#f0e5cf" roughness={0.88} />
        </mesh>
        <mesh position={[-gw / 2, 0.55, -(gd / 2 + 3.5) / 2]} castShadow>
          <boxGeometry args={[0.36, 1.1, gd / 2 - 3.5]} />
          <meshStandardMaterial color="#f0e5cf" roughness={0.88} />
        </mesh>
        <mesh position={[-gw / 2, 0.55, (gd / 2 + 3.5) / 2]} castShadow>
          <boxGeometry args={[0.36, 1.1, gd / 2 - 3.5]} />
          <meshStandardMaterial color="#f0e5cf" roughness={0.88} />
        </mesh>

        {/* Iconic South Entrance Arch Signboard: TAGORE GARDEN */}
        <group position={[0, 0, gd / 2]}>
          {[-3.6, 3.6].map((px, i) => (
            <mesh key={i} position={[px, 2.35, 0]} castShadow>
              <boxGeometry args={[0.85, 4.7, 0.85]} />
              <meshStandardMaterial color="#efe1c7" roughness={0.86} />
            </mesh>
          ))}
          <mesh position={[0, 4.4, 0]} castShadow>
            <boxGeometry args={[8.4, 1.45, 0.55]} />
            <meshStandardMaterial color="#144429" roughness={0.62} />
          </mesh>
          <mesh position={[0, 4.4, 0.29]}>
            <planeGeometry args={[7.8, 1.25]} />
            <meshStandardMaterial map={signTex} roughness={0.48} />
          </mesh>
        </group>
      </group>

      {/* === COLONIAL CANTONMENT HERITAGE BUNGALOW (NW QUADRANT) === */}
      <group position={[bx, 0, bz]}>
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[12.0, 4.6, 8.0]} position={[0, 4.6, 0]} />
        </RigidBody>

        {/* Raised stone plinth */}
        <mesh position={[0, 0.35, 0]} receiveShadow castShadow>
          <boxGeometry args={[24.4, 0.7, 16.4]} />
          <meshStandardMaterial color="#9c8a72" roughness={0.92} />
        </mesh>

        {/* Main cream colonial house block */}
        <mesh position={[0, 3.4, -1.0]} castShadow receiveShadow>
          <boxGeometry args={[22.0, 5.4, 12.2]} />
          <meshStandardMaterial color="#f2e6cf" roughness={0.88} />
        </mesh>

        {/* Wide pillared South verandah overlooking Sadar Cross Road */}
        {[-9.6, -5.8, -2.0, 2.0, 5.8, 9.6].map((px, i) => (
          <mesh key={`vp-${i}`} position={[px, 2.75, 6.8]} castShadow>
            <cylinderGeometry args={[0.24, 0.28, 4.1, 8]} />
            <meshStandardMaterial color="#faf6ee" roughness={0.8} />
          </mesh>
        ))}

        {/* Louvered dark teak colonial doors & tall shuttered windows */}
        {[-6.5, 0, 6.5].map((dx, i) => (
          <mesh key={`wd-${i}`} position={[dx, 2.6, 5.15]}>
            <boxGeometry args={[2.0, 3.3, 0.16]} />
            <meshStandardMaterial color="#422c1e" roughness={0.82} />
          </mesh>
        ))}

        {/* Steep Mangalore terracotta-tile hipped bungalow roof */}
        <mesh position={[0, 7.6, 0.1]} rotation={[0, Math.PI / 4, 0]} scale={[1.42, 0.65, 1.0]} castShadow>
          <coneGeometry args={[14.2, 6.8, 4]} />
          <meshStandardMaterial map={roofTex} roughness={0.84} flatShading />
        </mesh>

        {/* Classic white timber fascia trim beneath eaves */}
        <mesh position={[0, 5.5, 0.1]} castShadow>
          <boxGeometry args={[25.2, 0.34, 16.8]} />
          <meshStandardMaterial color="#7d3b27" roughness={0.84} />
        </mesh>
      </group>
    </group>
  );
}
