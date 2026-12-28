import { type MutableRefObject, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SIGNAL_CONFIGS, TRAFFIC_SIGNAL_POLES } from '../../../game/cityLife/trafficData';
import type { LiveSignalMap, SignalColor, TrafficSignalPoleSpec } from '../../../game/cityLife/types';

interface TrafficSignalsProps {
  signalStateRef: MutableRefObject<LiveSignalMap>;
}

const COLOR_HEX: Record<SignalColor, string> = {
  red: '#ef4444',
  amber: '#f59e0b',
  green: '#22c55e',
};

function SignalPole({
  spec,
  signalStateRef,
}: {
  spec: TrafficSignalPoleSpec;
  signalStateRef: MutableRefObject<LiveSignalMap>;
}) {
  const redRef = useRef<THREE.MeshStandardMaterial>(null);
  const amberRef = useRef<THREE.MeshStandardMaterial>(null);
  const greenRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(() => {
    const state = signalStateRef.current[spec.signalId];
    const active: SignalColor = state
      ? spec.axis === 'A'
        ? state.colorA
        : state.colorB
      : 'green';

    if (redRef.current) {
      redRef.current.emissiveIntensity = active === 'red' ? 2.6 : 0.06;
      redRef.current.color.set(active === 'red' ? '#ff4444' : '#3f1515');
    }
    if (amberRef.current) {
      amberRef.current.emissiveIntensity = active === 'amber' ? 2.4 : 0.06;
      amberRef.current.color.set(active === 'amber' ? '#ffba33' : '#402c12');
    }
    if (greenRef.current) {
      greenRef.current.emissiveIntensity = active === 'green' ? 2.4 : 0.06;
      greenRef.current.color.set(active === 'green' ? '#38e878' : '#133822');
    }
  });

  return (
    <group name={spec.id} position={[spec.x, 0, spec.z]} rotation={[0, spec.rotationY, 0]}>
      {/* Concrete plinth base */}
      <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.42, 0.44, 0.42]} />
        <meshStandardMaterial color="#a8a29e" roughness={0.9} />
      </mesh>
      {/* Black & yellow striped Indian traffic pole */}
      <mesh position={[0, 2.35, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.095, 4.1, 8]} />
        <meshStandardMaterial color="#27272a" roughness={0.5} metalness={0.62} />
      </mesh>
      <mesh position={[0, 1.35, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 0.45, 8]} />
        <meshStandardMaterial color="#eab308" roughness={0.6} />
      </mesh>
      {/* Signal head housing */}
      <mesh position={[0, 4.1, 0.14]} castShadow>
        <boxGeometry args={[0.46, 1.24, 0.34]} />
        <meshStandardMaterial color="#18181b" roughness={0.45} metalness={0.55} />
      </mesh>
      {/* Red, Amber, Green glowing lenses */}
      <mesh position={[0, 4.46, 0.32]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.13, 0.13, 0.05, 12]} />
        <meshStandardMaterial
          ref={redRef}
          color={COLOR_HEX.red}
          emissive="#ef4444"
          emissiveIntensity={0.08}
          roughness={0.2}
        />
      </mesh>
      <mesh position={[0, 4.1, 0.32]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.13, 0.13, 0.05, 12]} />
        <meshStandardMaterial
          ref={amberRef}
          color={COLOR_HEX.amber}
          emissive="#f59e0b"
          emissiveIntensity={0.08}
          roughness={0.2}
        />
      </mesh>
      <mesh position={[0, 3.74, 0.32]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.13, 0.13, 0.05, 12]} />
        <meshStandardMaterial
          ref={greenRef}
          color={COLOR_HEX.green}
          emissive="#22c55e"
          emissiveIntensity={2.4}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
}

/**
 * Synchronized city-wide traffic signal controller updating all intersection lights
 * inside a single zero-allocation useFrame loop.
 */
export function TrafficSignals({ signalStateRef }: TrafficSignalsProps) {
  useFrame(({ clock }) => {
    const tNow = clock.elapsedTime;
    const map = signalStateRef.current;

    for (const cfg of SIGNAL_CONFIGS) {
      const halfCycle = cfg.greenDuration + cfg.amberDuration;
      const fullCycle = halfCycle * 2;
      const localT = (tNow + cfg.offsetSec) % fullCycle;

      let colorA: SignalColor = 'red';
      let colorB: SignalColor = 'red';

      if (localT < cfg.greenDuration) {
        colorA = 'green';
        colorB = 'red';
      } else if (localT < halfCycle) {
        colorA = 'amber';
        colorB = 'red';
      } else if (localT < halfCycle + cfg.greenDuration) {
        colorA = 'red';
        colorB = 'green';
      } else {
        colorA = 'red';
        colorB = 'amber';
      }

      const existing = map[cfg.id];
      if (existing) {
        existing.colorA = colorA;
        existing.colorB = colorB;
        existing.timer = localT;
      } else {
        map[cfg.id] = { colorA, colorB, timer: localT };
      }
    }
  });

  return (
    <group name="jabalpur-traffic-signals">
      {TRAFFIC_SIGNAL_POLES.map((pole) => (
        <SignalPole key={pole.id} spec={pole} signalStateRef={signalStateRef} />
      ))}
    </group>
  );
}
