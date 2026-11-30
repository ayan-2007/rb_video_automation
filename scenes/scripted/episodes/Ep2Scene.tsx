import React from 'react';
import { ThreeCanvas } from '@remotion/three';
import * as THREE from 'three';
import { AbsoluteFill } from 'remotion';
import {
  evaluateShot,
  lerp,
  lerpVec3,
  ScriptedCameraRig,
  segProgress,
  smoothstep,
  type CameraPose,
} from '../cameraHelpers';
import { GoldenDustMotes3D, TieredCake3D } from '../KitVFX';
import { ScriptedCharacter, type ScriptedAction } from '../ScriptedCharacter';
import { ScriptedBakeryInterior, ScriptedMainStreet } from '../ScriptedLocations';
import { FreezeCountdownRing, PixelThoughtBubble } from '../ScriptedOverlays';
import type { EpisodeRenderProps } from './Ep1Scene';

/**
 * EPISODE 2: "THE FIVE-SECOND SORRY"
 */
export const Ep2Scene: React.FC<EpisodeRenderProps> = ({
  episode,
  timeSec,
  width,
  height,
  lipsyncChars,
}) => {
  const { scenes, lines, marks } = episode;
  const s1 = scenes.s1;
  const s2 = scenes.s2;
  const s3 = scenes.s3;
  const s4 = scenes.s4;
  const s5 = scenes.s5;
  const s6 = scenes.s6;
  const s7 = scenes.s7;

  let activeId = 's1';
  for (const sc of episode.sceneList) {
    if (timeSec >= sc.startSec) activeId = sc.id;
  }

  // Transitions
  let containerTransform = 'none';
  let flashOpacity = 0;
  if (activeId === 's2' && timeSec - s2.startSec < 0.25) {
    const p = segProgress(timeSec, s2.startSec, s2.startSec + 0.25);
    containerTransform = `translateX(${-(1 - smoothstep(p)) * 140}px)`;
  } else if (activeId === 's3' && timeSec - s3.startSec < 0.22) {
    const p = segProgress(timeSec, s3.startSec, s3.startSec + 0.22);
    containerTransform = `translateX(${(1 - smoothstep(p)) * 120}px)`;
  } else if (activeId === 's4' && timeSec - s4.startSec < 0.14) {
    flashOpacity = 1 - segProgress(timeSec, s4.startSec, s4.startSec + 0.14);
  } else if (activeId === 's7' && timeSec - s7.startSec < 0.20) {
    flashOpacity = 1 - segProgress(timeSec, s7.startSec, s7.startSec + 0.20);
  }

  // Freeze countdown ring state
  let ringVisible = false;
  let ringSeconds = 5;
  let ringGold = false;

  // Thought bubbles state
  const bubbles: Array<{ text: string; ageSec: number; x: number; y: number; accent: string }> = [];

  let cam: CameraPose = { pos: [0, 2, 6], look: [0, 1.5, 0], fov: 40 };
  let sceneNode: React.ReactNode = null;
  let freezeFilterCss = 'saturate(1.08) contrast(1.05)';

  if (activeId === 's1') {
    // S1 HOOK: Bakery interior frozen, 3-layer cake mid-air off high shelf (-2, 3, -1), flour puffs suspended!
    const ringMark = marks.s1_ring;
    if (ringMark && timeSec >= ringMark.startSec) {
      ringVisible = true;
      ringSeconds = 5.0 - segProgress(timeSec, ringMark.startSec, ringMark.endSec) * 0.4;
    }
    cam = evaluateShot(timeSec, [
      {
        startSec: s1.startSec,
        endSec: s1.endSec,
        posStart: [-1.4, 2.75, 1.15],
        posEnd: [0.4, 2.1, 4.6],
        lookStart: [-1.7, 2.6, -1.0],
        lookEnd: [-0.8, 1.8, -1.2],
        fov: 40,
      },
    ]);
    sceneNode = (
      <>
        <ScriptedBakeryInterior hookShelfPos={[-2.0, 3.05, -1.0]} frozenTint />
        <TieredCake3D position={[-1.45, 2.55, -0.65]} tiltZ={-0.38} showFlourPuffs />
        <ScriptedCharacter
          id="clara"
          position={[-0.2, 0, -0.8]}
          rotationY={-0.65}
          action="frozen_catch_pose"
          expression="shock"
          timeSec={timeSec}
          frozen
          freezeTimeSec={0}
        />
      </>
    );
  } else if (activeId === 's2') {
    // S2 ARRIVAL: Main street day, Bakery left (x=-6), Police right (x=+6), crisp chalk line, Milo carrying 6 boxes!
    const glare1 = marks.s2_glare1;
    const glare2 = marks.s2_glare2;
    const walkEnd = glare1 ? glare1.startSec : s2.endSec - 1.8;
    const miloZ = lerp(-12.5, 1.5, segProgress(timeSec, s2.startSec, walkEnd));

    cam = evaluateShot(timeSec, [
      {
        startSec: s2.startSec,
        endSec: s2.startSec + 1.4,
        posStart: [0, 3.4, 10.5],
        posEnd: [0, 2.5, 8.2],
        lookStart: [0, 1.4, -2.0],
        lookEnd: [0, 1.4, miloZ],
        fov: 44,
      },
      {
        startSec: s2.startSec + 1.4,
        endSec: walkEnd,
        posStart: [0.6, 1.8, miloZ + 4.4],
        posEnd: [0.4, 1.75, miloZ + 3.6],
        lookStart: [0, 1.55, miloZ],
        lookEnd: [0, 1.55, miloZ],
        fov: 40,
      },
      {
        // Quick CLOSE on Officer Pip glaring from Police Station
        startSec: glare1 ? glare1.startSec : s2.endSec - 1.8,
        endSec: glare2 ? glare2.startSec : s2.endSec - 0.9,
        posStart: [3.2, 1.85, 2.3],
        posEnd: [3.6, 1.85, 1.9],
        lookStart: [5.8, 1.65, 0],
        lookEnd: [5.8, 1.65, 0],
        fov: 38,
      },
      {
        // Quick CLOSE on Clara glaring back from Bakery
        startSec: glare2 ? glare2.startSec : s2.endSec - 0.9,
        endSec: s2.endSec,
        posStart: [-3.2, 1.85, 2.3],
        posEnd: [-3.6, 1.85, 1.9],
        lookStart: [-5.8, 1.65, 0],
        lookEnd: [-5.8, 1.65, 0],
        fov: 38,
      },
    ]);

    sceneNode = (
      <>
        <ScriptedMainStreet preset="day" timeSec={timeSec} chalkMode="crisp" />
        <ScriptedCharacter
          id="milo"
          position={[0, 0, miloZ]}
          rotationY={0}
          action="carry_boxes"
          expression="neutral"
          timeSec={timeSec}
          lipsync={lipsyncChars.milo}
          props={['bakery_boxes_6']}
        />
        <ScriptedCharacter
          id="clara"
          position={[-6.0, 0.16, 0]}
          rotationY={Math.PI / 2}
          action="glare"
          expression="angry"
          timeSec={timeSec}
        />
        <ScriptedCharacter
          id="officer_pip"
          position={[6.0, 0.16, 0]}
          rotationY={-Math.PI / 2}
          action="glare"
          expression="angry"
          timeSec={timeSec}
        />
      </>
    );
  } else if (activeId === 's3') {
    // S3 THE FIRST SORRY: Bakery interior, bump door, cake tips, Milo yells sorry -> FREEZE -> speed-up ghost trail catch!
    const freezeMark = marks.s3_freeze;
    const sprintMark = marks.s3_sprint;
    const unfreezeMark = marks.s3_unfreeze;
    const m1 = lines.s3_m1;

    const isFrozen =
      freezeMark &&
      timeSec >= freezeMark.startSec &&
      (!unfreezeMark || timeSec < unfreezeMark.startSec);

    if (isFrozen && unfreezeMark) {
      ringVisible = true;
      const frac = segProgress(timeSec, freezeMark.startSec, unfreezeMark.startSec);
      ringSeconds = Math.max(0.1, 5.0 * (1 - frac));
    }

    // Cake physics: tilts at bump, slides off shelf, freezes mid-air, Milo catches & puts back on shelf!
    const bumpT = segProgress(timeSec, s3.startSec + 0.5, freezeMark ? freezeMark.startSec : s3.startSec + 2.2);
    const sprintT = sprintMark ? segProgress(timeSec, sprintMark.startSec, sprintMark.endSec) : 0;

    let cakePos: [number, number, number] = [0, 3.15, -2.95];
    let cakeTilt = 0;
    if (sprintMark && timeSec >= sprintMark.startSec) {
      // Milo catches & returns cake safely to shelf!
      const ret = smoothstep(segProgress(timeSec, sprintMark.startSec + 0.55, sprintMark.endSec - 0.15));
      cakePos = lerpVec3([0.55, 2.25, -2.15], [0, 3.15, -2.95], ret);
      cakeTilt = lerp(-0.42, 0, ret);
    } else if (isFrozen) {
      cakePos = [0.55, 2.25, -2.15];
      cakeTilt = -0.42;
    } else {
      cakePos = lerpVec3([0, 3.15, -2.95], [0.55, 2.25, -2.15], bumpT);
      cakeTilt = -0.42 * bumpT;
    }

    // Milo position & speed-up 3 ghost trails!
    let miloPos: [number, number, number] = [2.6, 0, 1.8];
    let miloRot = -0.75;
    let miloAct: ScriptedAction = 'carry_boxes';
    let ghostTrail: Array<{ position: [number, number, number]; rotationY: number; opacity: number }> | undefined;

    if (sprintMark && timeSec >= sprintMark.startSec && (!unfreezeMark || timeSec < unfreezeMark.startSec)) {
      const sp = smoothstep(sprintT);
      const posAt = (u: number): [number, number, number] =>
        u < 0.55
          ? lerpVec3([2.6, 0, 1.8], [0.4, 0, -1.1], u / 0.55)
          : lerpVec3([0.4, 0, -1.1], [2.2, 0, 1.4], (u - 0.55) / 0.45);
      miloPos = posAt(sp);
      miloRot = sp < 0.55 ? -2.4 : 0.8;
      miloAct = 'run';
      ghostTrail = [0.06, 0.12, 0.18].map((lag, idx) => ({
        position: posAt(Math.max(0, sp - lag)),
        rotationY: miloRot,
        opacity: 0.42 - idx * 0.11,
      }));
    } else if (isFrozen) {
      miloAct = 'talk_gesture';
    } else if (unfreezeMark && timeSec >= unfreezeMark.startSec) {
      miloPos = [2.2, 0, 1.4];
      miloAct = 'wave';
    }

    cam = evaluateShot(timeSec, [
      {
        startSec: s3.startSec,
        endSec: m1 ? m1.startSec : s3.startSec + 1.5,
        posStart: [1.5, 1.9, 5.2],
        posEnd: [2.2, 1.8, 4.1],
        lookStart: [1.3, 1.5, 0.2],
        lookEnd: [2.4, 1.6, 1.6],
        fov: 44,
      },
      {
        startSec: m1 ? m1.startSec : s3.startSec + 1.5,
        endSec: sprintMark ? sprintMark.startSec : s3.endSec - 2.0,
        posStart: [0.8, 2.0, 4.8],
        posEnd: [0.3, 2.1, 4.2],
        lookStart: [0.5, 1.9, -1.2],
        lookEnd: [0.8, 1.75, -0.4],
        fov: 44,
      },
      {
        startSec: sprintMark ? sprintMark.startSec : s3.endSec - 2.0,
        endSec: s3.endSec,
        posStart: [1.4, 2.15, 4.5],
        posEnd: [0.4, 2.25, 4.9],
        lookStart: [0.6, 1.75, -1.4],
        lookEnd: [0.4, 1.95, -1.6],
        fov: 44,
      },
    ]);

    sceneNode = (
      <>
        <ScriptedBakeryInterior hookShelfPos={[0, 3.15, -2.95]} frozenTint={Boolean(isFrozen)} />
        <TieredCake3D position={cakePos} tiltZ={cakeTilt} showFlourPuffs={Boolean(isFrozen)} />
        <ScriptedCharacter
          id="clara"
          position={[0, 0, -2.1]}
          rotationY={0.2}
          action={isFrozen ? 'frozen_catch_pose' : unfreezeMark && timeSec >= unfreezeMark.startSec ? 'shock' : 'idle'}
          expression={isFrozen ? 'shock' : 'neutral'}
          timeSec={timeSec}
          frozen={Boolean(isFrozen)}
          freezeTimeSec={freezeMark?.startSec ?? 0}
        />
        <ScriptedCharacter
          id="milo"
          position={miloPos}
          rotationY={miloRot}
          action={miloAct}
          expression={isFrozen ? 'shock' : 'smile'}
          timeSec={timeSec}
          lipsync={lipsyncChars.milo}
          props={!isFrozen && (!unfreezeMark || timeSec < unfreezeMark.startSec) ? ['bakery_boxes_6'] : []}
          ghostTrail={ghostTrail}
          animSpeed={ghostTrail ? 2.6 : 1.45}
        />
      </>
    );
  } else if (activeId === 's4') {
    // S4 THE STARE-DOWN: Main street day, Milo on chalk line (0,0), Clara (-6,0), Officer (+6,0), FREEZE + thought bubbles!
    const bubMark = marks.s4_bubbles;
    const isFrozen = Boolean(bubMark && timeSec >= bubMark.startSec);

    if (isFrozen && bubMark) {
      ringVisible = true;
      ringSeconds = Math.max(0.2, 5.0 * (1 - segProgress(timeSec, bubMark.startSec, s4.endSec)));
      const bAge = timeSec - bubMark.startSec - 0.35;
      if (bAge > 0) {
        bubbles.push({
          text: 'I should say sorry first.',
          ageSec: bAge,
          x: 290,
          y: 660,
          accent: '#FFE14D',
        });
      }
      const bAge2 = timeSec - bubMark.startSec - 1.35;
      if (bAge2 > 0) {
        bubbles.push({
          text: 'I should say sorry first.',
          ageSec: bAge2,
          x: 790,
          y: 660,
          accent: '#6BFF9E',
        });
      }
    }

    const m2 = lines.s4_m2;
    cam = evaluateShot(timeSec, [
      {
        startSec: s4.startSec,
        endSec: m2 ? m2.startSec : s4.startSec + 2.2,
        posStart: [0, 2.7, 13.5],
        posEnd: [0, 2.4, 11.8],
        lookStart: [0, 1.4, 0],
        lookEnd: [0, 1.4, 0],
        fov: 46,
      },
      {
        startSec: m2 ? m2.startSec : s4.startSec + 2.2,
        endSec: bubMark ? bubMark.startSec : s4.startSec + 3.4,
        posStart: [0.3, 1.8, 3.6],
        posEnd: [0.2, 1.8, 3.0],
        lookStart: [0, 1.65, 0],
        lookEnd: [0, 1.65, 0],
        fov: 40,
      },
      {
        startSec: bubMark ? bubMark.startSec : s4.startSec + 3.4,
        endSec: s4.endSec,
        posStart: [0, 2.6, 13.8],
        posEnd: [0, 2.4, 12.2],
        lookStart: [0, 1.5, 0],
        lookEnd: [0, 1.5, 0],
        fov: 48,
      },
    ]);

    sceneNode = (
      <>
        <ScriptedMainStreet preset="day" timeSec={timeSec} chalkMode="crisp" />
        <ScriptedCharacter
          id="milo"
          position={[0, 0, 0.2]}
          rotationY={0}
          action="talk_gesture"
          expression={isFrozen ? 'smile' : 'neutral'}
          timeSec={timeSec}
          lipsync={lipsyncChars.milo}
        />
        <ScriptedCharacter
          id="clara"
          position={[-5.6, 0.16, 0]}
          rotationY={Math.PI / 2}
          action="glare"
          expression="angry"
          timeSec={timeSec}
          frozen={isFrozen}
          freezeTimeSec={bubMark?.startSec ?? 0}
        />
        <ScriptedCharacter
          id="officer_pip"
          position={[5.6, 0.16, 0]}
          rotationY={-Math.PI / 2}
          action="glare"
          expression="angry"
          timeSec={timeSec}
          frozen={isFrozen}
          freezeTimeSec={bubMark?.startSec ?? 0}
        />
      </>
    );
  } else if (activeId === 's5') {
    // S5 THE SLIDING TRANSPORT [COMEDY BEAT]: Milo drags frozen Clara across chalk line, pose gets funnier on each Sorry!
    const s5_s1 = lines.s5_s1;
    const s5_s2 = lines.s5_s2;
    const s5_s3 = lines.s5_s3;
    const s5_s4 = lines.s5_s4;
    const holdMark = marks.s5_hold;

    const pDrag = segProgress(timeSec, s5.startSec, holdMark ? holdMark.startSec : s5.endSec);
    const claraX = lerp(-5.4, 4.1, smoothstep(pDrag));
    const miloX = claraX - 1.15;

    let claraPose: ScriptedAction = 'frozen_plank';
    let lastResetT = s5.startSec;
    if (s5_s4 && timeSec >= s5_s4.startSec) {
      claraPose = 'frozen_funny_3';
      lastResetT = s5_s4.startSec;
    } else if (s5_s3 && timeSec >= s5_s3.startSec) {
      claraPose = 'frozen_funny_2';
      lastResetT = s5_s3.startSec;
    } else if (s5_s2 && timeSec >= s5_s2.startSec) {
      claraPose = 'frozen_funny_1';
      lastResetT = s5_s2.startSec;
    } else if (s5_s1 && timeSec >= s5_s1.startSec) {
      claraPose = 'frozen_plank';
      lastResetT = s5_s1.startSec;
    }

    ringVisible = true;
    ringSeconds = Math.max(0.4, 5.0 - (timeSec - lastResetT) * 2.2);

    cam = evaluateShot(timeSec, [
      {
        startSec: s5.startSec,
        endSec: s5_s2 ? s5_s2.startSec : s5.startSec + 2.5,
        posStart: [claraX, 1.55, 5.4],
        posEnd: [claraX + 0.3, 1.55, 5.0],
        lookStart: [claraX - 0.4, 1.25, 0],
        lookEnd: [claraX - 0.4, 1.25, 0],
        fov: 42,
      },
      {
        startSec: s5_s2 ? s5_s2.startSec : s5.startSec + 2.5,
        endSec: s5_s4 ? s5_s4.startSec : s5.endSec - 1.4,
        posStart: [miloX + 0.5, 1.8, 3.6],
        posEnd: [miloX + 0.5, 1.8, 3.4],
        lookStart: [miloX + 0.3, 1.55, 0],
        lookEnd: [miloX + 0.3, 1.55, 0],
        fov: 40,
      },
      {
        startSec: s5_s4 ? s5_s4.startSec : s5.endSec - 1.4,
        endSec: s5.endSec,
        posStart: [4.6, 1.9, 6.2],
        posEnd: [4.6, 1.85, 5.4],
        lookStart: [4.6, 1.45, 0],
        lookEnd: [4.6, 1.45, 0],
        fov: 42,
      },
    ]);

    sceneNode = (
      <>
        <ScriptedMainStreet preset="day" timeSec={timeSec} chalkMode="crisp" />
        <ScriptedCharacter
          id="milo"
          position={[miloX, 0, 0.25]}
          rotationY={Math.PI / 2}
          action={holdMark && timeSec >= holdMark.startSec ? 'idle' : 'drag_carry'}
          expression="scared"
          timeSec={timeSec}
          lipsync={lipsyncChars.milo}
        />
        <ScriptedCharacter
          id="clara"
          position={[claraX, 0.08, 0]}
          rotationY={Math.PI / 2}
          action={claraPose}
          expression="shock"
          timeSec={timeSec}
          frozen
          freezeTimeSec={lastResetT}
        />
        <ScriptedCharacter
          id="officer_pip"
          position={[5.35, 0.12, 0]}
          rotationY={-Math.PI / 2}
          action="glare"
          expression="angry"
          timeSec={timeSec}
          frozen
          freezeTimeSec={s5.startSec}
        />
      </>
    );
  } else if (activeId === 's6') {
    // S6 THE REAL SORRY [EMOTIONAL PEAK]: Day -> Golden Hour lerp, hug + town freeze + 30 gold motes + 360° orbit!
    const hugMark = marks.s6_hug;
    const b1 = lines.s6_b1;
    const goldenLerp = smoothstep(segProgress(timeSec, s6.startSec, s6.startSec + 4.5));
    const isHugging = Boolean(hugMark && timeSec >= hugMark.startSec);
    const isDoubleFrozen = Boolean(hugMark && timeSec >= hugMark.startSec + 0.45);

    if (isDoubleFrozen && hugMark) {
      ringVisible = true;
      ringGold = true;
      ringSeconds = Math.max(2.0, 5.0 - (timeSec - (hugMark.startSec + 0.45)) * 0.65);
      const bAge = timeSec - (hugMark.startSec + 0.85);
      if (bAge > 0) {
        bubbles.push({ text: 'Finally.', ageSec: bAge, x: 340, y: 690, accent: '#FFE14D' });
        bubbles.push({ text: 'Finally.', ageSec: bAge, x: 740, y: 690, accent: '#6BFF9E' });
      }
    }

    if (isHugging && hugMark) {
      // Gorgeous smooth 360-degree camera orbit around the hugging siblings!
      const orbitP = segProgress(timeSec, hugMark.startSec, s6.endSec);
      const ang = orbitP * Math.PI * 2;
      const r = 4.2;
      cam = {
        pos: [Math.sin(ang) * r, 1.85 + Math.sin(orbitP * Math.PI) * 0.4, Math.cos(ang) * r],
        look: [0, 1.45, 0],
        fov: 40,
      };
    } else {
      cam = evaluateShot(timeSec, [
        {
          startSec: s6.startSec,
          endSec: b1 ? b1.endSec : s6.endSec - 2.6,
          posStart: [0.0, 1.75, 4.4],
          posEnd: [0.0, 1.72, 3.0],
          lookStart: [0, 1.55, 0],
          lookEnd: [0, 1.58, 0],
          fov: 40,
        },
      ]);
    }

    const claraX = isHugging ? -0.36 : -0.62;
    const officerX = isHugging ? 0.36 : 0.62;

    sceneNode = (
      <>
        <ScriptedMainStreet preset="day" lerpTo="golden_hour" lerpT={goldenLerp} timeSec={timeSec} chalkMode="crisp" />
        <ScriptedCharacter
          id="clara"
          position={[claraX, 0, 0]}
          rotationY={Math.PI / 2}
          action={isHugging ? 'hug_left' : 'talk_gesture'}
          expression={isHugging ? 'smile' : 'neutral'}
          timeSec={timeSec}
          lipsync={lipsyncChars.clara}
          frozen={isDoubleFrozen}
          freezeTimeSec={hugMark ? hugMark.startSec + 0.45 : 0}
        />
        <ScriptedCharacter
          id="officer_pip"
          position={[officerX, 0, 0]}
          rotationY={-Math.PI / 2}
          action={isHugging ? 'hug_right' : 'talk_gesture'}
          expression={isHugging ? 'smile' : 'neutral'}
          timeSec={timeSec}
          lipsync={lipsyncChars.officer_pip}
          frozen={isDoubleFrozen}
          freezeTimeSec={hugMark ? hugMark.startSec + 0.45 : 0}
        />
        <ScriptedCharacter
          id="milo"
          position={[-3.0, 0, 3.0]}
          rotationY={2.35}
          action="idle"
          expression="smile"
          timeSec={timeSec}
          frozen={isDoubleFrozen}
          freezeTimeSec={hugMark ? hugMark.startSec + 0.45 : 0}
        />
        {isHugging && <GoldenDustMotes3D frozen={isDoubleFrozen} timeSec={timeSec} />}
      </>
    );
  } else {
    // S7 LOOP ENDING: Golden hour, smudged chalk line, Milo walks away backward -> crane wide -> front CLOSE-UP + freeze-frame on 1!
    const n4 = lines.s7_n4;
    const finalMark = marks.s7_final;
    const freezeFrameT = finalMark ? finalMark.startSec : s7.endSec - 1.8;
    const frozenEnd = timeSec >= freezeFrameT;
    const effectiveT = frozenEnd ? freezeFrameT : timeSec;

    // 5..4..3..2..1 countdown across S7!
    ringVisible = true;
    ringSeconds = Math.max(0.05, 5.0 * (1 - segProgress(timeSec, s7.startSec, s7.endSec - 0.15)));
    if (frozenEnd) freezeFilterCss = 'saturate(0.85) contrast(1.08)';

    const miloZ = lerp(0.5, 3.8, segProgress(effectiveT, s7.startSec, freezeFrameT));
    cam = evaluateShot(effectiveT, [
      {
        startSec: s7.startSec,
        endSec: n4 ? n4.startSec : s7.startSec + 2.4,
        posStart: [0.4, 1.8, miloZ + 3.6],
        posEnd: [0.0, 4.2, miloZ + 7.5],
        lookStart: [0, 1.5, miloZ - 0.8],
        lookEnd: [0, 1.3, -2.0],
        fov: 44,
      },
      {
        startSec: n4 ? n4.startSec : s7.startSec + 2.4,
        endSec: s7.endSec,
        posStart: [0, 1.62, miloZ + 3.2],
        posEnd: [0, 1.58, miloZ + 2.85],
        lookStart: [0, 1.48, miloZ],
        lookEnd: [0, 1.48, miloZ],
        fov: 40,
      },
    ]);

    sceneNode = (
      <>
        <ScriptedMainStreet preset="golden_hour" timeSec={effectiveT} chalkMode="smudged" />
        <ScriptedCharacter
          id="clara"
          position={[-0.36, 0, -4.0]}
          rotationY={Math.PI / 2}
          action="hug_left"
          expression="smile"
          timeSec={effectiveT}
          frozen
          freezeTimeSec={0}
        />
        <ScriptedCharacter
          id="officer_pip"
          position={[0.36, 0, -4.0]}
          rotationY={-Math.PI / 2}
          action="hug_right"
          expression="smile"
          timeSec={effectiveT}
          frozen
          freezeTimeSec={0}
        />
        <ScriptedCharacter
          id="milo"
          position={[0, 0, miloZ]}
          rotationY={0}
          action={frozenEnd ? 'wave' : 'walk'}
          expression="smile"
          timeSec={effectiveT}
          lipsync={frozenEnd ? undefined : lipsyncChars.milo}
        />
        <GoldenDustMotes3D frozen timeSec={effectiveT} />
      </>
    );
  }

  const anyRuleCardUp = episode.cards.some((c) => timeSec >= c.startSec && timeSec <= c.exitEndSec);

  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: containerTransform, filter: freezeFilterCss }}>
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

      <FreezeCountdownRing visible={ringVisible && !anyRuleCardUp} secondsLeft={ringSeconds} gold={ringGold} />
      {!anyRuleCardUp &&
        bubbles.map((b, i) => (
          <PixelThoughtBubble key={i} visible text={b.text} ageSec={b.ageSec} x={b.x} y={b.y} accent={b.accent} />
        ))}
    </AbsoluteFill>
  );
};
