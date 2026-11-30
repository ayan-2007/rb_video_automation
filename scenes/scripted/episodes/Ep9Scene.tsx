import React from 'react';
import * as THREE from 'three';
import { lerp } from '../cameraHelpers';
import type { CameraPose } from '../cameraHelpers';
import { ScriptedCharacter } from '../ScriptedCharacter';
import { around, EpisodeCanvas, evalCut as evaluateShot, face, faceY, shot, transitions, useTimeline, type V3 } from '../shotKit';
import { GALLERY, GullIsland, ROOM, SEA, seaY, stairPoint, TOWER } from '../worlds/GullIsland';
import type { EpisodeRenderProps } from './Ep1Scene';

/** EPISODE 9: "THE LAST LIGHT" — a girl climbs a storm-struck lighthouse to bring her father home. */

const WREN_LOOK = { Shirt: '#F2C230', Sleeve: '#F2C230', ShirtFrontMat: '#E3A81B', Pants: '#2B3A55', Shoe: '#3A2A1E' };
const DAD_LOOK = { Shirt: '#2F4A5E', Sleeve: '#2F4A5E', ShirtFrontMat: '#D9D2C0', Pants: '#3B3328', Shoe: '#1E1E1E' };
const WF = faceY('milo');
const DF = faceY('chef_bruno');
const deg = (r: number) => (r * 180) / Math.PI;
const rel = (x: number, y: number, z: number): V3 => [TOWER[0] + x, y, TOWER[2] + z];
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Dad's head (world) on the rolling boat — same transform GullIsland applies. */
const DAD_LOCAL = new THREE.Vector3(0, 0.83, 1.15);
const dadHead = (bp: V3, yaw: number, storm: number, t: number): V3 => {
  const r = Math.sin(t * 1.7) * 0.12 * storm;
  const by = seaY(bp[0], bp[2], t, storm * 1.3, SEA);
  const v = DAD_LOCAL.clone().add(new THREE.Vector3(0, DF, 0)).applyEuler(new THREE.Euler(r * 0.6, yaw, r));
  return [bp[0] + v.x, by + v.y, bp[2] + v.z];
};

export const Ep9Scene: React.FC<EpisodeRenderProps> = ({ episode, timeSec: t, width, height, lipsyncChars }) => {
  const { st, en, active, sc, sprog } = useTimeline(episode, t);
  const s = sc(active);
  const tr = transitions(episode, t, active, { s2: 'flash', s3: 'whipL', s4: 'whipR', s5: 'fade', s6: 'fade', s7: 'none' });

  const wren = (pos: V3, rot: number, action: any, expr: any = 'neutral') => (
    <ScriptedCharacter id="milo" position={pos} rotationY={rot} action={action} expression={expr} timeSec={t} lipsync={lipsyncChars.milo}
      hide={['beanie', 'backpack']} hair={{ style: 'long', color: '#6B3E26' }} palette={WREN_LOOK} />
  );
  const dad = (pos: V3, rot: number, action: any, expr: any = 'neutral') => (
    <ScriptedCharacter id="chef_bruno" position={pos} rotationY={rot} action={action} expression={expr} timeSec={t} lipsync={lipsyncChars.chef_bruno}
      hide={['chefBand', 'chefPuff']} hair={{ style: 'short', color: '#4A3626' }} palette={DAD_LOOK} />
  );

  const strikeT = st('s2_strike', 8) + 0.15;
  const igniteT = st('s4_ignite', 40);
  const strikes = [1.4, strikeT, st('s3_climb', 20) + 0.9, st('s3_w2', 26) + 0.4, st('s4_crank', 32) + 0.6];
  // lamp: on → struck out → flickers back on at ignition
  const fl = t - igniteT - 0.25;
  const lampOn = t < strikeT + 0.2 || (fl > 0 && (fl > 0.7 || Math.sin(fl * 47) > 0.1));
  const lampBoost = fl > 0 ? Math.max(0, 1.4 - fl * 0.8) : 0;

  let cam: CameraPose = { pos: [0, 2, 10], look: [0, 1, 0], fov: 42 };
  let boatPos: V3 = [-24, 0, -34];
  let boatYaw = 0.6;
  let storm = 1;
  let dawn = 0;
  let crank = 0;
  let showRoom = false;
  let bolt = false;
  let boat2: V3 | undefined;
  let dadOnBoat = true;
  let noRain = false;
  let actors: React.ReactNode = null;
  let black = t < 0.25 ? 1 - t / 0.25 : 0;
  let grade = 'saturate(0.95) contrast(1.1)';
  let exposure = 1.6;

  const dadBoatShot = (s0: number, s1: number, off: number, bp: V3, yaw: number) => {
    const h = dadHead(bp, yaw, storm, t);
    const p = sprog(s0, s1);
    return { pos: around(h, deg(yaw) + off, lerp(3.4, 3.0, p), 0.15), look: h, fov: 36 } as CameraPose;
  };

  if (active === 's1') {
    const d1s = st('s1_d1', 3), n1s = st('s1_n1', 6), n1e = en('s1_n1', s.endSec), n1m = (n1s + n1e) / 2;
    const WP: V3 = [ROOM[0] + 0.5, 0, ROOM[2] - 2.0];
    showRoom = true;
    if (t < d1s) {
      cam = evaluateShot(t, [face(s.startSec, d1s, [WP[0], WF, WP[2]], 18, 1.9, 1.65, 36, 8)]);
      noRain = true;
    } else if (t < n1s) {
      cam = dadBoatShot(d1s, n1s, 28, boatPos, boatYaw);
    } else {
      cam = evaluateShot(t, [
        shot(n1s, n1m, [-31, 2.4, -45], [-30, 2.8, -43], [-24, 1.5, -34], [0, 9, -3], 44),
        shot(n1m, s.endSec, [7, 1.2, 9], [6, 1.5, 7.5], [0, 10, -3], [0, 13, -3], 44),
      ]);
    }
    actors = wren(WP, 0, t < d1s ? 'talk_gesture' : 'idle', 'scared');
  } else if (active === 's2') {
    const strS = st('s2_strike', s.startSec), strE = en('s2_strike', strS + 1.2);
    const w1s = st('s2_w1', strE), n1s = st('s2_n1', w1s + 2), n1e = en('s2_n1', s.endSec), n1m = (n1s + n1e) / 2;
    const WP: V3 = [4.6, 0, -8.5];
    const wRot = Math.atan2(TOWER[0] - WP[0], TOWER[2] - WP[2]);
    const entry = stairPoint(0).pos;
    const pre: V3 = [entry[0], 0, entry[2] - 0.6];
    const run = sprog(n1m, n1m + 1.5);
    const climbK = clamp01((t - n1m - 1.5) / Math.max(0.3, s.endSec - n1m - 1.5)) * 2.5;
    let wPos: V3 = WP, wR = wRot, wA: any = 'shock';
    if (t >= n1m) {
      if (run < 1) {
        wPos = [lerp(WP[0], pre[0], run), 0, lerp(WP[2], pre[2], run)];
        wR = Math.atan2(pre[0] - WP[0], pre[2] - WP[2]);
        wA = 'run';
      } else {
        const sp = stairPoint(climbK);
        wPos = sp.pos; wR = sp.yaw; wA = 'run';
      }
    } else if (t >= n1s) wA = 'idle';
    bolt = true;
    cam = evaluateShot(t, [
      shot(s.startSec, w1s, [16, 5, 16], [15, 5.5, 14.5], [0, 10, -3], [0, 10.5, -3], 46),
      face(w1s, n1s, [WP[0], WF, WP[2]], deg(wRot) + 22, 1.8, 1.6, 36),
      shot(n1s, n1m, around([WP[0], 0.9, WP[2]], deg(wRot) + 180 + 18, 2.6), around([WP[0], 0.8, WP[2]], deg(wRot) + 180 + 10, 2.2), [0, 9, -3], [0, 12.5, -3], 44),
    ]);
    if (t >= n1m) { const q = sprog(n1m, s.endSec); cam = { pos: [lerp(10.5, 9.5, q), lerp(2.0, 2.6, q), lerp(-7.5, -4.5, q)], look: [wPos[0], wPos[1] + 1.3, wPos[2]], fov: 44 }; }
    actors = wren(wPos, wR, wA, 'scared');
  } else if (active === 's3') {
    const cS = st('s3_climb', s.startSec), cE = en('s3_climb', cS + 1.4);
    const w1s = st('s3_w1', cE), w2s = st('s3_w2', w1s + 3), w3s = st('s3_w3', w2s + 2.5);
    let k = 0, act: any = 'run', expr: any = 'scared';
    if (t < w1s) {
      k = lerp(3, 11, sprog(s.startSec, w1s));
      const sp = stairPoint(k), a = (k / 120) * Math.PI * 6 + 0.7;
      cam = { pos: rel(Math.cos(a) * 8.5, sp.pos[1] + 1.2, Math.sin(a) * 8.5), look: [sp.pos[0], sp.pos[1] + 1.3, sp.pos[2]], fov: 44 };
    } else if (t < w2s) {
      k = lerp(48, 56, sprog(w1s, w2s)); act = 'walk'; expr = 'neutral';
      const sp = stairPoint(k), a = (k / 120) * Math.PI * 6 + 0.32;
      cam = { pos: rel(Math.cos(a) * 6.4, sp.pos[1] + 2.3, Math.sin(a) * 6.4), look: [sp.pos[0], sp.pos[1] + 1.7, sp.pos[2]], fov: 40 };
    } else if (t < w3s) {
      k = lerp(104, 111, sprog(w2s, w3s)); act = 'walk';
      const sp = stairPoint(k);
      const h: V3 = [sp.pos[0], sp.pos[1] + WF, sp.pos[2]];
      cam = { pos: around(h, deg(sp.yaw) + 25, lerp(2.0, 1.75, sprog(w2s, w3s)) * 1.6), look: h, fov: 34 };
    } else {
      const p = sprog(w3s, s.endSec);
      k = lerp(113, 120, clamp01(p / 0.6));
      cam = { pos: rel(4.9, GALLERY + 1.7, 3.6), look: rel(2.9, GALLERY + 1.3, -0.4), fov: 42 };
      if (p > 0.6) {
        const q = (p - 0.6) / 0.4;
        actors = wren(rel(lerp(3.55, 2.6, q), GALLERY, lerp(0, 0.2, q)), lerp(0, -0.63, q), q < 1 ? 'walk' : 'idle', 'neutral');
      }
    }
    if (!actors) {
      const sp = stairPoint(k);
      actors = wren(sp.pos, sp.yaw, act, expr);
    }
  } else if (active === 's4') {
    const crS = st('s4_crank', s.startSec), w1s = st('s4_w1', crS + 1.6), igS = st('s4_ignite', w1s + 2), d1s = st('s4_d1', igS + 1.8);
    const WP = rel(1.0, GALLERY, 2.2);
    crank = Math.max(0, t - crS) * 0.25;
    boatPos = [-20, 0, -29];
    if (t < d1s) {
      cam = evaluateShot(t, [
        shot(s.startSec, w1s, rel(2.9, GALLERY + 2.0, 4.8), rel(2.7, GALLERY + 1.9, 4.5), rel(1.0, GALLERY + 1.0, 2.2), rel(1.0, GALLERY + 1.05, 2.2), 42),
        face(w1s, igS, [WP[0], GALLERY + WF, WP[2]], -40, 1.8, 1.5, 34),
        shot(igS, d1s, [14, GALLERY + 3, 10], [12, GALLERY + 2, 8], [0, GALLERY + 1, -3], [0, GALLERY + 0.8, -3], 46),
      ]);
    } else {
      cam = dadBoatShot(d1s, s.endSec, 24, boatPos, boatYaw);
      grade = 'saturate(1.05) contrast(1.08)';
    }
    actors = wren(WP, -Math.PI / 2, t < igS + 0.3 ? 'arcade_mash' : 'shock', t < igS ? 'angry' : 'smile');
  } else if (active === 's5') {
    const d2s = st('s5_d2', s.startSec + 4), w1s = st('s5_w1', d2s + 2), w1e = en('s5_w1', s.endSec);
    const p = sprog(s.startSec, s.endSec);
    boatPos = [lerp(-20, -14, p), 0, lerp(-29, -21, p)];
    const dir = new THREE.Vector2(boatPos[0] - TOWER[0], boatPos[2] - TOWER[2]).normalize();
    const WP = rel(dir.x * 2.35, GALLERY, dir.y * 2.35);
    const wR = Math.atan2(dir.x, dir.y);
    const wh: V3 = [WP[0], GALLERY + WF, WP[2]];
    const d1m = (s.startSec + d2s) / 2, w1m = lerp(w1s, w1e, 0.6);
    if (t < d1m) cam = dadBoatShot(s.startSec, d1m, 30, boatPos, boatYaw);
    else
      cam = evaluateShot(t, [
        shot(d1m, d2s, [boatPos[0] - 7, 5.5, boatPos[2] - 9], [boatPos[0] - 6, 5, boatPos[2] - 7.5], [boatPos[0], 1, boatPos[2]], [0, 8, -3], 44),
        face(d2s, w1s, wh, deg(wR) + 16, 1.9, 1.7, 36),
        face(w1s, w1m, wh, deg(wR) - 12, 1.7, 1.45, 34),
        shot(w1m, s.endSec, around(wh, deg(wR) + 180 + 22, 1.7), around(wh, deg(wR) + 180 + 16, 1.9), [boatPos[0], 0.5, boatPos[2]], [boatPos[0], 1, boatPos[2]], 40),
      ]);
    grade = 'saturate(1.0) contrast(1.06)';
    actors = wren(WP, wR, 'idle', t >= w1s ? 'smile' : 'neutral');
  } else if (active === 's6') {
    const dkE = en('s6_dock', s.startSec + 1.6), d1s = st('s6_d1', dkE), hS = st('s6_hug', s.endSec - 1.2);
    storm = 0.25; dawn = 1; dadOnBoat = false; exposure = 1.05;
    boatPos = [-4.1, 0, 16.6]; boatYaw = 0;
    const run = sprog(s.startSec, dkE), close = sprog(hS, hS + 0.4);
    const wz = t < dkE ? lerp(8.2, 12.0, run) : lerp(12.0, 12.25, close);
    const dz = t < dkE ? lerp(15.8, 14.0, run) : t < hS ? 14.0 : lerp(14.0, 13.25, close);
    const hugging = t >= hS + 0.3;
    cam = evaluateShot(t, [
      shot(s.startSec, d1s, [6, 2.2, 17], [5.4, 2.0, 14.5], [-2, 1.2, 10.5], [-2, 1.3, 12.5], 46),
      face(d1s, hS, [-2, DF, 14.0], 180 - 45, 1.8, 1.6, 34),
      shot(hS, s.endSec, [1.9, 1.8, 12.9], [2.2, 1.9, 12.75], [-2, 1.5, 12.75], [-2, 1.55, 12.75], 40),
    ]);
    grade = 'saturate(1.12) contrast(1.04)';
    actors = (
      <>
        {wren([-2, 0, wz], 0, hugging ? 'hug_left' : t < dkE ? 'run' : 'idle', 'smile')}
        {dad([-2, 0, dz], Math.PI, hugging ? 'hug_right' : t < dkE ? 'walk' : 'idle', 'smile')}
      </>
    );
  } else {
    const n2s = st('s7_n2', s.startSec + 3.5);
    dadOnBoat = false;
    boatPos = [-4.1, 0, 16.6]; boatYaw = 0;
    if (t < n2s) {
      storm = 0.25; dawn = 1; exposure = 1.05;
      cam = evaluateShot(t, [shot(s.startSec, n2s, [0.6, 2.0, 15.8], [12, 14, 28], [-2, 1.5, 12.7], [0, 8, -3], 44)]);
      grade = 'saturate(1.12) contrast(1.04)';
      actors = (
        <>
          {wren([-2, 0, 12.25], 0, 'hug_left', 'smile')}
          {dad([-2, 0, 13.25], Math.PI, 'hug_right', 'smile')}
        </>
      );
    } else {
      storm = 0.55;
      boat2 = [-14, 0, 22];
      cam = evaluateShot(t, [shot(n2s, s.endSec, [-20.5, 4.2, 30.5], [-19.5, 3.8, 29.2], [-14, 1.2, 22], [-6, 6, 8], 42)]);
      if (t > s.endSec - 0.35) black = sprog(s.endSec - 0.35, s.endSec);
    }
  }

  const rainCenter: V3 = noRain ? [0, -200, 0] : [cam.pos[0], cam.pos[1] - 6, cam.pos[2]];
  const boatKids = dadOnBoat ? dad([0, 0.83, 1.15], 0, active === 's4' ? 'point' : 'idle', active === 's4' || active === 's5' ? 'smile' : 'scared') : null;

  return (
    <EpisodeCanvas width={width} height={height} cam={cam} grade={grade} transform={tr.transform} flash={tr.flash} flashColor="#FFFFFF" black={black} alpha={tr.alpha} exposure={exposure}>
      <GullIsland timeSec={t} lampOn={lampOn} lampBoost={lampBoost} strikes={strikes} dawn={dawn} storm={storm} boatPos={boatPos} boatYaw={boatYaw}
        crank={crank} showRoom={showRoom} rainCenter={rainCenter} boatKids={boatKids} bolt={bolt} boat2={boat2} />
      {actors}
    </EpisodeCanvas>
  );
};
