import { useEffect, useMemo } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import {
  CIVIC_CENTER,
  SAMDARIYA_MALL_LOCAL,
} from '../../../game/zones/civicCentreData';
import {
  createBrandBillboardTexture,
  createSamdariyaSignTexture,
} from '../../../game/zones/civicCentreTextures';
import type { TimeOfDay } from '../../../game/types';

interface SamdariyaMallProps {
  timeOfDay: TimeOfDay;
}

/**
 * Recognizable architectural recreation of Samdariya Mall (Samdareeya Mall),
 * Civic Centre, Jabalpur, M.P.
 *
 * Authentic late-2000s/early-2010s Tier-2 Indian mall profile:
 * - 8-storey neutral concrete/masonry block (off-white, light grey, warm beige)
 * - Vertical structural accent fins & recessed horizontal floor spandrel bands
 * - Double-height ground-floor retail display arcade + portico entrance canopy
 * - Vibrant multi-colored retail tenant signage billboards contrasting the neutral shell
 * - Upper-floor Era Multiplex cinema crown marquee & attached Grand Samdareeya hospitality wing
 */
export function SamdariyaMall({ timeOfDay }: SamdariyaMallProps) {
  const isSunset = timeOfDay === 'sunset';
  const { x: lx, z: lz, width: w, depth: d, height: h, rotationY } = SAMDARIYA_MALL_LOCAL;
  const worldX = CIVIC_CENTER.x + lx;
  const worldZ = CIVIC_CENTER.z + lz;

  const mainSignTex = useMemo(
    () =>
      createSamdariyaSignTexture(
        'SAMDARIYA MALL',
        'CIVIC CENTRE · JABALPUR · SHOPPING & DINING',
        '#1e293b',
        '#f59e0b',
      ),
    [],
  );

  const eraSignTex = useMemo(
    () =>
      createSamdariyaSignTexture(
        'ERA MULTIPLEX',
        'CINEMA · SCREENS · FOOD COURT',
        '#7f1d1d',
        '#fde047',
      ),
    [],
  );

  const grandWingTex = useMemo(
    () =>
      createBrandBillboardTexture(
        'GRAND SAMDAREEYA',
        'HOTEL · BANQUET',
        '#3b2314',
        '#fcd34d',
      ),
    [],
  );

  const brandTex1 = useMemo(
    () => createBrandBillboardTexture('TRENDS', 'FASHION · APPAREL', '#0f766e', '#fef08a'),
    [],
  );
  const brandTex2 = useMemo(
    () => createBrandBillboardTexture('WESTSIDE', 'LIFESTYLE · STYLE', '#1e3a8a', '#f8fafc'),
    [],
  );
  const brandTex3 = useMemo(
    () => createBrandBillboardTexture('FOOTWEAR', 'SHOES · SANDALS', '#991b1b', '#fef9c3'),
    [],
  );
  const brandTex4 = useMemo(
    () => createBrandBillboardTexture('ELECTRONICS', 'GADGETS · MOBILE', '#312e81', '#67e8f9'),
    [],
  );

  useEffect(() => {
    return () => {
      mainSignTex.dispose();
      eraSignTex.dispose();
      grandWingTex.dispose();
      brandTex1.dispose();
      brandTex2.dispose();
      brandTex3.dispose();
      brandTex4.dispose();
    };
  }, [mainSignTex, eraSignTex, grandWingTex, brandTex1, brandTex2, brandTex3, brandTex4]);

  const verticalFins = useMemo(() => [-14, -9.2, -4.6, 0, 4.6, 9.2, 14], []);
  const floorBands = useMemo(() => [5.6, 9.2, 12.8, 16.4, 20.0, 23.6, 27.2], []);
  const windowCols = useMemo(() => [-11.6, -6.9, -2.3, 2.3, 6.9, 11.6], []);

  const wallBeige = '#e3dcd0';
  const concreteGrey = '#b8bcc2';
  const darkFrame = '#333940';

  return (
    <group
      name="samdariya-mall-landmark"
      position={[worldX, 0, worldZ]}
      rotation={[0, rotationY, 0]}
    >
      {/* Fixed Rapier box collider for the entire 8-storey mall volume */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[w / 2, h / 2, d / 2]} position={[0, h / 2, 0]} />
      </RigidBody>

      {/* Primary 8-storey neutral concrete & masonry mall shell */}
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={wallBeige} roughness={0.9} metalness={0.04} />
      </mesh>

      {/* Granite base plinth */}
      <mesh position={[0, 0.35, 0]} receiveShadow>
        <boxGeometry args={[w + 0.35, 0.7, d + 0.35]} />
        <meshStandardMaterial color="#57534e" roughness={0.82} />
      </mesh>

      {/* Ground & first-floor double-height retail display glass facade */}
      <mesh position={[0, 3.0, d / 2 + 0.08]}>
        <boxGeometry args={[w - 2.4, 4.8, 0.14]} />
        <meshStandardMaterial
          color={isSunset ? '#e59d54' : '#2f4b5e'}
          emissive={isSunset ? '#c97228' : '#000000'}
          emissiveIntensity={isSunset ? 0.45 : 0}
          roughness={0.2}
          metalness={0.68}
        />
      </mesh>

      {/* Grand central entrance portico canopy & sliding glass doors */}
      <group position={[0, 0, d / 2]}>
        {/* Recessed glass lobby entrance */}
        <mesh position={[0, 2.1, 0.18]}>
          <boxGeometry args={[8.4, 4.2, 0.24]} />
          <meshStandardMaterial
            color={isSunset ? '#f5b96d' : '#1e3a4c'}
            emissive={isSunset ? '#d97706' : '#000000'}
            emissiveIntensity={isSunset ? 0.6 : 0}
            roughness={0.18}
            metalness={0.75}
          />
        </mesh>
        {/* Cantilevered entrance porch canopy */}
        <mesh position={[0, 5.2, 2.3]} castShadow receiveShadow>
          <boxGeometry args={[12.8, 0.56, 4.6]} />
          <meshStandardMaterial color={darkFrame} roughness={0.55} metalness={0.45} />
        </mesh>
        {/* Accent amber soffit strip */}
        <mesh position={[0, 4.88, 2.3]}>
          <boxGeometry args={[11.8, 0.12, 4.0]} />
          <meshStandardMaterial
            color="#f59e0b"
            emissive={isSunset ? '#f59e0b' : '#b45309'}
            emissiveIntensity={isSunset ? 1.1 : 0.15}
            roughness={0.4}
          />
        </mesh>
        {/* Twin structural portico columns */}
        {[-5.2, 5.2].map((px, i) => (
          <mesh key={i} position={[px, 2.5, 4.1]} castShadow>
            <boxGeometry args={[0.72, 5.0, 0.72]} />
            <meshStandardMaterial color={concreteGrey} roughness={0.78} />
          </mesh>
        ))}

        {/* Primary SAMDARIYA MALL marquee signboard above canopy */}
        <mesh position={[0, 6.85, 0.35]} castShadow>
          <boxGeometry args={[19.5, 3.2, 0.38]} />
          <meshStandardMaterial color="#1f2937" roughness={0.55} metalness={0.35} />
        </mesh>
        <mesh position={[0, 6.85, 0.56]}>
          <planeGeometry args={[18.8, 2.95]} />
          <meshStandardMaterial
            map={mainSignTex}
            roughness={0.42}
            emissive={isSunset ? '#78350f' : '#000000'}
            emissiveIntensity={isSunset ? 0.55 : 0}
          />
        </mesh>
      </group>

      {/* Structural vertical concrete accent fins across the front elevation */}
      {verticalFins.map((fx, i) => (
        <mesh key={`fin-${i}`} position={[fx, h / 2 + 2.4, d / 2 + 0.24]} castShadow>
          <boxGeometry args={[0.65, h - 5.2, 0.52]} />
          <meshStandardMaterial color={concreteGrey} roughness={0.84} />
        </mesh>
      ))}

      {/* Horizontal spandrel floor bands */}
      {floorBands.map((fy, i) => (
        <mesh key={`band-${i}`} position={[0, fy, d / 2 + 0.16]} castShadow>
          <boxGeometry args={[w + 0.36, 0.42, 0.36]} />
          <meshStandardMaterial color={concreteGrey} roughness={0.82} />
        </mesh>
      ))}

      {/* Upper-floor retail & office windows (levels 2–7) */}
      {[10.8, 14.4, 18.0, 21.6, 25.2].map((wy, ri) =>
        windowCols.map((wx, ci) => (
          <mesh key={`mw-${ri}-${ci}`} position={[wx, wy, d / 2 + 0.08]}>
            <planeGeometry args={[3.1, 2.15]} />
            <meshStandardMaterial
              color={isSunset ? '#d88e48' : '#334e60'}
              emissive={isSunset ? '#c26d24' : '#000000'}
              emissiveIntensity={isSunset && (ri + ci) % 2 === 0 ? 0.4 : 0}
              roughness={0.22}
              metalness={0.65}
            />
          </mesh>
        )),
      )}

      {/* Vibrant multi-colored anchor retail billboards contrasting the neutral facade */}
      {[
        { x: -11.5, y: 12.6, tex: brandTex1 },
        { x: 11.5, y: 12.6, tex: brandTex2 },
        { x: -11.5, y: 19.8, tex: brandTex3 },
        { x: 11.5, y: 19.8, tex: brandTex4 },
      ].map((b, i) => (
        <group key={`bb-${i}`} position={[b.x, b.y, d / 2 + 0.4]}>
          <mesh castShadow>
            <boxGeometry args={[8.8, 3.2, 0.22]} />
            <meshStandardMaterial color="#27272a" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0, 0.12]}>
            <planeGeometry args={[8.4, 2.95]} />
            <meshStandardMaterial
              map={b.tex}
              roughness={0.44}
              emissive={isSunset ? '#3f3f46' : '#000000'}
              emissiveIntensity={isSunset ? 0.35 : 0}
            />
          </mesh>
        </group>
      ))}

      {/* Side-wall vertical window strips & GRAND SAMDAREEYA branding on East/West elevations */}
      {[-1, 1].map((side) => (
        <group key={`side-${side}`} position={[side * (w / 2 + 0.08), 0, 0]}>
          {[10.8, 16.4, 22.0].map((sy, si) => (
            <mesh
              key={`sw-${si}`}
              position={[0, sy, 0]}
              rotation={[0, side * (Math.PI / 2), 0]}
            >
              <planeGeometry args={[14.5, 2.0]} />
              <meshStandardMaterial color="#375163" roughness={0.26} metalness={0.58} />
            </mesh>
          ))}
          <mesh
            position={[side * 0.12, 13.5, 2.4]}
            rotation={[0, side * (Math.PI / 2), 0]}
          >
            <planeGeometry args={[8.2, 2.8]} />
            <meshStandardMaterial map={grandWingTex} roughness={0.46} />
          </mesh>
        </group>
      ))}

      {/* Rooftop parapet & prominent ERA MULTIPLEX cinema crown marquee */}
      <mesh position={[0, h + 0.65, 0]} castShadow>
        <boxGeometry args={[w + 0.4, 1.3, d + 0.4]} />
        <meshStandardMaterial color="#52525b" roughness={0.82} />
      </mesh>

      <group position={[0, h + 3.0, d / 2 - 1.2]}>
        <mesh castShadow>
          <boxGeometry args={[18.8, 3.6, 0.55]} />
          <meshStandardMaterial color="#450a0a" roughness={0.5} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.3]}>
          <planeGeometry args={[18.2, 3.3]} />
          <meshStandardMaterial
            map={eraSignTex}
            roughness={0.38}
            emissive={isSunset ? '#991b1b' : '#450a0a'}
            emissiveIntensity={isSunset ? 0.95 : 0.18}
          />
        </mesh>
      </group>

      {/* Rooftop mechanical / AC chiller penthouse & elevator shaft */}
      <mesh position={[-8.2, h + 2.8, -3.5]} castShadow>
        <boxGeometry args={[6.4, 3.4, 5.2]} />
        <meshStandardMaterial color={concreteGrey} roughness={0.88} />
      </mesh>
      <mesh position={[7.5, h + 2.2, -4.0]} castShadow>
        <boxGeometry args={[5.2, 2.2, 4.4]} />
        <meshStandardMaterial color="#71717a" roughness={0.78} metalness={0.3} />
      </mesh>
    </group>
  );
}
