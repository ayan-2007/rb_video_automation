import React from 'react';
import { ThreeCanvas } from '@remotion/three';
import * as THREE from 'three';
import { AbsoluteFill } from 'remotion';
import {
  evaluateShot,
  lerp,
  ScriptedCameraRig,
  segProgress,
  smoothstep,
  type CameraPose,
} from '../cameraHelpers';
import {
  BirthdayCake3D,
  FlowerPetalField3D,
  GoldenDustMotes3D,
  HaroldsChair3D,
  SlowMoTears3D,
} from '../KitVFX';
import { ScriptedCharacter } from '../ScriptedCharacter';
import { ScriptedMainStreet, ScriptedTownSquare } from '../ScriptedLocations';
import type { EpisodeRenderProps } from './Ep1Scene';

/**
 * EPISODE 5: "THE COLOR OF REMEMBERING"
 * Grandma Dot is turning gray because no one remembers her. Milo's memories bring her color back —
 * until he realises he is turning gray too: she is the last person who remembers HIM.
 */

// Bench (from ScriptedTownSquare showGrandmaBench) sits at (-4.0, 0, 1.8) rotY 0.18
const GRANDMA_SEAT: [number, number, number] = [-4.45, 0, 1.88];
const MILO_SEAT: [number, number, number] = [-3.55, 0, 1.72];
const CHAIR_POS: [number, number, number] = [-5.65, 0, 1.85];
const BENCH_ROT = 0.18;

export const Ep5Scene: React.FC<EpisodeRenderProps> = ({ episode, timeSec, width, height, lipsyncChars }) => {
  const { scenes, lines, marks } = episode;
  const { s1, s2, s3, s4, s5, s6, s7 } = scenes;

  let activeId = 's1';
  for (const sc of episode.sceneList) {
    if (timeSec >= sc.startSec) activeId = sc.id;
  }

  // Transitions
  let containerTransform = 'none';
  let flashOpacity = 0;
  let dissolveAlpha = 1;
  if (activeId === 's2' && timeSec - s2.startSec < 0.25) {
    containerTransform = `translateX(${-(1 - smoothstep(segProgress(timeSec, s2.startSec, s2.startSec + 0.25))) * 130}px)`;
  } else if (activeId === 's3' && timeSec - s3.startSec < 0.22) {
    containerTransform = `translateX(${(1 - smoothstep(segProgress(timeSec, s3.startSec, s3.startSec + 0.22))) * 130}px)`;
  } else if (activeId === 's5' && timeSec - s5.startSec < 0.4) {
    dissolveAlpha = smoothstep(segProgress(timeSec, s5.startSec, s5.startSec + 0.4));
  } else if (activeId === 's6' && timeSec - s6.startSec < 0.35) {
    dissolveAlpha = smoothstep(segProgress(timeSec, s6.startSec, s6.startSec + 0.35));
  } else if (activeId === 's7' && timeSec - s7.startSec < 0.2) {
    flashOpacity = 1 - segProgress(timeSec, s7.startSec, s7.startSec + 0.2);
  }

  // Whole-frame desaturation that tracks how "forgotten" the world feels
  let worldSat = 1.0;

  let cam: CameraPose = { pos: [0, 1.5, 6], look: [0, 1.2, 0], fov: 40 };
  let sceneNode: React.ReactNode = null;

  if (activeId === 's1') {
    // HOOK: colorful townsfolk stroll past Grandma on her bench — nobody looks. She is half gray.
    const p = segProgress(timeSec, s1.startSec, s1.endSec);
    worldSat = 0.92;
    cam = evaluateShot(timeSec, [
      {
        startSec: s1.startSec,
        endSec: s1.endSec,
        posStart: [-1.2, 2.4, 9.0],
        posEnd: [-3.7, 1.35, 4.6],
        lookStart: [-3.4, 1.1, 1.8],
        lookEnd: [-4.3, 1.0, 1.9],
        fov: 42,
      },
    ]);
    sceneNode = (
      <>
        <ScriptedTownSquare preset="day" timeSec={timeSec} fountainRunning showBakerySteps={false} showGrandmaBench />
        <HaroldsChair3D position={CHAIR_POS} rotationY={BENCH_ROT} />
        <ScriptedCharacter id="grandma_dot" position={GRANDMA_SEAT} rotationY={BENCH_ROT} action="sit_sad" expression="neutral" timeSec={timeSec} grayShift={lerp(0.55, 0.72, p)} />
        <ScriptedCharacter id="clara" position={[lerp(-9.0, 1.5, p), 0, 3.6]} rotationY={Math.PI / 2} action="walk" expression="smile" timeSec={timeSec} />
        <ScriptedCharacter id="chef_bruno" position={[lerp(2.0, -8.5, p), 0, 4.6]} rotationY={-Math.PI / 2} action="walk" expression="smile" timeSec={timeSec} />
        <ScriptedCharacter id="mayor_bramble" position={[lerp(-1.0, 4.0, p), 0, 0.8]} rotationY={Math.PI / 2} action="walk" expression="smile" timeSec={timeSec} />
      </>
    );
  } else if (activeId === 's2') {
    // Milo on Main Street, glued to his phone — swipes away "Grandma's birthday".
    const m1 = lines.s2_m1;
    const swipe = marks.s2_swipe;
    const walkP = segProgress(timeSec, s2.startSec, s2.endSec);
    const miloZ = lerp(-5.0, 1.5, walkP);
    cam = evaluateShot(timeSec, [
      {
        startSec: s2.startSec,
        endSec: m1 ? m1.startSec + 0.6 : s2.startSec + 1.4,
        posStart: [1.6, 2.2, miloZ + 6.2],
        posEnd: [1.1, 1.9, miloZ + 4.4],
        lookStart: [0, 1.3, miloZ],
        lookEnd: [0, 1.4, miloZ],
        fov: 44,
      },
      {
        startSec: m1 ? m1.startSec + 0.6 : s2.startSec + 1.4,
        endSec: swipe ? swipe.startSec : s2.endSec - 0.9,
        posStart: [0.55, 1.75, miloZ + 2.6],
        posEnd: [0.4, 1.75, miloZ + 2.2],
        lookStart: [0, 1.65, miloZ],
        lookEnd: [0, 1.65, miloZ],
        fov: 40,
      },
      {
        // Over-the-shoulder onto the phone as he swipes
        startSec: swipe ? swipe.startSec : s2.endSec - 0.9,
        endSec: s2.endSec,
        posStart: [-0.45, 2.05, miloZ - 0.9],
        posEnd: [-0.35, 1.95, miloZ - 0.6],
        lookStart: [0.1, 1.2, miloZ + 0.6],
        lookEnd: [0.1, 1.15, miloZ + 0.6],
        fov: 40,
      },
    ]);
    sceneNode = (
      <>
        <ScriptedMainStreet preset="day" timeSec={timeSec} />
        <ScriptedCharacter
          id="milo"
          position={[0, 0, miloZ]}
          rotationY={0}
          action="phone_scroll"
          expression={m1 && timeSec >= m1.startSec + 1.4 ? 'angry' : 'neutral'}
          timeSec={timeSec}
          lipsync={lipsyncChars.milo}
          props={['headphones_neck', 'phone_held']}
        />
        <ScriptedCharacter id="clara" position={[-3.8, 0.16, -6.0]} rotationY={0.3} action="idle" expression="smile" timeSec={timeSec} />
        <ScriptedCharacter id="ms_maple" position={[3.6, 0.16, -3.0]} rotationY={-0.5} action="idle" expression="neutral" timeSec={timeSec} />
      </>
    );
  } else if (activeId === 's3') {
    // Milo finds Grandma almost fully gray. Faint gray creeping into Milo too (foreshadow).
    const see = marks.s3_see;
    const m1 = lines.s3_m1;
    const g1 = lines.s3_g1;
    const n2 = lines.s3_n2;
    const miloPos: [number, number, number] = [-3.3, 0, 3.6];
    const miloRot = -2.55;
    worldSat = 0.85;
    cam = evaluateShot(timeSec, [
      {
        // Over Milo's shoulder: the gray figure on the bench
        startSec: s3.startSec,
        endSec: m1 ? m1.startSec : s3.startSec + 0.9,
        posStart: [-2.6, 1.95, 5.4],
        posEnd: [-2.9, 1.85, 4.9],
        lookStart: [-4.4, 1.0, 1.9],
        lookEnd: [-4.4, 1.0, 1.9],
        fov: 40,
      },
      {
        startSec: m1 ? m1.startSec : s3.startSec + 0.9,
        endSec: g1 ? g1.startSec : s3.startSec + 2.6,
        posStart: [-4.3, 1.8, 2.3],
        posEnd: [-4.2, 1.8, 2.15],
        lookStart: [-3.3, 1.7, 3.6],
        lookEnd: [-3.3, 1.72, 3.6],
        fov: 38,
      },
      {
        startSec: g1 ? g1.startSec : s3.startSec + 2.6,
        endSec: n2 ? n2.startSec : s3.endSec - 3.0,
        posStart: [-3.7, 1.35, 4.2],
        posEnd: [-3.9, 1.3, 3.55],
        lookStart: [-4.45, 1.15, 1.9],
        lookEnd: [-4.45, 1.18, 1.9],
        fov: 38,
      },
      {
        // Wide: bench, Grandpa's empty chair, Milo — the whole gray picture
        startSec: n2 ? n2.startSec : s3.endSec - 3.0,
        endSec: s3.endSec,
        posStart: [-2.2, 2.6, 8.4],
        posEnd: [-2.6, 2.3, 7.4],
        lookStart: [-4.2, 1.0, 2.4],
        lookEnd: [-4.2, 1.0, 2.4],
        fov: 44,
      },
    ]);
    sceneNode = (
      <>
        <ScriptedTownSquare preset="day" lerpTo="golden_hour" lerpT={segProgress(timeSec, s3.startSec, s3.endSec) * 0.5} timeSec={timeSec} fountainRunning showBakerySteps={false} showGrandmaBench />
        <HaroldsChair3D position={CHAIR_POS} rotationY={BENCH_ROT} />
        <ScriptedCharacter id="grandma_dot" position={GRANDMA_SEAT} rotationY={BENCH_ROT + 0.25} action="sit_sad" expression="neutral" timeSec={timeSec} lipsync={lipsyncChars.grandma_dot} grayShift={0.9} />
        <ScriptedCharacter
          id="milo"
          position={miloPos}
          rotationY={miloRot}
          action={see && timeSec < see.endSec + 1.2 ? 'shock' : 'idle'}
          expression={see && timeSec < see.endSec + 1.2 ? 'shock' : 'scared'}
          timeSec={timeSec}
          lipsync={lipsyncChars.milo}
          props={['headphones_neck']}
          grayShift={0.18}
        />
      </>
    );
  } else if (activeId === 's4') {
    // Memories out loud -> petals burst & color floods back into Grandma... then Milo's hands go gray.
    const m1 = lines.s4_m1;
    const g1 = lines.s4_g1;
    const m2 = lines.s4_m2;
    const hands = marks.s4_hands;
    const m3 = lines.s4_m3;
    const n3 = lines.s4_n3;
    const c1 = m1 ? smoothstep(segProgress(timeSec, m1.startSec + 1.1, m1.startSec + 1.9)) : 0;
    const c2 = m2 ? smoothstep(segProgress(timeSec, m2.startSec + 1.3, m2.startSec + 2.2)) : 0;
    const grandmaGray = 0.9 - 0.2 * c1 - 0.25 * c2;
    const handsHit = hands ? smoothstep(segProgress(timeSec, hands.startSec, hands.startSec + 0.5)) : 0;
    const miloGray = lerp(0.18, 0.62, handsHit);
    const afterHands = Boolean(hands && timeSec >= hands.startSec);
    const miloPos: [number, number, number] = [-4.05, 0, 3.15];
    worldSat = lerp(0.88, 1.0, c1 * 0.5 + c2 * 0.5) - 0.12 * handsHit;

    cam = evaluateShot(timeSec, [
      {
        startSec: s4.startSec,
        endSec: g1 ? g1.startSec : s4.startSec + 2.0,
        posStart: [-2.6, 1.5, 4.6],
        posEnd: [-2.9, 1.45, 4.2],
        lookStart: [-4.2, 1.1, 2.4],
        lookEnd: [-4.2, 1.1, 2.4],
        fov: 40,
      },
      {
        // Close on Grandma laughing as color returns
        startSec: g1 ? g1.startSec : s4.startSec + 2.0,
        endSec: m2 ? m2.startSec : s4.startSec + 3.6,
        posStart: [-4.0, 1.35, 3.9],
        posEnd: [-4.15, 1.3, 3.5],
        lookStart: [-4.45, 1.2, 1.9],
        lookEnd: [-4.45, 1.2, 1.9],
        fov: 38,
      },
      {
        startSec: m2 ? m2.startSec : s4.startSec + 3.6,
        endSec: hands ? hands.startSec : s4.startSec + 6.4,
        posStart: [-2.4, 1.7, 5.2],
        posEnd: [-2.9, 1.55, 4.6],
        lookStart: [-4.2, 1.05, 2.5],
        lookEnd: [-4.2, 1.05, 2.5],
        fov: 42,
      },
      {
        // Snap close on Milo staring at his graying hands
        startSec: hands ? hands.startSec : s4.startSec + 6.4,
        endSec: n3 ? n3.startSec : s4.endSec - 3.0,
        posStart: [-3.85, 1.45, 4.55],
        posEnd: [-3.9, 1.42, 4.25],
        lookStart: [-4.05, 1.2, 3.15],
        lookEnd: [-4.05, 1.3, 3.15],
        fov: 36,
      },
      {
        // Slow high pull-back: two gray figures, one empty chair
        startSec: n3 ? n3.startSec : s4.endSec - 3.0,
        endSec: s4.endSec,
        posStart: [-3.6, 2.6, 6.4],
        posEnd: [-3.2, 4.4, 8.6],
        lookStart: [-4.3, 0.9, 2.4],
        lookEnd: [-4.3, 0.8, 2.3],
        fov: 44,
      },
    ]);
    sceneNode = (
      <>
        <ScriptedTownSquare preset="golden_hour" timeSec={timeSec} fountainRunning showBakerySteps={false} showGrandmaBench />
        <HaroldsChair3D position={CHAIR_POS} rotationY={BENCH_ROT} />
        <FlowerPetalField3D center={[-4.3, 0.05, 2.4]} spreadProgress={c1 * 0.45 + c2 * 0.45} swirlProgress={c2 * 0.4} timeSec={timeSec} />
        <ScriptedCharacter
          id="grandma_dot"
          position={GRANDMA_SEAT}
          rotationY={BENCH_ROT + 0.2}
          action={g1 && timeSec >= g1.startSec && timeSec < g1.endSec + 0.3 ? 'laugh' : 'sit'}
          expression={afterHands ? 'scared' : c1 > 0.2 ? 'smile' : 'neutral'}
          timeSec={timeSec}
          lipsync={lipsyncChars.grandma_dot}
          grayShift={grandmaGray}
        />
        <ScriptedCharacter
          id="milo"
          position={miloPos}
          rotationY={Math.PI - 0.1}
          action={afterHands ? (m3 && timeSec >= m3.endSec ? 'cower' : 'shock') : 'talk_gesture'}
          expression={afterHands ? 'scared' : 'smile'}
          timeSec={timeSec}
          lipsync={lipsyncChars.milo}
          props={['headphones_neck']}
          grayShift={miloGray}
        />
      </>
    );
  } else if (activeId === 's5') {
    // TWIST: she is the only one who remembers him. Grandpa's chair glows; Milo cries.
    const g1 = lines.s5_g1;
    const g2 = lines.s5_g2;
    const m1 = lines.s5_m1;
    const chairGlow = g2 ? smoothstep(segProgress(timeSec, g2.startSec, g2.startSec + 1.2)) * (0.75 + 0.25 * Math.sin(timeSec * 3)) : 0;
    const tearP = m1 ? segProgress(timeSec, m1.startSec + 0.4, s5.endSec) : 0;
    worldSat = 0.8;
    cam = evaluateShot(timeSec, [
      {
        startSec: s5.startSec,
        endSec: g2 ? g2.startSec : s5.startSec + 2.8,
        posStart: [-4.0, 1.4, 3.9],
        posEnd: [-4.2, 1.36, 3.35],
        lookStart: [-4.45, 1.2, 1.9],
        lookEnd: [-4.45, 1.22, 1.9],
        fov: 38,
      },
      {
        // Two-shot that holds the glowing empty chair in frame
        startSec: g2 ? g2.startSec : s5.startSec + 2.8,
        endSec: m1 ? m1.startSec : s5.startSec + 6.0,
        posStart: [-4.9, 1.6, 6.0],
        posEnd: [-5.0, 1.5, 5.3],
        lookStart: [-4.75, 0.95, 1.85],
        lookEnd: [-4.75, 0.95, 1.85],
        fov: 42,
      },
      {
        startSec: m1 ? m1.startSec : s5.startSec + 6.0,
        endSec: s5.endSec,
        posStart: [-3.3, 1.38, 3.6],
        posEnd: [-3.42, 1.36, 3.05],
        lookStart: [-3.55, 1.25, 1.72],
        lookEnd: [-3.55, 1.27, 1.72],
        fov: 36,
      },
    ]);
    sceneNode = (
      <>
        <ScriptedTownSquare preset="sunset" timeSec={timeSec} fountainRunning showBakerySteps={false} showGrandmaBench />
        <HaroldsChair3D position={CHAIR_POS} rotationY={BENCH_ROT} glowPulse={chairGlow} />
        <ScriptedCharacter id="grandma_dot" position={GRANDMA_SEAT} rotationY={BENCH_ROT + 0.3} action="sit" expression="smile" timeSec={timeSec} lipsync={lipsyncChars.grandma_dot} grayShift={0.5} />
        <ScriptedCharacter id="milo" position={MILO_SEAT} rotationY={BENCH_ROT - 0.3} action="sit_sad" expression="scared" timeSec={timeSec} lipsync={lipsyncChars.milo} props={['headphones_neck']} grayShift={0.62} />
        <SlowMoTears3D origin={[MILO_SEAT[0] - 0.05, 1.5, MILO_SEAT[2] + 0.28]} progress={tearP} />
      </>
    );
  } else if (activeId === 's6') {
    // PEAK: birthday cake candles light one by one, they hold hands, color BLOOMS back into both.
    const m1 = lines.s6_m1;
    const bloom = marks.s6_bloom;
    const g1 = lines.s6_g1;
    const lit = m1 ? Math.min(6, Math.floor(segProgress(timeSec, m1.startSec + 0.8, m1.startSec + 2.4) * 6.99)) : 0;
    const bloomP = bloom ? smoothstep(segProgress(timeSec, bloom.startSec, bloom.endSec)) : 0;
    const warmT = smoothstep(segProgress(timeSec, s6.startSec, s6.endSec));
    worldSat = lerp(0.82, 1.12, bloomP);
    cam = evaluateShot(timeSec, [
      {
        startSec: s6.startSec,
        endSec: bloom ? bloom.startSec : s6.startSec + 3.4,
        posStart: [-4.0, 1.25, 3.7],
        posEnd: [-4.0, 1.2, 3.2],
        lookStart: [-4.0, 0.85, 1.85],
        lookEnd: [-4.0, 0.9, 1.85],
        fov: 40,
      },
      {
        // Crane up as the petals swirl around them
        startSec: bloom ? bloom.startSec : s6.startSec + 3.4,
        endSec: g1 ? g1.startSec : s6.endSec - 1.6,
        posStart: [-3.4, 1.6, 4.8],
        posEnd: [-2.6, 3.6, 7.6],
        lookStart: [-4.0, 1.0, 1.9],
        lookEnd: [-4.0, 1.4, 1.9],
        fov: 44,
      },
      {
        startSec: g1 ? g1.startSec : s6.endSec - 1.6,
        endSec: s6.endSec,
        posStart: [-4.35, 1.38, 3.6],
        posEnd: [-4.4, 1.36, 3.2],
        lookStart: [-4.45, 1.22, 1.9],
        lookEnd: [-4.45, 1.24, 1.9],
        fov: 38,
      },
    ]);
    sceneNode = (
      <>
        <ScriptedTownSquare preset="sunset" lerpTo="warm_night" lerpT={warmT * 0.6} timeSec={timeSec} fountainRunning showBakerySteps={false} showGrandmaBench />
        <HaroldsChair3D position={CHAIR_POS} rotationY={BENCH_ROT} glowPulse={0.4 + 0.6 * bloomP} />
        <BirthdayCake3D position={[-4.0, 0.53, 1.8]} litCount={lit} flameBoost={bloomP} timeSec={timeSec} />
        <FlowerPetalField3D center={[-4.0, 0.05, 2.2]} spreadProgress={0.9 + 0.1 * bloomP} swirlProgress={bloomP} timeSec={timeSec} />
        {bloomP > 0.05 && <GoldenDustMotes3D timeSec={timeSec} />}
        <ScriptedCharacter id="grandma_dot" position={[-4.55, 0, 1.9]} rotationY={BENCH_ROT + 0.35} action="hold_hands_right" expression="smile" timeSec={timeSec} lipsync={lipsyncChars.grandma_dot} grayShift={0.5 * (1 - bloomP)} />
        <ScriptedCharacter id="milo" position={[-3.45, 0, 1.7]} rotationY={BENCH_ROT - 0.35} action="hold_hands_left" expression="smile" timeSec={timeSec} lipsync={lipsyncChars.milo} props={['headphones_neck']} grayShift={0.62 * (1 - bloomP)} />
      </>
    );
  } else {
    // LOOP: full color sunset, the town walks by — and this time someone waves.
    const n4 = lines.s7_n4;
    const p = segProgress(timeSec, s7.startSec, s7.endSec);
    worldSat = 1.1;
    cam = evaluateShot(timeSec, [
      {
        startSec: s7.startSec,
        endSec: s7.endSec,
        posStart: [-3.6, 1.6, 5.2],
        posEnd: [-1.4, 3.2, 10.5],
        lookStart: [-4.0, 1.0, 1.9],
        lookEnd: [-3.4, 1.3, 1.6],
        fov: n4 ? 44 : 42,
      },
    ]);
    sceneNode = (
      <>
        <ScriptedTownSquare preset="sunset" timeSec={timeSec} fountainRunning showBakerySteps={false} showGrandmaBench />
        <HaroldsChair3D position={CHAIR_POS} rotationY={BENCH_ROT} glowPulse={0.35} />
        <BirthdayCake3D position={[-4.0, 0.53, 1.8]} litCount={6} timeSec={timeSec} />
        <FlowerPetalField3D center={[-4.0, 0.05, 2.2]} spreadProgress={1} swirlProgress={0} timeSec={timeSec} />
        <GoldenDustMotes3D timeSec={timeSec} />
        <ScriptedCharacter id="grandma_dot" position={[-4.55, 0, 1.9]} rotationY={BENCH_ROT + 0.2} action="sit" expression="smile" timeSec={timeSec} />
        <ScriptedCharacter id="milo" position={[-3.45, 0, 1.7]} rotationY={BENCH_ROT - 0.2} action="sit" expression="smile" timeSec={timeSec} props={['headphones_neck']} />
        <ScriptedCharacter id="clara" position={[lerp(-9.0, -1.0, p), 0, 4.2]} rotationY={Math.PI / 2 - 0.5} action={p > 0.45 ? 'wave' : 'walk'} expression="smile" timeSec={timeSec} />
        <ScriptedCharacter id="chef_bruno" position={[lerp(1.5, -0.5, p), 0, 4.8]} rotationY={-2.2} action="wave" expression="smile" timeSec={timeSec} />
      </>
    );
  }

  return (
    <AbsoluteFill style={{ opacity: dissolveAlpha }}>
      <AbsoluteFill style={{ transform: containerTransform, filter: `saturate(${worldSat.toFixed(3)}) contrast(1.06)` }}>
        <ThreeCanvas
          width={width}
          height={height}
          shadows="percentage"
          dpr={1}
          gl={{
            antialias: true,
            preserveDrawingBuffer: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
          camera={{ position: cam.pos, fov: cam.fov ?? 40, near: 0.08, far: 160 }}
        >
          <ScriptedCameraRig pose={cam} />
          {sceneNode}
        </ThreeCanvas>
      </AbsoluteFill>
      {flashOpacity > 0.01 && (
        <AbsoluteFill style={{ backgroundColor: '#FFFFFF', opacity: flashOpacity, pointerEvents: 'none', zIndex: 64 }} />
      )}
    </AbsoluteFill>
  );
};
