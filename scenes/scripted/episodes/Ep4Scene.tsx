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
import {
  DeflatedBalloon3D,
  IndependentShadow3D,
  ViewerShadow3D,
} from '../KitVFX';
import { ScriptedCharacter } from '../ScriptedCharacter';
import {
  ScriptedMainStreet,
  ScriptedPark,
  ScriptedTownEntrance,
} from '../ScriptedLocations';
import type { EpisodeRenderProps } from './Ep1Scene';

/**
 * EPISODE 4: "THE SHADOW THAT STAYED"
 */
export const Ep4Scene: React.FC<EpisodeRenderProps> = ({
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
  let dissolveAlpha = 1;

  if (activeId === 's2' && timeSec - s2.startSec < 0.25) {
    const p = segProgress(timeSec, s2.startSec, s2.startSec + 0.25);
    containerTransform = `translateX(${-(1 - smoothstep(p)) * 130}px)`;
  } else if (activeId === 's3' && timeSec - s3.startSec < 0.20) {
    const p = segProgress(timeSec, s3.startSec, s3.startSec + 0.20);
    containerTransform = `translateX(${(1 - smoothstep(p)) * 130}px)`;
  } else if (activeId === 's4' && timeSec - s4.startSec < 0.22) {
    const p = segProgress(timeSec, s4.startSec, s4.startSec + 0.22);
    containerTransform = `translateX(${-(1 - smoothstep(p)) * 120}px)`;
  } else if (activeId === 's5' && timeSec - s5.startSec < 0.35) {
    dissolveAlpha = smoothstep(segProgress(timeSec, s5.startSec, s5.startSec + 0.35));
  } else if (activeId === 's7' && timeSec - s7.startSec < 0.18) {
    flashOpacity = 1 - segProgress(timeSec, s7.startSec, s7.startSec + 0.18);
  }

  // 12-degree low golden-hour sun shadow vector (+X, +Z long diagonal!)
  const sunShadow = { dirX: 1.0, dirZ: 0.45, length: 5.2, opacity: 0.78 };

  let cam: CameraPose = { pos: [0, 1.5, 6], look: [0, 1.2, 0], fov: 40 };
  let sceneNode: React.ReactNode = null;

  if (activeId === 's1') {
    // S1 HOOK: Park sunset 12° low sun, Kid sad on bench (0,0), deflated balloon, independent black shadow sitting beside him!
    cam = evaluateShot(timeSec, [
      {
        startSec: s1.startSec,
        endSec: s1.endSec,
        posStart: [4.2, 0.72, 6.2],
        posEnd: [1.6, 0.95, 3.6],
        lookStart: [0.4, 0.75, 0.1],
        lookEnd: [0.2, 0.95, 0.0],
        fov: 42,
      },
    ]);
    sceneNode = (
      <>
        <ScriptedPark preset="sunset_low12" timeSec={timeSec} />
        <DeflatedBalloon3D position={[-0.95, 0.98, 0.25]} timeSec={timeSec} />
        <ScriptedCharacter
          id="toby"
          position={[-0.35, 0, 0.05]}
          rotationY={0.15}
          action="sit_sad"
          expression="scared"
          timeSec={timeSec}
          longShadow={sunShadow}
        />
        <IndependentShadow3D
          position={[0.72, 0, 0.75]}
          rotationY={0.2}
          mode="sit_comfort"
          smiling
          timeSec={timeSec}
        />
      </>
    );
  } else if (activeId === 's2') {
    // S2 THE SHADOW LEAVES: Road into park, Milo scrolling phone w/ headphones, shadow peels off w/ sticky stretch & walks to Kid on bench (6,-4)!
    const peelMark = marks.s2_peel;
    const m1 = lines.s2_m1;
    const walkP = segProgress(timeSec, s2.startSec, s2.endSec);
    const miloZ = lerp(-12.0, 2.5, walkP);

    const isPeeling = peelMark && timeSec >= peelMark.startSec && timeSec < peelMark.startSec + 0.7;
    const detached = Boolean(peelMark && timeSec >= peelMark.startSec);
    const peelT = peelMark ? segProgress(timeSec, peelMark.startSec, peelMark.startSec + 0.7) : 0;
    const walkToBenchT = peelMark ? smoothstep(segProgress(timeSec, peelMark.startSec + 0.7, s2.endSec)) : 0;

    const detachOrigin: [number, number, number] = [0.2, 0, lerp(-12.0, 2.5, segProgress(peelMark?.startSec ?? s2.startSec + 3, s2.startSec, s2.endSec))];
    const shadowPos: [number, number, number] = isPeeling
      ? [detachOrigin[0] + peelT * 0.6, 0, detachOrigin[2] - peelT * 0.4]
      : lerpVec3([detachOrigin[0] + 0.6, 0, detachOrigin[2] - 0.4], [5.4, 0, -3.5], walkToBenchT);

    cam = evaluateShot(timeSec, [
      {
        // WIDE following Milo from behind showing his long 6-unit shadow
        startSec: s2.startSec,
        endSec: m1 ? m1.startSec : s2.startSec + 1.5,
        posStart: [-1.4, 2.2, miloZ - 4.8],
        posEnd: [-1.2, 2.0, miloZ - 4.2],
        lookStart: [0.4, 1.1, miloZ + 2.5],
        lookEnd: [0.4, 1.1, miloZ + 2.5],
        fov: 44,
      },
      {
        // CLOSE on Milo scrolling phone -> brief cut to Kid sobbing on bench
        startSec: m1 ? m1.startSec : s2.startSec + 1.5,
        endSec: peelMark ? peelMark.startSec : s2.startSec + 3.2,
        posStart: [3.6, 1.5, -1.8],
        posEnd: [4.2, 1.45, -2.4],
        lookStart: [6.0, 1.2, -4.0],
        lookEnd: [6.0, 1.2, -4.0],
        fov: 40,
      },
      {
        // Unobstructed LOW tracking shot from road-left onto the shadow peeling off & walking to bench!
        startSec: peelMark ? peelMark.startSec : s2.startSec + 3.2,
        endSec: s2.endSec,
        posStart: [-2.4, 2.05, shadowPos[2] + 3.6],
        posEnd: [-1.8, 2.15, shadowPos[2] + 4.2],
        lookStart: [shadowPos[0], 0.25, shadowPos[2]],
        lookEnd: [shadowPos[0] + 0.6, 0.35, shadowPos[2] - 0.5],
        fov: 44,
      },
    ]);

    sceneNode = (
      <>
        <ScriptedTownEntrance preset="sunset_low12" timeSec={timeSec} showParkBench />
        <ScriptedCharacter
          id="milo"
          position={[0, 0, miloZ]}
          rotationY={0}
          action="phone_scroll"
          expression="neutral"
          timeSec={timeSec}
          lipsync={lipsyncChars.milo}
          props={['headphones_neck', 'phone_held']}
          castGroundShadow={!detached}
          longShadow={!detached ? { dirX: 0.4, dirZ: 1.0, length: 5.6, opacity: 0.8 } : undefined}
        />
        <ScriptedCharacter
          id="toby"
          position={[6.0, 0, -4.0]}
          rotationY={-Math.PI * 0.42}
          action="sit_sad"
          expression="scared"
          timeSec={timeSec}
          longShadow={sunShadow}
        />
        {detached && (
          <IndependentShadow3D
            position={shadowPos}
            rotationY={isPeeling ? 0.5 : 1.35}
            mode={isPeeling ? 'peel' : 'walk'}
            peelStretch={isPeeling ? peelT : 0}
            timeSec={timeSec}
          />
        )}
      </>
    );
  } else if (activeId === 's3') {
    // S3 NO SHADOW: Main street sunset 12°, 3 extras all have LONG shadows, Milo has NONE, jumps into lamp shadow!
    const jumpMark = marks.s3_jump;
    const m1 = lines.s3_m1;
    const m3 = lines.s3_m3;
    const jumping = Boolean(jumpMark && timeSec >= jumpMark.startSec && timeSec < jumpMark.endSec);
    const miloX = jumpMark && timeSec >= jumpMark.startSec ? lerp(0, -2.1, smoothstep(segProgress(timeSec, jumpMark.startSec, jumpMark.startSec + 0.5))) : 0;

    cam = evaluateShot(timeSec, [
      {
        startSec: s3.startSec,
        endSec: m1 ? m1.endSec : s3.startSec + 2.4,
        posStart: [0.3, 1.85, 4.6],
        posEnd: [0.2, 1.75, 4.0],
        lookStart: [0, 1.45, 0],
        lookEnd: [0, 1.45, 0],
        fov: 42,
      },
      {
        // LOW angle on the ground highlighting NO shadow under Milo while lamp & extras cast long shadows!
        startSec: m1 ? m1.endSec : s3.startSec + 2.4,
        endSec: jumpMark ? jumpMark.endSec : s3.startSec + 5.2,
        posStart: [1.8, 0.72, 4.8],
        posEnd: [0.6, 0.85, 5.4],
        lookStart: [miloX - 0.5, 0.35, 0],
        lookEnd: [miloX - 0.4, 0.55, 0],
        fov: 44,
      },
      {
        // Quick CLOSE on Milo's horrified eyes
        startSec: m3 ? m3.startSec : s3.startSec + 5.2,
        endSec: s3.endSec,
        posStart: [miloX + 0.25, 1.8, 2.8],
        posEnd: [miloX + 0.18, 1.82, 2.3],
        lookStart: [miloX, 1.72, 0],
        lookEnd: [miloX, 1.72, 0],
        fov: 38,
      },
    ]);

    sceneNode = (
      <>
        <ScriptedMainStreet preset="sunset_low12" timeSec={timeSec} showReflectiveWindow />
        {/* Dramatic long black shadow cast by the nearby streetlamp! */}
        <mesh position={[-2.2, 0.032, 0.6]} rotation={[-Math.PI / 2, 0, -0.35]}>
          <planeGeometry args={[0.45, 5.4]} />
          <meshBasicMaterial color="#090B12" transparent opacity={0.76} depthWrite={false} />
        </mesh>
        {/* Milo with ZERO shadow! */}
        <ScriptedCharacter
          id="milo"
          position={[miloX, 0, 0]}
          rotationY={jumping ? -0.35 : 0.1}
          action={jumping ? 'jump_spot' : m3 && timeSec >= m3.startSec ? 'cower' : 'shock'}
          expression={m3 && timeSec >= m3.startSec ? 'scared' : 'shock'}
          timeSec={timeSec}
          lipsync={lipsyncChars.milo}
          props={['headphones_neck']}
          castGroundShadow={false}
        />
        {/* 3 Extra townsfolk all casting unmistakable long 12° shadows! */}
        <ScriptedCharacter id="clara" position={[-4.2, 0.16, -4.5]} rotationY={0.2} action="walk" expression="smile" timeSec={timeSec} longShadow={sunShadow} />
        <ScriptedCharacter id="chef_bruno" position={[3.6, 0.16, -6.5]} rotationY={-0.3} action="idle" expression="smile" timeSec={timeSec} longShadow={sunShadow} />
        <ScriptedCharacter id="ms_maple" position={[3.8, 0.16, 2.8]} rotationY={-0.6} action="idle" expression="neutral" timeSec={timeSec} longShadow={sunShadow} />
      </>
    );
  } else if (activeId === 's4') {
    // S4 THE SHADOW STAYS [EMOTIONAL]: Park sunset 12°, Shadow comforts Kid w/ flapping shadow-puppet bird, nods, shakes head at Milo hiding behind tree (-5,-3) whose hands start fading!
    const nodMark = marks.s4_nod;
    const m1 = lines.s4_m1;
    const k1 = lines.s4_k1;
    const k2 = lines.s4_k2;

    const shadowMode = m1 && timeSec >= m1.startSec
      ? 'shake_no'
      : nodMark && timeSec >= nodMark.startSec && timeSec < nodMark.endSec
      ? 'nod'
      : 'puppet_bird';

    cam = evaluateShot(timeSec, [
      {
        // CLOSE on flapping shadow-puppet bird on ground + Kid's face
        startSec: s4.startSec,
        endSec: k1 ? k1.startSec : s4.startSec + 1.6,
        posStart: [0.4, 1.45, 3.6],
        posEnd: [0.1, 1.15, 3.0],
        lookStart: [0.0, 0.45, 0.8],
        lookEnd: [0.0, 0.25, 1.1],
        fov: 42,
      },
      {
        startSec: k1 ? k1.startSec : s4.startSec + 1.6,
        endSec: k2 ? k2.endSec : s4.startSec + 4.4,
        posStart: [-0.2, 1.45, 3.2],
        posEnd: [0.2, 1.38, 2.8],
        lookStart: [-0.2, 1.1, 0.1],
        lookEnd: [0.2, 0.9, 0.3],
        fov: 40,
      },
      {
        // Clear angle on Milo's hurt eyes & fading hands peeking out beside the tree trunk!
        startSec: m1 ? m1.startSec : s4.startSec + 4.4,
        endSec: s4.endSec,
        posStart: [-2.1, 1.72, -0.4],
        posEnd: [-2.5, 1.70, -0.9],
        lookStart: [-4.4, 1.50, -2.6],
        lookEnd: [-4.4, 1.52, -2.6],
        fov: 40,
      },
    ]);

    sceneNode = (
      <>
        <ScriptedPark preset="sunset_low12" timeSec={timeSec} />
        <DeflatedBalloon3D position={[-0.95, 0.98, 0.25]} timeSec={timeSec} />
        <ScriptedCharacter
          id="toby"
          position={[-0.35, 0, 0.05]}
          rotationY={0.25}
          action="sit"
          expression={k2 && timeSec >= k2.startSec ? 'smile' : 'neutral'}
          timeSec={timeSec}
          lipsync={lipsyncChars.toby}
          longShadow={sunShadow}
        />
        <IndependentShadow3D
          position={[0.72, 0, 0.72]}
          rotationY={m1 && timeSec >= m1.startSec ? -0.9 : 0.2}
          mode={shadowMode}
          smiling
          timeSec={timeSec}
        />
        {/* Milo peeking from behind tree (-5, -3) with fade starting at 0.25 (hands fading first!) */}
        <ScriptedCharacter
          id="milo"
          position={[-4.4, 0, -2.6]}
          rotationY={0.85}
          action="peek_tree"
          expression="scared"
          timeSec={timeSec}
          lipsync={lipsyncChars.milo}
          props={['headphones_neck']}
          castGroundShadow={false}
          fadeProgress={0.26}
        />
      </>
    );
  } else if (activeId === 's5') {
    // S5 THE KEEPER [TWIST]: Main street dusk, lamp flickers 3 pulses, Milo fading 0.5 -> 0.7, The Keeper (opacity 0.3, wide-brim hat, NO shadow!) steps in!
    const flickMark = marks.s5_flicker;
    const p1 = lines.s5_p1;
    const p3 = lines.s5_p3;
    const m1 = lines.s5_m1;
    const p4 = lines.s5_p4;

    // 3 dramatic lamp flicker pulses during s5_flicker
    let lampOn = true;
    if (flickMark && timeSec >= flickMark.startSec && timeSec < flickMark.endSec) {
      const fp = segProgress(timeSec, flickMark.startSec, flickMark.endSec);
      lampOn = !((fp > 0.12 && fp < 0.24) || (fp > 0.42 && fp < 0.54) || (fp > 0.74 && fp < 0.86));
    }

    const miloFade = lerp(0.50, 0.72, segProgress(timeSec, s5.startSec, s5.endSec));
    const keeperX = lerp(5.4, 2.8, smoothstep(segProgress(timeSec, s5.startSec, p1 ? p1.startSec + 0.5 : s5.startSec + 1.8)));

    cam = evaluateShot(timeSec, [
      {
        startSec: s5.startSec,
        endSec: p1 ? p1.startSec : s5.startSec + 1.2,
        posStart: [1.5, 2.8, 5.2],
        posEnd: [2.2, 2.2, 4.4],
        lookStart: [2.2, 3.6, 0],
        lookEnd: [2.5, 2.0, 0],
        fov: 42,
      },
      {
        // Dramatic push-in MED -> CLOSE on The Keeper!
        startSec: p1 ? p1.startSec : s5.startSec + 1.2,
        endSec: p3 ? p3.endSec : s5.startSec + 5.8,
        posStart: [2.5, 1.95, 4.4],
        posEnd: [2.7, 2.02, 2.9],
        lookStart: [2.8, 1.85, 0],
        lookEnd: [2.8, 1.90, 0],
        fov: 40,
      },
      {
        startSec: m1 ? m1.startSec : s5.startSec + 5.8,
        endSec: p4 ? p4.startSec : s5.startSec + 7.2,
        posStart: [-0.2, 1.78, 3.4],
        posEnd: [0.0, 1.78, 2.9],
        lookStart: [0.0, 1.65, 0],
        lookEnd: [0.0, 1.65, 0],
        fov: 40,
      },
      {
        // WIDE shot showing BOTH missing their shadows under the glowing streetlamp!
        startSec: p4 ? p4.startSec : s5.startSec + 7.2,
        endSec: s5.endSec,
        posStart: [1.4, 2.15, 7.2],
        posEnd: [1.4, 2.05, 6.4],
        lookStart: [1.4, 1.25, 0],
        lookEnd: [1.4, 1.25, 0],
        fov: 44,
      },
    ]);

    sceneNode = (
      <>
        <ScriptedMainStreet preset="dusk" timeSec={timeSec} lampFlickerOn={lampOn} />
        <ScriptedCharacter
          id="milo"
          position={[0, 0, 0]}
          rotationY={0.75}
          action="cower"
          expression="scared"
          timeSec={timeSec}
          lipsync={lipsyncChars.milo}
          props={['headphones_neck']}
          castGroundShadow={false}
          fadeProgress={miloFade}
        />
        <ScriptedCharacter
          id="the_architect"
          position={[keeperX, 0, 0]}
          rotationY={-0.85}
          action={timeSec < (p1?.startSec ?? s5.startSec + 1.2) ? 'walk' : 'talk_gesture'}
          expression="neutral"
          timeSec={timeSec}
          lipsync={lipsyncChars.the_architect}
          props={['wide_brim_hat_coat']}
          castGroundShadow={false}
          fadeProgress={0.72}
          keeperGhostGlow
        />
      </>
    );
  } else if (activeId === 's6') {
    // S6 THE RETURN [EMOTIONAL PEAK]: Milo runs to bench & sits beside Kid -> shadow clicks back under Milo w/ gold glow ring (fade reverses!), second shadow clicks under Keeper who tips hat!
    const runMark = marks.s6_run;
    const retMark = marks.s6_return;
    const m1 = lines.s6_m1;
    const k1 = lines.s6_k1;

    const runP = runMark ? smoothstep(segProgress(timeSec, runMark.startSec, runMark.endSec)) : 1;
    const isRunning = Boolean(runMark && timeSec >= runMark.startSec && timeSec < runMark.endSec);
    const miloPos = lerpVec3([-6.5, 0, 2.2], [-0.45, 0, 0.05], runP);

    const retP = retMark ? segProgress(timeSec, retMark.startSec, retMark.endSec) : 0;
    const shadowSliding = Boolean(retMark && timeSec >= retMark.startSec && retP < 0.35);
    const shadowReturned = Boolean(retMark && retP >= 0.35);
    const miloClickRing = retMark && retP >= 0.32 ? segProgress(retP, 0.32, 0.62) : 0;
    const keeperReturned = Boolean(retMark && retP >= 0.62);
    const keeperClickRing = retMark && retP >= 0.62 ? segProgress(retP, 0.62, 0.90) : 0;

    // Fade reverses smoothly 0.7 -> 0.0 once shadow clicks back!
    const miloFade = shadowReturned
      ? lerp(0.68, 0.0, smoothstep(segProgress(retP, 0.32, 0.65)))
      : 0.68;
    const keeperFade = keeperReturned
      ? lerp(0.72, 0.05, smoothstep(segProgress(retP, 0.62, 0.92)))
      : 0.72;

    const warmLerp = smoothstep(segProgress(timeSec, s6.startSec + 1.0, s6.endSec));
    const shadowPos: [number, number, number] = shadowSliding
      ? lerpVec3([1.25, 0, 0.72], [-0.45, 0, 0.15], smoothstep(retP / 0.35))
      : [1.25, 0, 0.72];

    const keeperShadowPos: [number, number, number] = retMark && retP >= 0.42
      ? lerpVec3([13.5, 0, -7.5], [7.8, 0, -4.6], smoothstep(segProgress(retP, 0.42, 0.64)))
      : [13.5, 0, -7.5];

    cam = evaluateShot(timeSec, [
      {
        startSec: s6.startSec,
        endSec: runMark ? runMark.endSec : s6.startSec + 1.6,
        posStart: [-2.5, 2.1, 6.2],
        posEnd: [-0.8, 1.8, 4.6],
        lookStart: [miloPos[0] + 1.2, 1.3, 0.5],
        lookEnd: [0, 1.2, 0],
        fov: 44,
      },
      {
        startSec: m1 ? m1.startSec : s6.startSec + 1.6,
        endSec: k1 ? k1.startSec : s6.startSec + 3.4,
        posStart: [-0.5, 1.45, 3.0],
        posEnd: [-0.4, 1.42, 2.6],
        lookStart: [-0.4, 1.25, 0.0],
        lookEnd: [-0.4, 1.25, 0.0],
        fov: 40,
      },
      {
        startSec: k1 ? k1.startSec : s6.startSec + 3.4,
        endSec: retMark ? retMark.startSec : s6.endSec - 2.4,
        posStart: [0.6, 1.42, 3.1],
        posEnd: [0.4, 1.4, 2.7],
        lookStart: [0.45, 1.15, 0.0],
        lookEnd: [0.45, 1.15, 0.0],
        fov: 40,
      },
      {
        // Slow CRANE UP as shadow clicks back under Milo AND Keeper's shadow slides in as he tips his hat!
        startSec: retMark ? retMark.startSec : s6.endSec - 2.4,
        endSec: s6.endSec,
        posStart: [0.8, 1.8, 5.2],
        posEnd: [2.8, 3.6, 7.6],
        lookStart: [0.2, 1.1, 0.0],
        lookEnd: [2.6, 1.2, -1.6],
        fov: 46,
      },
    ]);

    sceneNode = (
      <>
        <ScriptedPark preset="dusk" lerpTo="warm_night" lerpT={warmLerp} timeSec={timeSec} warmLampBoost={warmLerp} />
        <DeflatedBalloon3D position={[-0.95, 0.98, 0.25]} timeSec={timeSec} />
        <ScriptedCharacter
          id="milo"
          position={miloPos}
          rotationY={isRunning ? 1.25 : 0.25}
          action={isRunning ? 'run' : 'sit'}
          expression="smile"
          timeSec={timeSec}
          lipsync={lipsyncChars.milo}
          props={['headphones_neck']}
          castGroundShadow={shadowReturned}
          fadeProgress={miloFade}
        />
        <ScriptedCharacter
          id="toby"
          position={[0.48, 0, 0.05]}
          rotationY={-0.25}
          action="sit"
          expression={retMark && timeSec >= retMark.startSec ? 'smile' : 'neutral'}
          timeSec={timeSec}
          lipsync={lipsyncChars.toby}
          castGroundShadow
        />
        {!shadowReturned && (
          <IndependentShadow3D
            position={shadowPos}
            rotationY={-0.3}
            mode={shadowSliding ? 'slide_return' : 'smile_stand'}
            smiling
            timeSec={timeSec}
          />
        )}
        {/* Golden click glow ring under Milo's feet */}
        {miloClickRing > 0 && miloClickRing < 1 && (
          <IndependentShadow3D position={[-0.45, 0, 0.15]} mode="slide_return" clickRing={miloClickRing} timeSec={timeSec} />
        )}
        {/* The Keeper far off at park edge watching -> receives his shadow & tips his hat! */}
        <ScriptedCharacter
          id="the_architect"
          position={[7.8, 0, -4.6]}
          rotationY={-0.95}
          action={keeperReturned ? 'tip_hat' : 'idle'}
          expression="smile"
          timeSec={timeSec}
          props={['wide_brim_hat_coat']}
          castGroundShadow={keeperReturned}
          fadeProgress={keeperFade}
          keeperGhostGlow={!keeperReturned}
        />
        {retMark && retP >= 0.42 && !keeperReturned && (
          <IndependentShadow3D position={keeperShadowPos} mode="slide_return" timeSec={timeSec} />
        )}
        {keeperClickRing > 0 && keeperClickRing < 1 && (
          <IndependentShadow3D position={[7.8, 0, -4.6]} mode="slide_return" clickRing={keeperClickRing} timeSec={timeSec} />
        )}
      </>
    );
  } else {
    // S7 LOOP ENDING: Park sunset 12° low sun (long shadows again!), Keeper walks into sunset w/ full shadow, Viewer's Shadow stretches into frame toward bench!
    const n4 = lines.s7_n4;
    const p = segProgress(timeSec, s7.startSec, s7.endSec);
    const keeperWalk = lerpVec3([6.2, 0, -4.5], [14.5, 0, -14.0], p);
    const viewerShadowP = n4 && timeSec >= n4.startSec
      ? smoothstep(segProgress(timeSec, n4.startSec, s7.endSec - 0.6))
      : 0;

    cam = evaluateShot(timeSec, [
      {
        startSec: s7.startSec,
        endSec: n4 ? n4.startSec : s7.startSec + 2.5,
        posStart: [0.0, 2.2, -5.2],
        posEnd: [0.6, 1.9, -4.4],
        lookStart: [0.2, 1.2, 0.2],
        lookEnd: [1.8, 1.3, -1.5],
        fov: 44,
      },
      {
        // LOW ground-level shot looking along the shadows as the VIEWER'S SHADOW creeps toward the bench!
        startSec: n4 ? n4.startSec : s7.startSec + 2.5,
        endSec: s7.endSec,
        posStart: [0.0, 1.55, 6.8],
        posEnd: [0.0, 1.45, 6.2],
        lookStart: [0.0, 0.45, 0.2],
        lookEnd: [0.0, 0.55, 0.0],
        fov: 44,
      },
    ]);

    sceneNode = (
      <>
        <ScriptedPark preset="sunset_low12" timeSec={timeSec} />
        <DeflatedBalloon3D position={[-0.95, 0.98, 0.25]} timeSec={timeSec} />
        <ScriptedCharacter
          id="milo"
          position={[-0.45, 0, 0.05]}
          rotationY={0.18}
          action="sit"
          expression="smile"
          timeSec={timeSec}
          lipsync={lipsyncChars.milo}
          props={['headphones_neck']}
          longShadow={sunShadow}
        />
        <ScriptedCharacter
          id="toby"
          position={[0.48, 0, 0.05]}
          rotationY={-0.18}
          action="sit"
          expression="smile"
          timeSec={timeSec}
          longShadow={sunShadow}
        />
        {/* The Keeper walking off into the sunset with a full long shadow trailing him! */}
        <ScriptedCharacter
          id="the_architect"
          position={keeperWalk}
          rotationY={2.45}
          action="walk"
          expression="smile"
          timeSec={timeSec}
          props={['wide_brim_hat_coat']}
          longShadow={sunShadow}
        />
        {/* Viewer's Shadow creeping from bottom of frame across the ground toward the bench! */}
        <ViewerShadow3D reachProgress={viewerShadowP} startZ={6.6} targetZ={1.0} />
      </>
    );
  }

  return (
    <AbsoluteFill style={{ opacity: dissolveAlpha }}>
      <AbsoluteFill style={{ transform: containerTransform, filter: 'saturate(1.08) contrast(1.06)' }}>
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
