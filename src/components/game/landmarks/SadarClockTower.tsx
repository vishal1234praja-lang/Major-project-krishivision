import { useEffect, useMemo } from 'react';
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import type { TimeOfDay } from '../../../game/types';
import {
  SADAR_CENTER,
  SADAR_CLOCK_TOWER_LOCAL,
} from '../../../game/zones/sadarData';
import { createClockDialTexture } from '../../../game/zones/sadarTextures';

/**
 * Recognizable Sadar Bazar Heritage Clock Tower Chowk.
 * Red-sandstone & cream colonial cantonment tower with 4 illuminated clock dials,
 * arched base colonnade, stepped cornices, octagonal dome cap, and roundabout planter.
 */
export function SadarClockTower({ timeOfDay }: { timeOfDay: TimeOfDay }) {
  const isSunset = timeOfDay === 'sunset';
  const wx = SADAR_CENTER.x + SADAR_CLOCK_TOWER_LOCAL.x;
  const wz = SADAR_CENTER.z + SADAR_CLOCK_TOWER_LOCAL.z;
  const clockTex = useMemo(() => createClockDialTexture(), []);

  useEffect(() => () => clockTex.dispose(), [clockTex]);

  return (
    <group name="sadar-clock-tower" position={[wx, 0, wz]}>
      {/* Physics colliders for roundabout planter kerb & central clock tower shaft */}
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider args={[0.35, SADAR_CLOCK_TOWER_LOCAL.plinthRadius]} position={[0, 0.35, 0]} />
        <CuboidCollider args={[2.5, 9.0, 2.5]} position={[0, 9.0, 0]} />
      </RigidBody>

      {/* Circular yellow-and-black painted cantonment roundabout kerb + lush planter */}
      <mesh position={[0, 0.24, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[SADAR_CLOCK_TOWER_LOCAL.plinthRadius, SADAR_CLOCK_TOWER_LOCAL.plinthRadius + 0.28, 0.48, 24]} />
        <meshStandardMaterial color="#d4a017" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.5, 0]} receiveShadow>
        <cylinderGeometry args={[SADAR_CLOCK_TOWER_LOCAL.plinthRadius - 0.5, SADAR_CLOCK_TOWER_LOCAL.plinthRadius - 0.4, 0.14, 24]} />
        <meshStandardMaterial color="#467a3b" roughness={0.94} />
      </mesh>
      {/* Ring of trimmed shrubs & marigold patches */}
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        return (
          <mesh
            key={`ct-sh-${i}`}
            position={[Math.sin(a) * 4.1, 0.85, Math.cos(a) * 4.1]}
            castShadow
          >
            <dodecahedronGeometry args={[0.58, 0]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#3f7634' : '#d97706'} roughness={0.9} flatShading />
          </mesh>
        );
      })}

      {/* Stepped red-sandstone octagonal pedestal */}
      <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[3.1, 3.45, 1.4, 8]} />
        <meshStandardMaterial color="#a65239" roughness={0.88} />
      </mesh>
      <mesh position={[0, 2.0, 0]} castShadow>
        <cylinderGeometry args={[2.8, 3.1, 0.35, 8]} />
        <meshStandardMaterial color="#f0e2c8" roughness={0.86} />
      </mesh>

      {/* Main cream & terracotta square tower shaft */}
      <mesh position={[0, 5.8, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.4, 7.6, 4.4]} />
        <meshStandardMaterial color="#efe2c9" roughness={0.86} />
      </mesh>
      {/* Red sandstone corner pilasters */}
      {[-2.12, 2.12].map((px) =>
        [-2.12, 2.12].map((pz) => (
          <mesh key={`cp-${px}-${pz}`} position={[px, 5.8, pz]} castShadow>
            <boxGeometry args={[0.52, 7.7, 0.52]} />
            <meshStandardMaterial color="#9c4832" roughness={0.86} />
          </mesh>
        )),
      )}
      {/* Dark recessed Gothic/colonial arched windows on lower shaft */}
      {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((rot, i) => (
        <group key={`ca-${i}`} rotation={[0, rot, 0]}>
          <mesh position={[0, 4.3, 2.22]}>
            <boxGeometry args={[1.45, 2.6, 0.14]} />
            <meshStandardMaterial color="#2b211a" roughness={0.9} />
          </mesh>
          <mesh position={[0, 7.5, 2.22]}>
            <boxGeometry args={[1.25, 1.45, 0.14]} />
            <meshStandardMaterial color="#2b211a" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* Overhanging carved sandstone cornice balcony below clock chamber */}
      <mesh position={[0, 9.75, 0]} castShadow>
        <boxGeometry args={[5.4, 0.55, 5.4]} />
        <meshStandardMaterial color="#964630" roughness={0.86} />
      </mesh>

      {/* Upper Clock Chamber */}
      <mesh position={[0, 12.15, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.0, 4.3, 4.0]} />
        <meshStandardMaterial color="#f5ebda" roughness={0.84} />
      </mesh>

      {/* 4 Cardinal Illuminated Clock Faces */}
      {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((rot, i) => (
        <group key={`dial-${i}`} rotation={[0, rot, 0]}>
          <mesh position={[0, 12.2, 2.04]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[1.28, 1.28, 0.14, 24]} />
            <meshStandardMaterial color="#7d3b27" roughness={0.8} />
          </mesh>
          <mesh position={[0, 12.2, 2.13]}>
            <circleGeometry args={[1.14, 24]} />
            <meshStandardMaterial
              map={clockTex}
              roughness={0.35}
              emissive={isSunset ? '#ffe5a8' : '#000000'}
              emissiveIntensity={isSunset ? 0.85 : 0}
            />
          </mesh>
        </group>
      ))}

      {/* Upper cornice & domed heritage chhatri spire */}
      <mesh position={[0, 14.5, 0]} castShadow>
        <boxGeometry args={[4.8, 0.45, 4.8]} />
        <meshStandardMaterial color="#964630" roughness={0.85} />
      </mesh>
      <mesh position={[0, 15.8, 0]} castShadow>
        <cylinderGeometry args={[1.45, 1.9, 2.2, 8]} />
        <meshStandardMaterial color="#a44d35" roughness={0.82} />
      </mesh>
      <mesh position={[0, 17.5, 0]} castShadow>
        <coneGeometry args={[1.55, 2.1, 8]} />
        <meshStandardMaterial color="#7a3423" roughness={0.78} flatShading />
      </mesh>
      {/* Brass spire finial */}
      <mesh position={[0, 18.85, 0]}>
        <cylinderGeometry args={[0.04, 0.1, 0.9, 6]} />
        <meshStandardMaterial color="#d4a024" roughness={0.28} metalness={0.85} />
      </mesh>
    </group>
  );
}
