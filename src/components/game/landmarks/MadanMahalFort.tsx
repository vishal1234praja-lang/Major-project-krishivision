import { useEffect, useMemo } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import {
  MADAN_CENTER,
  MADAN_FORT_LOCAL,
} from '../../../game/zones/madanMahalData';
import {
  createFortStoneTexture,
  createGraniteBoulderTexture,
  createHeritagePlaqueTexture,
} from '../../../game/zones/madanMahalTextures';

/**
 * Recognizable architectural recreation of Madan Mahal Fort (est. 1116 AD, Gond Raja Madan Singh).
 *
 * Authentic historical character — NOT a generic European castle:
 * - Compact, vertical, austere Gond military watch-fort fused straight out of giant granite boulders
 * - Weathered local sandstone/granite block masonry matching the hillside tones
 * - Simple sturdy arched openings, narrow defensive watch windows, flat crenellated parapets
 * - Upper open-arched command pavilion (Rani Durgavati lookout) + rock-cut rain reservoir
 */
export function MadanMahalFort() {
  const { x: lx, z: lz, summitY } = MADAN_FORT_LOCAL;
  const worldX = MADAN_CENTER.x + lx;
  const worldZ = MADAN_CENTER.z + lz;

  const stoneTex = useMemo(() => createFortStoneTexture(8), []);
  const graniteTex = useMemo(() => createGraniteBoulderTexture(8), []);
  const plaqueTex = useMemo(
    () =>
      createHeritagePlaqueTexture(
        'MADAN MAHAL FORT',
        'BUILT 1116 AD · RAJA MADAN SINGH · RANI DURGAVATI',
        'Gond Dynasty Hill Fortress · Archaeological Heritage Site',
      ),
    [],
  );

  useEffect(() => {
    return () => {
      stoneTex.dispose();
      graniteTex.dispose();
      plaqueTex.dispose();
    };
  }, [stoneTex, graniteTex, plaqueTex]);

  return (
    <group name="madan-mahal-fort-landmark" position={[worldX, summitY, worldZ]}>
      {/* Physics: Solid core keep + West/East bastions + rock-cut reservoir + heritage plaque */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[7.2, 4.8, 5.2]} position={[0, 4.8, -1.5]} />
        <CuboidCollider args={[3.2, 3.2, 3.0]} position={[-9.5, 3.2, -0.5]} />
        <CuboidCollider args={[2.4, 3.2, 3.2]} position={[8.6, 3.2, -1.2]} />
        <CuboidCollider args={[3.1, 0.28, 2.6]} position={[11.2, 0.28, 6.2]} />
        <CuboidCollider args={[1.1, 0.9, 0.35]} position={[-4.5, 0.9, 8.6]} rotation={[0, 0.28, 0]} />
      </RigidBody>

      {/* MASSIVE NATURAL GRANITE BOULDERS FUSED DIRECTLY INTO THE FORT BASE (solid trimesh!) */}
      <RigidBody type="fixed" colliders="trimesh" friction={0.85} name="fort-foundation-boulders">
        {[
          { x: -10.5, y: -0.2, z: 1.4, rx: 1.45, ry: 0.9, rz: 1.25, r: 4.2, c: '#867a6c' },
          { x: 9.8, y: -0.4, z: 0.8, rx: 1.5, ry: 0.85, rz: 1.35, r: 4.0, c: '#7d7265' },
          { x: -3.2, y: -0.5, z: -6.8, rx: 1.8, ry: 1.0, rz: 1.3, r: 4.4, c: '#8b7f70' },
          { x: 5.5, y: -0.6, z: -6.5, rx: 1.6, ry: 0.92, rz: 1.3, r: 4.1, c: '#786e60' },
          { x: 0.5, y: -1.1, z: 2.2, rx: 1.5, ry: 0.6, rz: 1.1, r: 3.0, c: '#8f8373' },
        ].map((b, i) => (
          <mesh
            key={`fb-${i}`}
            position={[b.x, b.y, b.z]}
            rotation={[0.12 * i, 0.5 * i, 0.08]}
            scale={[b.rx, b.ry, b.rz]}
            castShadow
            receiveShadow
          >
            <dodecahedronGeometry args={[b.r, 1]} />
            <meshStandardMaterial map={graniteTex} color={b.c} roughness={0.95} flatShading />
          </mesh>
        ))}
      </RigidBody>

      {/* Main Compact Gond Stone Fort Keep (irregular stepped massing) */}
      <mesh position={[0, 4.2, -1.5]} castShadow receiveShadow>
        <boxGeometry args={[14.4, 8.4, 10.2]} />
        <meshStandardMaterial map={stoneTex} roughness={0.92} />
      </mesh>

      {/* Secondary lower West flanking bastion/stable block built into the rock */}
      <mesh position={[-9.5, 2.8, -0.5]} castShadow receiveShadow>
        <boxGeometry args={[6.2, 5.6, 6.2]} />
        <meshStandardMaterial map={stoneTex} color="#e8decb" roughness={0.94} />
      </mesh>

      {/* Lower East guard watch-projection overlooking Civic Centre & Jabalpur valley */}
      <mesh position={[8.6, 3.2, -1.2]} castShadow receiveShadow>
        <boxGeometry args={[4.8, 6.4, 6.4]} />
        <meshStandardMaterial map={stoneTex} color="#dfd2ba" roughness={0.94} />
      </mesh>

      {/* Sturdy Horizontal Gond Cornice & String Courses */}
      <mesh position={[0, 5.2, -1.5]} castShadow>
        <boxGeometry args={[14.9, 0.34, 10.7]} />
        <meshStandardMaterial color="#7a6852" roughness={0.9} />
      </mesh>
      <mesh position={[0, 8.45, -1.5]} castShadow>
        <boxGeometry args={[15.0, 0.42, 10.8]} />
        <meshStandardMaterial color="#73624d" roughness={0.9} />
      </mesh>

      {/* Weathered Battlement Crenelations (merlons) along flat roof edges */}
      {[-6.2, -3.8, -1.4, 1.0, 3.4, 5.8].map((mx, i) => (
        <group key={`merl-${i}`}>
          <mesh position={[mx, 9.2, 3.35]} castShadow>
            <boxGeometry args={[1.45, 1.15, 0.56]} />
            <meshStandardMaterial map={stoneTex} roughness={0.92} />
          </mesh>
          <mesh position={[mx, 9.2, -6.35]} castShadow>
            <boxGeometry args={[1.45, 1.15, 0.56]} />
            <meshStandardMaterial map={stoneTex} roughness={0.92} />
          </mesh>
        </group>
      ))}

      {/* Main Simple Arched Gond Entrance Portal (South face, facing approach path) */}
      <group position={[0, 0, 3.66]}>
        {/* Dark stone entry recess */}
        <mesh position={[0, 1.7, 0.04]}>
          <boxGeometry args={[2.8, 3.4, 0.24]} />
          <meshStandardMaterial color="#271e17" roughness={0.92} />
        </mesh>
        {/* Heavy arched frame surround */}
        <mesh position={[-1.55, 1.9, 0.14]} castShadow>
          <boxGeometry args={[0.62, 3.8, 0.42]} />
          <meshStandardMaterial color="#a69175" roughness={0.88} />
        </mesh>
        <mesh position={[1.55, 1.9, 0.14]} castShadow>
          <boxGeometry args={[0.62, 3.8, 0.42]} />
          <meshStandardMaterial color="#a69175" roughness={0.88} />
        </mesh>
        <mesh position={[0, 3.85, 0.14]} castShadow>
          <boxGeometry args={[3.9, 0.68, 0.48]} />
          <meshStandardMaterial color="#8f7c62" roughness={0.88} />
        </mesh>
        {/* Simple pointed-feel Gond stone arch header */}
        <mesh position={[0, 3.2, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.42, 1.42, 0.34, 12, 1, false, 0, Math.PI]} />
          <meshStandardMaterial color="#968167" roughness={0.88} />
        </mesh>
      </group>

      {/* Defensive Arched Lookout Openings & Arrow Slit Windows across Keep Facade */}
      {[-4.6, 0, 4.6].map((wx, i) => (
        <group key={`win-${i}`} position={[wx, 6.75, 3.68]}>
          <mesh>
            <boxGeometry args={[1.55, 1.85, 0.18]} />
            <meshStandardMaterial color="#292019" roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.0, 0.1]} castShadow>
            <boxGeometry args={[1.95, 0.24, 0.42]} />
            <meshStandardMaterial color="#7d6b56" roughness={0.9} />
          </mesh>
        </group>
      ))}
      {[-4.6, 4.6].map((wx, i) => (
        <mesh key={`slit-${i}`} position={[wx, 2.8, 3.68]}>
          <boxGeometry args={[0.45, 1.35, 0.18]} />
          <meshStandardMaterial color="#241b15" roughness={0.92} />
        </mesh>
      ))}

      {/* Upper Command / Rani Durgavati Open-Arched Watch Pavilion (compact roof turret) */}
      <group position={[-1.4, 8.65, -2.2]}>
        {/* Corner sandstone piers */}
        {[-2.4, 2.4].map((px) =>
          [-1.8, 1.8].map((pz) => (
            <mesh key={`pp-${px}-${pz}`} position={[px, 1.5, pz]} castShadow>
              <boxGeometry args={[0.58, 3.0, 0.58]} />
              <meshStandardMaterial map={stoneTex} roughness={0.9} />
            </mesh>
          )),
        )}
        {/* Flat overhanging stone roof slab & traditional chhajja */}
        <mesh position={[0, 3.18, 0]} castShadow>
          <boxGeometry args={[6.1, 0.42, 4.9]} />
          <meshStandardMaterial color="#7e6c56" roughness={0.9} />
        </mesh>
        {/* Subtle low domed stone cap (traditional Gond-Bundela profile, NOT European spire!) */}
        <mesh position={[0, 3.4, 0]} scale={[1.05, 0.52, 0.9]} castShadow>
          <sphereGeometry args={[2.1, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#9c896d" roughness={0.88} flatShading />
        </mesh>
      </group>

      {/* Small Rock-Cut Rainwater Reservoir (Baoli) tucked beside the East Courtyard */}
      <group position={[11.2, 0.08, 6.2]}>
        <mesh position={[0, 0.22, 0]} receiveShadow>
          <boxGeometry args={[6.2, 0.44, 5.2]} />
          <meshStandardMaterial color="#8f7e66" roughness={0.92} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.46, 0]}>
          <planeGeometry args={[4.8, 3.8]} />
          <meshStandardMaterial color="#2f665f" roughness={0.22} metalness={0.45} />
        </mesh>
      </group>

      {/* ASI / MP Tourism Monument Plaque on the Fort Forecourt */}
      <group position={[-4.5, 0, 8.6]} rotation={[0, 0.28, 0]}>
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
