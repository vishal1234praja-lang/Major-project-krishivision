import { useEffect, useMemo } from 'react';
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import {
  BOUNDARY_WALLS,
  MARKET_STALLS,
  PARKED_VEHICLES,
  PROPS,
  STREET_CONFIG,
} from '../../game/cityLayout';
import {
  createBarricadeTexture,
  createHighwayGantryTexture,
  createMilestoneTexture,
  createPlasterWallTexture,
} from '../../game/textures';
import type {
  BoundaryWallSpec,
  MarketStallSpec,
  ParkedVehicleSpec,
  PropSpec,
  TimeOfDay,
} from '../../game/types';

interface CityDetailsProps {
  timeOfDay: TimeOfDay;
}

function BoundaryWall({ spec }: { spec: BoundaryWallSpec }) {
  const tex = useMemo(() => createPlasterWallTexture(spec.color), [spec.color]);
  useEffect(() => () => tex.dispose(), [tex]);

  const isRotated90 = Math.abs(Math.sin(spec.rotationY)) > 0.5;
  const colHalfX = (isRotated90 ? spec.thickness : spec.length) / 2;
  const colHalfZ = (isRotated90 ? spec.length : spec.thickness) / 2;

  const pillars = useMemo(() => {
    const spacing = spec.pillarSpacing ?? 6;
    const count = Math.max(2, Math.floor(spec.length / spacing) + 1);
    const out: number[] = [];
    for (let i = 0; i < count; i++) {
      out.push(-spec.length / 2 + (i / (count - 1)) * spec.length);
    }
    return out;
  }, [spec.length, spec.pillarSpacing]);

  return (
    <group name={spec.id}>
      <RigidBody
        type="fixed"
        colliders={false}
        position={[spec.x, spec.height / 2, spec.z]}
      >
        <CuboidCollider args={[colHalfX, spec.height / 2 + 0.5, colHalfZ]} />
      </RigidBody>

      <group position={[spec.x, 0, spec.z]} rotation={[0, spec.rotationY, 0]}>
        <mesh position={[0, spec.height / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[spec.length, spec.height, spec.thickness]} />
          <meshStandardMaterial map={tex} roughness={0.92} />
        </mesh>
        {/* Top coping cap */}
        <mesh position={[0, spec.height + 0.06, 0]}>
          <boxGeometry args={[spec.length + 0.08, 0.12, spec.thickness + 0.12]} />
          <meshStandardMaterial color="#8f8371" roughness={0.88} />
        </mesh>
        {/* Architectural wall pillars */}
        {pillars.map((px, i) => (
          <mesh key={i} position={[px, (spec.height + 0.25) / 2, 0]} castShadow>
            <boxGeometry args={[spec.thickness + 0.22, spec.height + 0.25, spec.thickness + 0.24]} />
            <meshStandardMaterial color="#b0a088" roughness={0.9} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export function MarketStall({ spec }: { spec: MarketStallSpec }) {
  const baseY = STREET_CONFIG.sidewalkHeight;
  const hw = spec.width / 2;
  return (
    <group position={[spec.x, baseY, spec.z]} rotation={[0, spec.rotationY, 0]}>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[hw, 0.9, 0.85]} position={[0, 0.9, 0]} />
      </RigidBody>

      {/* Wooden table base */}
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[spec.width, 0.9, 1.45]} />
        <meshStandardMaterial color="#7d5232" roughness={0.9} />
      </mesh>
      {/* Colorful vegetable/fruit produce crates */}
      {[-0.95, 0, 0.95].map((cx, i) => (
        <mesh key={i} position={[cx, 1.02, 0.08]} castShadow>
          <boxGeometry args={[0.78, 0.26, 0.88]} />
          <meshStandardMaterial
            color={i === 1 ? '#facc15' : spec.crateColor}
            roughness={0.82}
          />
        </mesh>
      ))}
      {/* Bamboo corner canopy poles */}
      {[-hw + 0.14, hw - 0.14].map((px) =>
        [-0.62, 0.62].map((pz) => (
          <mesh key={`${px}-${pz}`} position={[px, 1.65, pz]}>
            <cylinderGeometry args={[0.04, 0.045, 2.4, 5]} />
            <meshStandardMaterial color="#a68a5c" roughness={0.9} />
          </mesh>
        )),
      )}
      {/* Slanted colorful tarpaulin roof */}
      <mesh position={[0, 2.86, 0.08]} rotation={[0.14, 0, 0]} castShadow>
        <boxGeometry args={[spec.width + 0.5, 0.08, 2.1]} />
        <meshStandardMaterial color={spec.tarpColor} roughness={0.78} />
      </mesh>
    </group>
  );
}

/** Static low-poly parked Indian hatchback/sedan/auto-rickshaw (scenery prop only, non-drivable). */
export function ParkedVehicleProp({ spec }: { spec: ParkedVehicleSpec }) {
  const isAuto = spec.kind === 'auto';
  const isSedan = spec.kind === 'sedan';
  const halfLen = isAuto ? 1.35 : isSedan ? 2.15 : 1.85;
  const halfWid = isAuto ? 0.72 : 0.92;

  return (
    <group name={spec.id} position={[spec.x, 0, spec.z]} rotation={[0, spec.rotationY, 0]}>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[halfWid, 0.8, halfLen]} position={[0, 0.8, 0]} />
      </RigidBody>

      <group>
        {isAuto ? (
          // Iconic Indian yellow-and-green three-wheeler auto-rickshaw
          <>
            {/* Lower green chassis */}
            <mesh position={[0, 0.52, -0.05]} castShadow receiveShadow>
              <boxGeometry args={[1.28, 0.54, 2.35]} />
              <meshStandardMaterial color="#15803d" roughness={0.52} metalness={0.25} />
            </mesh>
            {/* Front curved cowl */}
            <mesh position={[0, 0.72, 1.0]} castShadow>
              <boxGeometry args={[0.92, 0.88, 0.45]} />
              <meshStandardMaterial color="#15803d" roughness={0.52} metalness={0.25} />
            </mesh>
            {/* Windshield */}
            <mesh position={[0, 1.18, 0.88]}>
              <boxGeometry args={[1.05, 0.46, 0.08]} />
              <meshStandardMaterial color="#1e293b" roughness={0.2} metalness={0.75} />
            </mesh>
            {/* Iconic yellow canvas canopy roof */}
            <mesh position={[0, 1.54, -0.1]} castShadow>
              <boxGeometry args={[1.3, 0.24, 2.2]} />
              <meshStandardMaterial color="#eab308" roughness={0.72} />
            </mesh>
            {/* Canopy rear frame */}
            <mesh position={[0, 1.1, -1.16]}>
              <boxGeometry args={[1.22, 0.75, 0.14]} />
              <meshStandardMaterial color="#1c1917" roughness={0.85} />
            </mesh>
            {/* 3 wheels */}
            {[
              [0, 0.24, 1.05],
              [-0.64, 0.24, -0.78],
              [0.64, 0.24, -0.78],
            ].map(([wx, wy, wz], i) => (
              <mesh key={i} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.24, 0.24, 0.18, 10]} />
                <meshStandardMaterial color="#1f2937" roughness={0.88} />
              </mesh>
            ))}
          </>
        ) : (
          // Low-poly compact hatchback or sedan
          <>
            {/* Lower body */}
            <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.76, 0.56, halfLen * 2]} />
              <meshStandardMaterial color={spec.color} roughness={0.38} metalness={0.35} />
            </mesh>
            {/* Cabin greenhouse */}
            <mesh
              position={[0, 1.06, isSedan ? -0.1 : -0.22]}
              castShadow
            >
              <boxGeometry args={[1.52, 0.52, isSedan ? 2.1 : 2.15]} />
              <meshStandardMaterial color={spec.color} roughness={0.38} metalness={0.35} />
            </mesh>
            {/* Dark tinted windows wrap */}
            <mesh position={[0, 1.05, isSedan ? -0.1 : -0.22]}>
              <boxGeometry args={[1.55, 0.36, isSedan ? 1.88 : 1.92]} />
              <meshStandardMaterial color="#1e293b" roughness={0.18} metalness={0.78} />
            </mesh>
            {/* Headlights & taillights */}
            {[-0.58, 0.58].map((lx, i) => (
              <mesh key={`hl-${i}`} position={[lx, 0.58, halfLen + 0.01]}>
                <boxGeometry args={[0.32, 0.14, 0.04]} />
                <meshStandardMaterial color="#fef9c3" roughness={0.2} />
              </mesh>
            ))}
            {[-0.58, 0.58].map((lx, i) => (
              <mesh key={`tl-${i}`} position={[lx, 0.6, -halfLen - 0.01]}>
                <boxGeometry args={[0.34, 0.14, 0.04]} />
                <meshStandardMaterial color="#dc2626" roughness={0.25} />
              </mesh>
            ))}
            {/* 4 Wheels */}
            {[
              [-0.86, 0.32, halfLen - 0.62],
              [0.86, 0.32, halfLen - 0.62],
              [-0.86, 0.32, -halfLen + 0.62],
              [0.86, 0.32, -halfLen + 0.62],
            ].map(([wx, wy, wz], i) => (
              <mesh key={i} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.32, 0.32, 0.22, 10]} />
                <meshStandardMaterial color="#1f2937" roughness={0.88} />
              </mesh>
            ))}
          </>
        )}
      </group>
    </group>
  );
}

function StreetPropItem({
  spec,
  barricadeTex,
  gantryTex,
  milestoneJbp,
  milestoneBdg,
  isSunset,
}: {
  spec: PropSpec;
  barricadeTex: ReturnType<typeof createBarricadeTexture>;
  gantryTex: ReturnType<typeof createHighwayGantryTexture>;
  milestoneJbp: ReturnType<typeof createMilestoneTexture>;
  milestoneBdg: ReturnType<typeof createMilestoneTexture>;
  isSunset: boolean;
}) {
  const baseY = spec.kind === 'barricade' ? 0 : STREET_CONFIG.sidewalkHeight;
  const rotY = spec.rotationY ?? 0;

  if (spec.kind === 'gantry') {
    return (
      <group position={[spec.x, baseY, spec.z]} rotation={[0, rotY, 0]}>
        {[-7.55, 7.55].map((px, i) => (
          <group key={i} position={[px, 0, 0]}>
            <RigidBody type="fixed" colliders={false}>
              <CylinderCollider args={[3.4, 0.22]} position={[0, 3.4, 0]} />
            </RigidBody>
            <mesh position={[0, 0.35, 0]} castShadow>
              <boxGeometry args={[0.62, 0.7, 0.62]} />
              <meshStandardMaterial color="#a6a194" roughness={0.9} />
            </mesh>
            <mesh position={[0, 3.7, 0]} castShadow>
              <cylinderGeometry args={[0.16, 0.2, 6.6, 8]} />
              <meshStandardMaterial color="#6a7278" roughness={0.38} metalness={0.78} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 6.55, 0]} castShadow>
          <boxGeometry args={[15.6, 0.28, 0.28]} />
          <meshStandardMaterial color="#6a7278" roughness={0.38} metalness={0.78} />
        </mesh>
        <mesh position={[0, 7.45, 0]} castShadow>
          <boxGeometry args={[15.6, 0.2, 0.2]} />
          <meshStandardMaterial color="#6a7278" roughness={0.38} metalness={0.78} />
        </mesh>
        <mesh position={[0, 7.0, 0.24]} castShadow>
          <boxGeometry args={[11.4, 2.7, 0.16]} />
          <meshStandardMaterial color="#0f4c30" roughness={0.55} metalness={0.22} />
        </mesh>
        <mesh position={[0, 7.0, 0.34]}>
          <planeGeometry args={[11.1, 2.52]} />
          <meshStandardMaterial
            map={gantryTex}
            roughness={0.44}
            emissive={isSunset ? '#0f6a3f' : '#000000'}
            emissiveIntensity={isSunset ? 0.16 : 0}
          />
        </mesh>
      </group>
    );
  }

  if (spec.kind === 'milestone') {
    const tex = spec.label === 'BHEDAGHAT' ? milestoneBdg : milestoneJbp;
    return (
      <group position={[spec.x, baseY, spec.z]} rotation={[0, rotY, 0]}>
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.56, 0.84, 0.28]} />
          <meshStandardMaterial color="#e5e1d8" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.42, 0.145]}>
          <planeGeometry args={[0.54, 0.82]} />
          <meshStandardMaterial map={tex} roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.84, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.14, 0.14, 0.56, 8]} />
          <meshStandardMaterial color="#eab308" roughness={0.85} />
        </mesh>
      </group>
    );
  }

  if (spec.kind === 'junctionBox') {
    return (
      <group position={[spec.x, baseY, spec.z]} rotation={[0, rotY, 0]}>
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[0.5, 0.75, 0.35]} position={[0, 0.75, 0]} />
        </RigidBody>
        <mesh position={[0, 0.15, 0]} receiveShadow>
          <boxGeometry args={[1.05, 0.3, 0.72]} />
          <meshStandardMaterial color="#8f8a7f" roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.88, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.92, 1.18, 0.58]} />
          <meshStandardMaterial color="#65757e" roughness={0.55} metalness={0.48} />
        </mesh>
      </group>
    );
  }

  if (spec.kind === 'bench') {
    return (
      <group position={[spec.x, baseY, spec.z]} rotation={[0, rotY, 0]}>
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[0.95, 0.42, 0.32]} position={[0, 0.42, 0]} />
        </RigidBody>
        <mesh position={[-0.75, 0.22, 0]} castShadow>
          <boxGeometry args={[0.12, 0.44, 0.5]} />
          <meshStandardMaterial color="#34383b" roughness={0.5} metalness={0.65} />
        </mesh>
        <mesh position={[0.75, 0.22, 0]} castShadow>
          <boxGeometry args={[0.12, 0.44, 0.5]} />
          <meshStandardMaterial color="#34383b" roughness={0.5} metalness={0.65} />
        </mesh>
        <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.85, 0.09, 0.52]} />
          <meshStandardMaterial color="#8e5a34" roughness={0.86} />
        </mesh>
        <mesh position={[0, 0.78, -0.22]} rotation={[0.18, 0, 0]} castShadow>
          <boxGeometry args={[1.85, 0.36, 0.08]} />
          <meshStandardMaterial color="#8e5a34" roughness={0.86} />
        </mesh>
      </group>
    );
  }

  if (spec.kind === 'dustbin') {
    return (
      <group position={[spec.x, baseY, spec.z]}>
        <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.24, 0.2, 0.8, 8]} />
          <meshStandardMaterial color="#1f6f50" roughness={0.6} metalness={0.25} />
        </mesh>
        <mesh position={[0, 0.82, 0]}>
          <cylinderGeometry args={[0.25, 0.25, 0.08, 8]} />
          <meshStandardMaterial color="#16523a" roughness={0.6} />
        </mesh>
      </group>
    );
  }

  // Barricade sealing road exits
  const isRot90 = Math.abs(Math.sin(rotY)) > 0.5;
  const colHalfX = isRot90 ? 0.35 : 2.6;
  const colHalfZ = isRot90 ? 2.6 : 0.35;
  return (
    <group position={[spec.x, baseY, spec.z]}>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[colHalfX, 0.85, colHalfZ]} position={[0, 0.85, 0]} />
      </RigidBody>
      <group rotation={[0, rotY, 0]}>
        {[-1.85, 1.85].map((lx, i) => (
          <mesh key={i} position={[lx, 0.62, 0]} castShadow>
            <boxGeometry args={[0.14, 1.24, 0.14]} />
            <meshStandardMaterial color="#3c3a36" roughness={0.55} metalness={0.5} />
          </mesh>
        ))}
        <mesh position={[0, 0.94, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.4, 0.42, 0.14]} />
          <meshStandardMaterial map={barricadeTex} roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.42, 0]} castShadow>
          <boxGeometry args={[4.4, 0.26, 0.14]} />
          <meshStandardMaterial map={barricadeTex} roughness={0.68} />
        </mesh>
      </group>
    </group>
  );
}

export function CityDetails({ timeOfDay }: CityDetailsProps) {
  const isSunset = timeOfDay === 'sunset';
  const barricadeTex = useMemo(() => createBarricadeTexture(), []);
  const gantryTex = useMemo(() => createHighwayGantryTexture(8), []);
  const milestoneJbp = useMemo(() => createMilestoneTexture('JABALPUR'), []);
  const milestoneBdg = useMemo(() => createMilestoneTexture('BHEDAGHAT'), []);

  useEffect(() => {
    return () => {
      barricadeTex.dispose();
      gantryTex.dispose();
      milestoneJbp.dispose();
      milestoneBdg.dispose();
    };
  }, [barricadeTex, gantryTex, milestoneJbp, milestoneBdg]);

  return (
    <group name="city-details">
      {/* Compound & perimeter boundary walls */}
      {BOUNDARY_WALLS.map((w) => (
        <BoundaryWall key={w.id} spec={w} />
      ))}

      {/* Small Indian open-air markets */}
      {MARKET_STALLS.map((s) => (
        <MarketStall key={s.id} spec={s} />
      ))}

      {/* Static low-poly parked scenery cars & autos (non-drivable) */}
      {PARKED_VEHICLES.map((v) => (
        <ParkedVehicleProp key={v.id} spec={v} />
      ))}

      {/* Gantry, milestones, benches, dustbins, junction boxes, exit barricades */}
      {PROPS.map((prop) => (
        <StreetPropItem
          key={prop.id}
          spec={prop}
          barricadeTex={barricadeTex}
          gantryTex={gantryTex}
          milestoneJbp={milestoneJbp}
          milestoneBdg={milestoneBdg}
          isSunset={isSunset}
        />
      ))}
    </group>
  );
}
