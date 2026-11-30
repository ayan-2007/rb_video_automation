import React from 'react';
import { ThreeCanvas } from '@remotion/three';
import * as THREE from 'three';
import { AbsoluteFill } from 'remotion';
import { evaluateShot, lerp, ScriptedCameraRig, segProgress, smoothstep, type CameraPose } from '../cameraHelpers';
import { GoldenDustMotes3D, SlowMoTears3D } from '../KitVFX';
import { ScriptedCharacter } from '../ScriptedCharacter';
import { FrostmereBridge } from '../worlds/FrostmereBridge';
import type { EpisodeRenderProps } from './Ep1Scene';

/**
 * EPISODE 6: "DON'T TURN AROUND" — one rule, one night, one goodbye.
 * World: Frostmere Bridge (bespoke). Milo walks toward camera (+Z); the voice is always behind him (-Z).
 * Character scale: Milo/Sam ~2.3 tall (face y≈2.0), Toby face y≈1.45. Close-up ≈2.2 away, ECU ≈1.7 @ fov 32.
 */

type V3 = [number, number, number];
type Shot = Parameters<typeof evaluateShot>[1][number];

const MF = 2.0; // Milo / Sam face height
const TF = 1.45; // Toby face height
const MX = -0.35; // Milo's lane
const TX = 0.75; // Toby's lane
const SAM_Z = -2.3; // Sam's spot behind Milo

// Episode-specific winter outfits so the cast doesn't look like every other episode
const MILO_LOOK = { Shirt: '#2C4A7E', Sleeve: '#2C4A7E', ShirtFrontMat: '#9DB4E0', Pants: '#33343F', Hair: '#EDE6D6', Accent: '#E0A526', Backpack: '#5E2B2B', Shoe: '#4A3426' };
const TOBY_LOOK = { Shirt: '#5E9A4C', Sleeve: '#5E9A4C', ShirtFrontMat: '#D8F0C8', Pants: '#4A3A2C', Hair: '#7A4BA3', Shoe: '#2E2E38' };
const SAM_LOOK = { Shirt: '#3D3D46', Sleeve: '#3D3D46', ShirtFrontMat: '#C9C9D6', Pants: '#22242C', Hair: '#3A2A1E', HeadphonesRed: '#3D3D46' };

/** Camera orbiting a target: angle 0 = in front of a +Z-facing character, 180 = in front of a -Z-facing one. */
const around = (t: V3, deg: number, d: number, dy = 0.06): V3 => {
  const a = (deg * Math.PI) / 180;
  return [t[0] + Math.sin(a) * d, t[1] + dy, t[2] + Math.cos(a) * d];
};
const face = (s: number, e: number, t: V3, deg: number, d0: number, d1: number, fov = 36, deg1 = deg): Shot => ({
  startSec: s,
  endSec: e,
  posStart: around(t, deg, d0 * 1.15),
  posEnd: around(t, deg1, d1 * 1.15),
  lookStart: t,
  lookEnd: t,
  fov,
});
const shot = (s: number, e: number, p0: V3, p1: V3, l0: V3, l1: V3 = l0, fov = 42): Shot => ({
  startSec: s,
  endSec: e,
  posStart: p0,
  posEnd: p1,
  lookStart: l0,
  lookEnd: l1,
  fov,
});

export const Ep6Scene: React.FC<EpisodeRenderProps> = ({ episode, timeSec, width, height, lipsyncChars }) => {
  const { scenes, lines: L, marks: M } = episode;
  const { s1, s2, s3, s4, s5, s6, s7 } = scenes;
  const st = (id: string, fb: number) => L[id]?.startSec ?? M[id]?.startSec ?? fb;
  const en = (id: string, fb: number) => L[id]?.endSec ?? M[id]?.endSec ?? fb;

  let activeId = 's1';
  for (const sc of episode.sceneList) if (timeSec >= sc.startSec) activeId = sc.id;

  let containerTransform = 'none';
  let flashOpacity = 0;
  let blackOpacity = 0;
  let dissolveAlpha = 1;
  const whip = (sc: { startSec: number }, dir: number) => {
    if (timeSec - sc.startSec < 0.2) containerTransform = `translateX(${dir * (1 - smoothstep(segProgress(timeSec, sc.startSec, sc.startSec + 0.2))) * 140}px)`;
  };
  if (activeId === 's2') whip(s2, -1);
  if (activeId === 's3') whip(s3, 1);
  if (activeId === 's4') whip(s4, -1);
  if (activeId === 's5' && timeSec - s5.startSec < 0.25) flashOpacity = 0.85 * (1 - segProgress(timeSec, s5.startSec, s5.startSec + 0.25));
  if (activeId === 's6') whip(s6, 1);
  if (activeId === 's7' && timeSec - s7.startSec < 0.4) dissolveAlpha = smoothstep(segProgress(timeSec, s7.startSec, s7.startSec + 0.4));
  if (timeSec < 0.3) blackOpacity = 1 - timeSec / 0.3;

  let cam: CameraPose = { pos: [0, 2, 5], look: [0, 1.6, 0], fov: 40 };
  let world: React.ReactNode = null;
  let actors: React.ReactNode = null;
  let grade = 'saturate(0.92) contrast(1.1) brightness(0.98)';

  const milo = (pos: V3, rot: number, action: any, expression: any) => (
    <ScriptedCharacter id="milo" position={pos} rotationY={rot} action={action} expression={expression} timeSec={timeSec} lipsync={lipsyncChars.milo} props={['scarf']} scarfColor="#E0A526" palette={MILO_LOOK} />
  );
  const toby = (pos: V3, rot: number, action: any, expression: any) => (
    <ScriptedCharacter id="toby" position={pos} rotationY={rot} action={action} expression={expression} timeSec={timeSec} lipsync={lipsyncChars.toby} props={['scarf']} scarfColor="#E94B6A" palette={TOBY_LOOK} />
  );
  const sam = (pos: V3, rot: number, action: any, fade: number) => (
    <ScriptedCharacter id="sam" position={pos} rotationY={rot} action={action} expression="smile" timeSec={timeSec} lipsync={lipsyncChars.sam} props={['scarf']} scarfColor="#B8433A" palette={SAM_LOOK} fadeProgress={fade} keeperGhostGlow castGroundShadow={false} />
  );

  if (activeId === 's1') {
    // HOOK: Toby whispers that someone behind just said Milo's name.
    const z = lerp(-13, -6.5, segProgress(timeSec, s1.startSec, s1.endSec));
    const n1s = st('s1_n1', s1.startSec + 3), n1e = en('s1_n1', s1.endSec);
    const n1mid = (n1s + n1e) / 2;
    cam = evaluateShot(timeSec, [
      face(s1.startSec, st('s1_m1', s1.startSec + 2), [TX, TF, z], 12, 2.0, 1.75, 36),
      face(st('s1_m1', 2), n1s, [MX, MF, z], -14, 2.3, 2.0, 36),
      // Locked-off wides: the kids walk INTO frame past lanterns & seams
      shot(n1s, n1mid, [0.5, 1.4, -1.0], [0.45, 1.45, -1.4], [0, 1.6, -10], [0, 1.6, -10], 44),
      shot(n1mid, s1.endSec, [5.2, 4.4, -3.5], [5.0, 4.8, -4.2], [0, 0.8, -8.0], [0, 0.8, -7.5], 44),
    ]);
    world = <FrostmereBridge timeSec={timeSec} snow={1} />;
    actors = (
      <>
        {milo([MX, 0, z], 0, 'walk', timeSec > st('s1_m1', 2) ? 'scared' : 'neutral')}
        {toby([TX, 0, z], -0.25, 'walk', 'scared')}
      </>
    );
  } else if (activeId === 's2') {
    // Lanterns die one by one behind them; the voice; Toby runs.
    const runS = st('s2_run', s2.endSec - 1);
    const z = lerp(-6.5, 0, segProgress(timeSec, s2.startSec, runS));
    const outZ = lerp(-11, z - 2.5, smoothstep(segProgress(timeSec, s2.startSec, en('s2_s1', s2.endSec))));
    const tobyZ = timeSec >= runS ? lerp(z, z + 10, smoothstep(segProgress(timeSec, runS, s2.endSec))) : z;
    cam = evaluateShot(timeSec, [
      shot(s2.startSec, st('s2_n1', s2.startSec + 1.3), [1.1, 0.9, 1.5], [1.0, 0.95, 1.2], [0, 1.8, -9]),
      shot(st('s2_n1', 1), st('s2_s1', 3), [0.2, 2.2, z + 5.2], [0.2, 2.15, z + 4.5], [0.2, 1.7, z], [0.2, 1.7, z], 40),
      face(st('s2_s1', 3), en('s2_s1', 4), [MX, MF + 0.05, z], 0, 1.75, 1.6, 30),
      face(st('s2_t1', 4), en('s2_t1', 5), [TX, TF, z], 18, 1.9, 1.7, 36),
      face(st('s2_m1', 5), runS, [MX, MF, z], -20, 2.2, 2.0, 36),
      shot(runS, s2.endSec, [2.4, 2.0, z + 5.5], [2.8, 2.2, z + 7.5], [0.5, 1.3, tobyZ]),
    ]);
    world = <FrostmereBridge timeSec={timeSec} snow={1} lanternsOutBelowZ={outZ} />;
    actors = (
      <>
        {milo([MX, 0, z], 0, timeSec >= runS ? 'idle' : 'walk', 'scared')}
        {toby([TX, 0, tobyZ], timeSec >= runS ? 0 : -0.25, timeSec >= runS ? 'run' : 'walk', 'scared')}
      </>
    );
  } else if (activeId === 's3') {
    // Alone. Footprints appear behind him — nobody is making them.
    const printP = smoothstep(segProgress(timeSec, s3.startSec, en('s3_s2', s3.endSec)));
    const n1s = st('s3_n1', s3.endSec - 3);
    cam = evaluateShot(timeSec, [
      shot(s3.startSec, st('s3_m1', s3.startSec + 2), [1.3, 1.4, 4.2], [1.15, 1.45, 3.7], [MX, 0.6, -5]),
      face(st('s3_m1', 2), st('s3_s2', 3.5), [MX, MF, 0], -8, 2.0, 1.8, 34),
      shot(st('s3_s2', 3.5), st('s3_m2', 6), [1.2, 1.1, -1.4], [1.1, 1.15, -1.9], [MX, 0.05, -5], [MX, 0.1, -5.6], 46),
      face(st('s3_m2', 6), n1s, [MX, MF + 0.05, 0], 0, 1.7, 1.55, 30),
      shot(n1s, s3.endSec, [6, 5.2, 5], [7, 6.4, 2], [0, 0.6, -2.5], [0, 0.6, -3], 44),
    ]);
    world = <FrostmereBridge timeSec={timeSec} snow={1} lanternsOutBelowZ={-1.8} prints={{ fromZ: -10, toZ: SAM_Z + 0.3, progress: printP, x: MX }} />;
    const shocked = timeSec >= st('s3_m1', 99);
    actors = milo([MX, 0, 0], 0, shocked ? 'shock' : 'idle', shocked ? 'shock' : 'scared');
  } else if (activeId === 's4') {
    // The bargain, then the turn.
    const turnS = st('s4_turn', s4.endSec - 2.3), turnE = en('s4_turn', s4.endSec);
    const turnP = smoothstep(segProgress(timeSec, turnS + 0.25, turnE - 0.35));
    const samFade = timeSec < turnS ? 1 : lerp(1, 0.38, smoothstep(segProgress(timeSec, turnE - 0.7, turnE)));
    cam = evaluateShot(timeSec, [
      face(s4.startSec, st('s4_s1', s4.startSec + 2.5), [MX, MF, 0], -16, 2.2, 2.0, 36),
      shot(st('s4_s1', 2.5), st('s4_m2', 5), [0.9, 2.0, 2.6], [0.8, 2.05, 2.2], [MX, 1.6, -4]),
      face(st('s4_m2', 5), st('s4_s2', 7), [MX, MF, 0], 18, 2.1, 1.9, 36),
      shot(st('s4_s2', 7), turnS, [3.4, 1.8, 0.8], [3.0, 1.85, 0.3], [MX, 1.6, -0.6]),
      // Push from his face, round to over his shoulder as he turns; Sam forms in the fog.
      shot(turnS, turnE, around([MX, MF, 0], 10, 2.4), [MX + 0.95, 2.35, 1.9], [MX, MF, 0], [MX, 1.9, SAM_Z], 38),
    ]);
    world = <FrostmereBridge timeSec={timeSec} snow={1} lanternsOutBelowZ={-1.8} prints={{ fromZ: -10, toZ: SAM_Z + 0.3, progress: 1, x: MX }} />;
    actors = (
      <>
        {milo([MX, 0, 0], lerp(0, Math.PI, turnP), 'idle', 'scared')}
        {samFade < 0.99 && sam([MX, 0, SAM_Z], 0, 'idle', samFade)}
      </>
    );
    grade = `saturate(${lerp(0.92, 0.7, segProgress(timeSec, turnS, turnE)).toFixed(3)}) contrast(1.12)`;
  } else if (activeId === 's5') {
    // Face to face with his brother (Milo faces -Z at z=0, Sam faces +Z at SAM_Z).
    const tearP = segProgress(timeSec, st('s5_m1', s5.startSec + 2), en('s5_m2', s5.endSec));
    cam = evaluateShot(timeSec, [
      face(s5.startSec, st('s5_m1', s5.startSec + 2.4), [MX, MF, SAM_Z], 38, 2.0, 1.8, 34),
      face(st('s5_m1', 2.4), st('s5_s2', 5), [MX, MF, 0], 218, 2.0, 1.8, 34),
      face(st('s5_s2', 5), st('s5_m2', 7.5), [MX, MF, SAM_Z], 14, 2.1, 1.9, 34),
      face(st('s5_m2', 7.5), st('s5_s3', 9), [MX, MF, 0], 180, 1.8, 1.6, 30),
      shot(st('s5_s3', 9), s5.endSec, [3.6, 2.0, -0.6], [3.2, 2.05, -1.0], [MX, 1.75, SAM_Z / 2]),
    ]);
    world = <FrostmereBridge timeSec={timeSec} snow={0.9} lanternsOutBelowZ={-1.8} prints={{ fromZ: -10, toZ: SAM_Z + 0.3, progress: 1, x: MX }} />;
    actors = (
      <>
        {milo([MX, 0, 0], Math.PI, timeSec >= st('s5_m2', 99) ? 'cower' : 'talk_gesture', 'scared')}
        {sam([MX, 0, SAM_Z], 0, 'talk_gesture', 0.38)}
        <SlowMoTears3D origin={[MX, 1.9, -0.45]} progress={tearP} />
      </>
    );
    grade = 'saturate(0.78) contrast(1.1)';
  } else if (activeId === 's6') {
    // The hug. Sam dissolves into light, every lantern relights, the snow stops.
    const disS = st('s6_dissolve', s6.endSec - 3), disE = en('s6_dissolve', s6.endSec - 1);
    const dP = smoothstep(segProgress(timeSec, disS, disE));
    const m1s = st('s6_m1', disE);
    const hugZ = -1.0;
    const mid: V3 = [MX, 1.8, hugZ / 2];
    cam = evaluateShot(timeSec, [
      shot(s6.startSec, disS, [3.0, 2.1, -0.1], [2.7, 2.05, -0.5], mid, mid, 38),
      shot(disS, m1s, [3.0, 2.3, 1.6], [5.0, 5.6, 4.8], mid, [MX, 1.4, -1.5], 44),
      face(m1s, s6.endSec, [MX, MF, 0], 180, 2.0, 1.8, 34),
    ]);
    world = (
      <FrostmereBridge
        timeSec={timeSec}
        snow={lerp(0.9, 0.2, dP)}
        lanternsOutBelowZ={lerp(-1.8, -12, dP)}
        lanternBoost={dP}
        prints={{ fromZ: -10, toZ: SAM_Z + 0.3, progress: 1 - dP, x: MX }}
      />
    );
    actors = (
      <>
        {milo([MX, 0, 0], Math.PI, dP > 0.6 ? 'idle' : 'hug_right', dP > 0.6 ? 'smile' : 'scared')}
        {dP < 0.98 && sam([MX, 0, hugZ], 0, 'hug_left', lerp(0.38, 1, dP))}
        {dP > 0.05 && <GoldenDustMotes3D timeSec={timeSec} />}
      </>
    );
    grade = `saturate(${lerp(0.8, 1.05, dP).toFixed(3)}) contrast(1.08) brightness(${lerp(1, 1.08, dP).toFixed(3)})`;
  } else {
    // Dawn. Toby returns. The rule's last line. Then a whisper for Toby.
    const p = segProgress(timeSec, s7.startSec, s7.endSec);
    const tobyZ = lerp(7, 2.0, smoothstep(segProgress(timeSec, s7.startSec, en('s7_t1', s7.startSec + 1.8))));
    const n1s = st('s7_n1', s7.startSec + 3), n1e = en('s7_n1', s7.endSec - 2);
    const n1mid = (n1s + n1e) / 2;
    const x1s = st('s7_x1', s7.endSec - 1.6);
    const whisper = timeSec >= x1s;
    cam = evaluateShot(timeSec, [
      shot(s7.startSec, st('s7_m1', s7.startSec + 2), [3.2, 2.0, 5.8], [2.9, 1.95, 5.0], [0.2, 1.5, tobyZ]),
      face(st('s7_m1', 2), n1s, [MX, MF, 0], -12, 2.2, 2.0, 36),
      shot(n1s, n1mid, [1.2, 2.8, 8.5], [1.4, 3.8, 11.5], [0, 1.3, -1.5], [0, 1.3, -1.5], 44),
      shot(n1mid, x1s, [0.8, 1.5, -4.2], [0.7, 1.6, -5.0], [0.3, 1.6, 1.5], [0.3, 1.7, 2.5], 42),
      // Snap ECU on Toby (facing -Z) as the whisper comes from behind HIM.
      face(x1s, s7.endSec, [TX, TF + 0.05, tobyZ], 180, 1.55, 1.4, 30),
    ]);
    world = (
      <FrostmereBridge
        timeSec={timeSec}
        snow={whisper ? 0.6 : 0.15}
        dawn={whisper ? lerp(1, 0.4, segProgress(timeSec, x1s, x1s + 0.5)) : lerp(0.35, 1, p)}
        lanternsOutAboveZ={whisper ? tobyZ - 0.5 : 99}
      />
    );
    actors = (
      <>
        {milo([MX, 0, 0], lerp(Math.PI, 0.15, smoothstep(segProgress(timeSec, s7.startSec, s7.startSec + 0.8))), 'idle', 'smile')}
        {toby([TX, 0, tobyZ], Math.PI, timeSec < en('s7_t1', 99) - 0.6 ? 'run' : whisper ? 'shock' : 'idle', whisper ? 'scared' : 'smile')}
      </>
    );
    grade = whisper ? 'saturate(0.85) contrast(1.14)' : 'saturate(1.05) contrast(1.05)';
    const endS = st('s7_end', s7.endSec - 1);
    if (timeSec > endS + 0.35) blackOpacity = smoothstep(segProgress(timeSec, endS + 0.35, s7.endSec - 0.05));
  }

  return (
    <AbsoluteFill style={{ opacity: dissolveAlpha }}>
      <AbsoluteFill style={{ transform: containerTransform, filter: grade }}>
        <ThreeCanvas
          width={width}
          height={height}
          shadows="percentage"
          dpr={1}
          gl={{ antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.12 }}
          camera={{ position: cam.pos, fov: cam.fov ?? 40, near: 0.06, far: 160 }}
        >
          <ScriptedCameraRig pose={cam} />
          {world}
          {actors}
        </ThreeCanvas>
      </AbsoluteFill>
      {flashOpacity > 0.01 && <AbsoluteFill style={{ backgroundColor: '#E8F0FF', opacity: flashOpacity, zIndex: 64 }} />}
      {blackOpacity > 0.01 && <AbsoluteFill style={{ backgroundColor: '#000', opacity: blackOpacity, zIndex: 65 }} />}
    </AbsoluteFill>
  );
};
