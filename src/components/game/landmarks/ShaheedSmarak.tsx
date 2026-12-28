import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { GOL_BAZAR_CONFIG } from '../../../game/zones/golBazarData';
import {
  createMemorialStoneTexture,
  createShaheedMuralTexture,
  createSmarakSignTexture,
} from '../../../game/zones/golBazarTextures';
import type { TimeOfDay } from '../../../game/types';

interface ShaheedSmarakProps {
  timeOfDay: TimeOfDay;
}

const PILLAR_COUNT = 28;
const PORTAL_ANGLES = [0, Math.PI / 2, Math.PI, -Math.PI / 2]; // S, E, N, W
const DOME_RIB_COUNT = 16;

function isNearPortalAngle(angle: number, thresholdRad = 0.19): boolean {
  for (const p of PORTAL_ANGLES) {
    let diff = Math.abs(((angle - p + Math.PI) % (Math.PI * 2)) - Math.PI);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff < thresholdRad) return true;
  }
  return false;
}

/**
 * Recognizable architectural recreation of Shaheed Smarak, Gol Bazar, Jabalpur (est. 1954).
 *
 * Key real-world features:
 * - Circular Sansad-Bhavan-inspired civic pavilion centered inside Gol Bazar
 * - Stepped cream sandstone circular podium with 4 cardinal entrance portals
 * - Walkable colonnaded verandah corridor encircling the inner auditorium drum
 * - Fresco-inspired interior mural gallery paying tribute to Beohar Rammanohar Sinha
 * - Iconic sweeping hemispherical central dome with arched clerestory drum & finial spire
 * - South memorial forecourt flagpole with gently fluttering Indian tricolor
 */
export function ShaheedSmarak({ timeOfDay }: ShaheedSmarakProps) {
  const isSunset = timeOfDay === 'sunset';
  const flagRef = useRef<THREE.Mesh>(null);

  const podiumR = GOL_BAZAR_CONFIG.smarakPodiumRadius; // 17.6
  const colonnadeR = GOL_BAZAR_CONFIG.smarakColonnadeRadius; // 16.2
  const innerR = GOL_BAZAR_CONFIG.smarakInnerWallRadius; // 12.4
  const podiumTopY = 0.14;
  const columnH = 5.4;
  const verandahCeilY = podiumTopY + columnH; // 5.54

  const muralTex = useMemo(() => createShaheedMuralTexture(8), []);
  const signTex = useMemo(() => createSmarakSignTexture(8), []);
  const stoneTex = useMemo(() => createMemorialStoneTexture(8), []);

  useEffect(() => {
    return () => {
      muralTex.dispose();
      signTex.dispose();
      stoneTex.dispose();
    };
  }, [muralTex, signTex, stoneTex]);

  // Subtle flag breeze animation on the South Memorial Forecourt flagpole
  useFrame(({ clock }) => {
    if (!flagRef.current) return;
    const t = clock.getElapsedTime();
    flagRef.current.rotation.y = Math.sin(t * 2.1) * 0.08;
    flagRef.current.rotation.z = Math.sin(t * 3.4) * 0.025;
  });

  // 28 classical verandah pillars arranged around R = 16.2m (open gaps at all 4 cardinal portals)
  const pillars = useMemo(() => {
    const out: { x: number; z: number; angle: number }[] = [];
    for (let i = 0; i < PILLAR_COUNT; i++) {
      const angle = (i / PILLAR_COUNT) * Math.PI * 2;
      if (isNearPortalAngle(angle, 0.145)) continue;
      out.push({
        x: Math.sin(angle) * colonnadeR,
        z: Math.cos(angle) * colonnadeR,
        angle,
      });
    }
    return out;
  }, [colonnadeR]);

  // Subtle vertical ribs curving over the central sweeping dome
  const domeRibs = useMemo(() => {
    return Array.from({ length: DOME_RIB_COUNT }).map((_, i) => (i / DOME_RIB_COUNT) * Math.PI * 2);
  }, []);

  // Clerestory arched dark window panels around the upper dome drum
  const clerestoryAngles = useMemo(() => {
    return Array.from({ length: 16 }).map((_, i) => (i / 16) * Math.PI * 2 + Math.PI / 16);
  }, []);

  // Subtle warm verandah lantern globes tucked along the circular corridor ceiling
  const lanternPositions = useMemo(() => {
    return Array.from({ length: 12 }).map((_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return { x: Math.sin(a) * 14.3, z: Math.cos(a) * 14.3 };
    });
  }, []);

  const creamWall = '#f1e7d3';
  const warmStucco = '#e8dac0';
  const sandstone = '#c79f78';
  const terracotta = '#9f4a32';
  const domeCream = '#f4ebd9';

  return (
    <group name="shaheed-smarak-landmark" position={[0, 0, 0]}>
      {/* Physics: Inner auditorium core solid collider + slender pillar colliders + walkable verandah */}
      <RigidBody type="fixed" colliders={false} name="shaheed-smarak-physics">
        {/* Solid central auditorium drum so players walk INSIDE the colonnaded verandah (12.4..16.2m) */}
        <CylinderCollider args={[6.0, innerR]} position={[0, 6.0, 0]} />

        {/* Individual column colliders leaving spacious gaps to enter the verandah */}
        {pillars.map((p, idx) => (
          <CylinderCollider
            key={`pc-${idx}`}
            args={[columnH / 2, 0.28]}
            position={[p.x, podiumTopY + columnH / 2, p.z]}
          />
        ))}

        {/* South forecourt flagpole plinth */}
        <CylinderCollider args={[0.9, 0.65]} position={[0, 0.9, 22.8]} />
        {/* Memorial tribute plaque plinth */}
        <CuboidCollider args={[0.95, 0.7, 0.45]} position={[-4.2, 0.7, 20.6]} />
      </RigidBody>

      {/* Low stepped sandstone plinth so player/motorcycle glides smoothly onto the verandah floor */}
      <mesh position={[0, 0.035, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[podiumR + 0.75, podiumR + 0.9, 0.07, 48]} />
        <meshStandardMaterial color={sandstone} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.1, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[podiumR, podiumR + 0.18, 0.08, 48]} />
        <meshStandardMaterial map={stoneTex} roughness={0.88} />
      </mesh>

      {/* Polished sandstone verandah floor ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, podiumTopY + 0.01, 0]} receiveShadow>
        <ringGeometry args={[innerR - 0.1, podiumR - 0.12, 48]} />
        <meshStandardMaterial color="#e0cfaf" roughness={0.78} />
      </mesh>

      {/* Subtle terracotta decorative walkway ring border */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, podiumTopY + 0.016, 0]} receiveShadow>
        <ringGeometry args={[14.0, 14.5, 48]} />
        <meshStandardMaterial color={terracotta} roughness={0.82} />
      </mesh>

      {/* Inner circular auditorium drum wall */}
      <mesh position={[0, podiumTopY + 3.4, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[innerR, innerR + 0.08, 6.8, 40]} />
        <meshStandardMaterial color={creamWall} roughness={0.88} />
      </mesh>

      {/* Base dado band around inner auditorium wall */}
      <mesh position={[0, podiumTopY + 0.55, 0]} receiveShadow>
        <cylinderGeometry args={[innerR + 0.12, innerR + 0.16, 1.1, 40]} />
        <meshStandardMaterial color={terracotta} roughness={0.86} />
      </mesh>

      {/* INTERIOR MURAL GALLERY: Fresco band inspired by Beohar Rammanohar Sinha */}
      <mesh position={[0, podiumTopY + 2.75, 0]}>
        <cylinderGeometry args={[innerR + 0.1, innerR + 0.1, 3.15, 48, 1, true]} />
        <meshStandardMaterial
          map={muralTex}
          roughness={0.78}
          emissive={isSunset ? '#c89552' : '#4a3620'}
          emissiveIntensity={isSunset ? 0.36 : 0.08}
        />
      </mesh>

      {/* Decorative arched wooden auditorium doorways at the 4 cardinal points */}
      {PORTAL_ANGLES.map((angle, i) => (
        <group
          key={`door-${i}`}
          position={[Math.sin(angle) * (innerR + 0.06), podiumTopY, Math.cos(angle) * (innerR + 0.06)]}
          rotation={[0, angle, 0]}
        >
          {/* Sandstone doorway surround */}
          <mesh position={[0, 1.85, 0.08]} castShadow>
            <boxGeometry args={[3.4, 3.7, 0.24]} />
            <meshStandardMaterial color={sandstone} roughness={0.84} />
          </mesh>
          {/* Double teakwood doors */}
          <mesh position={[0, 1.55, 0.16]}>
            <boxGeometry args={[2.5, 3.1, 0.16]} />
            <meshStandardMaterial color="#5c3620" roughness={0.72} />
          </mesh>
          {/* Subtle brass center trim */}
          <mesh position={[0, 1.55, 0.25]}>
            <boxGeometry args={[0.08, 2.9, 0.04]} />
            <meshStandardMaterial color="#d4af37" roughness={0.35} metalness={0.75} />
          </mesh>
          {/* Arched lintel */}
          <mesh position={[0, 3.1, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[1.25, 1.25, 0.18, 14, 1, false, 0, Math.PI]} />
            <meshStandardMaterial color={terracotta} roughness={0.82} />
          </mesh>
        </group>
      ))}

      {/* 28 Classical Verandah Colonnade Pillars */}
      {pillars.map((p, idx) => (
        <group key={`col-${idx}`} position={[p.x, podiumTopY, p.z]}>
          {/* Square base plinth */}
          <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.74, 0.44, 0.74]} />
            <meshStandardMaterial color={sandstone} roughness={0.88} />
          </mesh>
          {/* Tapered octagonal classical shaft */}
          <mesh position={[0, 0.44 + (columnH - 0.88) / 2, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.26, 0.31, columnH - 0.88, 8]} />
            <meshStandardMaterial color={creamWall} roughness={0.84} />
          </mesh>
          {/* Capital necking */}
          <mesh position={[0, columnH - 0.32, 0]} castShadow>
            <cylinderGeometry args={[0.38, 0.27, 0.24, 8]} />
            <meshStandardMaterial color={sandstone} roughness={0.82} />
          </mesh>
          {/* Square abacus */}
          <mesh position={[0, columnH - 0.1, 0]} castShadow>
            <boxGeometry args={[0.76, 0.2, 0.76]} />
            <meshStandardMaterial color={warmStucco} roughness={0.84} />
          </mesh>
        </group>
      ))}

      {/* Continuous Verandah Roof Slab & Soffit Ring */}
      <mesh position={[0, verandahCeilY + 0.36, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[colonnadeR + 0.55, colonnadeR + 0.55, 0.72, 48]} />
        <meshStandardMaterial color={warmStucco} roughness={0.86} />
      </mesh>

      {/* Iconic projecting Indian chhajja eave sloping over the colonnade */}
      <mesh position={[0, verandahCeilY + 0.12, 0]} castShadow>
        <cylinderGeometry args={[colonnadeR + 0.4, colonnadeR + 1.45, 0.34, 48, 1, true]} />
        <meshStandardMaterial color={sandstone} roughness={0.86} side={THREE.DoubleSide} />
      </mesh>

      {/* Warm terracotta decorative cornice frieze band */}
      <mesh position={[0, verandahCeilY + 0.78, 0]} castShadow>
        <cylinderGeometry args={[colonnadeR + 0.62, colonnadeR + 0.62, 0.28, 48]} />
        <meshStandardMaterial color={terracotta} roughness={0.82} />
      </mesh>

      {/* Upper roof parapet wall */}
      <mesh position={[0, verandahCeilY + 1.38, 0]} castShadow>
        <cylinderGeometry args={[colonnadeR + 0.42, colonnadeR + 0.42, 0.94, 48, 1, true]} />
        <meshStandardMaterial color={creamWall} roughness={0.88} side={THREE.DoubleSide} />
      </mesh>

      {/* Parapet coping cap ring */}
      <mesh position={[0, verandahCeilY + 1.88, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[colonnadeR + 0.42, 0.14, 6, 48]} />
        <meshStandardMaterial color={sandstone} roughness={0.85} />
      </mesh>

      {/* Subtle warm ceiling verandah lanterns (soft glow at sunset) */}
      {lanternPositions.map((l, i) => (
        <mesh key={`lan-${i}`} position={[l.x, verandahCeilY - 0.14, l.z]}>
          <sphereGeometry args={[0.16, 8, 6]} />
          <meshStandardMaterial
            color={isSunset ? '#ffe5a3' : '#f8f5eb'}
            emissive={isSunset ? '#ffb13b' : '#ffe8b5'}
            emissiveIntensity={isSunset ? 2.2 : 0.25}
            roughness={0.2}
          />
        </mesh>
      ))}

      {/* 4 Structured Cardinal Entrance Portico Frames with Pediment Signboards */}
      {PORTAL_ANGLES.map((angle, i) => {
        const isMain = i === 0; // South entrance facing player spawn!
        return (
          <group
            key={`portal-${i}`}
            position={[Math.sin(angle) * (colonnadeR + 0.95), 0, Math.cos(angle) * (colonnadeR + 0.95)]}
            rotation={[0, angle, 0]}
          >
            {/* Broad low entrance steps reaching the podium */}
            <mesh position={[0, 0.06, 0.85]} receiveShadow>
              <boxGeometry args={[6.4, 0.12, 1.8]} />
              <meshStandardMaterial color={sandstone} roughness={0.9} />
            </mesh>
            {/* Twin portico flank piers */}
            {[-2.8, 2.8].map((px, pi) => (
              <mesh key={pi} position={[px, podiumTopY + columnH / 2, 0.4]} castShadow>
                <boxGeometry args={[0.92, columnH + 0.4, 1.15]} />
                <meshStandardMaterial color={warmStucco} roughness={0.85} />
              </mesh>
            ))}
            {/* Elevated entrance architrave/canopy */}
            <mesh position={[0, verandahCeilY + 0.65, 0.42]} castShadow>
              <boxGeometry args={[7.1, 1.45, 1.65]} />
              <meshStandardMaterial color={creamWall} roughness={0.85} />
            </mesh>
            {/* Terracotta pediment cap */}
            <mesh position={[0, verandahCeilY + 1.55, 0.42]} castShadow>
              <boxGeometry args={[7.5, 0.42, 1.9]} />
              <meshStandardMaterial color={terracotta} roughness={0.82} />
            </mesh>
            {/* Triangular classical crown accent */}
            <mesh position={[0, verandahCeilY + 2.25, 0.42]} rotation={[0, 0, 0]} castShadow>
              <cylinderGeometry args={[0, 3.3, 1.1, 4]} />
              <meshStandardMaterial color={sandstone} roughness={0.85} flatShading />
            </mesh>

            {/* Pediment signboard nameplate ("SHAHEED SMARAK · GOL BAZAR · JABALPUR · EST. 1954") */}
            <mesh position={[0, verandahCeilY + 0.65, 1.28]}>
              <planeGeometry args={[isMain ? 5.6 : 4.8, isMain ? 1.18 : 1.0]} />
              <meshStandardMaterial
                map={signTex}
                roughness={0.5}
                emissive={isSunset ? '#6b4420' : '#000000'}
                emissiveIntensity={isSunset ? 0.25 : 0}
              />
            </mesh>
          </group>
        );
      })}

      {/* UPPER DRUM & ICONIC SWEEPING CENTRAL DOME */}
      <group position={[0, verandahCeilY + 0.6, 0]}>
        {/* Lower stepped drum collar */}
        <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[10.5, 10.9, 2.2, 32]} />
          <meshStandardMaterial color={warmStucco} roughness={0.86} />
        </mesh>

        {/* Terracotta cornice band below clerestory */}
        <mesh position={[0, 2.3, 0]}>
          <cylinderGeometry args={[10.72, 10.72, 0.28, 32]} />
          <meshStandardMaterial color={terracotta} roughness={0.82} />
        </mesh>

        {/* Upper clerestory drum */}
        <mesh position={[0, 3.6, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[10.1, 10.2, 2.5, 32]} />
          <meshStandardMaterial color={creamWall} roughness={0.86} />
        </mesh>

        {/* 16 Arched clerestory windows wrapping the dome drum */}
        {clerestoryAngles.map((a, i) => (
          <mesh
            key={`cl-${i}`}
            position={[Math.sin(a) * 10.16, 3.6, Math.cos(a) * 10.16]}
            rotation={[0, a, 0]}
          >
            <boxGeometry args={[1.3, 1.45, 0.14]} />
            <meshStandardMaterial
              color={isSunset ? '#e59d54' : '#2c3d4b'}
              emissive={isSunset ? '#c97228' : '#000000'}
              emissiveIntensity={isSunset ? 0.55 : 0}
              roughness={0.28}
              metalness={0.55}
            />
          </mesh>
        ))}

        {/* Dome base cornice ring */}
        <mesh position={[0, 4.95, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[10.22, 0.28, 8, 40]} />
          <meshStandardMaterial color={sandstone} roughness={0.82} />
        </mesh>

        {/* Sweeping hemispherical cream central dome (~9.8m radius, rising high above Gol Bazar) */}
        <mesh position={[0, 4.95, 0]} scale={[1, 0.86, 1]} castShadow receiveShadow>
          <sphereGeometry args={[9.8, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={domeCream} roughness={0.78} metalness={0.04} />
        </mesh>

        {/* Subtle vertical architectural ribs curving across the dome */}
        {domeRibs.map((a, i) => (
          <mesh
            key={`rib-${i}`}
            position={[0, 4.95, 0]}
            rotation={[0, a, 0]}
            scale={[1, 0.86, 1]}
          >
            <torusGeometry args={[9.82, 0.08, 5, 24, Math.PI]} />
            <meshStandardMaterial color={sandstone} roughness={0.84} />
          </mesh>
        ))}

        {/* Lotus necking collar & tiered dome crown */}
        <mesh position={[0, 13.35, 0]} castShadow>
          <cylinderGeometry args={[1.65, 2.25, 0.65, 16]} />
          <meshStandardMaterial color={terracotta} roughness={0.76} />
        </mesh>
        <mesh position={[0, 13.95, 0]} castShadow>
          <sphereGeometry args={[1.15, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={sandstone} roughness={0.65} />
        </mesh>

        {/* Bronze / Copper Kalasha finial spire (~21.4m total height above ground!) */}
        <mesh position={[0, 15.1, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.14, 1.8, 8]} />
          <meshStandardMaterial color="#b48136" roughness={0.32} metalness={0.82} />
        </mesh>
        <mesh position={[0, 15.55, 0]}>
          <sphereGeometry args={[0.28, 10, 8]} />
          <meshStandardMaterial color="#d4af37" roughness={0.28} metalness={0.85} />
        </mesh>
      </group>

      {/* SOUTH MEMORIAL FORECOURT FLAGPOLE (Indian Tricolor) */}
      <group name="forecourt-flagpole" position={[0, 0, 22.8]}>
        <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.92, 1.08, 0.5, 12]} />
          <meshStandardMaterial color={sandstone} roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.65, 0]} castShadow>
          <cylinderGeometry args={[0.52, 0.65, 0.35, 10]} />
          <meshStandardMaterial color={creamWall} roughness={0.84} />
        </mesh>
        {/* Tall tapered flagpole mast */}
        <mesh position={[0, 6.2, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.11, 11.2, 8]} />
          <meshStandardMaterial color="#e5e7eb" roughness={0.32} metalness={0.75} />
        </mesh>
        {/* Brass finial orb */}
        <mesh position={[0, 11.88, 0]}>
          <sphereGeometry args={[0.14, 8, 8]} />
          <meshStandardMaterial color="#eab308" roughness={0.28} metalness={0.85} />
        </mesh>
        {/* Tricolor flag group */}
        <group position={[0.05, 10.75, 0]}>
          <mesh ref={flagRef} position={[1.05, 0, 0]} castShadow>
            <boxGeometry args={[2.1, 1.32, 0.04]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.75} />
          </mesh>
          {/* Saffron top band */}
          <mesh position={[1.05, 0.44, 0]}>
            <boxGeometry args={[2.12, 0.44, 0.05]} />
            <meshStandardMaterial color="#ea580c" roughness={0.75} />
          </mesh>
          {/* Green bottom band */}
          <mesh position={[1.05, -0.44, 0]}>
            <boxGeometry args={[2.12, 0.44, 0.05]} />
            <meshStandardMaterial color="#15803d" roughness={0.75} />
          </mesh>
          {/* Ashoka Chakra blue center ring */}
          <mesh position={[1.05, 0, 0.032]}>
            <ringGeometry args={[0.12, 0.18, 16]} />
            <meshStandardMaterial color="#1d4ed8" roughness={0.6} side={THREE.DoubleSide} />
          </mesh>
        </group>
      </group>

      {/* Small Memorial Tribute Plaque Plinth beside South Entrance */}
      <group position={[-4.2, 0, 20.6]} rotation={[0, 0.18, 0]}>
        <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.8, 1.1, 0.72]} />
          <meshStandardMaterial color={sandstone} roughness={0.86} />
        </mesh>
        <mesh position={[0, 0.72, 0.37]}>
          <planeGeometry args={[1.5, 0.62]} />
          <meshStandardMaterial color="#3c2618" roughness={0.5} metalness={0.3} />
        </mesh>
        <mesh position={[0, 1.15, 0]}>
          <boxGeometry args={[1.95, 0.12, 0.85]} />
          <meshStandardMaterial color={terracotta} roughness={0.82} />
        </mesh>
      </group>
    </group>
  );
}
