import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { TimeOfDay } from '../../../game/types';

export interface MotorcycleModelHandle {
  leanGroup: THREE.Group | null;
  frontForkGroup: THREE.Group | null;
  frontWheelGroup: THREE.Group | null;
  rearWheelGroup: THREE.Group | null;
  brakeLightMat: THREE.MeshStandardMaterial | null;
}

interface MotorcycleModelProps {
  isOccupied: boolean;
  timeOfDay: TimeOfDay;
}

/**
 * Properly proportioned low-poly Indian street motorcycle (Splendor / Pulsar inspired).
 * Local +Z is FORWARD, +Y is UP, y = 0 sits flush at the bottom of both rubber tires!
 * Wheel radius = 0.34m -> wheel centers at y = 0.34m.
 * Wheelbase = 1.44m -> rear z = -0.72m, front z = +0.72m.
 */
export const MotorcycleModel = forwardRef<MotorcycleModelHandle, MotorcycleModelProps>(
  function MotorcycleModel({ isOccupied, timeOfDay }, ref) {
    const leanGroupRef = useRef<THREE.Group>(null);
    const frontForkRef = useRef<THREE.Group>(null);
    const frontWheelRef = useRef<THREE.Group>(null);
    const rearWheelRef = useRef<THREE.Group>(null);
    const brakeLightMatRef = useRef<THREE.MeshStandardMaterial>(null);

    const isSunset = timeOfDay === 'sunset';
    const isNight = timeOfDay === 'night';
    const isLit = isSunset || isNight;

    // Procedural MP-20 Jabalpur number plate texture
    const plateTex = useMemo(() => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 64;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, 128, 64);
      ctx.strokeStyle = '#1f2937';
      ctx.lineWidth = 4;
      ctx.strokeRect(3, 3, 122, 58);
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(6, 6, 16, 52);
      ctx.fillStyle = '#111827';
      ctx.font = 'bold 20px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('MP20', 70, 28);
      ctx.fillText('JB 07', 70, 50);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      return tex;
    }, []);

    // Soft radial ground contact shadow
    const shadowTex = useMemo(() => {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      const ctx = c.getContext('2d')!;
      const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
      g.addColorStop(0, 'rgba(0,0,0,0.48)');
      g.addColorStop(0.65, 'rgba(0,0,0,0.18)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
      const tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    }, []);

    useEffect(() => {
      return () => {
        plateTex.dispose();
        shadowTex.dispose();
      };
    }, [plateTex, shadowTex]);

    useImperativeHandle(ref, () => ({
      get leanGroup() {
        return leanGroupRef.current;
      },
      get frontForkGroup() {
        return frontForkRef.current;
      },
      get frontWheelGroup() {
        return frontWheelRef.current;
      },
      get rearWheelGroup() {
        return rearWheelRef.current;
      },
      get brakeLightMat() {
        return brakeLightMatRef.current;
      },
    }));

    return (
      <group name="indian-motorcycle-model">
        {/* Grounded contact shadow directly beneath bike */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, 0]}>
          <planeGeometry args={[1.3, 2.55]} />
          <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.78} />
        </mesh>

        {/* Lean/pitch dynamic visual group pivoted near tire contact line */}
        <group ref={leanGroupRef} position={[0, 0, 0]}>
          {/* === REAR WHEEL (centered at y = 0.34, z = -0.72) === */}
          <group ref={rearWheelRef} position={[0, 0.34, -0.72]}>
            {/* Rubber tire */}
            <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
              <torusGeometry args={[0.255, 0.085, 8, 18]} />
              <meshStandardMaterial color="#1f2023" roughness={0.9} metalness={0.05} />
            </mesh>
            {/* Alloy rim ring */}
            <mesh rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.195, 0.022, 6, 16]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.82} />
            </mesh>
            {/* Hub */}
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.07, 0.07, 0.14, 8]} />
              <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.75} />
            </mesh>
            {/* 5 visible spoke bars so wheel spin reads unmistakably */}
            {[0, 1, 2, 3, 4].map((s) => (
              <mesh key={s} rotation={[(s * Math.PI) / 2.5, 0, 0]}>
                <boxGeometry args={[0.03, 0.39, 0.03]} />
                <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.8} />
              </mesh>
            ))}
          </group>

          {/* === REAR SWINGARM & MUDGUARD === */}
          {[-0.12, 0.12].map((sx, i) => (
            <mesh key={i} position={[sx, 0.36, -0.45]} castShadow>
              <boxGeometry args={[0.04, 0.06, 0.62]} />
              <meshStandardMaterial color="#27272a" roughness={0.5} metalness={0.65} />
            </mesh>
          ))}
          <mesh position={[0, 0.72, -0.78]} rotation={[-0.45, 0, 0]} castShadow>
            <boxGeometry args={[0.21, 0.05, 0.56]} />
            <meshStandardMaterial color="#18181b" roughness={0.6} metalness={0.25} />
          </mesh>

          {/* Rear shock absorbers */}
          {[-0.14, 0.14].map((sx, i) => (
            <mesh key={i} position={[sx, 0.54, -0.58]} rotation={[-0.32, 0, 0]}>
              <cylinderGeometry args={[0.028, 0.028, 0.44, 6]} />
              <meshStandardMaterial color="#dc2626" roughness={0.35} metalness={0.6} />
            </mesh>
          ))}

          {/* === CHASSIS FRAME & ENGINE BLOCK === */}
          <mesh position={[0, 0.48, -0.02]} castShadow>
            <boxGeometry args={[0.26, 0.34, 0.58]} />
            <meshStandardMaterial color="#2b2e33" roughness={0.52} metalness={0.68} />
          </mesh>
          {/* Engine cooling fin silver accent */}
          <mesh position={[0, 0.5, 0.06]}>
            <boxGeometry args={[0.31, 0.18, 0.24]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.82} />
          </mesh>
          {/* Main spine frame */}
          <mesh position={[0, 0.68, 0.02]} rotation={[0.18, 0, 0]}>
            <boxGeometry args={[0.14, 0.1, 0.92]} />
            <meshStandardMaterial color="#1c1917" roughness={0.5} metalness={0.65} />
          </mesh>

          {/* Chrome side exhaust muffler */}
          <group position={[0.19, 0.34, -0.34]}>
            <mesh rotation={[Math.PI / 2 - 0.14, 0, 0]} castShadow>
              <cylinderGeometry args={[0.052, 0.044, 0.88, 8]} />
              <meshStandardMaterial color="#d4d4d8" roughness={0.22} metalness={0.92} />
            </mesh>
            <mesh position={[0, 0.07, -0.44]} rotation={[Math.PI / 2 - 0.14, 0, 0]}>
              <cylinderGeometry args={[0.046, 0.055, 0.08, 8]} />
              <meshStandardMaterial color="#27272a" roughness={0.45} metalness={0.7} />
            </mesh>
          </group>

          {/* Foot pegs */}
          {[-0.24, 0.24].map((fx, i) => (
            <mesh key={i} position={[fx, 0.32, -0.05]}>
              <boxGeometry args={[0.2, 0.04, 0.06]} />
              <meshStandardMaterial color="#18181b" roughness={0.85} />
            </mesh>
          ))}

          {/* === SCULPTED CRIMSON/BLACK FUEL TANK === */}
          <group position={[0, 0.83, 0.24]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.38, 0.26, 0.56]} />
              <meshStandardMaterial color="#b91c1c" roughness={0.28} metalness={0.42} />
            </mesh>
            {/* Tank top bevel ridge */}
            <mesh position={[0, 0.14, -0.02]} castShadow>
              <boxGeometry args={[0.28, 0.08, 0.44]} />
              <meshStandardMaterial color="#991b1b" roughness={0.26} metalness={0.45} />
            </mesh>
            {/* Subtle sport decal stripes */}
            {[-0.195, 0.195].map((sx, i) => (
              <mesh key={i} position={[sx, 0.01, 0.02]}>
                <boxGeometry args={[0.015, 0.06, 0.42]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.35} />
              </mesh>
            ))}
            {/* Chrome fuel cap */}
            <mesh position={[0, 0.185, 0.06]}>
              <cylinderGeometry args={[0.055, 0.06, 0.025, 8]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.25} metalness={0.9} />
            </mesh>
          </group>

          {/* === SCULPTED COMMUTER SEAT === */}
          <mesh position={[0, 0.77, -0.34]} castShadow receiveShadow>
            <boxGeometry args={[0.3, 0.12, 0.68]} />
            <meshStandardMaterial color="#1f1f22" roughness={0.88} />
          </mesh>
          {/* Side body fairings below seat */}
          <mesh position={[0, 0.62, -0.26]} castShadow>
            <boxGeometry args={[0.32, 0.18, 0.42]} />
            <meshStandardMaterial color="#991b1b" roughness={0.32} metalness={0.38} />
          </mesh>

          {/* Rear tail cowl + grab rail */}
          <mesh position={[0, 0.82, -0.78]} rotation={[-0.16, 0, 0]} castShadow>
            <boxGeometry args={[0.26, 0.14, 0.3]} />
            <meshStandardMaterial color="#b91c1c" roughness={0.3} metalness={0.4} />
          </mesh>
          {/* Pillion grab rail */}
          <mesh position={[0, 0.89, -0.88]}>
            <boxGeometry args={[0.3, 0.04, 0.18]} />
            <meshStandardMaterial color="#27272a" roughness={0.4} metalness={0.7} />
          </mesh>

          {/* === REAR BRAKE / TAIL LIGHT === */}
          <mesh position={[0, 0.82, -0.94]}>
            <boxGeometry args={[0.18, 0.09, 0.05]} />
            <meshStandardMaterial
              ref={brakeLightMatRef}
              color="#dc2626"
              emissive="#ef4444"
              emissiveIntensity={0.45}
              roughness={0.2}
            />
          </mesh>
          {/* Rear indicators */}
          {[-0.16, 0.16].map((ix, i) => (
            <mesh key={i} position={[ix, 0.78, -0.9]}>
              <boxGeometry args={[0.07, 0.05, 0.05]} />
              <meshStandardMaterial color="#f59e0b" roughness={0.3} />
            </mesh>
          ))}

          {/* Rear MP-20 Jabalpur license plate */}
          <mesh position={[0, 0.64, -0.96]} rotation={[-0.25, 0, 0]}>
            <boxGeometry args={[0.22, 0.11, 0.02]} />
            <meshStandardMaterial map={plateTex} roughness={0.55} />
          </mesh>

          {/* === FRONT STEERING FORK ASSEMBLY (pivots around Y for steering!) === */}
          <group ref={frontForkRef} position={[0, 0.34, 0.54]}>
            {/* Fork tubes angled up to triple clamp */}
            {[-0.13, 0.13].map((fx, i) => (
              <mesh key={i} position={[fx, 0.34, 0.08]} rotation={[-0.28, 0, 0]} castShadow>
                <cylinderGeometry args={[0.028, 0.032, 0.74, 8]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.86} />
              </mesh>
            ))}

            {/* Front mudguard */}
            <mesh position={[0, 0.39, 0.18]} rotation={[0.12, 0, 0]} castShadow>
              <boxGeometry args={[0.2, 0.05, 0.52]} />
              <meshStandardMaterial color="#b91c1c" roughness={0.32} metalness={0.38} />
            </mesh>

            {/* Triple clamp & instrument speedometer pod */}
            <mesh position={[0, 0.68, -0.02]}>
              <boxGeometry args={[0.3, 0.07, 0.14]} />
              <meshStandardMaterial color="#1f2937" roughness={0.45} metalness={0.7} />
            </mesh>
            <mesh position={[0, 0.74, 0.06]} rotation={[0.45, 0, 0]}>
              <boxGeometry args={[0.22, 0.09, 0.14]} />
              <meshStandardMaterial color="#18181b" roughness={0.4} metalness={0.5} />
            </mesh>

            {/* Handlebar tube + grips + mirrors */}
            <mesh position={[0, 0.74, -0.06]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.02, 0.02, 0.74, 6]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.28} metalness={0.85} />
            </mesh>
            {[-0.36, 0.36].map((gx, i) => (
              <mesh key={i} position={[gx, 0.74, -0.08]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.028, 0.028, 0.14, 6]} />
                <meshStandardMaterial color="#18181b" roughness={0.9} />
              </mesh>
            ))}
            {/* Rearview mirrors */}
            {[-0.28, 0.28].map((mx, i) => (
              <group key={i} position={[mx, 0.76, -0.05]}>
                <mesh position={[mx > 0 ? 0.03 : -0.03, 0.1, 0]} rotation={[0, 0, mx > 0 ? -0.3 : 0.3]}>
                  <cylinderGeometry args={[0.01, 0.01, 0.22, 5]} />
                  <meshStandardMaterial color="#27272a" roughness={0.4} metalness={0.75} />
                </mesh>
                <mesh position={[mx > 0 ? 0.07 : -0.07, 0.2, 0]}>
                  <boxGeometry args={[0.12, 0.08, 0.03]} />
                  <meshStandardMaterial color="#1f2937" roughness={0.3} metalness={0.75} />
                </mesh>
              </group>
            ))}

            {/* Classic round Indian commuter headlight + visor */}
            <group position={[0, 0.62, 0.18]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.115, 0.09, 0.16, 12]} />
                <meshStandardMaterial color="#18181b" roughness={0.38} metalness={0.55} />
              </mesh>
              <mesh position={[0, 0, 0.082]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.098, 0.098, 0.02, 12]} />
                <meshStandardMaterial
                  color="#fef9c3"
                  emissive="#fde68a"
                  emissiveIntensity={isNight ? 3.4 : isSunset ? 2.4 : 0.5}
                  roughness={0.15}
                />
              </mesh>
              {/* Soft ground-projected headlight beam cone at sunset/night (zero dynamic point lights) */}
              {isLit && (
                <mesh
                  position={[0, -0.58, 4.2]}
                  rotation={[-Math.PI / 2, 0, 0]}
                >
                  <coneGeometry args={[2.1, 8.2, 12, 1, true]} />
                  <meshBasicMaterial
                    color="#fff4c8"
                    transparent
                    opacity={isNight ? 0.22 : 0.09}
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                    side={THREE.DoubleSide}
                  />
                </mesh>
              )}
              {/* Small cowl visor above headlight */}
              <mesh position={[0, 0.11, -0.04]} rotation={[-0.45, 0, 0]}>
                <boxGeometry args={[0.24, 0.14, 0.04]} />
                <meshStandardMaterial color="#b91c1c" roughness={0.3} metalness={0.4} />
              </mesh>
            </group>

            {/* Front wheel (spins around local X inside steering fork!) */}
            <group ref={frontWheelRef} position={[0, 0, 0.18]}>
              <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
                <torusGeometry args={[0.255, 0.082, 8, 18]} />
                <meshStandardMaterial color="#1f2023" roughness={0.9} metalness={0.05} />
              </mesh>
              <mesh rotation={[0, Math.PI / 2, 0]}>
                <torusGeometry args={[0.195, 0.022, 6, 16]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.82} />
              </mesh>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.068, 0.068, 0.13, 8]} />
                <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.75} />
              </mesh>
              {[0, 1, 2, 3, 4].map((s) => (
                <mesh key={s} rotation={[(s * Math.PI) / 2.5, 0, 0]}>
                  <boxGeometry args={[0.03, 0.39, 0.03]} />
                  <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.8} />
                </mesh>
              ))}
            </group>
          </group>

          {/* === SEATED RIDER SILHOUETTE (matches Player outfit when riding!) === */}
          {isOccupied && (
            <group position={[0, 0.84, -0.22]} name="motorcycle-rider">
              {/* Pelvis */}
              <mesh position={[0, 0.06, 0]} castShadow>
                <boxGeometry args={[0.38, 0.16, 0.26]} />
                <meshStandardMaterial color="#2b4159" roughness={0.88} />
              </mesh>
              {/* Legs straddling tank onto pegs */}
              {[-0.22, 0.22].map((lx, i) => (
                <group key={i} position={[lx, 0, 0.06]}>
                  <mesh position={[0, -0.14, 0.14]} rotation={[-0.7, 0, 0]} castShadow>
                    <boxGeometry args={[0.17, 0.38, 0.18]} />
                    <meshStandardMaterial color="#2f4f73" roughness={0.86} />
                  </mesh>
                  <mesh position={[0, -0.38, 0.16]} rotation={[0.25, 0, 0]} castShadow>
                    <boxGeometry args={[0.15, 0.34, 0.16]} />
                    <meshStandardMaterial color="#294666" roughness={0.88} />
                  </mesh>
                  <mesh position={[0, -0.52, 0.22]}>
                    <boxGeometry args={[0.16, 0.1, 0.24]} />
                    <meshStandardMaterial color="#ecebe4" roughness={0.7} />
                  </mesh>
                </group>
              ))}
              {/* Torso leaned slightly forward toward handlebars */}
              <group position={[0, 0.14, 0.02]} rotation={[0.3, 0, 0]}>
                <mesh position={[0, 0.26, 0]} castShadow>
                  <boxGeometry args={[0.42, 0.48, 0.26]} />
                  <meshStandardMaterial color="#f1efe9" roughness={0.88} />
                </mesh>
                {/* Arms reaching onto grips */}
                {[-0.28, 0.28].map((ax, i) => (
                  <mesh
                    key={i}
                    position={[ax, 0.32, 0.3]}
                    rotation={[-1.08, 0, ax > 0 ? -0.16 : 0.16]}
                    castShadow
                  >
                    <boxGeometry args={[0.13, 0.56, 0.13]} />
                    <meshStandardMaterial color="#b47b50" roughness={0.78} />
                  </mesh>
                ))}
                {/* Neck & head with dark sunglasses */}
                <mesh position={[0, 0.56, 0]}>
                  <cylinderGeometry args={[0.08, 0.09, 0.12, 6]} />
                  <meshStandardMaterial color="#a66f46" roughness={0.78} />
                </mesh>
                <group position={[0, 0.72, 0.02]} rotation={[-0.24, 0, 0]}>
                  <mesh castShadow>
                    <boxGeometry args={[0.26, 0.28, 0.26]} />
                    <meshStandardMaterial color="#b47b50" roughness={0.76} />
                  </mesh>
                  <mesh position={[0, 0.11, -0.02]}>
                    <boxGeometry args={[0.28, 0.11, 0.28]} />
                    <meshStandardMaterial color="#1f1b18" roughness={0.92} />
                  </mesh>
                  <mesh position={[0, 0.02, 0.135]}>
                    <boxGeometry args={[0.2, 0.05, 0.02]} />
                    <meshStandardMaterial color="#18181b" roughness={0.25} metalness={0.65} />
                  </mesh>
                </group>
              </group>
            </group>
          )}
        </group>
      </group>
    );
  },
);
