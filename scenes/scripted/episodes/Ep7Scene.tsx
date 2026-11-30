import React from 'react';
import * as THREE from 'three';
import { lerp } from '../cameraHelpers';
import type { CameraPose } from '../cameraHelpers';
import { ScriptedCharacter } from '../ScriptedCharacter';
import { EpisodeCanvas, evalCut as evaluateShot, face, faceY, shot, transitions, useTimeline, type V3 } from '../shotKit';
import { Blackrock, CELL } from '../worlds/Blackrock';
import type { EpisodeRenderProps } from './Ep1Scene';

/** EPISODE 7: "THE TEN SECOND GAP" — prison break, a searchlight gap, and a confession. */

const JUMP = { Shirt: '#E2702B', Sleeve: '#E2702B', ShirtFrontMat: '#F4B98E', Pants: '#D4652A', Shoe: '#26262C' };
const REX = JUMP;
const JAX = { ...JUMP, Hair: '#24170F' };
const GUARD = { Shirt: '#1F2E4A', Sleeve: '#1F2E4A', ShirtFrontMat: '#8396BC', Pants: '#152034', Shoe: '#111111', Accent: '#C9A227' };

const CX = CELL[0];
const RF = faceY('barnabas');
const JF = faceY('sam');
const PF = faceY('officer_pip');

export const Ep7Scene: React.FC<EpisodeRenderProps> = ({ episode, timeSec, width, height, lipsyncChars }) => {
  const { st, en, active, sc, sprog, prog } = useTimeline(episode, timeSec);
  const s = sc(active);
  const tr = transitions(episode, timeSec, active, { s2: 'whipL', s3: 'fade', s4: 'whipR', s5: 'none', s6: 'whipL', s7: 'fade' });

  const rex = (pos: V3, rot: number, action: any, expr: any = 'neutral') => (
    <ScriptedCharacter id="barnabas" position={pos} rotationY={rot} action={action} expression={expr} timeSec={timeSec} lipsync={lipsyncChars.barnabas}
      hide={['cap']} hair={{ style: 'short', color: '#9A9A9A' }} palette={REX} />
  );
  const jax = (pos: V3, rot: number, action: any, expr: any = 'scared') => (
    <ScriptedCharacter id="sam" position={pos} rotationY={rot} action={action} expression={expr} timeSec={timeSec} lipsync={lipsyncChars.sam}
      hide={['hp']} palette={JAX} />
  );
  const guard = (pos: V3, rot: number, action: any, expr: any = 'angry') => (
    <ScriptedCharacter id="officer_pip" position={pos} rotationY={rot} action={action} expression={expr} timeSec={timeSec} lipsync={lipsyncChars.officer_pip}
      hide={['cap', 'sh']} hair={{ style: 'short', color: '#2E2018' }} palette={GUARD} />
  );
  const torch = (from: V3, to: V3) => {
    const mid: V3 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2];
    const len = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    return (
      <group>
        <mesh position={mid} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]).normalize())}>
          <cylinderGeometry args={[0.06, 0.6, len, 16, 1, true]} />
          <meshBasicMaterial color="#FFF6D8" transparent opacity={0.12} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
        <pointLight position={to} color="#FFF2CC" intensity={3} distance={4} />
      </group>
    );
  };

  let cam: CameraPose = { pos: [0, 2, 6], look: [0, 1.5, 0], fov: 40 };
  let world: React.ReactNode = null;
  let actors: React.ReactNode = null;
  let grade = 'saturate(0.9) contrast(1.12)';
  let flash = tr.flash;
  let black = timeSec < 0.3 ? 1 - timeSec / 0.3 : 0;

  if (active === 's1') {
    // HOOK in the cell: Jax at the window, Rex on the bunk.
    const j1s = st('s1_j1', 0.15), j1e = en('s1_j1', 4), j1m = (j1s + j1e) / 2;
    const n1s = st('s1_n1', 6), n1e = en('s1_n1', s.endSec), n1m = (n1s + n1e) / 2;
    cam = evaluateShot(timeSec, [
      shot(s.startSec, j1m, [CX + 0.4, 1.9, 4.6], [CX + 0.6, 1.95, 3.5], [CX + 0.8, 1.6, -0.9], [CX + 0.9, 1.75, -1.0], 40),
      face(j1m, st('s1_r1', j1e), [CX + 0.9, JF, -1.0], -18, 1.6, 1.45, 38),
      face(st('s1_r1', j1e), n1s, [CX - 1.5, RF - 0.5, -0.9], 62, 2.0, 1.8, 36),
      shot(n1s, n1m, [CX + 3.6, 2.9, 4.8], [CX + 3.0, 2.7, 4.1], [CX - 0.4, 1.0, -0.6], [CX - 0.4, 1.0, -0.6], 44),
      shot(n1m, s.endSec, [-16, 7, 16], [-13, 6, 13], [2, 3, -4], [3, 3.2, -4], 46),
    ]);
    world = <Blackrock timeSec={timeSec} area={timeSec >= n1m ? 'yard' : 'cell'} beamOn={false} beamX={lerp(-12, 12, prog(n1m, s.endSec))} />;
    actors = (
      <>
        {jax([CX + 0.9, 0, -1.0], -0.35, 'idle', 'scared')}
        {rex([CX - 1.5, 0.08, -0.9], Math.PI / 2, 'sit', 'neutral')}
      </>
    );
  } else if (active === 's2') {
    // 2:00 — the light leaves the window; vent opens.
    const ventS = st('s2_vent', s.startSec + 2), ventE = en('s2_vent', ventS + 1.3);
    const ventP = sprog(ventS, ventE);
    const afterClock = timeSec >= en('s2_clock', s.startSec + 0.9);
    cam = evaluateShot(timeSec, [
      shot(s.startSec, st('s2_r1', s.startSec + 0.9), [CX + 1.8, 2.2, 0.7], [CX + 1.75, 2.25, 0.4], [CX + 0.9, 2.3, -2.1], [CX + 0.9, 2.3, -2.1], 36),
      face(st('s2_r1', 1), ventS, [CX - 0.9, RF, -0.4], 30, 1.25, 1.15, 40),
      shot(ventS, ventE, [CX + 1.9, 2.5, 1.8], [CX + 1.75, 2.35, 1.75], [CX - 1.8, 0.55, 0.75], [CX - 1.9, 0.5, 0.8], 56),
      face(st('s2_j1', ventE), st('s2_r2', ventE + 1.5), [CX + 0.3, JF, -0.9], -40, 1.6, 1.5, 38),
      face(st('s2_r2', ventE + 1.5), s.endSec, [CX - 0.9, RF, -0.4], 35, 1.25, 1.15, 40),
    ]);
    world = <Blackrock timeSec={timeSec} area="cell" beamOn={afterClock} ventOpen={ventP} />;
    actors = (
      <>
        {timeSec >= ventS && timeSec < ventE ? rex([CX - 1.65, 0, 0.35], -0.7, 'reach_down', 'angry') : rex([CX - 0.9, 0, -0.4], timeSec >= st('s2_r2', 99) ? -0.35 : 0.4, 'idle', 'angry')}
        {jax([CX + 0.3, 0, -0.9], -1.17, 'idle', 'scared')}
      </>
    );
    grade = afterClock ? 'saturate(0.85) contrast(1.15) brightness(0.92)' : grade;
  } else if (active === 's3') {
    // The yard: run, the beam comes back, hide behind crates.
    const runS = s.startSec, runE = en('s3_run', s.startSec + 1.5);
    const beamS = st('s3_beam', s.endSec - 1.7);
    const crouchE = runS + 0.45;
    const runP = sprog(crouchE, st('s3_j1', runE + 2.5));
    const path = (a: [number, number], w: [number, number], b: [number, number]): V3 =>
      runP < 0.82 ? [lerp(a[0], w[0], runP / 0.82), 0, lerp(a[1], w[1], runP / 0.82)] : [lerp(w[0], b[0], (runP - 0.82) / 0.18), 0, lerp(w[1], b[1], (runP - 0.82) / 0.18)];
    const rexP: V3 = path([-3.4, -4.4], [-1.9, 3.4], [-0.6, 3.7]);
    const jaxP: V3 = path([-2.6, -4.3], [-1.0, 3.6], [0.5, 3.9]);
    const crouching = timeSec < crouchE;
    const runYaw = (a: [number, number], b: [number, number]) => Math.atan2(b[0] - a[0], b[1] - a[1]);
    const rexYaw = runP < 0.82 ? runYaw([-3.4, -4.4], [-1.9, 3.4]) : runYaw([-1.9, 3.4], [-0.6, 3.7]);
    const jaxYaw = runP < 0.82 ? runYaw([-2.6, -4.3], [-1.0, 3.6]) : runYaw([-1.0, 3.6], [0.5, 3.9]);
    const hiding = timeSec >= st('s3_r1', beamS);
    const beamX = timeSec < beamS ? lerp(12, 8.5, prog(s.startSec, beamS)) : lerp(8.5, -10, prog(beamS, s.endSec));
    const mid: V3 = [(rexP[0] + jaxP[0]) / 2, 1.2, (rexP[2] + jaxP[2]) / 2];
    cam = evaluateShot(timeSec, [
      shot(runS, runE, [-9, 3.6, -1], [-8, 3.2, 1], mid, mid, 44),
      shot(runE, st('s3_j1', runE + 2), [2.6, 0.9, 7.2], [2.2, 1.0, 6.6], mid, mid, 42),
      face(st('s3_j1', runE + 2), st('s3_r1', runE + 3), [jaxP[0], JF, jaxP[2]], -25, 1.9, 1.7, 36),
      face(st('s3_r1', runE + 3), beamS, [rexP[0], RF - 0.6, rexP[2]], 180 + 30, 1.9, 1.7, 36),
      shot(beamS, s.endSec, [5.6, 5.6, -3.0], [5.2, 5.4, -2.5], [-0.2, 0.6, 3.6], [-0.2, 0.6, 3.6], 42),
    ]);
    world = <Blackrock timeSec={timeSec} area="yard" beamX={beamX} />;
    actors = (
      <>
        {rex(rexP, hiding ? Math.PI : runP >= 1 ? 0 : rexYaw, hiding ? 'cower' : crouching ? 'kneel_light' : runP >= 1 ? 'idle' : 'run', 'angry')}
        {jax(jaxP, hiding ? Math.PI - 0.3 : runP >= 1 ? 0 : jaxYaw, hiding ? 'cower' : crouching ? 'kneel_light' : runP >= 1 ? 'idle' : 'run', 'scared')}
      </>
    );
  } else if (active === 's4') {
    // The wall: rope, alarm, the guard — and Rex refuses to climb.
    const alarmS = st('s4_alarm', s.startSec + 1.1);
    const alarm = timeSec >= alarmS;
    const climbP = sprog(s.startSec + 0.8, st('s4_r2', s.endSec - 2.5)); // climb starts in the voice-free rope montage
    const jaxY = lerp(0, 3.2, climbP);
    const guardP: V3 = [lerp(-9, -2.5, sprog(alarmS, st('s4_p1', alarmS + 1) + 0.8)), 0, lerp(-3, 4.5, sprog(alarmS, st('s4_p1', alarmS + 1) + 0.8))];
    const r2s = st('s4_r2', s.endSec - 2.5);
    cam = evaluateShot(timeSec, [
      shot(s.startSec, alarmS, [3.4, 4.4, 2.2], [3.0, 4.2, 2.8], [0.4, 1.8, 8.6], [0.4, 2.2, 8.8], 46),
      shot(alarmS, st('s4_p1', alarmS + 1), [-4, 5.2, 0.5], [-3.5, 4.8, 1.2], [0, 2.6, 8.8], [0, 2.6, 8.8], 46),
      face(st('s4_p1', alarmS + 1), st('s4_r1', alarmS + 3), [guardP[0], PF, guardP[2]], 35, 2.0, 1.8, 36),
      face(st('s4_r1', alarmS + 3), st('s4_j1', alarmS + 5), [0.2, RF, 7.9], 180 - 20, 1.9, 1.7, 36),
      face(st('s4_j1', alarmS + 5), r2s, [0.5, jaxY + JF, 9.2], 180 + 25, 1.8, 1.6, 36),
      face(r2s, s.endSec, [0.2, RF, 7.9], 180 + 12, 1.7, 1.5, 36),
    ]);
    world = <Blackrock timeSec={timeSec} area="yard" beamX={lerp(-6, -2, prog(s.startSec, s.endSec))} rope alarm={alarm} />;
    actors = (
      <>
        {rex([0.2, 0, 7.9], timeSec >= alarmS ? Math.PI : 0, timeSec < alarmS ? 'reach_up' : 'arms_crossed', timeSec >= r2s ? 'neutral' : 'angry')}
        {(() => {
          const pu = sprog(s.endSec - 0.5, s.endSec);
          if (pu > 0) return jax([0.5, lerp(jaxY, 4.5, pu) + Math.sin(pu * Math.PI) * 0.35, lerp(9.2, 10.0, pu)], Math.PI, 'jump', 'scared');
          const bob = climbP > 0 && climbP < 1 ? Math.abs(Math.sin(timeSec * 9)) * 0.06 : 0;
          return jax([0.5, jaxY + bob, 9.2], timeSec >= st('s4_j1', 99) ? Math.PI : 0, timeSec >= st('s4_j1', 99) ? 'reach_down' : 'reach_up', 'scared');
        })()}
        {alarm && guard(guardP, 0.6, 'point', 'angry')}
      </>
    );
    grade = alarm ? 'saturate(1.0) contrast(1.15)' : grade;
  } else if (active === 's5') {
    // The confession. Jax on top of the wall, Rex below.
    const n1s = st('s5_n1', s.startSec), n1e = en('s5_n1', s.startSec + 5), n1m = (n1s + n1e) / 2;
    const overS = st('s5_over', s.endSec - 0.9);
    const dropP = sprog(overS, s.endSec);
    const jaxPos: V3 = [0.5, 4.5 * (1 - dropP) + 4 * 0.6 * dropP * (1 - dropP), lerp(10.0, 11.6, dropP)];
    cam = evaluateShot(timeSec, [
      shot(s.startSec, n1m, [2.6, 1.2, 3.6], [2.3, 1.3, 4.2], [0.5, 4.9, 10], [0.5, 5.2, 10], 44),
      face(n1m, st('s5_r1', n1e), [0.2, RF, 5.8], 15, 1.8, 1.6, 36),
      face(st('s5_r1', n1e), st('s5_j1', n1e + 3), [0.2, RF, 5.8], -18, 1.7, 1.55, 36),
      face(st('s5_j1', n1e + 3), st('s5_r2', n1e + 4), [jaxPos[0], jaxPos[1] + JF - 0.6, jaxPos[2]], 180 - 10, 1.8, 1.6, 36),
      face(st('s5_r2', n1e + 4), overS, [0.2, RF, 5.8], 0, 1.5, 1.4, 30),
      shot(overS, s.endSec, [3.4, 2.0, 4.6], [3.6, 2.2, 4.4], [0.5, 5.0, 10.2], [0.5, 4.2, 10.6], 42),
    ]);
    world = <Blackrock timeSec={timeSec} area="yard" beamOn={false} rope alarm />;
    actors = (
      <>
        {rex([0.2, 0, 5.8], 0.05, 'idle', 'smile')}
        {jax(jaxPos, timeSec >= overS ? 0 : Math.PI, timeSec >= overS ? 'jump' : 'kneel_light', 'scared')}
        {guard([-2.5, 0, 4.5], 0.6, 'idle', 'angry')}
      </>
    );
    grade = 'saturate(0.8) contrast(1.1)';
  } else if (active === 's6') {
    // The guard finds only Rex.
    const p1s = st('s6_p1', s.startSec);
    const gp = sprog(s.startSec, p1s + 0.6);
    const guardP: V3 = [lerp(-1.5, 1.3, gp), 0, lerp(5.0, 6.8, gp)];
    const gRot = -0.44;
    cam = evaluateShot(timeSec, [
      face(s.startSec, st('s6_r1', s.startSec + 1.8), [guardP[0], PF, guardP[2]], -65, 1.9, 1.75, 36),
      face(st('s6_r1', 1.8), s.endSec, [0.3, RF - 0.45, 8.9], 180 + 20, 2.1, 1.9, 38),
    ]);
    world = <Blackrock timeSec={timeSec} area="yard" beamOn={false} alarm />;
    actors = (
      <>
        {guard(guardP, gRot, gp < 1 ? 'walk' : 'idle', 'angry')}
        {rex([0.3, 0, 8.9], Math.PI, 'kneel_light', 'smile')}
        {timeSec < st('s6_r1', 99) && torch([guardP[0] - 0.3, 1.5, guardP[2] + 0.3], [0.3, 0.15, 8.2])}
      </>
    );
    grade = 'saturate(0.85) contrast(1.12)';
  } else {
    // Dawn on the cliff. Jax looks back at the prison. The searchlight finds the camera.
    const n1s = st('s7_n1', s.startSec + 0.9), n1e = en('s7_n1', s.endSec - 1.6), n1m = (n1s + n1e) / 2;
    const endS = st('s7_end', s.endSec - 1.6);
    cam = evaluateShot(timeSec, [
      shot(s.startSec, n1s, [1.8, 2.6, 25.2], [1.5, 2.4, 24.6], [0, 3.2, 10], [0, 3.2, 10], 42),
      face(n1s, n1m, [0, JF, 22], 180 - 20, 2.0, 1.8, 34),
      shot(n1m, endS, [2.6, 2.5, 25.4], [2.2, 2.9, 26.2], [0, 2.0, 21], [0, 3.0, 12], 44),
      shot(endS, s.endSec, [2.3, 2.7, 24.6], [2.6, 3.1, 25.4], [0, 3.2, 10], [0, 3.8, 10], 44),
    ]);
    world = <Blackrock timeSec={timeSec} area="cliff" dawn={sprog(s.startSec, s.startSec + 1.5)} rain={0.15} beamX={lerp(-8, 8, prog(s.startSec, s.endSec))} />;
    actors = jax([0, 0, 22], Math.PI, 'idle', 'smile');
    grade = 'saturate(1.05) contrast(1.05)';
    flash = Math.max(flash, sprog(endS + 0.7, s.endSec - 0.15) * 0.95);
    if (timeSec > s.endSec - 0.15) black = 1;
  }

  return (
    <EpisodeCanvas width={width} height={height} cam={cam} grade={grade} transform={tr.transform} flash={flash} flashColor="#F4F8FF" black={black} alpha={tr.alpha} exposure={0.95}>
      {world}
      {actors}
    </EpisodeCanvas>
  );
};
