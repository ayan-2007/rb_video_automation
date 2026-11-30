import React from 'react';
import { ThreeCanvas } from '@remotion/three';
import * as THREE from 'three';
import { AbsoluteFill, getInputProps } from 'remotion';
import { evaluateShot, ScriptedCameraRig, segProgress, smoothstep, type CameraPose } from './cameraHelpers';
import type { ResolvedEpisode } from './types';
import { PostFX } from './postFX';

export type V3 = [number, number, number];
export type Shot = Parameters<typeof evaluateShot>[1][number];

/** Face height for a character id (rig heightScale × ~2.0). */
const HS: Record<string, number> = {
  milo: 1.0, clara: 0.97, toby: 0.78, grandma_dot: 0.9, mayor_bramble: 1.09, officer_pip: 1.04,
  sam: 0.96, chef_bruno: 1.05, ms_maple: 0.99, barnabas: 1.02, the_architect: 1.15,
};
export const faceY = (id: string) => 2.0 * (HS[id] ?? 1) - 0.08;

/** Camera orbiting a target: deg 0 = in front of a +Z-facing character, 180 = in front of a -Z-facing one. */
export const around = (t: V3, deg: number, d: number, dy = 0.06): V3 => {
  const a = (deg * Math.PI) / 180;
  return [t[0] + Math.sin(a) * d, t[1] + dy, t[2] + Math.cos(a) * d];
};
/** Close-up on a face. d is in "face units" (×1.15 applied). */
/** fov <= 32 = punch-in close-up (key reaction / twist). Otherwise a slightly high medium close-up that keeps partners + place in frame. */
export const face = (s: number, e: number, t: V3, deg: number, d0: number, d1: number, fov = 36, deg1 = deg): Shot => {
  const tight = fov <= 32, k = tight ? 1.4 : 2.0, dy = tight ? 0.06 : 0.32;
  return { startSec: s, endSec: e, posStart: around(t, deg, d0 * k, dy), posEnd: around(t, deg1, d1 * k, dy), lookStart: t, lookEnd: t, fov };
};
export const shot = (s: number, e: number, p0: V3, p1: V3, l0: V3, l1: V3 = l0, fov = 42): Shot => ({
  startSec: s, endSec: e, posStart: p0, posEnd: p1, lookStart: l0, lookEnd: l1, fov,
});

/** Timeline accessors + active scene for an episode. */
export const useTimeline = (episode: ResolvedEpisode, timeSec: number) => {
  const { lines: L, marks: M, scenes } = episode;
  const st = (id: string, fb: number) => L[id]?.startSec ?? M[id]?.startSec ?? fb;
  const en = (id: string, fb: number) => L[id]?.endSec ?? M[id]?.endSec ?? fb;
  let active = 's1';
  for (const sc of episode.sceneList) if (timeSec >= sc.startSec) active = sc.id;
  const sc = (id: string) => scenes[id];
  /** 0..1 progress through a span */
  const prog = (a: number, b: number) => segProgress(timeSec, a, b);
  const sprog = (a: number, b: number) => smoothstep(segProgress(timeSec, a, b));
  return { st, en, active, sc, prog, sprog };
};

/** Standard scene-start transitions: whip pans + flash + fade. Returns overlay values. */
export const transitions = (
  episode: ResolvedEpisode,
  timeSec: number,
  active: string,
  spec: Record<string, 'whipL' | 'whipR' | 'flash' | 'fade' | 'none'>
) => {
  let transform = 'none';
  let flash = 0;
  let alpha = 1;
  const s = episode.scenes[active];
  const kind = spec[active] ?? 'none';
  const dt = timeSec - (s?.startSec ?? 0);
  if ((kind === 'whipL' || kind === 'whipR') && dt < 0.2) {
    transform = `translateX(${(kind === 'whipL' ? -1 : 1) * (1 - smoothstep(dt / 0.2)) * 140}px)`;
  } else if (kind === 'flash' && dt < 0.25) {
    flash = 0.85 * (1 - dt / 0.25);
  } else if (kind === 'fade' && dt < 0.4) {
    alpha = smoothstep(dt / 0.4);
  }
  return { transform, flash, alpha };
};

export const EpisodeCanvas: React.FC<{
  width: number;
  height: number;
  cam: CameraPose;
  grade?: string;
  transform?: string;
  flash?: number;
  flashColor?: string;
  black?: number;
  alpha?: number;
  exposure?: number;
  fill?: number;
  children: React.ReactNode;
}> = ({ width, height, cam, grade = 'none', transform = 'none', flash = 0, flashColor = '#E8F0FF', black = 0, alpha = 1, exposure = 1.1, fill = 1.6, children }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <AbsoluteFill style={{ transform, filter: grade }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="soft"
        dpr={1}
        gl={{ antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: exposure }}
        camera={{ position: cam.pos, fov: cam.fov ?? 40, near: 0.06, far: 220 }}
      >
        <ScriptedCameraRig pose={cam} />
        <pointLight position={cam.pos} color="#FFF1E0" intensity={fill} distance={9} decay={2} />
        {children}
        {(getInputProps() as any).fx && <PostFX focus={4} />}
      </ThreeCanvas>
    </AbsoluteFill>
    {flash > 0.01 && <AbsoluteFill style={{ backgroundColor: flashColor, opacity: Math.min(1, flash), zIndex: 64 }} />}
    {black > 0.01 && <AbsoluteFill style={{ backgroundColor: '#000', opacity: Math.min(1, black), zIndex: 65 }} />}
  </AbsoluteFill>
);

export { evaluateShot };

/** Split any shot longer than `max` s into cuts; each new part orbits ±14° around the look point and pushes in 10%,
 *  so long narration lines still cut every <=3 s (keeps camera inside the same safe zone as the original shot). */
export const splitLong = (shots: Shot[], max = 3): Shot[] => {
  const out: Shot[] = [];
  for (const s of shots) {
    const dur = s.endSec - s.startSec, n = Math.ceil(dur / max - 0.05);
    if (n <= 1) { out.push(s); continue; }
    const pe = s.posEnd ?? s.posStart, le = s.lookEnd ?? s.lookStart;
    const at = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
    const alt = (p: V3, l: V3, k: number): V3 => {
      if (k === 0) return p;
      const ang = ((k % 2 ? 1 : -1) * 14 * Math.PI) / 180, push = 1 - 0.1 * (k % 2 ? 1 : 0.5);
      const dx = p[0] - l[0], dz = p[2] - l[2];
      return [l[0] + (dx * Math.cos(ang) - dz * Math.sin(ang)) * push, l[1] + (p[1] - l[1]) * push, l[2] + (dx * Math.sin(ang) + dz * Math.cos(ang)) * push];
    };
    for (let k = 0; k < n; k++) {
      const u0 = k / n, u1 = (k + 1) / n, l0 = at(s.lookStart, le, u0), l1 = at(s.lookStart, le, u1);
      out.push({ ...s, startSec: s.startSec + dur * u0, endSec: s.startSec + dur * u1,
        posStart: alt(at(s.posStart, pe, u0), l0, k), posEnd: alt(at(s.posStart, pe, u1), l1, k), lookStart: l0, lookEnd: l1 });
    }
  }
  return out;
};
const evalCut = (t: number, shots: Shot[]) => evaluateShot(t, splitLong(shots));
export { evalCut };
