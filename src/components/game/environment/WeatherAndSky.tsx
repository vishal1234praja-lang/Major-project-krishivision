import { type MutableRefObject, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  createSkyLightingSample,
  evaluateSkyAndLighting,
  getTimeOfDayBucket,
  type WorldEnvState,
} from '../../../game/environment/worldEnv';
import type { TimeOfDay } from '../../../game/types';
import { isTouchCapable } from '../../../game/webgl';

interface WeatherAndSkyProps {
  envStateRef: MutableRefObject<WorldEnvState>;
  viewerPosRef: MutableRefObject<THREE.Vector3>;
  onTimeBucketChange: (bucket: TimeOfDay) => void;
  paused?: boolean;
}

const SKY_VERTEX_SHADER = `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAGMENT_SHADER = `
  uniform vec3 uTopColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uNightFactor;
  uniform float uStarOpacity;
  uniform float uCloudFactor;
  varying vec3 vDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    vec3 dir = normalize(vDir);
    float h = clamp(dir.y, 0.0, 1.0);

    vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
    col = mix(col, uTopColor, smoothstep(0.24, 0.85, h));

    // Sun disk & warm atmospheric halo (dimmed by overcast clouds)
    vec3 sDir = normalize(uSunDir);
    float sunVis = (1.0 - uCloudFactor * 0.78) * smoothstep(-0.08, 0.08, sDir.y);
    float sunDot = max(dot(dir, sDir), 0.0);
    col += uSunColor * pow(sunDot, 260.0) * 1.45 * sunVis;
    col += uSunColor * pow(sunDot, 14.0) * 0.26 * sunVis;

    // Moon disk opposite the sun at night
    vec3 mDir = normalize(vec3(-sDir.x * 0.75, max(0.22, -sDir.y * 0.85), 0.42));
    float moonDot = max(dot(dir, mDir), 0.0);
    float moonVis = uNightFactor * (1.0 - uCloudFactor * 0.72) * smoothstep(0.0, 0.14, dir.y);
    col += vec3(0.86, 0.92, 1.0) * pow(moonDot, 420.0) * 1.25 * moonVis;
    col += vec3(0.45, 0.58, 0.82) * pow(moonDot, 22.0) * 0.16 * moonVis;

    // Crisp subtle starfield visible on clear nights
    if (uStarOpacity > 0.02 && h > 0.06) {
      vec2 grid = floor(dir.xz / max(h, 0.2) * 34.0);
      float rnd = hash(grid);
      if (rnd > 0.985) {
        float fade = smoothstep(0.06, 0.34, h);
        col += vec3(0.85, 0.9, 1.0) * ((rnd - 0.985) / 0.015) * uStarOpacity * fade;
      }
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

const _dummy = new THREE.Object3D();

interface RainDrop {
  ox: number;
  oy: number;
  oz: number;
  speed: number;
  len: number;
}

/**
 * Dynamic 24-hour day-night sky dome, sweeping sun/moon directional shadow light,
 * drifting weather-tinted clouds, atmospheric fog, storm lightning flashes,
 * and mobile-friendly instanced rain streaks.
 */
export function WeatherAndSky({
  envStateRef,
  viewerPosRef,
  onTimeBucketChange,
  paused = false,
}: WeatherAndSkyProps) {
  const { scene } = useThree();
  const sunLightRef = useRef<THREE.DirectionalLight>(null);
  const rimLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const ambientLightRef = useRef<THREE.AmbientLight>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const bgRef = useRef<THREE.Color>(null);
  const skyMeshRef = useRef<THREE.Mesh>(null);
  const cloudsGroupRef = useRef<THREE.Group>(null);
  const cloudMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const rainMeshRef = useRef<THREE.InstancedMesh>(null);
  const sunTargetRef = useRef<THREE.Object3D>(new THREE.Object3D());
  const sampleRef = useRef(createSkyLightingSample());
  const lastBucketRef = useRef<TimeOfDay>(getTimeOfDayBucket(envStateRef.current.clockHours));
  const lightningCooldownRef = useRef(6.5);

  const isMobile = useMemo(() => isTouchCapable(), []);
  const shadowSize = isMobile ? 1024 : 2048;
  const rainCount = isMobile ? 220 : 420;

  const rainDrops = useMemo<RainDrop[]>(() => {
    const arr: RainDrop[] = [];
    for (let i = 0; i < rainCount; i++) {
      arr.push({
        ox: (Math.random() - 0.5) * 48,
        oy: Math.random() * 24,
        oz: (Math.random() - 0.5) * 48,
        speed: 19 + Math.random() * 8,
        len: 0.72 + Math.random() * 0.55,
      });
    }
    return arr;
  }, [rainCount]);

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

  const skyMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SKY_VERTEX_SHADER,
        fragmentShader: SKY_FRAGMENT_SHADER,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uTopColor: { value: new THREE.Color('#3f84c5') },
          uMidColor: { value: new THREE.Color('#8ec2e2') },
          uHorizonColor: { value: new THREE.Color('#e6e8d9') },
          uSunDir: { value: new THREE.Vector3(-0.4, 0.78, -0.4) },
          uSunColor: { value: new THREE.Color('#fff3c4') },
          uNightFactor: { value: 0 },
          uStarOpacity: { value: 0 },
          uCloudFactor: { value: 0 },
        },
      }),
    [],
  );

  useEffect(() => () => skyMaterial.dispose(), [skyMaterial]);

  const clouds = useMemo(
    () => [
      { x: -84, y: 66, z: -118, s: 2.1 },
      { x: 26, y: 72, z: -142, s: 2.6 },
      { x: 112, y: 62, z: -74, s: 1.9 },
      { x: -120, y: 68, z: 36, s: 2.3 },
      { x: 68, y: 66, z: 108, s: 2.2 },
      { x: -18, y: 74, z: 128, s: 2.0 },
    ],
    [],
  );

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const env = envStateRef.current;

    // Advance 24-hour clock when unpaused
    if (!paused && env.clockSpeedHoursPerSec > 0) {
      env.clockHours = (env.clockHours + dt * env.clockSpeedHoursPerSec) % 24;
    }

    // Notify React only when crossing day <-> sunset <-> night threshold
    const bucket = getTimeOfDayBucket(env.clockHours);
    if (bucket !== lastBucketRef.current) {
      lastBucketRef.current = bucket;
      onTimeBucketChange(bucket);
    }

    // Heavy rain lightning flash scheduler
    if (env.weather === 'heavy_rain' && !paused) {
      lightningCooldownRef.current -= dt;
      if (lightningCooldownRef.current <= 0) {
        env.lightningFlash = 1.0;
        env.thunderSeq += 1;
        lightningCooldownRef.current = 7.5 + Math.random() * 10.5;
      }
    }
    if (env.lightningFlash > 0) {
      env.lightningFlash = Math.max(0, env.lightningFlash - dt * 2.6);
    }

    const s = sampleRef.current;
    evaluateSkyAndLighting(env.clockHours, env.weather, env.lightningFlash, s);

    // Smoothly damp weather factors so rain, fog & road wetness transition naturally
    env.nightFactor = THREE.MathUtils.damp(env.nightFactor, s.nightFactor, 5, dt);
    env.rainIntensity = THREE.MathUtils.damp(env.rainIntensity, s.targetRain, 3.2, dt);
    env.fogFactor = THREE.MathUtils.damp(env.fogFactor, s.targetFog, 2.2, dt);
    env.cloudFactor = THREE.MathUtils.damp(env.cloudFactor, s.targetCloud, 2.4, dt);
    env.roadWetness = THREE.MathUtils.damp(env.roadWetness, s.targetWetness, 1.4, dt);
    env.sunDir.copy(s.sunDir);

    // Update sky dome uniforms & follow viewer XZ so sky never clips
    skyMaterial.uniforms.uTopColor.value.copy(s.topColor);
    skyMaterial.uniforms.uMidColor.value.copy(s.midColor);
    skyMaterial.uniforms.uHorizonColor.value.copy(s.horizonColor);
    skyMaterial.uniforms.uSunDir.value.copy(s.sunDir);
    skyMaterial.uniforms.uSunColor.value.copy(s.sunColor);
    skyMaterial.uniforms.uNightFactor.value = env.nightFactor;
    skyMaterial.uniforms.uStarOpacity.value = s.starOpacity;
    skyMaterial.uniforms.uCloudFactor.value = env.cloudFactor;

    const viewer = viewerPosRef.current;
    if (skyMeshRef.current) {
      skyMeshRef.current.position.set(viewer.x, 0, viewer.z);
    }

    // Update background & exponential/linear distance fog
    if (bgRef.current) {
      bgRef.current.copy(s.fogColor);
    }
    if (fogRef.current) {
      fogRef.current.color.copy(s.fogColor);
      fogRef.current.near = THREE.MathUtils.damp(fogRef.current.near, s.fogNear, 2.2, dt);
      fogRef.current.far = THREE.MathUtils.damp(fogRef.current.far, s.fogFar, 2.2, dt);
    }

    // Update cloud tint & gentle drift
    if (cloudMatRef.current) {
      cloudMatRef.current.color.copy(s.cloudColor);
      cloudMatRef.current.opacity = s.cloudOpacity;
    }
    if (cloudsGroupRef.current) {
      const t = clock.elapsedTime;
      cloudsGroupRef.current.position.set(
        viewer.x + Math.sin(t * 0.015) * 28,
        0,
        viewer.z + Math.cos(t * 0.012) * 18,
      );
    }

    // Update lights smoothly (1 directional shadow caster + hemi + ambient + subtle rim)
    if (ambientLightRef.current) {
      ambientLightRef.current.color.copy(s.ambientColor);
      ambientLightRef.current.intensity = s.ambientIntensity;
    }
    if (hemiLightRef.current) {
      hemiLightRef.current.color.copy(s.hemiSky);
      hemiLightRef.current.groundColor.copy(s.hemiGround);
      hemiLightRef.current.intensity = s.hemiIntensity;
    }
    if (rimLightRef.current) {
      rimLightRef.current.intensity = s.rimIntensity;
    }
    if (sunLightRef.current) {
      const snapX = Math.round(viewer.x);
      const snapZ = Math.round(viewer.z);
      sunTargetRef.current.position.set(snapX, 0, snapZ);
      sunLightRef.current.position.set(
        snapX + s.lightDir.x * 76,
        Math.max(14, s.lightDir.y * 76),
        snapZ + s.lightDir.z * 76,
      );
      sunLightRef.current.color.copy(s.keyColor);
      sunLightRef.current.intensity = s.keyIntensity;
    }

    // Update instanced slanted rain streaks around active viewer
    const rainMesh = rainMeshRef.current;
    if (rainMesh) {
      const rInt = env.rainIntensity;
      rainMesh.visible = rInt > 0.04;
      if (rainMesh.visible) {
        const activeCount = Math.floor(rainCount * Math.min(1, rInt * 1.15));
        rainMesh.count = activeCount;
        const mat = rainMesh.material as THREE.MeshBasicMaterial;
        mat.opacity = 0.22 + rInt * 0.34;
        for (let i = 0; i < activeCount; i++) {
          const d = rainDrops[i];
          if (!paused) {
            d.oy -= d.speed * dt;
            d.ox += 2.2 * dt;
            if (d.oy < -1.5) {
              d.oy = 21 + Math.random() * 5;
              d.ox = (Math.random() - 0.5) * 48;
              d.oz = (Math.random() - 0.5) * 48;
            }
          }
          _dummy.position.set(viewer.x + d.ox, Math.max(0.2, viewer.y - 1) + d.oy, viewer.z + d.oz);
          _dummy.rotation.set(0, 0, -0.11);
          _dummy.scale.set(1, d.len * (0.85 + rInt * 0.45), 1);
          _dummy.updateMatrix();
          rainMesh.setMatrixAt(i, _dummy.matrix);
        }
        rainMesh.instanceMatrix.needsUpdate = true;
      }
    }
  });

  return (
    <group name="weather-and-sky-system">
      <color ref={bgRef} attach="background" args={['#dce6df']} />
      <fog ref={fogRef} attach="fog" args={['#dce6df', 195, 610]} />

      {/* Dynamic 24-hour Sky Dome with Sun, Moon & Stars */}
      <mesh
        ref={skyMeshRef}
        name="dynamic-sky-dome"
        scale={[860, 860, 860]}
        material={skyMaterial}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 24, 16]} />
      </mesh>

      {/* Low-poly drifting clouds tinted by time of day & weather */}
      <group ref={cloudsGroupRef} name="dynamic-clouds">
        {clouds.map((c, idx) => (
          <group key={idx} position={[c.x, c.y, c.z]} scale={[c.s, c.s * 0.42, c.s * 0.8]}>
            <mesh>
              <dodecahedronGeometry args={[6.2, 0]} />
              <meshStandardMaterial
                ref={idx === 0 ? cloudMatRef : undefined}
                color="#f7f7f2"
                roughness={0.95}
                transparent
                opacity={0.86}
              />
            </mesh>
            <mesh position={[5.2, -0.8, 1.2]}>
              <dodecahedronGeometry args={[4.4, 0]} />
              <meshStandardMaterial color="#e8ece9" roughness={0.95} transparent opacity={0.84} />
            </mesh>
            <mesh position={[-4.8, -1.0, -0.6]}>
              <dodecahedronGeometry args={[4.1, 0]} />
              <meshStandardMaterial color="#e8ece9" roughness={0.95} transparent opacity={0.84} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Efficient lighting rig: single snapped shadow-casting directional sun/moon light */}
      <ambientLight ref={ambientLightRef} intensity={0.34} color="#ffffff" />
      <hemisphereLight
        ref={hemiLightRef}
        args={['#98cbec', '#9f825b', 0.94]}
        position={[0, 75, 0]}
      />
      <directionalLight
        ref={sunLightRef}
        position={[-40, 58, -32]}
        intensity={2.45}
        color="#fff1d2"
        castShadow
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-left={-50}
        shadow-camera-right={50}
        shadow-camera-top={50}
        shadow-camera-bottom={-50}
        shadow-camera-near={8}
        shadow-camera-far={185}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
      />
      <directionalLight ref={rimLightRef} position={[38, 26, 42]} intensity={0.34} color="#c4def5" />

      {/* Mobile-friendly single draw-call instanced rain streaks */}
      <instancedMesh
        ref={rainMeshRef}
        args={[undefined, undefined, rainCount]}
        visible={false}
        frustumCulled={false}
      >
        <boxGeometry args={[0.024, 1.0, 0.024]} />
        <meshBasicMaterial
          color="#d8e6f3"
          transparent
          opacity={0.45}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
}
