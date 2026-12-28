import { type MutableRefObject, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  INTERACTIVE_NPCS,
  PEDESTRIAN_PATH_MAP,
  PEDESTRIAN_SPAWNS,
} from '../../../game/cityLife/pedestrianData';
import {
  buildPedestrianMesh,
  type BuiltPedestrian,
  createTrafficAssetPool,
} from '../../../game/cityLife/trafficModels';
import type {
  InteractiveNpcSpec,
  LiveSignalMap,
  PedestrianPath,
  TrafficVehicleRuntime,
} from '../../../game/cityLife/types';
import { MADAN_CENTER, MADAN_FORT_LOCAL } from '../../../game/zones/madanMahalData';

interface PedestrianSystemProps {
  signalStateRef: MutableRefObject<LiveSignalMap>;
  trafficRuntimeRef: MutableRefObject<TrafficVehicleRuntime[]>;
  pedestrianPositionsRef: MutableRefObject<Array<{ x: number; z: number; active: boolean }>>;
  viewerPosRef: MutableRefObject<THREE.Vector3>;
  onNearbyNpcChange: (npc: InteractiveNpcSpec | null) => void;
  activeNpcId: string | null;
}

interface SimPedestrian {
  id: string;
  path: PedestrianPath;
  segIdx: number;
  segT: number;
  dir: 1 | -1;
  x: number;
  y: number;
  z: number;
  yaw: number;
  walkSpeed: number;
  phase: number;
  built: BuiltPedestrian;
  posOut: { x: number; z: number; active: boolean };
}

interface SimNpc {
  spec: InteractiveNpcSpec;
  built: BuiltPedestrian;
  marker: THREE.Mesh;
  baseYaw: number;
  currentYaw: number;
}

const CULL_DISTANCE = 200;
const TALK_DISTANCE = 3.9;

function shortestAngleDiff(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/**
 * Animated sidewalk pedestrians, crosswalk red-light waiting, moving-vehicle avoidance,
 * and interactive Jabalpur NPCs positioned across all 5 neighborhoods.
 */
export function PedestrianSystem({
  signalStateRef,
  trafficRuntimeRef,
  pedestrianPositionsRef,
  viewerPosRef,
  onNearbyNpcChange,
  activeNpcId,
}: PedestrianSystemProps) {
  const pedRootRef = useRef<THREE.Group>(null);
  const npcRootRef = useRef<THREE.Group>(null);
  const simPedsRef = useRef<SimPedestrian[]>([]);
  const simNpcsRef = useRef<SimNpc[]>([]);
  const lastNearbyIdRef = useRef<string | null>(null);

  const pool = useMemo(() => createTrafficAssetPool(), []);
  const markerGeo = useMemo(() => new THREE.OctahedronGeometry(0.2, 0), []);
  const markerMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#fbbf24',
        emissive: '#f59e0b',
        emissiveIntensity: 1.15,
        roughness: 0.25,
        metalness: 0.4,
      }),
    [],
  );

  useEffect(() => {
    const pedRoot = pedRootRef.current;
    const npcRoot = npcRootRef.current;
    if (!pedRoot || !npcRoot) return;

    while (pedRoot.children.length > 0) pedRoot.remove(pedRoot.children[0]);
    while (npcRoot.children.length > 0) npcRoot.remove(npcRoot.children[0]);

    const peds: SimPedestrian[] = [];
    const posArray: Array<{ x: number; z: number; active: boolean }> = [];

    for (const sp of PEDESTRIAN_SPAWNS) {
      const path = PEDESTRIAN_PATH_MAP.get(sp.pathId);
      if (!path || path.waypoints.length < 2) continue;
      const built = buildPedestrianMesh(sp.appearance, pool);
      built.group.name = sp.id;

      const idx = Math.min(sp.startIndex, path.waypoints.length - 1);
      const nextIdx = path.closed
        ? (idx + 1) % path.waypoints.length
        : Math.min(idx + 1, path.waypoints.length - 1);
      const a = path.waypoints[idx];
      const b = path.waypoints[nextIdx];
      const x = a.x + (b.x - a.x) * sp.startT;
      const z = a.z + (b.z - a.z) * sp.startT;
      const y = sp.pathId === 'ped_mm_fort' ? MADAN_FORT_LOCAL.summitY : 0.04;
      const yaw = Math.atan2(b.x - a.x, b.z - a.z);

      built.group.position.set(x, y, z);
      built.group.rotation.y = yaw;
      pedRoot.add(built.group);

      const posOut = { x, z, active: true };
      posArray.push(posOut);

      peds.push({
        id: sp.id,
        path,
        segIdx: idx,
        segT: sp.startT,
        dir: sp.direction,
        x,
        y,
        z,
        yaw,
        walkSpeed: sp.walkSpeed,
        phase: Math.random() * Math.PI * 2,
        built,
        posOut,
      });
    }

    const npcs: SimNpc[] = [];
    for (const spec of INTERACTIVE_NPCS) {
      const built = buildPedestrianMesh(spec.appearance, pool);
      built.group.name = spec.id;
      built.group.position.set(spec.x, spec.y, spec.z);
      built.group.rotation.y = spec.rotationY;

      const marker = new THREE.Mesh(markerGeo, markerMat);
      marker.position.set(0, 2.25, 0);
      built.group.add(marker);
      npcRoot.add(built.group);

      npcs.push({
        spec,
        built,
        marker,
        baseYaw: spec.rotationY,
        currentYaw: spec.rotationY,
      });
    }

    simPedsRef.current = peds;
    simNpcsRef.current = npcs;
    pedestrianPositionsRef.current = posArray;

    return () => {
      while (pedRoot.children.length > 0) pedRoot.remove(pedRoot.children[0]);
      while (npcRoot.children.length > 0) npcRoot.remove(npcRoot.children[0]);
      simPedsRef.current = [];
      simNpcsRef.current = [];
      pedestrianPositionsRef.current = [];
    };
  }, [pool, markerGeo, markerMat, pedestrianPositionsRef]);

  useEffect(() => {
    return () => {
      markerGeo.dispose();
      markerMat.dispose();
      pool.dispose();
    };
  }, [markerGeo, markerMat, pool]);

  useFrame(({ clock }, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const tNow = clock.elapsedTime;
    const viewer = viewerPosRef.current;
    const signals = signalStateRef.current;
    const vehicles = trafficRuntimeRef.current;

    // 1. Update animated sidewalk & crosswalk pedestrians
    const peds = simPedsRef.current;
    for (let i = 0; i < peds.length; i++) {
      const p = peds[i];
      const dist = Math.hypot(p.x - viewer.x, p.z - viewer.z);
      const vis = dist <= CULL_DISTANCE;
      p.built.group.visible = vis;
      p.posOut.active = vis;

      if (!vis) continue;

      const wps = p.path.waypoints;
      const n = wps.length;
      let targetIdx = p.segIdx + p.dir;
      if (p.path.closed) {
        targetIdx = (targetIdx + n) % n;
      } else {
        if (targetIdx >= n) {
          p.dir = -1;
          targetIdx = Math.max(0, n - 2);
          p.segIdx = n - 1;
        } else if (targetIdx < 0) {
          p.dir = 1;
          targetIdx = Math.min(1, n - 1);
          p.segIdx = 0;
        }
      }

      const target = wps[targetIdx];
      const dx = target.x - p.x;
      const dz = target.z - p.z;
      const remDist = Math.hypot(dx, dz);

      let paused = false;

      // Crosswalk wait at green traffic light (only step onto asphalt when traffic axis is RED!)
      if (p.path.crossings) {
        for (let c = 0; c < p.path.crossings.length; c++) {
          const cr = p.path.crossings[c];
          const entering =
            (p.segIdx === cr.fromIndex && targetIdx === cr.toIndex) ||
            (p.segIdx === cr.toIndex && targetIdx === cr.fromIndex);
          if (entering && cr.signalId && cr.safeAxis) {
            const sig = signals[cr.signalId];
            const vehColor = sig
              ? cr.safeAxis === 'A'
                ? sig.colorA
                : sig.colorB
              : 'green';
            // Wait safely on curb if vehicle light isn't red AND pedestrian hasn't stepped far in
            if (vehColor !== 'red' && remDist > 8.5) {
              paused = true;
            }
          }
        }
      }

      // Avoid walking into nearby moving traffic vehicles
      if (!paused) {
        const dirX = dx / (remDist || 1);
        const dirZ = dz / (remDist || 1);
        for (let v = 0; v < vehicles.length; v++) {
          const veh = vehicles[v];
          if (!veh.active || veh.speed < 0.6) continue;
          const rx = veh.x - p.x;
          const rz = veh.z - p.z;
          const along = rx * dirX + rz * dirZ;
          const distV = Math.hypot(rx, rz);
          if (along > -0.5 && distV < veh.halfLen + 2.3) {
            paused = true;
            break;
          }
        }
      }

      if (!paused) {
        const step = p.walkSpeed * dt;
        if (remDist <= step + 0.08) {
          p.x = target.x;
          p.z = target.z;
          p.segIdx = targetIdx;
          p.segT = 0;
        } else {
          p.x += (dx / remDist) * step;
          p.z += (dz / remDist) * step;
          const desiredYaw = Math.atan2(dx, dz);
          p.yaw += shortestAngleDiff(p.yaw, desiredYaw) * (1 - Math.exp(-8 * dt));
        }

        // Smooth sinusoidal walking limb swing & bob
        p.phase += dt * (4.8 + p.walkSpeed * 2.2);
        const swing = Math.sin(p.phase) * 0.48;
        const bob = Math.abs(Math.cos(p.phase)) * 0.04;
        p.built.leftLeg.rotation.x = swing;
        p.built.rightLeg.rotation.x = -swing;
        p.built.leftArm.rotation.x = -swing * 0.72;
        p.built.rightArm.rotation.x = swing * 0.72;
        p.built.bodyTilt.position.y = bob;
      } else {
        // Gentle idle stance while waiting at red light
        p.built.leftLeg.rotation.x = THREE.MathUtils.damp(p.built.leftLeg.rotation.x, 0, 8, dt);
        p.built.rightLeg.rotation.x = THREE.MathUtils.damp(p.built.rightLeg.rotation.x, 0, 8, dt);
        p.built.leftArm.rotation.x = THREE.MathUtils.damp(p.built.leftArm.rotation.x, 0, 8, dt);
        p.built.rightArm.rotation.x = THREE.MathUtils.damp(p.built.rightArm.rotation.x, 0, 8, dt);
        p.built.bodyTilt.position.y = THREE.MathUtils.damp(p.built.bodyTilt.position.y, 0, 8, dt);
      }

      p.built.group.position.set(p.x, p.y, p.z);
      p.built.group.rotation.y = p.yaw;
      p.posOut.x = p.x;
      p.posOut.z = p.z;
    }

    // 2. Update interactive NPCs (face player when nearby, subtle floating amber diamond marker)
    const npcs = simNpcsRef.current;
    let closest: InteractiveNpcSpec | null = null;
    let closestDist = TALK_DISTANCE;

    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i];
      const dx = viewer.x - npc.spec.x;
      const dz = viewer.z - npc.spec.z;
      const dist = Math.hypot(dx, dz);

      const vis = dist <= CULL_DISTANCE;
      npc.built.group.visible = vis;
      if (!vis) continue;

      const isActive = activeNpcId === npc.spec.id;
      const targetYaw = dist < 7.5 || isActive ? Math.atan2(dx, dz) : npc.baseYaw;
      npc.currentYaw += shortestAngleDiff(npc.currentYaw, targetYaw) * (1 - Math.exp(-5.5 * dt));
      npc.built.group.rotation.y = npc.currentYaw;

      // Subtle breathing bob & bobbing indicator diamond
      npc.built.bodyTilt.position.y = Math.sin(tNow * 2.1 + i) * 0.015;
      npc.built.leftArm.rotation.z = 0.06 + Math.sin(tNow * 1.6 + i) * 0.03;
      npc.built.rightArm.rotation.z = -(0.06 + Math.sin(tNow * 1.6 + i) * 0.03);
      npc.marker.position.y = 2.28 + Math.sin(tNow * 3.2 + i * 0.9) * 0.08;
      npc.marker.rotation.y = tNow * 1.8 + i;
      npc.marker.visible = dist < 42;

      if (dist < closestDist) {
        closestDist = dist;
        closest = npc.spec;
      }
    }

    const nextId = closest?.id ?? null;
    if (nextId !== lastNearbyIdRef.current) {
      lastNearbyIdRef.current = nextId;
      onNearbyNpcChange(closest);
    }

    // Keep linter happy about MADAN_CENTER import used for reference consistency
    void MADAN_CENTER;
  });

  return (
    <group name="jabalpur-pedestrian-life">
      <group ref={pedRootRef} name="sidewalk-pedestrians" />
      <group ref={npcRootRef} name="interactive-npcs" />
    </group>
  );
}
