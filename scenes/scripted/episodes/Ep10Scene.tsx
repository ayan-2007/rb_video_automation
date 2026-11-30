import React from 'react';
import type { CameraPose } from '../cameraHelpers';
import { lerp } from '../cameraHelpers';
import { ScriptedCharacter, type ScriptedAction } from '../ScriptedCharacter';
import { EpisodeCanvas, evalCut as evaluateShot, face, faceY, shot, transitions, useTimeline, type V3 } from '../shotKit';
import { MirrorMaze, reflL, reflR } from '../worlds/MirrorMaze';
import type { EpisodeRenderProps } from './Ep1Scene';

/** EPISODE 10: "THE REFLECTION THAT SMILED" — Theo smiles in the Mirror Maze; the boy who walks out isn't Theo. */

const THEO_LOOK = { Shirt: '#1F8A8A', Sleeve: '#1F8A8A', ShirtFrontMat: '#F2E6CC', Pants: '#2B2B3A', Shoe: '#E8E0D0' };
const PIA_LOOK = { Shirt: '#F2B33A', Sleeve: '#F2B33A', ShirtFrontMat: '#3A2A50', Pants: '#3A4A7A', Shoe: '#2A1E1A' };
const TF = faceY('sam');
const PF = faceY('clara');
const yawTo = (a: V3, b: V3) => Math.atan2(b[0] - a[0], b[2] - a[2]);
const deg = (r: number) => (r * 180) / Math.PI;

export const Ep10Scene: React.FC<EpisodeRenderProps> = ({ episode, timeSec: t, width, height, lipsyncChars }) => {
  const { st, en, active, sc, sprog } = useTimeline(episode, t);
  const s = sc(active);
  const tr = transitions(episode, t, active, { s2: 'whipL', s3: 'none', s4: 'whipR', s5: 'flash', s6: 'fade', s7: 'fade' });

  const theo = (pos: V3, rot: number, action: ScriptedAction, expr: any = 'neutral', talk = true, key?: string) => (
    <ScriptedCharacter key={key} id="sam" position={pos} rotationY={rot} action={action} expression={expr} timeSec={t}
      lipsync={talk ? lipsyncChars.sam : undefined} hide={['hp', 'spike']} hair={{ style: 'curly', color: '#C77A2E' }} palette={THEO_LOOK} />
  );
  const pia = (pos: V3, rot: number, action: ScriptedAction, expr: any = 'neutral') => (
    <ScriptedCharacter id="clara" position={pos} rotationY={rot} action={action} expression={expr} timeSec={t}
      lipsync={lipsyncChars.clara} hide={['gl']} hair={{ style: 'long', color: '#B8322A' }} palette={PIA_LOOK} />
  );
  /** Theo plus his two side-mirror copies (normal reflections). */
  const withMirrors = (pos: V3, rot: number, action: ScriptedAction, expr: any, left?: { action: ScriptedAction; expr: any; yaw?: number }) => {
    const L = reflL(pos, rot), R = reflR(pos, rot);
    return (
      <>
        {theo(pos, rot, action, expr)}
        {theo(L.pos, left?.yaw ?? L.yaw, left?.action ?? action, left?.expr ?? expr, !left, 'L')}
        {theo(R.pos, R.yaw, action, expr, true, 'R')}
      </>
    );
  };

  let cam: CameraPose = { pos: [0, 2, 8], look: [0, 1.5, 0], fov: 42 };
  let actors: React.ReactNode = null;
  let lights = 1;
  let black = t < 0.2 ? 1 - t / 0.2 : 0;
  const grade = 'saturate(0.96) contrast(1.08)';

  if (active === 's1') {
    // Midway at night, outside the maze. Pia warns Theo; he heads for the door.
    const t1s = st('s1_t1', 2.6), n1s = st('s1_n1', 5), n1e = en('s1_n1', s.endSec), n1m = (n1s + n1e) / 2;
    const PP: V3 = [-1.0, 0, 2.6];
    const T0: V3 = [0.4, 0, 1.6], DOOR: V3 = [0, 0, -0.7];
    const walk = sprog(n1m, s.endSec);
    const tp: V3 = t < n1m ? T0 : [lerp(T0[0], DOOR[0], walk), 0, lerp(T0[2], DOOR[2], walk)];
    const pYaw = t < n1m ? yawTo(PP, T0) : yawTo(PP, tp);
    cam = evaluateShot(t, [
      face(s.startSec, t1s, [PP[0], PF, PP[2]], deg(yawTo(PP, T0)) - 40, 1.6, 1.45, 38),
      face(t1s, n1s, [T0[0], TF, T0[2]], deg(yawTo(T0, PP)) - 30, 1.6, 1.45, 38),
      shot(n1s, n1m, [3.2, 2.8, 9.5], [2.4, 2.5, 8.0], [0, 2.5, 0.5], [0, 2.3, 0.5], 46),
      shot(n1m, s.endSec, [1.7, 1.9, 4.8], [1.3, 1.8, 4.0], [0, 1.4, 0.8], [0, 1.4, -0.2], 42),
    ]);
    actors = (
      <>
        {pia(PP, pYaw, t < t1s ? 'talk_gesture' : 'idle', t < t1s ? 'scared' : 'neutral')}
        {theo(tp, t < n1m ? yawTo(T0, PP) : Math.PI, t < n1m ? (t >= t1s && t < n1s ? 'talk_gesture' : 'idle') : 'walk', 'smile')}
      </>
    );
  } else if (active === 's2') {
    // Inside: every reflection copies him. He grins at the left mirror.
    const t1s = st('s2_t1', s.startSec + 3.5), mid = (s.startSec + t1s) / 2;
    const zT = lerp(-0.7, -5.0, sprog(s.startSec, t1s - 0.3));
    const turn = sprog(t1s - 0.3, t1s);
    const rot = lerp(Math.PI, Math.PI * 1.5, turn); // face -x (left mirror)
    const P: V3 = [0, 0, zT];
    cam = evaluateShot(t, [
      shot(s.startSec, mid, [0.55, 2.25, -4.6], [0.5, 2.15, -5.4], [0, 1.4, -1.0], [0, 1.4, -2.7], 52),
      shot(mid, t1s, [0.8, 1.95, -2.9], [0.75, 1.9, -3.5], [-1.6, 1.4, -4.6], [-1.7, 1.45, -5.4], 46),
      shot(t1s, s.endSec, [0.6, 2.0, -2.2], [0.55, 1.98, -2.4], [-2.2, 1.7, -5.2], [-2.3, 1.7, -5.1], 36),
    ]);
    actors = withMirrors(P, rot, t < t1s - 0.3 ? 'walk' : t < t1s + 0.2 ? 'idle' : 'talk_gesture', t >= t1s ? 'smile' : 'neutral');
  } else if (active === 's3') {
    // Lights flicker. Theo stops smiling; his left reflection keeps smiling, then waves on its own.
    const flE = en('s3_flicker', s.startSec + 1.1), n1s = st('s3_n1', flE), n1e = en('s3_n1', n1s + 2.4), n1m = (n1s + n1e) / 2;
    const t1s = st('s3_t1', n1e), waveS = st('s3_wave', t1s + 1.2);
    lights = t < flE ? (Math.sin(t * 37) > 0.15 ? 0.22 : 1) : 0.72;
    const P: V3 = [0, 0, -5.0];
    const LEFT_YAW = Math.PI / 2; // the left reflection keeps facing out of the mirror
    let rot = Math.PI * 1.5, act: ScriptedAction = 'idle', expr: any = t < n1s ? 'smile' : 'scared';
    let leftAct: ScriptedAction = 'idle';
    if (t >= t1s && t < waveS) { rot = lerp(Math.PI * 1.5, Math.PI * 2, sprog(t1s, t1s + 0.3)); act = 'talk_gesture'; }
    if (t >= waveS) { act = 'cower'; leftAct = 'wave'; }
    cam = evaluateShot(t, [
      shot(s.startSec, n1s, [0.55, 1.98, -2.4], [0.5, 1.96, -2.6], [-2.3, 1.7, -5.1], [-2.35, 1.72, -5.05], 36),
      shot(n1s, n1m, [-0.4, 1.88, -4.2], [-0.48, 1.88, -4.3], [-2.4, TF, -5.0], [-2.4, TF - 0.02, -5.0], 32),
      shot(n1m, t1s, [0.5, 2.1, -2.4], [0.45, 2.05, -2.7], [-0.9, 1.6, -5.0], [-1.0, 1.6, -5.0], 44),
      shot(t1s, waveS, [0.35, 2.0, -2.2], [0.3, 1.95, -2.6], [0, TF - 0.1, -5.0], [-0.3, TF - 0.15, -5.0], 40),
      shot(waveS, s.endSec, [0.85, 1.7, -3.4], [0.8, 1.75, -3.7], [-1.9, 1.5, -5.0], [-1.9, 1.5, -5.0], 42),
    ]);
    actors = withMirrors(P, rot, act, expr, { action: leftAct, expr: 'smile', yaw: LEFT_YAW });
  } else if (active === 's4') {
    // He runs for the door. Every reflection stands still and turns to watch him.
    const doorS = st('s4_door', s.endSec - 1.1), n1s = st('s4_n1', s.startSec + 1.2), n1e = en('s4_n1', doorS), n1m = (n1s + n1e) / 2;
    lights = 0.6 + 0.2 * Math.sin(t * 9);
    const zT = t < doorS ? lerp(-5.0, -0.3, sprog(s.startSec, doorS)) : lerp(-0.3, 2.2, sprog(doorS, s.endSec));
    const P: V3 = [0, 0, zT];
    const watchers: React.ReactNode[] = [];
    [-1.2, -2.9, -4.6, -6.3].forEach((z, i) => {
      [-2.4, 2.4].forEach((x) => {
        const w: V3 = [x, 0, z];
        watchers.push(theo(w, yawTo(w, P), 'idle', 'smile', false, `w${i}${x}`));
      });
    });
    if (t < n1m) cam = { pos: [0.45, 2.15, Math.min(zT + 3.0, 3.2)], look: [0, 1.45, zT], fov: 52 };
    else
      cam = evaluateShot(t, [
        shot(n1m, doorS, [0.75, 2.4, -0.9], [0.72, 2.35, -1.0], [-0.9, 1.4, -5.2], [-0.8, 1.35, -4.4], 50),
        shot(doorS, s.endSec, [2.6, 1.7, 5.2], [2.4, 1.65, 4.8], [0, 1.3, 0.8], [-0.2, 1.3, 1.4], 42),
      ]);
    actors = (
      <>
        {theo(P, 0, 'run', 'scared')}
        {zT < -0.5 && watchers}
        {t >= doorS && pia([-0.9, 0, 3.6], yawTo([-0.9, 0, 3.6], P), 'shock', 'shock')}
      </>
    );
  } else if (active === 's5') {
    // Pia: "You were gone for an hour!" Theo: "...a minute." He smiles a little too long.
    const t1s = st('s5_t1', s.startSec + 2), hugS = st('s5_hug', s.endSec - 0.9);
    const TP: V3 = [-0.2, 0, 2.2];
    const run = sprog(s.startSec, s.startSec + 0.6);
    const close = sprog(hugS, hugS + 0.35);
    const PP: V3 = [lerp(-0.9, -0.2, run), 0, t < hugS ? 3.6 : lerp(3.6, 3.2, close)];
    const hugging = t >= hugS + 0.3;
    cam = evaluateShot(t, [
      face(s.startSec, t1s, [-0.2, PF, 3.6], 180 + 40, 1.7, 1.5, 36),
      face(t1s, hugS, [TP[0], TF, TP[2]], 50, 1.7, 1.5, 36),
      shot(hugS, s.endSec, [2.2, 1.8, 3.6], [2.4, 1.85, 3.4], [-0.2, 1.5, 2.7], [-0.2, 1.55, 2.7], 40),
    ]);
    const smiling = t > lerp(t1s, hugS, 0.65);
    actors = (
      <>
        {theo(TP, 0, hugging ? 'hug_left' : t >= t1s ? 'talk_gesture' : 'idle', smiling ? 'smile' : 'neutral')}
        {pia(PP, Math.PI, hugging ? 'hug_right' : t < t1s || (t >= st('s5_p2', 99) && t < en('s5_p2', 0)) ? 'talk_gesture' : 'idle', t < t1s ? 'scared' : t >= st('s5_p2', 99) ? 'neutral' : 'smile')}
      </>
    );
  } else if (active === 's6') {
    // The twist: in the funhouse mirror behind them, the real Theo pounds on the glass.
    const n1s = st('s6_n1', s.startSec), n1e = en('s6_n1', s.endSec - 1.6), n1m = (n1s + n1e) / 2, bangS = st('s6_bang', n1e);
    cam = evaluateShot(t, [
      shot(s.startSec, n1m, [1.9, 1.75, 5.6], [1.6, 1.7, 5.0], [-1.4, 1.5, 0.8], [-1.5, 1.5, 0.6], 46),
      shot(n1m, bangS, [1.6, 1.95, 3.3], [1.55, 1.95, 3.25], [-0.2, TF, 2.2], [-0.2, TF, 2.2], 32),
      shot(bangS, s.endSec, [-2.2, 1.7, 3.4], [-2.35, 1.72, 3.0], [-2.6, 1.6, -0.45], [-2.6, 1.6, -0.45], 40),
    ]);
    const pound = t >= bangS ? Math.abs(Math.sin((t - bangS) * 7)) * 0.04 : 0;
    actors = (
      <>
        {theo([-0.2, 0, 2.2], 0, 'hug_left', 'smile', false)}
        {pia([-0.2, 0, 3.2], Math.PI, 'hug_right', 'smile')}
        {theo([-2.6, 0, -0.45 + pound], 0, t >= bangS ? 'shake_bars' : 'idle', 'scared', false, 'trapped')}
      </>
    );
  } else {
    // Loop: they walk away; the camera pushes into the mirror. The trapped Theo stares out at us.
    const n1s = st('s7_n1', s.startSec), endS = st('s7_end', s.endSec - 1.4), n1m = lerp(n1s, endS, 0.45);
    const w = sprog(s.startSec, n1m);
    const TP: V3 = [lerp(-0.2, 2.8, w), 0, lerp(2.2, 4.4, w)];
    const PP: V3 = [lerp(0.4, 3.4, w), 0, lerp(2.6, 4.9, w)];
    const yaw = yawTo([-0.2, 0, 2.2], [2.8, 0, 4.4]);
    cam = evaluateShot(t, [
      shot(s.startSec, n1m, [-2.6, 2.2, 7.2], [-2.2, 2.1, 6.8], [0.3, 1.3, 2.6], [2.6, 1.3, 4.4], 46),
      shot(n1m, s.endSec, [-2.2, 1.74, 5.0], [-2.5, 1.72, 3.0], [-2.6, 1.6, -0.45], [-2.6, 1.62, -0.45], 40),
    ]);
    if (t > s.endSec - 0.35) black = sprog(s.endSec - 0.35, s.endSec);
    actors = (
      <>
        {theo(TP, yaw, 'walk', 'smile', false)}
        {pia(PP, yaw, 'walk', 'smile')}
        {theo([-2.6, 0, -0.45], 0, t < endS ? 'shake_bars' : 'idle', 'scared', false, 'trapped')}
      </>
    );
  }

  return (
    <EpisodeCanvas width={width} height={height} cam={cam} grade={grade} transform={tr.transform} flash={tr.flash} flashColor="#FFFFFF" black={black} alpha={tr.alpha} exposure={1.0}>
      <MirrorMaze timeSec={t} lights={lights} />
      {actors}
    </EpisodeCanvas>
  );
};
