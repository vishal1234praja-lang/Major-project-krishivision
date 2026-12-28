import { type MutableRefObject, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ROUTE_MAP, TRAFFIC_SPAWNS } from '../../../game/cityLife/trafficData';
import {
  buildTrafficVehicle,
  type BuiltTrafficVehicle,
  createTrafficAssetPool,
} from '../../../game/cityLife/trafficModels';
import type {
  LiveSignalMap,
  TrafficRoute,
  TrafficVehicleRuntime,
} from '../../../game/cityLife/types';
import type { WorldEnvState } from '../../../game/environment/worldEnv';
import type { TimeOfDay } from '../../../game/types';

interface TrafficSystemProps {
  signalStateRef: MutableRefObject<LiveSignalMap>;
  trafficRuntimeRef: MutableRefObject<TrafficVehicleRuntime[]>;
  pedestrianPositionsRef: MutableRefObject<Array<{ x: number; z: number; active: boolean }>>;
  viewerPosRef: MutableRefObject<THREE.Vector3>;
  timeOfDay: TimeOfDay;
  envStateRef?: MutableRefObject<WorldEnvState>;
}

interface SimVehicle {
  id: string;
  route: TrafficRoute;
  segIdx: number;
  segT: number;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  baseSpeed: number;
  isBraking: boolean;
  built: BuiltTrafficVehicle;
  runtime: TrafficVehicleRuntime;
}

const CULL_DISTANCE = 270;
const WHEEL_ANIM_DISTANCE = 160;

function shortestAngleDiff(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function getSegmentLen(route: TrafficRoute, idx: number): number {
  const n = route.waypoints.length;
  const a = route.waypoints[idx % n];
  const b = route.waypoints[(idx + 1) % n];
  return Math.hypot(b.x - a.x, b.z - a.z) || 0.001;
}

/**
 * AI-controlled Indian city traffic system running smoothly across all 5 Jabalpur districts.
 * Features left-hand road following, red/amber signal stopping, vehicle-to-vehicle safe spacing,
 * pedestrian & player yielding, brake-light emissives, wheel rotation, and distance culling.
 */
export function TrafficSystem({
  signalStateRef,
  trafficRuntimeRef,
  pedestrianPositionsRef,
  viewerPosRef,
  timeOfDay,
  envStateRef,
}: TrafficSystemProps) {
  const rootRef = useRef<THREE.Group>(null);
  const simRef = useRef<SimVehicle[]>([]);
  const isSunset = timeOfDay === 'sunset';
  const isNight = timeOfDay === 'night';
  const isLit = isSunset || isNight;
  const isSunsetRef = useRef(isLit);
  isSunsetRef.current = isLit;

  const pool = useMemo(() => createTrafficAssetPool(), []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    // Clean any existing children before building
    while (root.children.length > 0) {
      root.remove(root.children[0]);
    }

    const simList: SimVehicle[] = [];
    const runtimeList: TrafficVehicleRuntime[] = [];

    for (const sp of TRAFFIC_SPAWNS) {
      const route = ROUTE_MAP.get(sp.routeId);
      if (!route || route.waypoints.length < 2) continue;

      const built = buildTrafficVehicle(
        sp.kind,
        sp.primaryColor,
        sp.accentColor,
        pool,
        isSunsetRef.current,
      );
      built.group.name = sp.id;

      const n = route.waypoints.length;
      const idx = sp.startIndex % n;
      const a = route.waypoints[idx];
      const b = route.waypoints[(idx + 1) % n];
      const x = a.x + (b.x - a.x) * sp.startT;
      const z = a.z + (b.z - a.z) * sp.startT;
      const yaw = Math.atan2(b.x - a.x, b.z - a.z);

      built.group.position.set(x, 0, z);
      built.group.rotation.y = yaw;
      root.add(built.group);

      const runtime: TrafficVehicleRuntime = {
        id: sp.id,
        kind: sp.kind,
        x,
        z,
        yaw,
        speed: sp.baseSpeed * 0.7,
        halfLen: built.halfLen,
        halfWid: built.halfWid,
        isBraking: false,
        active: true,
      };
      runtimeList.push(runtime);

      simList.push({
        id: sp.id,
        route,
        segIdx: idx,
        segT: sp.startT,
        x,
        z,
        yaw,
        speed: sp.baseSpeed * 0.7,
        baseSpeed: Math.min(sp.baseSpeed, route.speedLimit),
        isBraking: false,
        built,
        runtime,
      });
    }

    simRef.current = simList;
    trafficRuntimeRef.current = runtimeList;

    return () => {
      while (root.children.length > 0) {
        root.remove(root.children[0]);
      }
      simRef.current = [];
      trafficRuntimeRef.current = [];
    };
  }, [pool, trafficRuntimeRef]);

  // Update headlight emissive cleanly on Day / Sunset / Night switch without rebuilding
  useEffect(() => {
    for (const v of simRef.current) {
      v.built.headlightMat.emissiveIntensity = isNight ? 3.2 : isSunset ? 1.85 : 0.25;
      v.built.headlightMat.color.set(isLit ? '#fff7d6' : '#fef9c3');
    }
  }, [isLit, isNight, isSunset]);

  // Dispose shared geometry & material pool on unmount
  useEffect(() => {
    return () => {
      pool.dispose();
    };
  }, [pool]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const list = simRef.current;
    const signals = signalStateRef.current;
    const peds = pedestrianPositionsRef.current;
    const viewer = viewerPosRef.current;

    for (let i = 0; i < list.length; i++) {
      const v = list[i];
      const distToViewer = Math.hypot(v.x - viewer.x, v.z - viewer.z);
      const isVisible = distToViewer <= CULL_DISTANCE;
      v.built.group.visible = isVisible;
      v.runtime.active = isVisible;

      // Always advance distant vehicles minimally so traffic stays evenly spaced when entering a district
      if (!isVisible) {
        const segLen = getSegmentLen(v.route, v.segIdx);
        v.segT += (v.baseSpeed * 0.55 * dt) / segLen;
        while (v.segT >= 1) {
          v.segT -= 1;
          v.segIdx = (v.segIdx + 1) % v.route.waypoints.length;
        }
        const n = v.route.waypoints.length;
        const a = v.route.waypoints[v.segIdx];
        const b = v.route.waypoints[(v.segIdx + 1) % n];
        v.x = a.x + (b.x - a.x) * v.segT;
        v.z = a.z + (b.z - a.z) * v.segT;
        v.yaw = Math.atan2(b.x - a.x, b.z - a.z);
        v.runtime.x = v.x;
        v.runtime.z = v.z;
        v.runtime.yaw = v.yaw;
        v.runtime.speed = v.baseSpeed * 0.55;
        continue;
      }

      const fwdX = Math.sin(v.yaw);
      const fwdZ = Math.cos(v.yaw);
      let targetSpeed = v.baseSpeed;
      let shouldBrake = false;

      // 1. Traffic signal obedience (stop smoothly before red/amber stop bars)
      const stops = v.route.stops;
      for (let s = 0; s < stops.length; s++) {
        const st = stops[s];
        const sig = signals[st.signalId];
        if (!sig) continue;
        const col = st.axis === 'A' ? sig.colorA : sig.colorB;
        if (col === 'green') continue;

        const align = fwdX * st.dirX + fwdZ * st.dirZ;
        if (align < 0.55) continue;

        const toStopX = st.x - v.x;
        const toStopZ = st.z - v.z;
        const along = toStopX * st.dirX + toStopZ * st.dirZ;
        const across = Math.abs(toStopX * st.dirZ - toStopZ * st.dirX);
        const stopLead = along - v.built.halfLen;

        if (across < 3.6 && stopLead > -1.0 && stopLead < 13.5) {
          if (stopLead < 3.2) {
            targetSpeed = 0;
            shouldBrake = true;
          } else {
            const factor = (stopLead - 3.2) / 10.3;
            targetSpeed = Math.min(targetSpeed, v.baseSpeed * factor * 0.72);
            shouldBrake = true;
          }
        }
      }

      // 2. Yield to vehicles directly ahead in same lane (safe car-following gap)
      for (let j = 0; j < list.length; j++) {
        if (i === j) continue;
        const o = list[j];
        if (!o.runtime.active) continue;
        const rx = o.x - v.x;
        const rz = o.z - v.z;
        const distSq = rx * rx + rz * rz;
        if (distSq > 256) continue; // > 16m

        const along = rx * fwdX + rz * fwdZ;
        const across = Math.abs(rx * fwdZ - rz * fwdX);
        const minGap = v.built.halfLen + o.built.halfLen;
        if (along > 0 && across < v.built.halfWid + o.built.halfWid + 0.55) {
          const gap = along - minGap;
          if (gap < 2.6) {
            targetSpeed = 0;
            shouldBrake = true;
          } else if (gap < 9.5) {
            const followSpeed = Math.min(v.baseSpeed, o.speed + (gap - 2.6) * 0.45);
            if (followSpeed < targetSpeed) {
              targetSpeed = Math.max(0, followSpeed);
              shouldBrake = true;
            }
          }
        }
      }

      // 3. Yield politely to the player (walking or riding motorcycle)
      {
        const rx = viewer.x - v.x;
        const rz = viewer.z - v.z;
        const along = rx * fwdX + rz * fwdZ;
        const across = Math.abs(rx * fwdZ - rz * fwdX);
        const gap = along - v.built.halfLen;
        if (along > 0 && across < v.built.halfWid + 1.25 && gap < 8.5) {
          if (gap < 2.8) {
            targetSpeed = 0;
            shouldBrake = true;
          } else {
            targetSpeed = Math.min(targetSpeed, v.baseSpeed * ((gap - 2.8) / 5.7) * 0.45);
            shouldBrake = true;
          }
        }
      }

      // 4. Yield to pedestrians crossing in front of vehicle
      for (let p = 0; p < peds.length; p++) {
        const ped = peds[p];
        if (!ped.active) continue;
        const rx = ped.x - v.x;
        const rz = ped.z - v.z;
        const along = rx * fwdX + rz * fwdZ;
        const across = Math.abs(rx * fwdZ - rz * fwdX);
        const gap = along - v.built.halfLen;
        if (along > 0 && across < v.built.halfWid + 0.9 && gap < 6.8) {
          targetSpeed = 0;
          shouldBrake = true;
          break;
        }
      }

      // Smooth acceleration / braking inertia
      const rate = targetSpeed < v.speed ? 6.2 : 2.6;
      v.speed = THREE.MathUtils.damp(v.speed, targetSpeed, rate, dt);
      if (v.speed < 0.08 && targetSpeed === 0) v.speed = 0;
      v.isBraking = shouldBrake || targetSpeed < v.speed - 0.5;

      // Advance along polyline waypoints
      let step = v.speed * dt;
      const n = v.route.waypoints.length;
      while (step > 0) {
        const segLen = getSegmentLen(v.route, v.segIdx);
        const remDist = (1 - v.segT) * segLen;
        if (step < remDist) {
          v.segT += step / segLen;
          step = 0;
        } else {
          step -= remDist;
          v.segT = 0;
          v.segIdx = (v.segIdx + 1) % n;
        }
      }

      const a = v.route.waypoints[v.segIdx];
      const b = v.route.waypoints[(v.segIdx + 1) % n];
      const nx = a.x + (b.x - a.x) * v.segT;
      const nz = a.z + (b.z - a.z) * v.segT;
      const desiredYaw = Math.atan2(b.x - a.x, b.z - a.z);

      v.x = nx;
      v.z = nz;
      const diff = shortestAngleDiff(v.yaw, desiredYaw);
      v.yaw += diff * (1 - Math.exp(-7.5 * dt));

      v.built.group.position.set(v.x, 0, v.z);
      v.built.group.rotation.y = v.yaw;

      // Dynamic headlight & brake/taillight emissives respond to night, dusk, heavy rain & fog
      const env = envStateRef?.current;
      const headBoost = Math.max(
        isNight ? 3.2 : isSunset ? 1.85 : 0.25,
        env ? env.nightFactor * 3.2 + env.fogFactor * 1.4 + env.rainIntensity * 1.2 : 0,
      );
      v.built.headlightMat.emissiveIntensity = Math.min(3.6, headBoost);
      v.built.brakeMat.emissiveIntensity = v.isBraking
        ? 2.8
        : Math.max(isNight ? 1.45 : isSunset ? 0.65 : 0.2, env ? env.nightFactor * 1.45 : 0);

      // Wheel rotation (LOD: skip wheel matrix update far away)
      if (distToViewer <= WHEEL_ANIM_DISTANCE && v.speed > 0.05) {
        const spin = (v.speed * dt) / v.built.wheelRadius;
        const wheels = v.built.wheels;
        for (let w = 0; w < wheels.length; w++) {
          wheels[w].rotation.x += spin;
        }
      }

      v.runtime.x = v.x;
      v.runtime.z = v.z;
      v.runtime.yaw = v.yaw;
      v.runtime.speed = v.speed;
      v.runtime.isBraking = v.isBraking;
    }
  });

  return <group ref={rootRef} name="jabalpur-ai-traffic" />;
}
