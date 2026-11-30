import React from 'react';
import { lerp } from '../cameraHelpers';
import type { CameraPose } from '../cameraHelpers';
import { ScriptedCharacter } from '../ScriptedCharacter';
import { EpisodeCanvas, evalCut as evaluateShot, face, faceY, shot, transitions, useTimeline, type V3 } from '../shotKit';
import { E_TOP, PLAT, SkyObby, TROPHY } from '../worlds/SkyObby';
import type { EpisodeRenderProps } from './Ep1Scene';

/** EPISODE 8: "STAGE 100" — a sky obby race where the last stage was never about winning. */

const KAI_LOOK = { Shirt: '#1B1B2F', Sleeve: '#1B1B2F', ShirtFrontMat: '#4CC9F0', Pants: '#2B2D42', Shoe: '#F72585' };
const NOVA_LOOK = { Shirt: '#E63946', Sleeve: '#E63946', ShirtFrontMat: '#FFD6DA', Pants: '#1D1D2C', Hair: '#F4D35E', Shoe: '#FFFFFF' };
const NEWBIE_LOOK = { Shirt: '#2A9D8F', Sleeve: '#2A9D8F', ShirtFrontMat: '#BFF0E8', Pants: '#264653' };
const KF = faceY('toby');
const NF = faceY('clara');
const KX = -0.55, NX = 0.6;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
/** Jump arc between z0 and z1 over [t0,t1]; returns [y, z, airborne]. */
const arc = (t: number, t0: number, t1: number, z0: number, z1: number, h = 1.0, y0 = 0, y1 = 0): [number, number, boolean] => {
  const p = clamp01((t - t0) / Math.max(0.01, t1 - t0));
  return [lerp(y0, y1, p) + 4 * h * p * (1 - p), lerp(z0, z1, p), p > 0 && p < 1];
};

export const Ep8Scene: React.FC<EpisodeRenderProps> = ({ episode, timeSec: t, width, height, lipsyncChars }) => {
  const { st, en, active, sc, sprog, prog } = useTimeline(episode, t);
  const s = sc(active);
  const tr = transitions(episode, t, active, { s2: 'whipL', s3: 'whipR', s4: 'whipL', s5: 'fade', s6: 'none', s7: 'fade' });

  const kai = (pos: V3, rot: number, action: any, expr: any = 'neutral') => (
    <ScriptedCharacter id="toby" position={pos} rotationY={rot} action={action} expression={expr} timeSec={t} lipsync={lipsyncChars.toby}
      hide={['cap']} hair={{ style: 'mohawk', color: '#2EE6C5' }} palette={KAI_LOOK} />
  );
  const nova = (pos: V3, rot: number, action: any, expr: any = 'neutral') => (
    <ScriptedCharacter id="clara" position={pos} rotationY={rot} action={action} expression={expr} timeSec={t} lipsync={lipsyncChars.clara}
      hide={['gl']} palette={NOVA_LOOK} />
  );

  let cam: CameraPose = { pos: [0, 2, 10], look: [0, 1, 0], fov: 42 };
  let worldProps: React.ComponentProps<typeof SkyObby> = { timeSec: t };
  let actors: React.ReactNode = null;
  let black = t < 0.3 ? 1 - t / 0.3 : 0;
  let grade = 'saturate(0.86) contrast(1.08)';

  if (active === 's1') {
    const x1s = st('s1_x1', 4), x1e = en('s1_x1', s.endSec), x1m = (x1s + x1e) / 2;
    cam = evaluateShot(t, [
      face(s.startSec, st('s1_k1', 3), [NX, NF, PLAT.A], 180 - 22, 1.9, 1.7, 36),
      face(st('s1_k1', 3), x1s, [KX, KF, PLAT.A], 180 + 20, 1.8, 1.6, 36),
      shot(x1s, x1m, [3.0, 1.0, PLAT.A + 4.4], [2.8, 1.1, PLAT.A + 4.0], [0, 1.4, -10], [0, 1.6, -10], 46),
      shot(x1m, s.endSec, [10, 4.5, 4], [9, 5.5, 0], [0, 0.6, -2], [0, 0.8, -4], 46),
    ]);
    actors = (
      <>
        {nova([NX, 0, PLAT.A], Math.PI - 0.3, 'arms_crossed', 'neutral')}
        {kai([KX, 0, PLAT.A], Math.PI + 0.25, 'idle', 'smile')}
      </>
    );
  } else if (active === 's2') {
    const goE = en('s2_go', s.startSec + 1);
    const jS = st('s2_jumps', goE), jE = en('s2_jumps', jS + 2.4);
    const x1s = st('s2_x1', jE), x1e = en('s2_x1', x1s + 5);
    const j2s = st('s2_jump2', s.endSec - 1.4);
    // A -> B (fast), B -> C (slow-mo across the narrator line), C -> D (fast)
    const kAB = arc(t, jS + 0.5, jS + 1.1, PLAT.A - 0.6, PLAT.B, 0.9);
    const nAB = arc(t, jS + 0.35, jS + 0.95, PLAT.A - 0.6, PLAT.B, 0.9);
    const D = x1e - x1s, hopT = x1s + 0.3 * D, leapS = x1s + 0.55 * D;
    const hop = (dt: number): [number, number, boolean] => {
      const p = clamp01((t - (hopT - 0.45 + dt)) / 0.9);
      return [4 * 0.95 * p * (1 - p), PLAT.B, p > 0 && p < 1];
    };
    const kBC = t < leapS ? hop(0) : arc(t, leapS, x1e, PLAT.B, PLAT.C, 1.1);
    const nBC = t < leapS - 0.15 ? hop(-0.08) : arc(t, leapS - 0.15, x1e - 0.15, PLAT.B, PLAT.C, 1.1);
    // kill bar sweeps slowly: safe (along z) when they land, crosses under them exactly at the hop
    const tLand = jS + 1.1;
    const barAngle = ((t - hopT) * (Math.PI / 2)) / Math.max(0.6, hopT - tLand);
    const kCD = arc(t, j2s + 0.1, j2s + 0.75, PLAT.C, PLAT.D, 0.9);
    const nCD = arc(t, j2s, j2s + 0.65, PLAT.C, PLAT.D, 0.9);
    const pick = (ab: [number, number, boolean], bc: [number, number, boolean], cd: [number, number, boolean], runIn: number): [number, number, boolean] =>
      t >= j2s ? cd : t >= x1s ? bc : t >= jS + 0.3 ? ab : [0, lerp(PLAT.A, PLAT.A - 0.6, runIn), false];
    const runIn = sprog(goE, jS + 0.4);
    const kp = pick(kAB, kBC, kCD, runIn), np = pick(nAB, nBC, nCD, runIn);
    const mid: V3 = [0, 1.35 + (kp[0] + np[0]) / 2, (kp[1] + np[1]) / 2];
    const x1m = (x1s + x1e) / 2;
    cam = evaluateShot(t, [
      shot(s.startSec, goE, [3.4, 1.8, PLAT.A - 1.4], [3.6, 1.9, PLAT.A - 1.9], [0, 1.0, PLAT.A], [0, 1.0, PLAT.A - 0.4], 42),
      shot(goE, jE, [6.6, 2.7, PLAT.A + 0.5], [6.9, 2.9, PLAT.B + 0.5], mid, mid, 44),
      shot(x1s, leapS, [5.6, 2.3, PLAT.B + 3.4], [5.4, 2.4, PLAT.B + 3.0], [0, 1.5, PLAT.B + 0.3], [0, 1.6, PLAT.B], 44),
      shot(leapS, (leapS + x1e) / 2, [7.0, 2.6, PLAT.B + 1.0], [7.2, 2.8, PLAT.C + 1.5], mid, mid, 44),
      shot((leapS + x1e) / 2, st('s2_k1', x1e), [-5.6, 3.3, PLAT.C + 4.6], [-5.1, 3.1, PLAT.C + 3.9], mid, mid, 42),
      face(st('s2_k1', x1e), j2s, [KX, kp[0] + KF, kp[1]], 180 + 25, 1.8, 1.6, 36),
      shot(j2s, s.endSec, [6.6, 2.5, PLAT.C], [6.7, 2.7, PLAT.D + 0.5], mid, mid, 44),
    ]);
    actors = (
      <>
        {kai([KX, kp[0], kp[1]], Math.PI, kp[2] ? 'jump' : t >= goE ? 'run' : 'idle', 'smile')}
        {nova([NX, np[0], np[1]], Math.PI, np[2] ? 'jump' : t >= goE ? 'run' : 'idle', 'neutral')}
      </>
    );
    worldProps = { timeSec: t, barAngle };
    // slow-mo look during the narrator line
    if (t >= x1s && t < x1e) grade = 'saturate(0.92) contrast(1.1)';
  } else if (active === 's3') {
    const crS = st('s3_crumble', s.startSec), crE = en('s3_crumble', crS + 1.6);
    const kDE = arc(t, s.startSec, s.startSec + 0.6, PLAT.D, PLAT.E + 1.2, 0.9, 0, E_TOP);
    const kaiZ = t < s.startSec + 0.6 ? kDE[1] : lerp(PLAT.E + 1.2, TROPHY[2] + 0.9, sprog(s.startSec + 0.6, crS + 1.2));
    const kaiY = t < s.startSec + 0.6 ? kDE[0] : E_TOP;
    const shake = clamp01((t - crS) / 0.5);
    const drop = t > crS + 0.5 ? Math.pow((t - crS - 0.5) * 3, 2) : 0;
    // Nova leaps off the falling platform and catches the plateau's edge
    const novaLeap = arc(t, crS + 0.55, crS + 1.15, PLAT.D, PLAT.E + 2.15, 0.6, 0, E_TOP - 1.95);
    const novaPos: V3 = t < crS + 0.55 ? [NX, 0, PLAT.D] : [NX * 0.6, novaLeap[0], novaLeap[1]];
    const x1s = st('s3_x1', s.endSec - 3);
    const kaiTurned = t >= x1s;
    cam = evaluateShot(t, [
      shot(s.startSec, crE, [4.8, 1.8, PLAT.D + 2.5], [5.2, 1.2, PLAT.D + 1.0], [0, 0.5, PLAT.D], [0, 0.0, PLAT.D - 1.5], 44),
      shot(crE, x1s, [1.1, 2.4, PLAT.E + 0.6], [1.0, 2.3, PLAT.E + 0.8], [novaPos[0], novaPos[1] + NF, novaPos[2]], [novaPos[0], novaPos[1] + NF, novaPos[2]], 40),
      face(x1s, (x1s + s.endSec) / 2, [KX + 0.2, E_TOP + KF, kaiZ], 15, 1.8, 1.6, 34),
      face((x1s + s.endSec) / 2, s.endSec, [KX + 0.2, E_TOP + KF, kaiZ], -10, 1.5, 1.35, 30),
    ]);
    worldProps = { timeSec: t, cShake: shake, cDrop: drop };
    actors = (
      <>
        {kai([KX + 0.2, kaiY, kaiZ], kaiTurned ? 0 : Math.PI, kaiTurned ? 'idle' : t < s.startSec + 0.6 ? 'jump' : 'run', kaiTurned ? 'scared' : 'smile')}
        {nova(novaPos, Math.PI, t < crS + 0.55 ? 'shock' : 'reach_up', 'scared')}
      </>
    );
    if (kaiTurned) grade = 'saturate(0.85) contrast(1.12)';
  } else if (active === 's4') {
    const rS = st('s4_rescue', s.startSec + 1.5), rE = en('s4_rescue', rS + 1.8);
    const kaiZ = t < rS + 0.7 ? lerp(TROPHY[2] + 0.9, PLAT.E + 1.75, sprog(s.startSec, rS + 0.7)) : PLAT.E + 1.75;
    const pull = sprog(rS + 0.8, rE);
    const novaPos: V3 = t < rE ? [NX * 0.6, lerp(E_TOP - 1.95, E_TOP, pull), lerp(PLAT.E + 2.15, PLAT.E + 1.2, pull)] : [0.5, E_TOP, PLAT.E + 0.9];
    const kaiPos: V3 = t < rE ? [KX + 0.2, E_TOP, kaiZ] : [-0.45, E_TOP, PLAT.E + 0.9];
    const n1s = st('s4_n1', rE), k2s = st('s4_k2', rE + 2.5);
    cam = evaluateShot(t, [
      shot(s.startSec, rS + 0.7, [4.8, 2.7, PLAT.E - 2.2], [4.5, 2.5, PLAT.E - 1.0], [kaiPos[0], 1.6, kaiPos[2]], [kaiPos[0], 1.4, kaiPos[2]], 42),
      shot(rS + 0.7, rE, [4.8, 2.1, PLAT.E + 2.6], [4.4, 2.3, PLAT.E + 2.2], [0.1, 0.5, PLAT.E + 1.9], [0.1, 1.1, PLAT.E + 1.5], 42),
      face(n1s, k2s, [novaPos[0], E_TOP + NF, novaPos[2]], -90 + 50, 1.8, 1.6, 36),
      face(k2s, s.endSec, [kaiPos[0], E_TOP + KF, kaiPos[2]], 90 - 50, 1.7, 1.5, 34),
    ]);
    actors = (
      <>
        {kai(kaiPos, t < rS + 0.7 ? 0 : t < rE ? 0 : Math.PI / 2, t < rS + 0.7 ? 'run' : t < rE ? 'kneel_light' : 'idle', t < rE ? 'scared' : 'smile')}
        {nova(novaPos, t < rE ? Math.PI : -Math.PI / 2, t < rE ? 'reach_up' : 'idle', t < rE ? 'scared' : 'neutral')}
      </>
    );
  } else if (active === 's5') {
    const wE = en('s5_walk', s.startSec + 1.6);
    const tS = st('s5_touch', wE), tE = en('s5_touch', tS + 2.2);
    const walk = sprog(s.startSec, wE);
    const z = lerp(PLAT.E + 0.9, TROPHY[2] + 0.75, walk);
    const glow = sprog(tS, tS + 0.8);
    const burst = clamp01((t - tS - 0.2) / 1.6);
    const x1s = st('s5_x1', tE), x1e = en('s5_x1', s.endSec), x1m = (x1s + x1e) / 2;
    cam = evaluateShot(t, [
      shot(s.startSec, wE, [0.6, 2.9, PLAT.E + 5.8], [0.5, 3.1, PLAT.E + 4.6], [0, 1.8, z], [0, 1.9, TROPHY[2]], 42),
      shot(tS, tE, [2.4, 4.2, TROPHY[2] - 2.2], [2.7, 4.4, TROPHY[2] - 2.6], [0, 1.6, TROPHY[2] + 0.4], [0, 1.7, TROPHY[2] + 0.4], 42),
      shot(x1s, x1m, [5, 3, TROPHY[2] + 5], [6.5, 5, TROPHY[2] + 1], [0, 1.4, TROPHY[2]], [0, 2.4, TROPHY[2]], 44),
      shot(x1m, s.endSec, [-6, 7, TROPHY[2] + 8], [-9, 10, TROPHY[2] + 12], [0, 2, TROPHY[2]], [0, 4, TROPHY[2] - 2], 46),
    ]);
    worldProps = { timeSec: t, cDrop: 99, trophyGlow: glow, burst };
    const touching = t >= tS;
    actors = (
      <>
        {kai([-0.4, E_TOP, z], Math.PI + (touching ? 0.3 : 0), touching ? 'reach_up' : 'walk', 'smile')}
        {nova([0.45, E_TOP, z], Math.PI - (touching ? 0.3 : 0), touching ? 'reach_up' : 'walk', 'smile')}
      </>
    );
    grade = `saturate(${(0.86 + glow * 0.08).toFixed(3)}) contrast(1.08)`;
  } else if (active === 's6') {
    const k1s = st('s6_k1', s.startSec + 1.5);
    const z = TROPHY[2] + 0.75;
    cam = evaluateShot(t, [
      face(s.startSec, k1s, [0.45, E_TOP + NF, z], -90 + 50, 1.8, 1.6, 36),
      face(k1s, s.endSec, [-0.4, E_TOP + KF, z], 90 - 50, 1.7, 1.5, 34),
    ]);
    worldProps = { timeSec: t, cDrop: 99, trophyGlow: 0.35 };
    actors = (
      <>
        {kai([-0.4, E_TOP, z], Math.PI / 2, 'idle', 'smile')}
        {nova([0.45, E_TOP, z], -Math.PI / 2, 'idle', 'smile')}
      </>
    );
  } else {
    // Loop: dive down through the clouds to a new player at Stage 1.
    const endS = st('s7_end', s.endSec - 1.5);
    const spawn: V3 = [7, -15.7, 16];
    cam = evaluateShot(t, [
      shot(s.startSec, s.startSec + 1.4, [2, 6, TROPHY[2] + 6], [4, 9, TROPHY[2] + 14], [0, 2, TROPHY[2]], [3, -6, 8], 46),
      shot(s.startSec + 1.4, s.endSec, [5.6, spawn[1] + 2.5, spawn[2] - 4.4], [5.9, spawn[1] + 2.4, spawn[2] - 3.7], [spawn[0], spawn[1] + 1.6, spawn[2]], [spawn[0], spawn[1] + 1.8, spawn[2]], 40),
    ]);
    worldProps = { timeSec: t, cDrop: 99, trophyGlow: 0.35 };
    actors = (
      <>
        {kai([-0.4, E_TOP, TROPHY[2] + 0.75], Math.PI / 2, 'idle', 'smile')}
        {nova([0.45, E_TOP, TROPHY[2] + 0.75], -Math.PI / 2, 'idle', 'smile')}
        <ScriptedCharacter id="mayor_bramble" position={spawn} rotationY={Math.PI + 0.4} action={t >= endS ? 'reach_up' : 'idle'} expression="shock" timeSec={t}
          hide={['hat', 'bow']} hair={{ style: 'curly', color: '#5A3B22' }} palette={NEWBIE_LOOK} />
      </>
    );
    if (t > s.endSec - 0.3) black = sprog(s.endSec - 0.3, s.endSec);
  }

  return (
    <EpisodeCanvas width={width} height={height} cam={cam} grade={grade} transform={tr.transform} flash={tr.flash} flashColor="#FFFFFF" black={black} alpha={tr.alpha} exposure={0.66}>
      <SkyObby {...worldProps} />
      {actors}
    </EpisodeCanvas>
  );
};
