import React, { useEffect } from 'react';
import { useThree } from '@react-three/fiber';

export type Vec3 = [number, number, number];

export interface CameraPose {
  pos: Vec3;
  look: Vec3;
  fov?: number;
}

export function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

export function smoothstep(t: number): number {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
}

export function lerpVec3(a: Vec3, b: Vec3, t: number): Vec3 {
  const u = clamp01(t);
  return [
    a[0] + (b[0] - a[0]) * u,
    a[1] + (b[1] - a[1]) * u,
    a[2] + (b[2] - a[2]) * u,
  ];
}

export function segProgress(timeSec: number, startSec: number, endSec: number): number {
  return clamp01((timeSec - startSec) / Math.max(0.001, endSec - startSec));
}

export interface ShotSpec {
  startSec: number;
  endSec: number;
  posStart: Vec3;
  posEnd?: Vec3;
  lookStart: Vec3;
  lookEnd?: Vec3;
  fov?: number;
  shakeAmp?: number;
}

export function evaluateShot(timeSec: number, shots: ShotSpec[]): CameraPose {
  let active = shots[0];
  for (const s of shots) {
    if (timeSec >= s.startSec) active = s;
  }
  const p = smoothstep(segProgress(timeSec, active.startSec, active.endSec));
  let pos = active.posEnd ? lerpVec3(active.posStart, active.posEnd, p) : [...active.posStart] as Vec3;
  let look = active.lookEnd ? lerpVec3(active.lookStart, active.lookEnd, p) : [...active.lookStart] as Vec3;
  if (active.shakeAmp && active.shakeAmp > 0) {
    const sx = Math.sin(timeSec * 38) * active.shakeAmp;
    const sy = Math.cos(timeSec * 44) * active.shakeAmp * 0.7;
    pos = [pos[0] + sx, pos[1] + sy, pos[2]];
    look = [look[0] + sx * 0.3, look[1] + sy * 0.3, look[2]];
  }
  return { pos, look, fov: active.fov ?? 40 };
}

export const ScriptedCameraRig: React.FC<{ pose: CameraPose }> = ({ pose }) => {
  const { camera } = useThree();
  const fov = pose.fov ?? 40;
  camera.position.set(pose.pos[0], pose.pos[1], pose.pos[2]);
  if ('fov' in camera) {
    const pc = camera as unknown as { fov: number; updateProjectionMatrix: () => void };
    if (pc.fov !== fov) {
      pc.fov = fov;
      pc.updateProjectionMatrix();
    }
  }
  camera.lookAt(pose.look[0], pose.look[1], pose.look[2]);
  camera.updateMatrixWorld(true);

  useEffect(() => {
    camera.position.set(pose.pos[0], pose.pos[1], pose.pos[2]);
    camera.lookAt(pose.look[0], pose.look[1], pose.look[2]);
    camera.updateMatrixWorld(true);
  }, [camera, pose.pos[0], pose.pos[1], pose.pos[2], pose.look[0], pose.look[1], pose.look[2], fov]);

  return null;
};
