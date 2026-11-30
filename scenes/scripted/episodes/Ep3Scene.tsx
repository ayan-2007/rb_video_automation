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
  CrackedCrater3D,
  FloatCloudPuffs3D,
  FlowerPetalField3D,
  HaroldsChair3D,
  SlowMoTears3D,
} from '../KitVFX';
import { ScriptedCharacter } from '../ScriptedCharacter';
import { ScriptedPark, ScriptedTownSquare } from '../ScriptedLocations';
import { FloatingCalloutText, HeightMeterWidget, type HeightMarker } from '../ScriptedOverlays';
import type { EpisodeRenderProps } from './Ep1Scene';

/**
 * EPISODE 3: "THE LAUGH THAT LIFTS"
 */
export const Ep3Scene: React.FC<EpisodeRenderProps> = ({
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

  let containerTransform = 'none';
  let flashOpacity = 0;
  let dissolveAlpha = 1;

  if (activeId === 's2' && timeSec - s2.startSec < 0.22) {
    const p = segProgress(timeSec, s2.startSec, s2.startSec + 0.22);
    containerTransform = `translateY(${-(1 - smoothstep(p)) * 120}px)`;
  } else if (activeId === 's3' && timeSec - s3.startSec < 0.22) {
    const p = segProgress(timeSec, s3.startSec, s3.startSec + 0.22);
    containerTransform = `translateY(${(1 - smoothstep(p)) * 120}px)`;
  } else if (activeId === 's5' && timeSec - s5.startSec < 0.35) {
    dissolveAlpha = smoothstep(segProgress(timeSec, s5.startSec, s5.startSec + 0.35));
  } else if (activeId === 's6' && timeSec - s6.startSec < 0.16) {
    flashOpacity = 1 - segProgress(timeSec, s6.startSec, s6.startSec + 0.16);
  }

  // Contact flash in S5 right when hands touch!
  const touchMark = marks.s5_touch;
  const transferMark = marks.s5_transfer;
  if (activeId === 's5' && touchMark && timeSec >= touchMark.endSec - 0.12 && timeSec <= touchMark.endSec + 0.16) {
    flashOpacity = Math.max(flashOpacity, 0.85 * (1 - Math.abs(timeSec - touchMark.endSec) / 0.16));
  }

  const markers: HeightMarker[] = [];
  let showCallout = false;
  let cam: CameraPose = { pos: [0, 1.5, 5], look: [0, 1.5, 0], fov: 40 };
  let sceneNode: React.ReactNode = null;
  let splitScreenMode = false;
  let splitTopCam: CameraPose | null = null;
  let splitBotCam: CameraPose | null = null;

  if (activeId === 's1') {
    // S1 HOOK: Kid floating at y=6 above fountain, laughing arms spread, legs dangling, LOW angle rotating 15°!
    const p = segProgress(timeSec, s1.startSec, s1.endSec);
    const ang = p * (15 * Math.PI / 180);
    const kidY = 6.0 + Math.sin(timeSec * 2.5) * 0.18;
    markers.push({ label: 'KID', height: 6.0, color: '#FF7AC6' });

    cam = {
      pos: [Math.sin(ang) * 3.6, 0.55, Math.cos(ang) * 3.6],
      look: [0, kidY + 0.5, -1.6],
      fov: 44,
    };
    sceneNode = (
      <>
        <ScriptedTownSquare preset="day" timeSec={timeSec} fountainRunning showBakerySteps={false} />
        <ScriptedCharacter
          id="toby"
          position={[0, kidY, -1.6]}
          rotationY={0}
          action="float_dangle"
          expression="smile"
          timeSec={timeSec}
          lipsync={lipsyncChars.toby}
        />
        <FloatCloudPuffs3D position={[0, kidY, -1.6]} timeSec={timeSec} />
      </>
    );
  } else if (activeId === 's2') {
    // S2 THE JOKE: Park bench (0,0), pond (6,-2), Milo sits, Toby tells stairs joke -> Milo bounces up 3 times to 0.9, Toby floats to 0.8!
    const m2 = lines.s2_m2;
    const bounceMark = marks.s2_bounce;
    const k2 = lines.s2_k2;

    let miloY = 0;
    let tobyY = 0;
    if (m2 && timeSec >= m2.startSec) {
      const lp = segProgress(timeSec, m2.startSec, bounceMark ? bounceMark.endSec : s2.endSec);
      if (lp < 0.28) miloY = Math.sin((lp / 0.28) * Math.PI) * 0.6;
      else if (lp < 0.56) miloY = Math.sin(((lp - 0.28) / 0.28) * Math.PI) * 0.85;
      else miloY = lerp(0.15, 0.9, smoothstep((lp - 0.56) / 0.44));
    }
    if (bounceMark && timeSec >= bounceMark.startSec + 0.35) {
      tobyY = lerp(0, 0.85, smoothstep(segProgress(timeSec, bounceMark.startSec + 0.35, bounceMark.endSec)));
    }

    markers.push({ label: 'NEW', height: miloY, color: '#4DD2FF' });
    markers.push({ label: 'KID', height: tobyY, color: '#FF7AC6' });

    cam = evaluateShot(timeSec, [
      {
        startSec: s2.startSec,
        endSec: k2 ? k2.startSec : s2.startSec + 2.2,
        posStart: [0.8, 1.7, 5.2],
        posEnd: [0.7, 1.65, 4.6],
        lookStart: [0.7, 1.25, 0.5],
        lookEnd: [0.7, 1.25, 0.5],
        fov: 42,
      },
      {
        startSec: k2 ? k2.startSec : s2.startSec + 2.2,
        endSec: m2 ? m2.startSec : s2.startSec + 4.2,
        posStart: [1.5, 1.5, 3.8],
        posEnd: [1.5, 1.48, 3.2],
        lookStart: [1.5, 1.25, 1.0],
        lookEnd: [1.5, 1.25, 1.0],
        fov: 40,
      },
      {
        startSec: m2 ? m2.startSec : s2.startSec + 4.2,
        endSec: bounceMark ? bounceMark.startSec : s2.endSec - 1.8,
        posStart: [0.2, 1.5, 3.8],
        posEnd: [0.2, 1.85, 4.2],
        lookStart: [0, 1.3 + miloY * 0.6, 0],
        lookEnd: [0, 1.4 + miloY * 0.7, 0],
        fov: 40,
      },
      {
        // Low angle on Milo's feet floating off the ground!
        startSec: bounceMark ? bounceMark.startSec : s2.endSec - 1.8,
        endSec: s2.endSec,
        posStart: [1.2, 0.5, 3.8],
        posEnd: [0.8, 0.7, 4.4],
        lookStart: [0.5, 0.8 + miloY * 0.5, 0.3],
        lookEnd: [0.5, 1.0 + miloY * 0.5, 0.3],
        fov: 42,
      },
    ]);

    sceneNode = (
      <>
        <ScriptedPark preset="day" timeSec={timeSec} />
        <ScriptedCharacter
          id="milo"
          position={[0, miloY, 0]}
          rotationY={0.35}
          action={miloY > 0.2 ? 'float_dangle' : m2 && timeSec >= m2.startSec ? 'laugh' : 'sit'}
          expression="smile"
          timeSec={timeSec}
          lipsync={lipsyncChars.milo}
        />
        {miloY > 0.25 && <FloatCloudPuffs3D position={[0, miloY, 0]} timeSec={timeSec} />}
        <ScriptedCharacter
          id="toby"
          position={[1.5, tobyY, 1.0]}
          rotationY={-0.75}
          action={tobyY > 0.15 ? 'float_dangle' : 'talk_gesture'}
          expression="smile"
          timeSec={timeSec}
          lipsync={lipsyncChars.toby}
        />
        {tobyY > 0.2 && <FloatCloudPuffs3D position={[1.5, tobyY, 1.0]} timeSec={timeSec} />}
      </>
    );
  } else if (activeId === 's3') {
    // S3 TOO HIGH: Kid rises from 1 -> 9 (clouds at y=8!), Milo grabs ankle rising to 3, POV looking down + scared CLOSE!
    const p = segProgress(timeSec, s3.startSec, s3.endSec);
    const kidY = lerp(1.2, 9.0, smoothstep(p));
    const miloY = Math.max(0, Math.min(3.5, kidY - 2.3));
    const m1 = lines.s3_m1;
    const k2 = lines.s3_k2;
    const m2 = lines.s3_m2;

    markers.push({
      label: 'KID',
      height: kidY,
      color: kidY > 7.0 ? '#FF4757' : '#FF7AC6',
      glow: kidY > 7.0 ? '#FF4757' : undefined,
    });
    markers.push({ label: 'NEW', height: miloY, color: '#4DD2FF' });

    cam = evaluateShot(timeSec, [
      {
        startSec: s3.startSec,
        endSec: m1 ? m1.startSec : s3.startSec + 2.4,
        posStart: [0.5, 2.2, 7.2],
        posEnd: [0.5, kidY + 0.5, 8.2],
        lookStart: [0, kidY + 0.4, 0],
        lookEnd: [0, kidY + 0.4, 0],
        fov: 46,
      },
      {
        // Kid's dizzying POV looking straight down at tiny fountain & town square!
        startSec: m1 ? m1.startSec : s3.startSec + 2.4,
        endSec: k2 ? k2.startSec : s3.startSec + 4.4,
        posStart: [0.4, kidY + 1.3, 2.2],
        posEnd: [0.5, kidY + 1.5, 2.5],
        lookStart: [0, 0.4, -1.2],
        lookEnd: [0, 0.2, -1.6],
        fov: 54,
      },
      {
        // CLOSE on Toby's face turning scared amidst clouds
        startSec: k2 ? k2.startSec : s3.startSec + 4.4,
        endSec: m2 ? m2.startSec : s3.startSec + 6.2,
        posStart: [0.3, kidY + 1.45, 2.8],
        posEnd: [0.2, kidY + 1.45, 2.3],
        lookStart: [0, kidY + 1.35, 0],
        lookEnd: [0, kidY + 1.35, 0],
        fov: 40,
      },
      {
        startSec: m2 ? m2.startSec : s3.startSec + 6.2,
        endSec: s3.endSec,
        posStart: [0.8, miloY + 1.8, 5.8],
        posEnd: [1.0, kidY - 0.8, 7.2],
        lookStart: [0, (kidY + miloY) * 0.5 + 0.8, 0],
        lookEnd: [0, (kidY + miloY) * 0.5 + 1.2, 0],
        fov: 46,
      },
    ]);

    sceneNode = (
      <>
        <ScriptedTownSquare preset="day" timeSec={timeSec} fountainRunning showBakerySteps={false} />
        <ScriptedCharacter
          id="toby"
          position={[0, kidY, 0]}
          rotationY={0}
          action={m1 && timeSec >= m1.startSec ? 'float_panic' : 'float_dangle'}
          expression={k2 && timeSec >= k2.startSec ? 'scared' : 'smile'}
          timeSec={timeSec}
          lipsync={lipsyncChars.toby}
        />
        <FloatCloudPuffs3D position={[0, kidY, 0]} highAltitude={kidY >= 6.2} timeSec={timeSec} />
        <ScriptedCharacter
          id="milo"
          position={[0, miloY, 0.15]}
          rotationY={0}
          action={miloY > 0.2 ? 'hang_ankle' : 'run'}
          expression="scared"
          timeSec={timeSec}
          lipsync={lipsyncChars.milo}
        />
      </>
    );
  } else if (activeId === 's4') {
    // S4 THE HEAVY GRANDMA [EMOTIONAL SHIFT]: Golden hour, Grandma sunk to -0.6 in cracked crater, gray shift, Harold's empty chair beside her!
    const g1 = lines.s4_g1;
    const g2 = lines.s4_g2;
    markers.push({ label: 'KID', height: 8.0, color: '#FF7AC6' });
    markers.push({ label: 'NEW', height: 4.0, color: '#4DD2FF' });
    markers.push({ label: 'GRM', height: -0.6, color: '#94A3B8' });

    const leafP = segProgress(timeSec, s4.startSec, s4.endSec);

    cam = evaluateShot(timeSec, [
      {
        startSec: s4.startSec,
        endSec: g1 ? g1.startSec : s4.startSec + 2.4,
        posStart: [-4.5, 1.8, 7.6],
        posEnd: [-4.4, 1.65, 6.4],
        lookStart: [-4.5, 1.0, 2.0],
        lookEnd: [-4.5, 1.0, 2.0],
        fov: 42,
      },
      {
        // Framing BOTH Grandma in her cracked crater AND Harold's empty chair cleanly side-by-side!
        startSec: g1 ? g1.startSec : s4.startSec + 2.4,
        endSec: g2 ? g2.endSec : s4.endSec - 2.4,
        posStart: [-4.65, 1.55, 6.4],
        posEnd: [-4.85, 1.48, 5.8],
        lookStart: [-4.65, 0.92, 2.1],
        lookEnd: [-4.85, 0.88, 2.0],
        fov: 42,
      },
      {
        // LOW angle looking up past Grandma to the floating pair
        startSec: g2 ? g2.endSec : s4.endSec - 2.4,
        endSec: s4.endSec,
        posStart: [-4.2, 0.6, 5.4],
        posEnd: [-3.8, 0.8, 6.2],
        lookStart: [-2.5, 4.2, 1.0],
        lookEnd: [-2.0, 5.2, 0.8],
        fov: 48,
      },
    ]);

    sceneNode = (
      <>
        <ScriptedTownSquare preset="golden_hour" timeSec={timeSec} fountainRunning showBakerySteps={false} showGrandmaBench />
        <HaroldsChair3D position={[-5.65, 0, 1.85]} rotationY={0.18} />
        <CrackedCrater3D position={[-4.0, 0, 2.55]} healProgress={0} />
        <ScriptedCharacter
          id="grandma_dot"
          position={[-4.0, -0.42, 2.32]}
          rotationY={0.18}
          action="sit_stool"
          expression="neutral"
          timeSec={timeSec}
          lipsync={lipsyncChars.grandma_dot}
          grayShift={0.92}
        />
        {/* Single dead leaf drifting past Grandma */}
        <mesh
          position={[-3.2 + Math.sin(leafP * 8) * 0.6, 3.5 - leafP * 3.4, 3.2]}
          rotation={[leafP * 6, leafP * 4, leafP * 3]}
        >
          <boxGeometry args={[0.18, 0.03, 0.12]} />
          <meshStandardMaterial color="#9A5B25" />
        </mesh>
        {/* Floating Kid & Milo above */}
        <ScriptedCharacter id="toby" position={[-2.0, 7.6, 1.2]} rotationY={-0.3} action="float_panic" expression="scared" timeSec={timeSec} />
        <ScriptedCharacter id="milo" position={[-2.0, 4.0, 1.3]} rotationY={-0.3} action="hang_ankle" expression="scared" timeSec={timeSec} lipsync={lipsyncChars.milo} />
      </>
    );
  } else if (activeId === 's5') {
    // S5 THE HAND [TWIST]: Kid pulled down to reach Grandma -> XCU hands -> VERTICAL SPLIT-SCREEN weight-transfer -> meet at y=1.5!
    const descendMark = marks.s5_descend;
    const g1 = lines.s5_g1;
    const g2 = lines.s5_g2;

    const descP = descendMark ? smoothstep(segProgress(timeSec, descendMark.startSec, touchMark ? touchMark.startSec : s5.startSec + 4.0)) : 1;
    const transP = transferMark ? smoothstep(segProgress(timeSec, transferMark.startSec, transferMark.endSec)) : 0;

    const kidY = transferMark && timeSec >= transferMark.startSec
      ? lerp(2.55, 1.5, transP)
      : lerp(6.2, 2.55, descP);
    const grandmaY = transferMark && timeSec >= transferMark.startSec
      ? lerp(-0.55, 1.5, transP)
      : -0.55;
    const grayShift = 0.92 * (1 - transP);
    const healProg = transP;
    const isHoldingHands = Boolean(transferMark && timeSec >= transferMark.startSec);

    const converged = transP > 0.75;
    markers.push({ label: 'KID', height: kidY, color: converged ? '#4ADE80' : '#FF7AC6', glow: converged ? '#4ADE80' : undefined });
    markers.push({ label: 'GRM', height: grandmaY, color: converged ? '#4ADE80' : '#FFB86B', glow: converged ? '#4ADE80' : undefined });

    // Vertical split-screen during weight-transfer!
    if (transferMark && timeSec >= transferMark.startSec && timeSec < transferMark.endSec) {
      splitScreenMode = true;
      splitTopCam = {
        pos: [-2.9, kidY + 1.35, 5.2],
        look: [-2.9, kidY + 1.15, 2.3],
        fov: 40,
      };
      splitBotCam = {
        pos: [-4.0, grandmaY + 1.4, 5.4],
        look: [-4.0, grandmaY + 1.2, 2.3],
        fov: 40,
      };
    } else {
      cam = evaluateShot(timeSec, [
        {
          startSec: s5.startSec,
          endSec: g1 ? g1.endSec : s5.startSec + 3.2,
          posStart: [-3.0, 2.6, 8.2],
          posEnd: [-3.2, 2.2, 6.4],
          lookStart: [-3.5, 2.4, 2.0],
          lookEnd: [-3.6, 1.6, 2.0],
          fov: 44,
        },
        {
          // XCU on two hands about to touch!
          startSec: touchMark ? touchMark.startSec : s5.startSec + 3.2,
          endSec: transferMark ? transferMark.startSec : s5.startSec + 4.4,
          posStart: [-3.45, 1.88, 4.9],
          posEnd: [-3.45, 1.88, 4.4],
          lookStart: [-3.45, 1.65, 2.3],
          lookEnd: [-3.45, 1.65, 2.3],
          fov: 38,
        },
        {
          // WIDE as they meet & hover together at 1.5 units! (starts immediately at transferMark.endSec!)
          startSec: transferMark ? transferMark.endSec : (g2 ? g2.startSec : s5.endSec - 2.0),
          endSec: s5.endSec,
          posStart: [-3.45, 2.55, 6.9],
          posEnd: [-3.45, 2.65, 7.5],
          lookStart: [-3.45, 2.25, 2.3],
          lookEnd: [-3.45, 2.35, 2.3],
          fov: 42,
        },
      ]);
    }

    sceneNode = (
      <>
        <ScriptedTownSquare preset="golden_hour" timeSec={timeSec} fountainRunning showBakerySteps={false} showGrandmaBench />
        <HaroldsChair3D position={[-5.65, 0, 1.85]} rotationY={0.18} />
        <CrackedCrater3D position={[-4.0, 0, 2.55]} healProgress={healProg} />
        <ScriptedCharacter
          id="grandma_dot"
          position={[-4.0, grandmaY, 2.32]}
          rotationY={0.42}
          action={isHoldingHands ? 'hold_hands_left' : 'reach_up'}
          expression={isHoldingHands ? 'smile' : 'neutral'}
          timeSec={timeSec}
          lipsync={lipsyncChars.grandma_dot}
          grayShift={grayShift}
        />
        <ScriptedCharacter
          id="toby"
          position={[-2.9, kidY, 2.32]}
          rotationY={-0.42}
          action={isHoldingHands ? 'hold_hands_right' : 'reach_down'}
          expression={isHoldingHands ? 'smile' : 'scared'}
          timeSec={timeSec}
          lipsync={lipsyncChars.toby}
        />
        {isHoldingHands && <FloatCloudPuffs3D position={[-3.45, 1.4, 2.0]} timeSec={timeSec} />}
        {/* Milo stepping back after pulling Kid down */}
        <ScriptedCharacter
          id="milo"
          position={[-0.6, 0.2, 3.2]}
          rotationY={-1.1}
          action="idle"
          expression="smile"
          timeSec={timeSec}
        />
      </>
    );
  } else if (activeId === 's6') {
    // S6 THE LAUGH AND THE TEARS [EMOTIONAL PEAK]: Hover at 1.5 -> balance & land in 150-petal pastel flower field + slow-mo tears + Harold's chair glows!
    const laughMark = marks.s6_laugh;
    const landMark = marks.s6_land;
    const g2 = lines.s6_g2;

    const landP = landMark ? smoothstep(segProgress(timeSec, landMark.startSec, landMark.endSec - 0.35)) : 0;
    const hoverY = laughMark && timeSec >= laughMark.startSec
      ? lerp(1.5, 0.0, landP) + (1 - landP) * Math.sin(timeSec * 4.2) * 0.16
      : 1.5 + Math.sin(timeSec * 2.5) * 0.08;

    const petalSpread = smoothstep(segProgress(timeSec, s6.startSec + 0.5, landMark ? landMark.endSec : s6.endSec));
    const petalSwirl = laughMark && timeSec >= laughMark.startSec ? segProgress(timeSec, laughMark.startSec, s6.endSec) : 0;
    const tearsProg = laughMark && timeSec >= laughMark.startSec ? segProgress(timeSec, laughMark.startSec, s6.endSec) : 0;
    const chairGlow = landMark && timeSec >= landMark.startSec + 0.5
      ? Math.sin(segProgress(timeSec, landMark.startSec + 0.5, landMark.endSec) * Math.PI)
      : 0;

    showCallout = Boolean(g2 && timeSec >= g2.startSec);
    const landed = landP > 0.85;
    markers.push({ label: 'KID', height: hoverY, color: landed ? '#FFD93D' : '#FF7AC6', glow: landed ? '#FFD93D' : undefined });
    markers.push({ label: 'GRM', height: hoverY, color: landed ? '#FFD93D' : '#FFB86B', glow: landed ? '#FFD93D' : undefined });

    // Slow orbit then crane down to ground level on landing!
    const orbitP = segProgress(timeSec, s6.startSec, landMark ? landMark.startSec : s6.endSec - 1.6);
    const ang = -0.35 + orbitP * 0.9;
    const camY = landMark && timeSec >= landMark.startSec ? lerp(2.6, 1.35, landP) : 2.6;
    cam = {
      pos: [-3.45 + Math.sin(ang) * 5.2, camY, 2.0 + Math.cos(ang) * 5.2],
      look: [-3.45, hoverY + 1.25, 2.0],
      fov: 42,
    };

    sceneNode = (
      <>
        <ScriptedTownSquare preset="golden_hour" timeSec={timeSec} fountainRunning showBakerySteps={false} showGrandmaBench />
        <HaroldsChair3D position={[-5.4, 0, 2.0]} rotationY={0.18} glowPulse={chairGlow} />
        <FlowerPetalField3D
          center={[-3.45, 0, 2.0]}
          spreadProgress={petalSpread}
          swirlProgress={petalSwirl}
          timeSec={timeSec}
        />
        <ScriptedCharacter
          id="grandma_dot"
          position={[-4.0, hoverY, 2.0]}
          rotationY={0.35}
          action={landed ? 'laugh' : 'hold_hands_left'}
          expression="smile"
          timeSec={timeSec}
          lipsync={lipsyncChars.grandma_dot}
        />
        <ScriptedCharacter
          id="toby"
          position={[-2.9, hoverY, 2.0]}
          rotationY={-0.35}
          action={landed ? 'laugh' : 'hold_hands_right'}
          expression="smile"
          timeSec={timeSec}
          lipsync={lipsyncChars.toby}
        />
        <SlowMoTears3D origin={[-4.0, hoverY + 1.65, 2.05]} progress={tearsProg} />
        {/* Milo watching 4 units away, hand over mouth! */}
        <ScriptedCharacter
          id="milo"
          position={[0.6, 0, 2.5]}
          rotationY={-1.35}
          action="cover_mouth"
          expression="smile"
          timeSec={timeSec}
        />
      </>
    );
  } else {
    // S7 LOOP ENDING: Grandma & Kid wave below while Milo floats nervously upward from 3 -> 7.5 out of frame!
    const p = segProgress(timeSec, s7.startSec, s7.endSec);
    const miloY = lerp(3.0, 8.2, p);
    markers.push({ label: 'NEW', height: miloY, color: '#4DD2FF' });
    markers.push({ label: 'KID', height: 0, color: '#FF7AC6' });
    markers.push({ label: 'GRM', height: 0, color: '#FFB86B' });

    cam = {
      pos: [0.2, 2.1, 8.2],
      look: [0.0, lerp(2.8, 7.6, p), 1.0],
      fov: 44,
    };

    sceneNode = (
      <>
        <ScriptedTownSquare preset="golden_hour" timeSec={timeSec} fountainRunning showBakerySteps={false} showGrandmaBench />
        <FlowerPetalField3D center={[-1.5, 0, 1.5]} spreadProgress={1} swirlProgress={0.15} timeSec={timeSec} />
        <ScriptedCharacter id="grandma_dot" position={[-2.2, 0, 1.8]} rotationY={0.4} action="wave" expression="smile" timeSec={timeSec} />
        <ScriptedCharacter id="toby" position={[-1.0, 0, 1.8]} rotationY={0.2} action="wave" expression="smile" timeSec={timeSec} />
        <ScriptedCharacter
          id="milo"
          position={[0.5, miloY, 1.0]}
          rotationY={0}
          action="float_dangle"
          expression="smile"
          timeSec={timeSec}
          lipsync={lipsyncChars.milo}
        />
        <FloatCloudPuffs3D position={[0.5, miloY, 1.0]} timeSec={timeSec} />
      </>
    );
  }

  return (
    <AbsoluteFill style={{ opacity: dissolveAlpha }}>
      {splitScreenMode && splitTopCam && splitBotCam ? (
        /* VERTICAL SPLIT-SCREEN (top half Kid, bottom half Grandma) during S5 Weight Transfer! */
        <AbsoluteFill>
          <div style={{ position: 'absolute', top: 0, left: 0, width, height: height / 2, overflow: 'hidden', borderBottom: '6px solid #FFD93D' }}>
            <ThreeCanvas
              width={width}
              height={height / 2}
              shadows="percentage"
              dpr={1}
              gl={{ antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 }}
              camera={{ position: splitTopCam.pos, fov: splitTopCam.fov ?? 40, near: 0.08, far: 160 }}
            >
              <ScriptedCameraRig pose={splitTopCam} />
              {sceneNode}
            </ThreeCanvas>
          </div>
          <div style={{ position: 'absolute', top: height / 2, left: 0, width, height: height / 2, overflow: 'hidden' }}>
            <ThreeCanvas
              width={width}
              height={height / 2}
              shadows="percentage"
              dpr={1}
              gl={{ antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 }}
              camera={{ position: splitBotCam.pos, fov: splitBotCam.fov ?? 40, near: 0.08, far: 160 }}
            >
              <ScriptedCameraRig pose={splitBotCam} />
              {sceneNode}
            </ThreeCanvas>
          </div>
        </AbsoluteFill>
      ) : (
        <AbsoluteFill style={{ transform: containerTransform, filter: 'saturate(1.08) contrast(1.05)' }}>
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
      )}

      {flashOpacity > 0.01 && (
        <AbsoluteFill style={{ backgroundColor: '#FFFFFF', opacity: flashOpacity, pointerEvents: 'none', zIndex: 64 }} />
      )}

      <HeightMeterWidget visible={markers.length > 0} markers={markers} />
      <FloatingCalloutText visible={showCallout} text="LAUGH + CRY = LAND" />
    </AbsoluteFill>
  );
};
