import { useEffect, useMemo } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import {
  BALANCING_ROCK_LOCAL,
  MADAN_CENTER,
} from '../../../game/zones/madanMahalData';
import {
  createGraniteBoulderTexture,
  createHeritagePlaqueTexture,
} from '../../../game/zones/madanMahalTextures';

/**
 * Iconic Balancing Rock of Jabalpur (Deotal, near base of Madan Mahal Fort).
 * Massive rounded/oval upper volcanic granite boulder precariously poised
 * atop a rugged jagged lower base boulder on a razor-thin contact point.
 * Famous for withstanding the 1997 Jabalpur earthquake (6.5 Richter).
 */
export function BalancingRock() {
  const worldX = MADAN_CENTER.x + BALANCING_ROCK_LOCAL.x;
  const worldZ = MADAN_CENTER.z + BALANCING_ROCK_LOCAL.z;

  const graniteTex = useMemo(() => createGraniteBoulderTexture(8), []);
  const plaqueTex = useMemo(
    () =>
      createHeritagePlaqueTexture(
        'BALANCING ROCK',
        'DEOTAL · MADAN MAHAL HILLS · JABALPUR',
        'Natural Volcanic Granite Monolith · Survived 1997 Earthquake',
      ),
    [],
  );

  useEffect(() => {
    return () => {
      graniteTex.dispose();
      plaqueTex.dispose();
    };
  }, [graniteTex, plaqueTex]);

  return (
    <group name="balancing-rock-landmark" position={[worldX, 0, worldZ]}>
      {/* Plaque signboard collider */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[1.2, 0.9, 0.35]} position={[6.8, 0.9, 5.2]} rotation={[0, 0.45, 0]} />
      </RigidBody>

      {/* Exact trimesh physics colliders for ALL rocks, apron mound, outcrops, and stone posts */}
      <RigidBody type="fixed" colliders="trimesh" friction={0.85} name="balancing-rock-colliders">
        {/* Natural beveled rocky apron ground mound beneath the Balancing Rock (gentle walk-up edge) */}
        <mesh position={[0, 0.22, 0]} receiveShadow>
          <cylinderGeometry args={[8.4, 11.6, 0.44, 14]} />
          <meshStandardMaterial color="#8c7d68" roughness={0.96} flatShading />
        </mesh>

        {/* Lower jagged supporting granite boulder (anchored into terrain) */}
        <group position={[0, 2.15, 0]}>
          <mesh rotation={[0.18, 0.45, -0.08]} scale={[1.25, 0.85, 1.05]} castShadow receiveShadow>
            <dodecahedronGeometry args={[3.4, 1]} />
            <meshStandardMaterial
              map={graniteTex}
              color="#84796c"
              roughness={0.94}
              flatShading
            />
          </mesh>
          {/* Jagged upper peak tip forming the razor-thin contact pedestal */}
          <mesh position={[0.15, 2.25, 0.1]} rotation={[0.1, 0.8, 0.12]} scale={[0.9, 0.65, 0.8]} castShadow>
            <dodecahedronGeometry args={[1.55, 0]} />
            <meshStandardMaterial map={graniteTex} color="#766b5e" roughness={0.95} flatShading />
          </mesh>
        </group>

        {/* OVERSIZED UPPER PERCHED BOULDER — poised delicately on a tiny contact point! */}
        <group position={[0.45, 7.65, 0.2]} rotation={[0.14, 0.32, -0.22]}>
          <mesh scale={[1.42, 0.92, 1.15]} castShadow receiveShadow>
            <dodecahedronGeometry args={[2.95, 1]} />
            <meshStandardMaterial
              map={graniteTex}
              color="#9e9180"
              roughness={0.9}
              flatShading
            />
          </mesh>
          {/* Subtle weathered ridge lobe accentuating the dramatic asymmetric overhang */}
          <mesh position={[1.45, 0.25, -0.2]} scale={[1.0, 0.72, 0.88]} castShadow>
            <dodecahedronGeometry args={[1.85, 1]} />
            <meshStandardMaterial
              map={graniteTex}
              color="#948675"
              roughness={0.92}
              flatShading
            />
          </mesh>
        </group>

        {/* Surrounding smaller weathered granite outcrops */}
        {[
          { x: -5.2, y: 1.0, z: 2.2, s: 1.6, ry: 0.4 },
          { x: 4.8, y: 0.85, z: -3.2, s: 1.4, ry: 1.2 },
          { x: -3.8, y: 0.7, z: -4.8, s: 1.25, ry: 2.1 },
          { x: 5.4, y: 0.6, z: 1.8, s: 1.0, ry: 0.8 },
        ].map((r, i) => (
          <mesh
            key={`br-rock-${i}`}
            position={[r.x, r.y, r.z]}
            rotation={[0.2 * i, r.ry, 0.1]}
            scale={[1.25, 0.78, 1.0]}
            castShadow
            receiveShadow
          >
            <dodecahedronGeometry args={[r.s, 0]} />
            <meshStandardMaterial map={graniteTex} color="#827769" roughness={0.95} flatShading />
          </mesh>
        ))}

        {/* Low stone visitor safety railing ring around the viewpoint edge */}
        {Array.from({ length: 10 }).map((_, i) => {
          const a = (i / 10) * Math.PI * 2;
          const r = 8.4;
          return (
            <mesh
              key={`br-post-${i}`}
              position={[Math.sin(a) * r, 0.7, Math.cos(a) * r]}
              castShadow
            >
              <boxGeometry args={[0.38, 1.1, 0.38]} />
              <meshStandardMaterial color="#a89476" roughness={0.9} />
            </mesh>
          );
        })}
      </RigidBody>

      {/* MP Tourism / Heritage Plaque Signboard facing approach road */}
      <group position={[6.8, 0, 5.2]} rotation={[0, 0.45, 0]}>
        <mesh position={[-0.75, 0.9, 0]} castShadow>
          <boxGeometry args={[0.16, 1.8, 0.16]} />
          <meshStandardMaterial color="#4a3728" roughness={0.8} />
        </mesh>
        <mesh position={[0.75, 0.9, 0]} castShadow>
          <boxGeometry args={[0.16, 1.8, 0.16]} />
          <meshStandardMaterial color="#4a3728" roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.5, 0]} castShadow>
          <boxGeometry args={[2.3, 0.9, 0.12]} />
          <meshStandardMaterial color="#3b2416" roughness={0.7} />
        </mesh>
        <mesh position={[0, 1.5, 0.07]}>
          <planeGeometry args={[2.16, 0.78]} />
          <meshStandardMaterial map={plaqueTex} roughness={0.55} />
        </mesh>
      </group>
    </group>
  );
}
