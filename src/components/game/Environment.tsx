import { type MutableRefObject, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CROSS_HALF,
  DISTANT_BLOCKS,
  MAIN_HALF,
  OUT_CENTER,
  OUT_HALF,
  SIDEWALK_BLOCKS,
  STREET_CONFIG,
} from '../../game/cityLayout';
import {
  createAsphaltPlainTexture,
  createCurbTexture,
  createGroundTexture,
  createRoadTexture,
  createSidewalkTexture,
} from '../../game/textures';
import type { TimeOfDay } from '../../game/types';
import { isTouchCapable } from '../../game/webgl';

interface EnvironmentProps {
  timeOfDay: TimeOfDay;
  playerPosRef: MutableRefObject<THREE.Vector3>;
}

const SKY_VERTEX_SHADER = `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAGMENT_SHADER = `
  uniform vec3 uTopColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  varying vec3 vWorldPos;

  void main() {
    vec3 dir = normalize(vWorldPos);
    float h = clamp(dir.y, 0.0, 1.0);
    vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
    col = mix(col, uTopColor, smoothstep(0.24, 0.85, h));

    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    col += uSunColor * pow(sunDot, 220.0) * 1.15;
    col += uSunColor * pow(sunDot, 12.0) * 0.24;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function Environment({ timeOfDay, playerPosRef }: EnvironmentProps) {
  const { gl, scene } = useThree();
  const isSunset = timeOfDay === 'sunset';
  const sunLightRef = useRef<THREE.DirectionalLight>(null);
  const sunTargetRef = useRef<THREE.Object3D>(new THREE.Object3D());

  const anisotropy = useMemo(
    () => Math.min(gl.capabilities.getMaxAnisotropy(), 8),
    [gl],
  );
  const shadowSize = useMemo(() => (isTouchCapable() ? 1024 : 2048), []);

  // Studio PMREM reflection environment for metallic poles, shutters, cars, and glass
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    return () => {
      scene.environment = null;
      envTarget.dispose();
    };
  }, [gl, scene]);

  // Attach reusable directional light target to scene
  useEffect(() => {
    const target = sunTargetRef.current;
    scene.add(target);
    if (sunLightRef.current) {
      sunLightRef.current.target = target;
    }
    return () => {
      scene.remove(target);
    };
  }, [scene]);

  const textures = useMemo(() => {
    return {
      roadMain: createRoadTexture(18, anisotropy),
      roadCross: createRoadTexture(18, anisotropy),
      asphaltPlain: createAsphaltPlainTexture(anisotropy),
      sidewalkInner: createSidewalkTexture(7, 7, anisotropy),
      sidewalkOuterH: createSidewalkTexture(24, 3, anisotropy),
      sidewalkOuterV: createSidewalkTexture(3, 18, anisotropy),
      curbH: createCurbTexture(18, anisotropy),
      curbV: createCurbTexture(18, anisotropy),
      ground: createGroundTexture(anisotropy),
    };
  }, [anisotropy]);

  useEffect(() => {
    return () => {
      Object.values(textures).forEach((t) => t.dispose());
    };
  }, [textures]);

  const palette = useMemo(
    () =>
      isSunset
        ? {
            fogColor: '#e9ad76',
            topColor: '#2d4e78',
            midColor: '#cf7d54',
            horizonColor: '#f2ba7a',
            sunColor: '#ffd48a',
            sunOffset: [-48, 28, -56] as [number, number, number],
            keyColor: '#ffbe7a',
            keyIntensity: 2.35,
            hemiSky: '#a89ec9',
            hemiGround: '#8d5b3e',
            hemiIntensity: 0.92,
            ambientIntensity: 0.3,
            rimColor: '#7da1d4',
            rimIntensity: 0.42,
            hillColor: '#7c6252',
            farHillColor: '#9c7862',
          }
        : {
            fogColor: '#dce6df',
            topColor: '#3f84c5',
            midColor: '#8ec2e2',
            horizonColor: '#e6e8d9',
            sunColor: '#fff3c4',
            sunOffset: [-38, 56, -26] as [number, number, number],
            keyColor: '#fff1d2',
            keyIntensity: 2.45,
            hemiSky: '#98cbec',
            hemiGround: '#9f825b',
            hemiIntensity: 0.95,
            ambientIntensity: 0.32,
            rimColor: '#c4def5',
            rimIntensity: 0.35,
            hillColor: '#7f9174',
            farHillColor: '#9ba898',
          },
    [isSunset],
  );

  // Follow player with directional shadow frustum (snapped to 1m grid to avoid shadow shimmer)
  useFrame(() => {
    const light = sunLightRef.current;
    if (!light) return;
    const snapX = Math.round(playerPosRef.current.x);
    const snapZ = Math.round(playerPosRef.current.z);
    sunTargetRef.current.position.set(snapX, 0, snapZ);
    light.position.set(
      snapX + palette.sunOffset[0],
      palette.sunOffset[1],
      snapZ + palette.sunOffset[2],
    );
  });

  const skyMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SKY_VERTEX_SHADER,
        fragmentShader: SKY_FRAGMENT_SHADER,
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTopColor: { value: new THREE.Color('#3f84c5') },
          uMidColor: { value: new THREE.Color('#8ec2e2') },
          uHorizonColor: { value: new THREE.Color('#e6e8d9') },
          uSunDir: { value: new THREE.Vector3(-38, 56, -26) },
          uSunColor: { value: new THREE.Color('#fff3c4') },
        },
      }),
    [],
  );

  useEffect(() => {
    skyMaterial.uniforms.uTopColor.value.set(palette.topColor);
    skyMaterial.uniforms.uMidColor.value.set(palette.midColor);
    skyMaterial.uniforms.uHorizonColor.value.set(palette.horizonColor);
    skyMaterial.uniforms.uSunDir.value.set(...palette.sunOffset);
    skyMaterial.uniforms.uSunColor.value.set(palette.sunColor);
  }, [palette, skyMaterial]);

  useEffect(() => () => skyMaterial.dispose(), [skyMaterial]);

  const clouds = useMemo(
    () => [
      { x: -58, y: 52, z: -86, s: 1.6 },
      { x: 22, y: 56, z: -102, s: 2.0 },
      { x: 74, y: 48, z: -56, s: 1.4 },
      { x: -78, y: 50, z: 18, s: 1.7 },
      { x: 46, y: 54, z: 68, s: 1.5 },
    ],
    [],
  );

  const hills = useMemo(
    () => [
      { x: -86, z: -158, r: 58, h: 30, color: palette.hillColor },
      { x: 0, z: -175, r: 74, h: 38, color: palette.farHillColor },
      { x: 92, z: -162, r: 62, h: 28, color: palette.hillColor },
      { x: -148, z: -42, r: 66, h: 28, color: palette.farHillColor },
      { x: 146, z: -36, r: 68, h: 26, color: palette.farHillColor },
      { x: -42, z: 168, r: 68, h: 26, color: palette.farHillColor },
      { x: 68, z: 162, r: 58, h: 24, color: palette.hillColor },
    ],
    [palette.hillColor, palette.farHillColor],
  );

  // All 9 four-way intersections across the 3x3 Jabalpur road grid
  const intersections = useMemo(
    () => [
      { x: 0, z: 0, w: MAIN_HALF * 2 + 0.2, d: CROSS_HALF * 2 + 0.2, isMain: true },
      { x: -OUT_CENTER, z: 0, w: OUT_HALF * 2 + 0.2, d: CROSS_HALF * 2 + 0.2, isMain: false },
      { x: OUT_CENTER, z: 0, w: OUT_HALF * 2 + 0.2, d: CROSS_HALF * 2 + 0.2, isMain: false },
      { x: 0, z: -OUT_CENTER, w: MAIN_HALF * 2 + 0.2, d: OUT_HALF * 2 + 0.2, isMain: false },
      { x: 0, z: OUT_CENTER, w: MAIN_HALF * 2 + 0.2, d: OUT_HALF * 2 + 0.2, isMain: false },
      { x: -OUT_CENTER, z: -OUT_CENTER, w: OUT_HALF * 2 + 0.2, d: OUT_HALF * 2 + 0.2, isMain: false },
      { x: OUT_CENTER, z: -OUT_CENTER, w: OUT_HALF * 2 + 0.2, d: OUT_HALF * 2 + 0.2, isMain: false },
      { x: -OUT_CENTER, z: OUT_CENTER, w: OUT_HALF * 2 + 0.2, d: OUT_HALF * 2 + 0.2, isMain: false },
      { x: OUT_CENTER, z: OUT_CENTER, w: OUT_HALF * 2 + 0.2, d: OUT_HALF * 2 + 0.2, isMain: false },
    ],
    [],
  );

  const zebraOffsetsMain = useMemo(() => [-5.4, -4.2, -3.0, -1.8, -0.6, 0.6, 1.8, 3.0, 4.2, 5.4], []);
  const zebraOffsetsCross = useMemo(() => [-4.8, -3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6, 4.8], []);

  const { sidewalkHeight, mainRoadWidth, crossMainRoadWidth, outerRoadWidth, playableLimit } =
    STREET_CONFIG;
  const roadLen = 148;

  return (
    <group name="jabalpur-environment">
      {/* Horizon-matched sky background & exponential distance fog */}
      <color attach="background" args={[palette.horizonColor]} />
      <fog attach="fog" args={[palette.fogColor, 76, 205]} />

      {/* Sky dome */}
      <mesh name="sky-dome" scale={[270, 270, 270]} material={skyMaterial}>
        <sphereGeometry args={[1, 24, 16]} />
      </mesh>

      {/* Stylized low-poly clouds */}
      <group name="clouds">
        {clouds.map((c, idx) => (
          <group key={idx} position={[c.x, c.y, c.z]} scale={[c.s, c.s * 0.44, c.s * 0.8]}>
            <mesh>
              <dodecahedronGeometry args={[6, 0]} />
              <meshStandardMaterial color={isSunset ? '#fde1be' : '#f7f7f2'} roughness={0.95} />
            </mesh>
            <mesh position={[5.2, -0.8, 1.2]}>
              <dodecahedronGeometry args={[4.4, 0]} />
              <meshStandardMaterial color={isSunset ? '#f7cda3' : '#eceee8'} roughness={0.95} />
            </mesh>
            <mesh position={[-4.8, -1.0, -0.6]}>
              <dodecahedronGeometry args={[4.0, 0]} />
              <meshStandardMaterial color={isSunset ? '#f7cda3' : '#eceee8'} roughness={0.95} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Warm/cool lighting rig with player-tracking directional shadow camera */}
      <ambientLight intensity={palette.ambientIntensity} color={isSunset ? '#ffd8b0' : '#ffffff'} />
      <hemisphereLight
        args={[palette.hemiSky, palette.hemiGround, palette.hemiIntensity]}
        position={[0, 70, 0]}
      />
      <directionalLight
        ref={sunLightRef}
        position={palette.sunOffset}
        intensity={palette.keyIntensity}
        color={palette.keyColor}
        castShadow
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-left={-44}
        shadow-camera-right={44}
        shadow-camera-top={44}
        shadow-camera-bottom={-44}
        shadow-camera-near={8}
        shadow-camera-far={160}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
      />
      <directionalLight
        position={[32, 22, 36]}
        intensity={palette.rimIntensity}
        color={palette.rimColor}
      />

      {/* World physics ground plane + hard outer perimeter containment walls */}
      <RigidBody type="fixed" colliders={false} name="world-ground-physics">
        <CuboidCollider args={[180, 0.5, 180]} position={[0, -0.5, 0]} friction={1.1} />
        <CuboidCollider args={[0.6, 4, 80]} position={[-(playableLimit + 0.6), 4, 0]} />
        <CuboidCollider args={[0.6, 4, 80]} position={[playableLimit + 0.6, 4, 0]} />
        <CuboidCollider args={[80, 4, 0.6]} position={[0, 4, -(playableLimit + 0.6)]} />
        <CuboidCollider args={[80, 4, 0.6]} position={[0, 4, playableLimit + 0.6]} />
      </RigidBody>

      {/* Sun-baked outer ground extending into fog */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[STREET_CONFIG.visualWorldSize, STREET_CONFIG.visualWorldSize]} />
        <meshStandardMaterial
          map={textures.ground}
          roughness={0.95}
          color={isSunset ? '#c6ad8e' : '#b7b398'}
        />
      </mesh>

      {/* CONNECTED 3x3 ROAD NETWORK */}
      {/* North-South roads (along Z) */}
      {[
        { x: 0, w: mainRoadWidth },
        { x: -OUT_CENTER, w: outerRoadWidth },
        { x: OUT_CENTER, w: outerRoadWidth },
      ].map((r) => (
        <mesh
          key={`ns-${r.x}`}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[r.x, 0.005, 0]}
          receiveShadow
        >
          <planeGeometry args={[r.w, roadLen]} />
          <meshStandardMaterial map={textures.roadMain} roughness={0.86} metalness={0.04} />
        </mesh>
      ))}

      {/* East-West roads (along X) */}
      {[
        { z: 0, w: crossMainRoadWidth },
        { z: -OUT_CENTER, w: outerRoadWidth },
        { z: OUT_CENTER, w: outerRoadWidth },
      ].map((r) => (
        <mesh
          key={`ew-${r.z}`}
          rotation={[-Math.PI / 2, 0, Math.PI / 2]}
          position={[0, 0.008, r.z]}
          receiveShadow
        >
          <planeGeometry args={[r.w, roadLen]} />
          <meshStandardMaterial map={textures.roadCross} roughness={0.86} metalness={0.04} />
        </mesh>
      ))}

      {/* Clean asphalt pads over all 9 intersections (no overlapping lane stripes) */}
      {intersections.map((box, idx) => (
        <group key={`int-${idx}`} position={[box.x, 0.012, box.z]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[box.w, box.d]} />
            <meshStandardMaterial map={textures.asphaltPlain} roughness={0.86} metalness={0.04} />
          </mesh>

          {/* Subtle yellow-white chowk roundabout marking at central Rani Durgavati Chowk */}
          {box.isMain && (
            <group position={[0, 0.005, 0]}>
              <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[1.95, 2.32, 20]} />
                <meshStandardMaterial color="#eab308" roughness={0.8} polygonOffset polygonOffsetFactor={-1} />
              </mesh>
              <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[1.92, 20]} />
                <meshStandardMaterial color="#57534e" roughness={0.9} />
              </mesh>
              {/* Small low-poly monument pedestal at center */}
              <mesh position={[0, 0.22, 0]} receiveShadow castShadow>
                <cylinderGeometry args={[1.4, 1.55, 0.44, 12]} />
                <meshStandardMaterial color="#d6cfc2" roughness={0.88} />
              </mesh>
              <mesh position={[0, 0.56, 0]} castShadow>
                <cylinderGeometry args={[0.9, 1.1, 0.24, 10]} />
                <meshStandardMaterial color="#a89f91" roughness={0.86} />
              </mesh>
              <mesh position={[0, 0.72, 0]}>
                <dodecahedronGeometry args={[0.62, 0]} />
                <meshStandardMaterial color="#3f7a38" roughness={0.88} flatShading />
              </mesh>
            </group>
          )}
        </group>
      ))}

      {/* 4-Way Zebra Crossings at central Rani Durgavati Chowk */}
      <group name="central-crosswalks" position={[0, 0.017, 0]}>
        {[-8.2, 8.2].map((zOff) =>
          zebraOffsetsMain.map((xOff, i) => (
            <mesh key={`cz-ns-${zOff}-${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[xOff, 0, zOff]}>
              <planeGeometry args={[0.56, 3.0]} />
              <meshStandardMaterial color="#ece7da" roughness={0.82} polygonOffset polygonOffsetFactor={-1} />
            </mesh>
          )),
        )}
        {[-8.8, 8.8].map((xOff) =>
          zebraOffsetsCross.map((zOff, i) => (
            <mesh key={`cz-ew-${xOff}-${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[xOff, 0, zOff]}>
              <planeGeometry args={[3.0, 0.56]} />
              <meshStandardMaterial color="#ece7da" roughness={0.82} polygonOffset polygonOffsetFactor={-1} />
            </mesh>
          )),
        )}
      </group>

      {/* Raised paved sidewalks for all 4 inner city blocks + outer framing strips */}
      {SIDEWALK_BLOCKS.map((blk) => {
        const isInner = blk.id.startsWith('sw_') && blk.id.length === 5;
        const tex = isInner
          ? textures.sidewalkInner
          : blk.width > blk.depth
            ? textures.sidewalkOuterH
            : textures.sidewalkOuterV;
        return (
          <group key={blk.id} name={blk.id}>
            <mesh position={[blk.x, sidewalkHeight / 2, blk.z]} receiveShadow>
              <boxGeometry args={[blk.width, sidewalkHeight, blk.depth]} />
              <meshStandardMaterial map={tex} roughness={0.9} metalness={0.02} />
            </mesh>

            {/* Painted yellow-and-black Indian curb wrapping the 4 sides of each inner city block */}
            {isInner && (
              <>
                <mesh position={[blk.x, sidewalkHeight / 2 + 0.014, blk.z - blk.depth / 2 + 0.13]} receiveShadow>
                  <boxGeometry args={[blk.width, sidewalkHeight + 0.028, 0.26]} />
                  <meshStandardMaterial map={textures.curbH} roughness={0.84} />
                </mesh>
                <mesh position={[blk.x, sidewalkHeight / 2 + 0.014, blk.z + blk.depth / 2 - 0.13]} receiveShadow>
                  <boxGeometry args={[blk.width, sidewalkHeight + 0.028, 0.26]} />
                  <meshStandardMaterial map={textures.curbH} roughness={0.84} />
                </mesh>
                <mesh position={[blk.x - blk.width / 2 + 0.13, sidewalkHeight / 2 + 0.014, blk.z]} receiveShadow>
                  <boxGeometry args={[0.26, sidewalkHeight + 0.028, blk.depth]} />
                  <meshStandardMaterial map={textures.curbV} roughness={0.84} />
                </mesh>
                <mesh position={[blk.x + blk.width / 2 - 0.13, sidewalkHeight / 2 + 0.014, blk.z]} receiveShadow>
                  <boxGeometry args={[0.26, sidewalkHeight + 0.028, blk.depth]} />
                  <meshStandardMaterial map={textures.curbV} roughness={0.84} />
                </mesh>
              </>
            )}
          </group>
        );
      })}

      {/* Distant low-poly Jabalpur skyline silhouettes */}
      <group name="distant-city">
        {DISTANT_BLOCKS.map((blk, i) => (
          <mesh key={i} position={[blk.x, blk.h / 2, blk.z]}>
            <boxGeometry args={[blk.w, blk.h, blk.d]} />
            <meshStandardMaterial color={blk.color} roughness={0.95} />
          </mesh>
        ))}
      </group>

      {/* Low-poly Madan Mahal hills around horizon */}
      <group name="distant-hills">
        {hills.map((h, i) => (
          <mesh key={i} position={[h.x, h.h * 0.28, h.z]}>
            <coneGeometry args={[h.r, h.h, 7]} />
            <meshStandardMaterial color={h.color} roughness={0.98} flatShading />
          </mesh>
        ))}
      </group>
    </group>
  );
}
