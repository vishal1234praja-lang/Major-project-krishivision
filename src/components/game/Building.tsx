import { useEffect, useMemo } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { STREET_CONFIG } from '../../game/cityLayout';
import {
  createShopSignTexture,
  createShutterTexture,
  createStripedAwningTexture,
} from '../../game/textures';
import type { BuildingSpec, TimeOfDay } from '../../game/types';

interface BuildingProps {
  spec: BuildingSpec;
  timeOfDay: TimeOfDay;
}

/**
 * Multi-style procedural Indian building component supporting 4 distinct silhouettes:
 * - shopHouse: classic Sadar Bazar 2-3 storey shopfront + apartments
 * - residentialVilla: pastel Napier Town house with porch canopy, pitched parapet & side windows
 * - apartmentMidrise: taller 3-5 storey Jabalpur flat block with balcony bands & rooftop mumty
 * - cornerMarket: wide striped-awning bazaar block with ground colonnade pillars
 */
export function Building({ spec, timeOfDay }: BuildingProps) {
  const {
    style,
    x,
    z,
    width: facadeWidth,
    depth: facadeDepth,
    rotationY,
    floors,
    floorHeight,
    groundHeight,
    wallColor,
    accentColor,
    trimColor,
    shutterColor,
    awningColor,
    signBg,
    signText,
    shopName,
    shopSubtitle,
    hasBalcony,
    hasWaterTank,
    waterTankColor,
    hasDish,
    signVariant,
  } = spec;

  const baseY = STREET_CONFIG.sidewalkHeight;
  const totalHeight = groundHeight + floors * floorHeight;
  const isSunset = timeOfDay === 'sunset';
  const isNight = timeOfDay === 'night';
  const isLit = isSunset || isNight;

  const signTexture = useMemo(
    () => createShopSignTexture(shopName, shopSubtitle, signBg, signText, signVariant),
    [shopName, shopSubtitle, signBg, signText, signVariant],
  );

  const shutterTexture = useMemo(
    () => createShutterTexture(shutterColor),
    [shutterColor],
  );

  const stripedAwningTex = useMemo(
    () => (style === 'cornerMarket' ? createStripedAwningTexture(awningColor) : null),
    [style, awningColor],
  );

  useEffect(() => {
    return () => {
      signTexture.dispose();
      shutterTexture.dispose();
      stripedAwningTex?.dispose();
    };
  }, [signTexture, shutterTexture, stripedAwningTex]);

  const windowCols = useMemo(() => {
    if (facadeWidth >= 13.5) return [-4.4, -1.5, 1.5, 4.4];
    if (facadeWidth >= 11.4) return [-3.6, 0, 3.6];
    return [-2.7, 2.7];
  }, [facadeWidth]);

  const shutterCols = useMemo(() => {
    if (facadeWidth >= 11.4) return [-3.2, 3.2];
    return [-2.3, 2.3];
  }, [facadeWidth]);

  const isResidential = style === 'residentialVilla';
  const isMidrise = style === 'apartmentMidrise';
  const isMarket = style === 'cornerMarket';

  return (
    <group name={spec.id}>
      {/* Fixed Rapier box collider rotated to match exact building footprint at any angle */}
      <RigidBody
        type="fixed"
        colliders={false}
        position={[x, baseY + totalHeight / 2, z]}
        rotation={[0, rotationY, 0]}
      >
        <CuboidCollider args={[facadeWidth / 2, totalHeight / 2, facadeDepth / 2]} />
      </RigidBody>

      {/* Architectural visual assembly (local +Z is the front facade) */}
      <group position={[x, baseY, z]} rotation={[0, rotationY, 0]}>
        {/* Primary building volume */}
        <mesh position={[0, totalHeight / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[facadeWidth, totalHeight, facadeDepth]} />
          <meshStandardMaterial color={wallColor} roughness={0.92} metalness={0.02} />
        </mesh>

        {/* Ground plinth band */}
        <mesh position={[0, 0.24, 0]} receiveShadow>
          <boxGeometry args={[facadeWidth + 0.14, 0.48, facadeDepth + 0.14]} />
          <meshStandardMaterial color={trimColor} roughness={0.9} metalness={0.03} />
        </mesh>

        {/* Horizontal ground-floor cornice */}
        <mesh position={[0, groundHeight, facadeDepth / 2 + 0.1]} castShadow receiveShadow>
          <boxGeometry args={[facadeWidth + 0.2, 0.26, 0.32]} />
          <meshStandardMaterial color={trimColor} roughness={0.86} />
        </mesh>

        {/* Ground-floor treatment varies by architectural style */}
        {isResidential ? (
          // Residential Villa: recessed main door + porch canopy + stone pillars + nameplate
          <group position={[0, 0, facadeDepth / 2]}>
            {/* Recessed wooden front door */}
            <mesh position={[0, 1.25, 0.04]} castShadow>
              <boxGeometry args={[1.65, 2.3, 0.14]} />
              <meshStandardMaterial color="#5c3822" roughness={0.78} />
            </mesh>
            {/* Front porch canopy overhang */}
            <mesh position={[0, 2.85, 0.92]} castShadow receiveShadow>
              <boxGeometry args={[facadeWidth * 0.46, 0.22, 1.85]} />
              <meshStandardMaterial color={accentColor} roughness={0.85} />
            </mesh>
            {/* Porch support pillars */}
            {[-1, 1].map((side) => (
              <mesh
                key={side}
                position={[side * (facadeWidth * 0.2), 1.42, 1.65]}
                castShadow
              >
                <boxGeometry args={[0.28, 2.85, 0.28]} />
                <meshStandardMaterial color={trimColor} roughness={0.88} />
              </mesh>
            ))}
            {/* Ground windows flanking the porch */}
            {[-facadeWidth * 0.34, facadeWidth * 0.34].map((wx, wi) => (
              <group key={wi} position={[wx, 1.9, 0.03]}>
                <mesh>
                  <boxGeometry args={[1.6, 1.4, 0.12]} />
                  <meshStandardMaterial color={trimColor} roughness={0.85} />
                </mesh>
                <mesh position={[0, 0, 0.07]}>
                  <planeGeometry args={[1.34, 1.15]} />
                  <meshStandardMaterial
                    color={isLit ? (isNight ? '#ffdf9a' : '#e59d54') : '#3a5668'}
                    emissive={isLit ? (isNight ? '#f59e0b' : '#c97228') : '#000000'}
                    emissiveIntensity={isNight ? 0.95 : isSunset ? 0.35 : 0}
                    roughness={0.22}
                    metalness={0.62}
                  />
                </mesh>
              </group>
            ))}
            {/* Residential nameplate sign */}
            <mesh position={[0, groundHeight + 0.1, 0.14]}>
              <boxGeometry args={[4.4, 0.85, 0.1]} />
              <meshStandardMaterial color="#262624" roughness={0.65} />
            </mesh>
            <mesh position={[0, groundHeight + 0.1, 0.2]}>
              <planeGeometry args={[4.2, 0.72]} />
              <meshStandardMaterial map={signTexture} roughness={0.55} />
            </mesh>
          </group>
        ) : isMidrise ? (
          // Apartment Midrise: wide lobby entry + vertical accent fin + building signboard
          <group position={[0, 0, facadeDepth / 2]}>
            {/* Entry lobby canopy & steel gate */}
            <mesh position={[0, 1.45, 0.04]} castShadow>
              <boxGeometry args={[3.4, 2.8, 0.18]} />
              <meshStandardMaterial color="#2d3748" roughness={0.5} metalness={0.55} />
            </mesh>
            <mesh position={[0, 3.05, 0.75]} castShadow>
              <boxGeometry args={[4.4, 0.24, 1.5]} />
              <meshStandardMaterial color={accentColor} roughness={0.84} />
            </mesh>
            {/* Vertical stairwell architectural accent stripe */}
            <mesh position={[-facadeWidth * 0.36, totalHeight / 2, 0.12]}>
              <boxGeometry args={[1.35, totalHeight - 0.5, 0.24]} />
              <meshStandardMaterial color={accentColor} roughness={0.86} />
            </mesh>
            {/* Lobby nameplate */}
            <mesh position={[0, groundHeight + 0.12, 0.14]}>
              <boxGeometry args={[facadeWidth * 0.52, 0.96, 0.12]} />
              <meshStandardMaterial color="#262624" roughness={0.65} />
            </mesh>
            <mesh position={[0, groundHeight + 0.12, 0.21]}>
              <planeGeometry args={[facadeWidth * 0.5, 0.84]} />
              <meshStandardMaterial
                map={signTexture}
                roughness={0.5}
                emissive={isLit ? signBg : '#000000'}
                emissiveIntensity={isNight ? 0.72 : isSunset ? 0.25 : 0}
              />
            </mesh>
          </group>
        ) : (
          // shopHouse & cornerMarket: rolling shutters, colorful awnings & bold shop signboards
          <group position={[0, 0, facadeDepth / 2]}>
            {shutterCols.map((sx, i) => (
              <group key={i} position={[sx, 1.45, 0.04]}>
                <mesh castShadow>
                  <boxGeometry args={[3.5, 2.85, 0.14]} />
                  <meshStandardMaterial color="#2f2e2b" roughness={0.62} metalness={0.35} />
                </mesh>
                <mesh position={[0, -0.05, 0.08]}>
                  <planeGeometry args={[3.22, 2.6]} />
                  <meshStandardMaterial
                    map={shutterTexture}
                    roughness={0.48}
                    metalness={0.55}
                  />
                </mesh>
              </group>
            ))}

            {/* Market colonnade corner pillars */}
            {isMarket &&
              [-facadeWidth / 2 + 0.3, 0, facadeWidth / 2 - 0.3].map((px, i) => (
                <mesh key={i} position={[px, groundHeight / 2, 1.15]} castShadow>
                  <boxGeometry args={[0.38, groundHeight, 0.38]} />
                  <meshStandardMaterial color={trimColor} roughness={0.86} />
                </mesh>
              ))}

            {/* Slanted awning (striped for corner market) */}
            <mesh
              position={[0, 3.05, isMarket ? 0.92 : 0.72]}
              rotation={[0.3, 0, 0]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[facadeWidth - 0.8, 0.08, isMarket ? 1.85 : 1.45]} />
              <meshStandardMaterial
                color={stripedAwningTex ? '#ffffff' : awningColor}
                map={stripedAwningTex ?? undefined}
                roughness={0.85}
                metalness={0.04}
              />
            </mesh>

            {/* Primary shop signboard */}
            <group position={[0, groundHeight - 0.14, 0.24]}>
              <mesh castShadow>
                <boxGeometry args={[facadeWidth - 1.4, 1.24, 0.16]} />
                <meshStandardMaterial color="#262624" roughness={0.65} metalness={0.28} />
              </mesh>
              <mesh position={[0, 0, 0.09]}>
                <planeGeometry args={[facadeWidth - 1.6, 1.08]} />
                <meshStandardMaterial
                  map={signTexture}
                  roughness={0.5}
                  metalness={0.04}
                  emissive={isLit ? signBg : '#000000'}
                  emissiveIntensity={isNight ? 0.78 : isSunset ? 0.3 : 0}
                />
              </mesh>
            </group>
          </group>
        )}

        {/* Upper floors: windows, chhajja sunshades, and balconies */}
        {Array.from({ length: floors }).map((_, fl) => {
          const floorBaseY = groundHeight + fl * floorHeight;
          const winY = floorBaseY + floorHeight * 0.56;
          return (
            <group key={`fl-${fl}`}>
              <mesh position={[0, floorBaseY + floorHeight, 0]} castShadow>
                <boxGeometry args={[facadeWidth + 0.18, 0.18, facadeDepth + 0.18]} />
                <meshStandardMaterial color={trimColor} roughness={0.88} />
              </mesh>

              {windowCols.map((wx, wi) => (
                <group key={`w-${fl}-${wi}`} position={[wx, winY, facadeDepth / 2 + 0.02]}>
                  <mesh>
                    <boxGeometry args={[1.55, 1.38, 0.12]} />
                    <meshStandardMaterial color={trimColor} roughness={0.84} />
                  </mesh>
                  <mesh position={[0, 0, 0.068]}>
                    <planeGeometry args={[1.28, 1.12]} />
                    <meshStandardMaterial
                      color={isLit ? (isNight ? '#ffe3a3' : '#e59d54') : '#3a5668'}
                      emissive={isLit ? (isNight ? '#f5a623' : '#c97228') : '#000000'}
                      emissiveIntensity={
                        (wi + fl) % 2 === 0
                          ? isNight
                            ? 1.05
                            : isSunset
                              ? 0.45
                              : 0
                          : isNight && (wi + fl * 3) % 3 === 1
                            ? 0.55
                            : 0
                      }
                      roughness={0.22}
                      metalness={0.62}
                    />
                  </mesh>
                  {/* Chhajja sunshade */}
                  <mesh position={[0, 0.8, 0.24]} rotation={[0.14, 0, 0]} castShadow>
                    <boxGeometry args={[1.82, 0.1, 0.5]} />
                    <meshStandardMaterial color={trimColor} roughness={0.88} />
                  </mesh>
                </group>
              ))}

              {/* Side accent windows so buildings look detailed from all streets */}
              {[-1, 1].map((side) => (
                <mesh
                  key={`sw-${fl}-${side}`}
                  position={[side * (facadeWidth / 2 + 0.03), winY, 0]}
                  rotation={[0, side * Math.PI / 2, 0]}
                >
                  <planeGeometry args={[1.4, 1.12]} />
                  <meshStandardMaterial
                    color={isLit ? (isNight ? '#e8b66c' : '#d88e48') : '#3d5a6d'}
                    emissive={isNight && fl % 2 === 0 ? '#d98a2b' : '#000000'}
                    emissiveIntensity={isNight && fl % 2 === 0 ? 0.6 : 0}
                    roughness={0.28}
                    metalness={0.55}
                  />
                </mesh>
              ))}

              {/* Balconies: full strip on midrise alternating floors, front balcony on others */}
              {hasBalcony && (isMidrise ? fl % 2 === 0 : fl === 0) && (
                <group position={[0, floorBaseY + 0.1, facadeDepth / 2 + 0.5]}>
                  <mesh castShadow receiveShadow>
                    <boxGeometry args={[facadeWidth * (isMidrise ? 0.68 : 0.58), 0.16, 0.96]} />
                    <meshStandardMaterial color={trimColor} roughness={0.88} />
                  </mesh>
                  <mesh position={[0, 0.86, 0.44]}>
                    <boxGeometry args={[facadeWidth * (isMidrise ? 0.68 : 0.58), 0.08, 0.08]} />
                    <meshStandardMaterial color="#2c3135" roughness={0.45} metalness={0.65} />
                  </mesh>
                  <mesh position={[0, 0.44, 0.44]}>
                    <boxGeometry args={[facadeWidth * (isMidrise ? 0.68 : 0.58), 0.06, 0.06]} />
                    <meshStandardMaterial color="#2c3135" roughness={0.45} metalness={0.65} />
                  </mesh>
                  {[-0.28, 0, 0.28].map((t, pi) => (
                    <mesh key={pi} position={[facadeWidth * t, 0.44, 0.44]}>
                      <boxGeometry args={[0.07, 0.84, 0.07]} />
                      <meshStandardMaterial color="#2c3135" roughness={0.45} metalness={0.65} />
                    </mesh>
                  ))}
                </group>
              )}
            </group>
          );
        })}

        {/* Rooftop parapet & style-specific crown */}
        <group position={[0, totalHeight + 0.38, 0]}>
          <mesh position={[0, 0, facadeDepth / 2 - 0.14]} castShadow>
            <boxGeometry args={[facadeWidth, 0.76, 0.26]} />
            <meshStandardMaterial color={isResidential ? accentColor : wallColor} roughness={0.92} />
          </mesh>
          <mesh position={[0, 0, -facadeDepth / 2 + 0.14]}>
            <boxGeometry args={[facadeWidth, 0.76, 0.26]} />
            <meshStandardMaterial color={isResidential ? accentColor : wallColor} roughness={0.92} />
          </mesh>
          <mesh position={[facadeWidth / 2 - 0.14, 0, 0]}>
            <boxGeometry args={[0.26, 0.76, facadeDepth]} />
            <meshStandardMaterial color={isResidential ? accentColor : wallColor} roughness={0.92} />
          </mesh>
          <mesh position={[-facadeWidth / 2 + 0.14, 0, 0]}>
            <boxGeometry args={[0.26, 0.76, facadeDepth]} />
            <meshStandardMaterial color={isResidential ? accentColor : wallColor} roughness={0.92} />
          </mesh>
        </group>

        {/* Residential pitched tile decorative roof cap */}
        {isResidential && (
          <mesh position={[0, totalHeight + 1.05, 0]} castShadow>
            <cylinderGeometry args={[0, facadeWidth * 0.62, 1.8, 4]} />
            <meshStandardMaterial color={accentColor} roughness={0.86} flatShading />
          </mesh>
        )}

        {/* Apartment midrise rooftop staircase/lift cabin (mumty) */}
        {isMidrise && (
          <mesh position={[facadeWidth * 0.18, totalHeight + 1.35, -facadeDepth * 0.12]} castShadow>
            <boxGeometry args={[3.4, 2.7, 3.2]} />
            <meshStandardMaterial color={wallColor} roughness={0.9} />
          </mesh>
        )}

        {/* Rooftop overhead water tank(s) */}
        {hasWaterTank && (
          <group position={[-facadeWidth * 0.24, totalHeight, -facadeDepth * 0.12]}>
            <mesh position={[0, 0.22, 0]}>
              <boxGeometry args={[1.5, 0.44, 1.5]} />
              <meshStandardMaterial color="#8c887f" roughness={0.95} />
            </mesh>
            <mesh position={[0, 1.18, 0]} castShadow>
              <cylinderGeometry args={[0.68, 0.68, 1.44, 10]} />
              <meshStandardMaterial color={waterTankColor} roughness={0.58} metalness={0.12} />
            </mesh>
            {isMidrise && (
              <mesh position={[1.35, 1.18, 0]} castShadow>
                <cylinderGeometry args={[0.62, 0.62, 1.4, 10]} />
                <meshStandardMaterial color="#1f2937" roughness={0.58} metalness={0.12} />
              </mesh>
            )}
          </group>
        )}

        {/* Small rooftop satellite dish */}
        {hasDish && (
          <group position={[facadeWidth * 0.26, totalHeight + 0.72, 0.8]} rotation={[0.35, -0.5, 0]}>
            <mesh position={[0, 0.35, 0]}>
              <cylinderGeometry args={[0.04, 0.05, 0.7, 6]} />
              <meshStandardMaterial color="#4b5563" roughness={0.45} metalness={0.7} />
            </mesh>
            <mesh position={[0, 0.7, 0.08]} rotation={[Math.PI * 0.32, 0, 0]}>
              <cylinderGeometry args={[0.5, 0.08, 0.14, 8]} />
              <meshStandardMaterial color="#e5e7eb" roughness={0.5} metalness={0.2} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
}
