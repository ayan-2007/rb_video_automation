import React from 'react';
import type { CameraPose } from '../cameraHelpers';
import { lerp } from '../cameraHelpers';
import { ScriptedCharacter, type ScriptedAction } from '../ScriptedCharacter';
import { EpisodeCanvas, evalCut as evaluateShot, face, faceY, shot, transitions, useTimeline, type V3 } from '../shotKit';
import { MidnightStation } from '../worlds/MidnightStation';
import { signTex } from '../worlds/textureKit';
import type { EpisodeRenderProps } from './Ep1Scene';

/** EPISODE 11: "THE MIDNIGHT TRAIN" — Juno waits for her late grandpa; a driverless train stops; he saves her; she's holding tomorrow's ticket. */

const JUNO_LOOK = { Shirt: '#E2557A', Sleeve: '#E2557A', ShirtFrontMat: '#FFE9C9', Pants: '#3B3F6B', Shoe: '#F4EFE6' };
const GRAMPS_LOOK = { Shirt: '#5C3B2A', Sleeve: '#5C3B2A', ShirtFrontMat: '#E9DEC4', Pants: '#3A3A3A', Shoe: '#20180F' };
const GHOST_LOOK = { Shirt: '#2C3036', Sleeve: '#2C3036', ShirtFrontMat: '#40454C', Pants: '#1C1E22', Shoe: '#111111', Skin: '#B9C3C6' };
const JF = faceY('toby');
const GF = faceY('mayor_bramble');
const STOP = 3.5; // trainX when the first car's left door (local -3.5) sits at world x 0
const ease = (p: number) => p * p * (3 - 2 * p);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export const Ep11Scene: React.FC<EpisodeRenderProps> = ({ episode, timeSec: t, width, height, lipsyncChars }) => {
  const { st, en, active, sc, sprog } = useTimeline(episode, t);
  const s = sc(active);
  const tr = transitions(episode, t, active, { s2: 'fade', s3: 'none', s4: 'whipR', s5: 'flash', s6: 'fade', s7: 'fade' });

  const juno = (pos: V3, rot: number, action: ScriptedAction, expr: any = 'neutral') => (
    <ScriptedCharacter id="toby" position={pos} rotationY={rot} action={action} expression={expr} timeSec={t}
      lipsync={lipsyncChars.toby} hide={['cap']} hair={{ style: 'long', color: '#2B1B14' }} palette={JUNO_LOOK} />
  );
  const gramps = (pos: V3, rot: number, action: ScriptedAction, expr: any = 'smile') => (
    <ScriptedCharacter id="mayor_bramble" position={pos} rotationY={rot} action={action} expression={expr} timeSec={t}
      lipsync={lipsyncChars.mayor_bramble} hide={['hat']} hair={{ style: 'short', color: '#D9D9D9' }} palette={GRAMPS_LOOK} />
  );
  const ghost = (id: string, pos: V3, rot: number, key: string) => (
    <ScriptedCharacter key={key} id={id} position={pos} rotationY={rot} action="idle" expression="neutral" timeSec={t}
      hide={['cap', 'sh']} hair={{ style: 'short', color: '#1A1A1A' }} palette={GHOST_LOOK} />
  );

  let cam: CameraPose = { pos: [0, 2, 8], look: [0, 1.4, 0], fov: 42 };
  let trainX = 60, door = 0, lights = 1, trainLit = 1;
  let black = t < 0.2 ? 1 - t / 0.2 : 0;
  let grade = 'saturate(1.02) contrast(1.08)';
  let J: V3 = [0.7, 0, 1.4], jRot = Math.PI, jAct: ScriptedAction = 'idle', jExpr: any = 'neutral';
  let gAct: ScriptedAction = 'idle', gExpr: any = 'smile';
  let turn = 0; // passengers: 0 facing along the car, 1 staring at Juno
  let ticket = false;

  if (active === 's1') {
    const n1s = st('s1_n1', 3), n1e = en('s1_n1', s.endSec), n1m = (n1s + n1e) / 2;
    jAct = t < n1s ? 'talk_gesture' : 'idle';
    jExpr = t < n1s ? 'smile' : 'neutral';
    if (t >= n1s && t < n1m) jRot = Math.PI / 2;
    cam = evaluateShot(t, [
      face(s.startSec, n1s, [J[0], JF, J[2]], 180 + 28, 1.6, 1.42, 38),
      shot(n1s, n1m, [6.5, 2.4, 1.0], [5.2, 2.2, 1.0], [0.7, 1.3, 1.4], [0.7, 1.2, 1.4], 46),
      shot(n1m, s.endSec, [2.2, 0.15, -1.4], [1.9, 0.25, -1.3], [0.7, 1.4, 1.4], [1.6, 2.6, 2.4], 42),
    ]);
  } else if (active === 's2') {
    const arS = st('s2_arrive', s.startSec), n1s = st('s2_n1', arS + 2), n1e = en('s2_n1', s.endSec);
    const doorS = lerp(n1s, n1e, 0.62);
    trainX = lerp(36, STOP, ease(clamp01((t - arS) / Math.max(0.5, doorS - 0.3 - arS))));
    door = ease(sprog(doorS, doorS + 0.8));
    lights = t < arS + 1.2 ? (Math.sin(t * 41) > 0.2 ? 0.3 : 1) : 1;
    jExpr = 'scared';
    jRot = t < n1s ? Math.PI * 0.62 : Math.PI;
    cam = evaluateShot(t, [
      shot(arS, n1s, [-3.0, 1.3, 0.45], [-2.7, 1.3, 0.45], [10, 1.3, -1.5], [8, 1.3, -1.6], 46),
      shot(n1s, doorS, [3.4, 1.7, 4.8], [2.6, 1.65, 4.4], [0.3, 1.4, -0.6], [0.2, 1.4, -0.8], 46),
      shot(doorS, s.endSec, [2.1, 1.85, 3.1], [1.9, 1.8, 2.8], [0, 1.6, -0.7], [0, 1.7, -0.8], 40),
    ]);
  } else if (active === 's3') {
    trainX = STOP; door = 1;
    const j1s = st('s3_j1', s.startSec + 3), n1s = st('s3_n1', j1s + 1.5), n1e = en('s3_n1', s.endSec), n1m = lerp(n1s, n1e, 0.45);
    gAct = t < j1s ? 'wave' : 'idle';
    jExpr = t < j1s ? 'shock' : t < n1s ? 'scared' : 'smile';
    jAct = t >= j1s && t < n1s ? 'talk_gesture' : 'idle';
    const step = sprog(n1m + 0.6, s.endSec);
    if (step > 0) { J = [lerp(0.7, 0.35, step), 0, lerp(1.4, 0.75, step)]; jAct = 'walk'; }
    cam = evaluateShot(t, [
      face(s.startSec, j1s, [0, GF, -0.8], -22, 1.7, 1.45, 36),
      face(j1s, n1s, [J[0], JF, J[2]], 180 + 70, 1.6, 1.42, 38),
      shot(n1s, n1m, [0.6, 2.1, 3.4], [0.6, 2.05, 3.1], [0, 1.9, -0.8], [0, 1.95, -0.8], 34),
      shot(n1m, s.endSec, [3.8, 1.5, 4.2], [3.4, 1.45, 3.8], [0.3, 1.2, 0.2], [0.2, 1.2, 0.0], 44),
    ]);
  } else if (active === 's4') {
    trainX = STOP;
    const tuS = st('s4_turn', s.startSec), n1s = st('s4_n1', tuS + 1.2), n1e = en('s4_n1', n1s + 3), n1m = (n1s + n1e) / 2;
    const g1s = st('s4_g1', n1e), slS = st('s4_slam', s.endSec - 1.1);
    turn = ease(sprog(tuS + 0.3, tuS + 0.6));
    lights = t < tuS + 1.0 ? (Math.sin(t * 37) > 0.1 ? 0.25 : 1) : 0.8;
    trainLit = t < tuS + 1.0 ? (Math.sin(t * 29) > 0 ? 0.35 : 1) : 0.75;
    J = t < slS ? [0.35, 0, 0.75] : [0.35, 0, lerp(0.75, 1.9, ease(sprog(slS, slS + 0.5)))];
    jExpr = 'scared'; jAct = t >= slS ? 'cower' : 'idle';
    gExpr = t < g1s ? 'smile' : 'shock'; gAct = t >= g1s ? 'push_door' : 'idle';
    door = t < slS ? 1 : 1 - ease(sprog(slS, slS + 0.3));
    grade = 'saturate(0.9) contrast(1.14)';
    cam = evaluateShot(t, [
      shot(tuS, n1s, [0.9, 1.6, 2.4], [0.85, 1.62, 2.2], [0, 1.7, -2.3], [0, 1.75, -2.3], 38),
      shot(n1s, n1m, [0.1, 1.95, 0.45], [0.15, 1.95, 0.35], [1.0, 1.95, -2.1], [1.0, 1.98, -2.1], 34),
      shot(n1m, g1s, [0.25, 1.85, 3.3], [0.25, 1.85, 3.0], [0, 1.7, -1.6], [0, 1.75, -1.6], 40),
      face(g1s, slS, [0, GF, -0.8], -20, 1.6, 1.38, 36),
      shot(slS, s.endSec, [3.4, 1.55, 3.8], [3.2, 1.5, 3.6], [0.2, 1.3, 0.2], [0.2, 1.25, 0.4], 44),
    ]);
  } else if (active === 's5') {
    const j1e = en('s5_j1', s.startSec + 1.8), n1s = st('s5_n1', j1e), goS = st('s5_gone', s.endSec - 1.2);
    const dep = clamp01((t - s.startSec) / Math.max(1, goS - s.startSec));
    trainX = STOP - 55 * dep * dep;
    trainLit = 0.8;
    const run = sprog(s.startSec, j1e);
    J = [lerp(0.35, -3.6, run), 0, lerp(1.9, 1.1, run)];
    jRot = -Math.PI / 2 - (t < j1e ? 0.25 : 0);
    jAct = t < j1e ? 'run' : t < goS ? 'reach_up' : 'idle';
    jExpr = 'scared';
    cam = evaluateShot(t, [
      shot(s.startSec, n1s, [2.6, 1.6, 3.6], [-1.0, 1.6, 3.3], [0.3, 1.2, 0.8], [-3.6, 1.2, 0.6], 44),
      face(n1s, goS, [-3.6, JF, 1.1], -55, 1.7, 1.45, 38),
      shot(goS, s.endSec, [9, 2.9, 4.7], [8.4, 2.8, 4.5], [-3.6, 1.0, 1.0], [-3.6, 1.0, 1.0], 44),
    ]);
  } else if (active === 's6') {
    J = [-3.6, 0, 1.1];
    const n1s = st('s6_n1', s.startSec + 1), n1e = en('s6_n1', s.endSec), n1m = lerp(n1s, n1e, 0.62);
    jAct = 'idle'; jExpr = t < n1m ? 'neutral' : 'scared';
    ticket = true;
    lights = 0.85;
    cam = evaluateShot(t, [
      shot(s.startSec, n1s, [-2.4, 1.75, 2.6], [-2.6, 1.7, 2.3], [-3.6, 1.0, 1.0], [-3.6, 0.95, 0.9], 40),
      shot(n1s, n1m, [-3.64, 1.12, -1.5], [-3.64, 1.14, -1.2], [-3.58, 1.2, 0.5], [-3.58, 1.22, 0.5], 30),
      face(n1m, s.endSec, [J[0], JF, J[2]], 180 + 30, 1.5, 1.3, 36),
    ]);
  } else {
    J = [-3.6, 0, 1.1];
    const n1s = st('s7_n1', s.startSec), endS = st('s7_end', s.endSec - 1.8), n1m = lerp(n1s, endS, 0.5);
    jExpr = 'scared';
    jRot = t < n1m ? -Math.PI / 2 : Math.PI;
    lights = t > endS ? (Math.sin(t * 31) > 0.3 ? 0.2 : 0.9) : 0.85;
    // the train's headlight creeps back out of the tunnel at the very end
    trainX = t > endS ? lerp(-90, -40, sprog(endS, s.endSec)) : -90;
    cam = evaluateShot(t, [
      shot(n1s, n1m, [-12, 2.2, 0.9], [-11, 2.0, 1.0], [-3.6, 1.2, 1.1], [-3.6, 1.1, 1.1], 42),
      shot(n1m, s.endSec, [2.4, 2.75, 0.5], [2.4, 3.1, 1.25], [2.4, 3.35, 2.4], [2.4, 3.35, 2.4], 40),
    ]);
    if (t > s.endSec - 0.4) black = sprog(s.endSec - 0.4, s.endSec);
  }

  // the train interior cast rides with the first car
  const ox = trainX - STOP;
  const ghosts: Array<[string, number, number, number]> = [
    ['officer_pip', 1.0, -2.0, -Math.PI / 2],
    ['barnabas', -1.1, -2.1, Math.PI / 2],
    ['barnabas', 2.4, -2.5, -Math.PI / 2],
    ['officer_pip', -2.5, -2.5, Math.PI / 2],
  ];
  const showTrainCast = Math.abs(ox) < 40;

  return (
    <EpisodeCanvas width={width} height={height} cam={cam} grade={grade} transform={tr.transform} flash={tr.flash} flashColor="#FFFFFF" black={black} alpha={tr.alpha} exposure={1.05}>
      <MidnightStation timeSec={t} lights={lights} trainX={trainX} door={door} trainLit={trainLit} />
      {juno(J, jRot, jAct, jExpr)}
      {showTrainCast && gramps([ox, 0, -0.8], 0, gAct, gExpr)}
      {showTrainCast && ghosts.map(([id, x, z, r], i) => ghost(id, [x + ox, 0, z], lerp(r, 0, turn), `g${i}`))}
      {ticket && (
        <mesh position={[-3.62, 0.86, 0.5]} rotation={[0.35, Math.PI, 0]}>
          <planeGeometry args={[0.6, 0.15]} />
          <meshStandardMaterial map={signTex('JUNO 12:01', '#F3E6C4', '#8A1C1C')} emissive="#F3E6C4" emissiveIntensity={0.15} />
        </mesh>
      )}
    </EpisodeCanvas>
  );
};
