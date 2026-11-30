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
import { BirthdayCake3D, CellGrowVFX, PocketWatchXCU3D } from '../KitVFX';
import { ScriptedCharacter } from '../ScriptedCharacter';
import {
  ScriptedArcadeInterior,
  ScriptedMainStreet,
  ScriptedTownEntrance,
  ScriptedTownSquare,
} from '../ScriptedLocations';
import { ScreenSpaceBarsOverlay, SunsetClockWidget } from '../ScriptedOverlays';
import type { CharMouthState, ResolvedEpisode } from '../types';

export interface EpisodeRenderProps {
  episode: ResolvedEpisode;
  timeSec: number;
  frame: number;
  width: number;
  height: number;
  lipsyncChars: Record<string, CharMouthState>;
}

/**
 * EPISODE 1: "THE CELL THAT GREW"
 * S1: Hook (Town Square sunset, Grandma in ivy cell)
 * S2: Arrival (Town Entrance road, Milo walking with swinging pocket watch, WELCOME sign, sunset widget)
 * S3: Broken Promise (Arcade interior, sunset->dark purple sky, XCU watch alarm, cell-grow + static)
 * S4: Cell Has No Lock (Main Street night, Milo inside cell, Officer Pip outside, lockless swinging door + invisible barrier)
 * S5: The Oldest Cell (Town Square night, stopped fountain, Grandma & Milo in facing cells, Mayor at bakery steps w/ covered cake)
 * S6: Mayor Keeps It (Mayor walks over, kneels, lights 6 candles one-by-one, flames rise +0.5 & glow gold, Grandma's cell dissolves w/ ivy petals!)
 * S7: Freed + Loop Ending (Grandma hugs Mayor, frees Milo, runs off together, screen-space bars rise over viewer lens!)
 */
export const Ep1Scene: React.FC<EpisodeRenderProps> = ({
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

  // Transition effects (whip pan, zoom punch, glitch cut, slow dissolve, white flash)
  let containerTransform = 'none';
  let glitchShift = false;
  let flashOpacity = 0;
  let dissolveAlpha = 1;

  if (activeId === 's2' && timeSec - s2.startSec < 0.22) {
    const p = segProgress(timeSec, s2.startSec, s2.startSec + 0.22);
    containerTransform = `translateX(${(1 - smoothstep(p)) * 120}px)`;
  } else if (activeId === 's3' && timeSec - s3.startSec < 0.20) {
    const p = segProgress(timeSec, s3.startSec, s3.startSec + 0.20);
    containerTransform = `scale(${lerp(1.18, 1.0, smoothstep(p))})`;
  } else if (activeId === 's4' && timeSec - s4.startSec < 0.16) {
    glitchShift = true;
    containerTransform = `translateX(${Math.sin(timeSec * 90) * 18}px)`;
  } else if (activeId === 's5' && timeSec - s5.startSec < 0.40) {
    dissolveAlpha = smoothstep(segProgress(timeSec, s5.startSec, s5.startSec + 0.40));
  } else if (activeId === 's7' && timeSec - s7.startSec < 0.14) {
    flashOpacity = 1 - segProgress(timeSec, s7.startSec, s7.startSec + 0.14);
  }

  // Sunset clock widget visible from S2 through S6 (draining orange -> flashing red 0:00 at watch alarm!)
  const watchMark = marks.s3_watch;
  const watchAlarmSec = watchMark ? watchMark.startSec + 0.45 : s3.startSec + 2.5;
  const clockVisible = timeSec >= s2.startSec && timeSec < s7.startSec;
  const clockRemaining =
    timeSec < s2.startSec
      ? 1
      : timeSec < watchAlarmSec
      ? Math.max(0.05, 1 - segProgress(timeSec, s2.startSec, watchAlarmSec) * 0.95)
      : 0;

  // Screen-space bars in S7 (final shot over viewer lens)
  const barsMark = marks.s7_bars;
  const screenBarsProg = barsMark && timeSec >= barsMark.startSec
    ? segProgress(timeSec, barsMark.startSec, barsMark.endSec)
    : 0;

  // Determine 3D camera + scene content
  let cam: CameraPose = { pos: [2, 1.4, 6], look: [-3, 1.2, -2], fov: 40 };
  let sceneNode: React.ReactNode = null;

  if (activeId === 's1') {
    // S1 HOOK: LOW angle MED -> CLOSE push-in on Grandma in ivy cell at (-3, -2)
    cam = evaluateShot(timeSec, [
      {
        startSec: s1.startSec,
        endSec: s1.endSec,
        posStart: [2.0, 0.75, 5.8],
        posEnd: [-1.4, 1.25, 1.6],
        lookStart: [-2.8, 1.15, -2.0],
        lookEnd: [-3.0, 1.25, -2.0],
        fov: 40,
      },
    ]);
    sceneNode = (
      <>
        <ScriptedTownSquare preset="sunset" timeSec={timeSec} fountainRunning showBakerySteps={false} />
        <CellGrowVFX position={[-3, 0, -2]} growAgeSec={10} ivyVariant timeSec={timeSec} />
        <ScriptedCharacter
          id="grandma_dot"
          position={[-3, 0, -2]}
          rotationY={0.55}
          action="sit_stool"
          expression="neutral"
          timeSec={timeSec}
          lipsync={lipsyncChars.grandma_dot}
        />
      </>
    );
  } else if (activeId === 's2') {
    // S2 ARRIVAL: Milo walks from far end toward camera with swinging pocket watch, wooden WELCOME sign
    const pWalk = segProgress(timeSec, s2.startSec, s2.endSec);
    const miloZ = lerp(-13.5, 0.5, pWalk);
    const m1 = lines.s2_m1;
    const m2 = lines.s2_m2;
    cam = evaluateShot(timeSec, [
      {
        startSec: s2.startSec,
        endSec: m1 ? m1.endSec : s2.startSec + 2.5,
        posStart: [0.6, 1.9, 6.2],
        posEnd: [0.3, 1.75, 5.2],
        lookStart: [0.5, 1.3, miloZ],
        lookEnd: [0.0, 1.35, miloZ],
        fov: 42,
      },
      {
        startSec: m2 ? m2.startSec : s2.startSec + 2.5,
        endSec: s2.endSec,
        posStart: [0.3, 1.65, miloZ + 4.2],
        posEnd: [0.15, 1.72, miloZ + 2.8],
        lookStart: [0, 1.55, miloZ],
        lookEnd: [0, 1.62, miloZ],
        fov: 40,
      },
    ]);
    sceneNode = (
      <>
        <ScriptedTownEntrance preset="sunset_right" timeSec={timeSec} />
        <ScriptedCharacter
          id="milo"
          position={[0, 0, miloZ]}
          rotationY={0}
          action="walk"
          expression="smile"
          timeSec={timeSec}
          lipsync={lipsyncChars.milo}
          props={['pocket_watch_swing']}
        />
      </>
    );
  } else if (activeId === 's3') {
    // S3 BROKEN PROMISE: Arcade interior, sunset->dark purple, XCU watch alarm, cell-grow + static
    const s3p = segProgress(timeSec, s3.startSec, s3.endSec);
    const cellMark = marks.s3_cell;
    const cellStarted = cellMark && timeSec >= cellMark.startSec;
    const cellAge = cellStarted ? timeSec - cellMark.startSec : -1;
    const inWatchXcu = watchMark && timeSec >= watchMark.startSec && timeSec < watchMark.endSec;
    const m2 = lines.s3_m2;

    if (inWatchXcu) {
      cam = {
        pos: [4.2, 1.75, 4.85],
        look: [4.2, 1.72, 1.6],
        fov: 38,
      };
    } else {
      cam = evaluateShot(timeSec, [
        {
          startSec: s3.startSec,
          endSec: watchMark ? watchMark.startSec : s3.startSec + 2.2,
          posStart: [1.35, 1.85, 2.3],
          posEnd: [1.05, 1.8, 1.8],
          lookStart: [0, 1.5, -1.1],
          lookEnd: [0, 1.55, -1.2],
          fov: 42,
          shakeAmp: 0.025,
        },
        {
          startSec: m2 ? m2.startSec : s3.startSec + 3.2,
          endSec: cellMark ? cellMark.startSec : s3.startSec + 4.2,
          posStart: [0.25, 1.78, 2.8],
          posEnd: [0.15, 1.82, 2.4],
          lookStart: [0, 1.72, 0],
          lookEnd: [0, 1.74, 0],
          fov: 40,
        },
        {
          startSec: cellMark ? cellMark.startSec : s3.startSec + 4.2,
          endSec: s3.endSec,
          posStart: [0.4, 1.65, 4.6],
          posEnd: [0.7, 1.95, 5.4],
          lookStart: [0, 1.45, 0],
          lookEnd: [0, 1.55, 0],
          fov: 44,
          shakeAmp: cellAge >= 0 && cellAge < 0.6 ? 0.045 : 0,
        },
      ]);
    }

    const skyProg = cellStarted ? Math.min(1, 0.72 + cellAge * 0.25) : s3p * 0.65;
    sceneNode = (
      <>
        <ScriptedArcadeInterior skyProgress={skyProg} staticMode={Boolean(cellStarted)} timeSec={timeSec} />
        <ScriptedCharacter
          id="milo"
          position={[0, 0, 0]}
          rotationY={m2 && timeSec >= m2.startSec ? 0.15 : Math.PI}
          action={cellStarted ? 'shock' : m2 && timeSec >= m2.startSec ? 'cower' : 'arcade_mash'}
          expression={cellStarted ? 'shock' : m2 && timeSec >= m2.startSec ? 'scared' : 'smile'}
          timeSec={timeSec}
          lipsync={lipsyncChars.milo}
        />
        {cellStarted && <CellGrowVFX position={[0, 0, 0]} growAgeSec={cellAge} timeSec={timeSec} />}
        {/* Dedicated off-stage Hero Pocket Watch XCU */}
        {inWatchXcu && (
          <group>
            <PocketWatchXCU3D
              position={[4.2, 1.7, 1.6]}
              handProgress={segProgress(timeSec, watchMark.startSec, watchMark.endSec)}
              alarmFlash={timeSec >= watchAlarmSec}
            />
            <pointLight position={[4.2, 2.2, 3.0]} color="#FFE169" intensity={3.5} distance={6} />
          </group>
        )}
      </>
    );
  } else if (activeId === 's4') {
    // S4 CELL HAS NO LOCK: Main street night, Milo inside cell at (0,0), Officer Pip at (3, 1)
    const o1 = lines.s4_o1;
    const m2 = lines.s4_m2;
    const o2 = lines.s4_o2;
    const doorMark = marks.s4_door;

    const pushingDoor = (m2 && timeSec >= m2.startSec) || (doorMark && timeSec >= doorMark.startSec);
    const doorAngle = pushingDoor ? 0.65 + 0.45 * Math.sin((timeSec - (m2?.startSec ?? s4.startSec)) * 3.2) : 0;
    const barrierFlash = doorMark && timeSec >= doorMark.startSec + 0.55 ? 0.9 : 0;

    cam = evaluateShot(timeSec, [
      {
        startSec: s4.startSec,
        endSec: o1 ? o1.startSec : s4.startSec + 2.0,
        posStart: [1.5, 1.8, 7.2],
        posEnd: [1.2, 1.75, 6.6],
        lookStart: [1.2, 1.4, 0.3],
        lookEnd: [1.1, 1.45, 0.3],
        fov: 42,
      },
      {
        startSec: o1 ? o1.startSec : s4.startSec + 2.0,
        endSec: m2 ? m2.startSec : s4.startSec + 4.5,
        posStart: [3.2, 1.85, 4.1],
        posEnd: [3.0, 1.88, 3.7],
        lookStart: [3.0, 1.78, 1.0],
        lookEnd: [3.0, 1.78, 1.0],
        fov: 40,
      },
      {
        startSec: m2 ? m2.startSec : s4.startSec + 4.5,
        endSec: o2 ? o2.startSec : s4.startSec + 6.0,
        posStart: [-0.2, 1.8, 3.8],
        posEnd: [0.0, 1.75, 3.3],
        lookStart: [0.0, 1.65, 0.0],
        lookEnd: [0.0, 1.65, 0.0],
        fov: 40,
      },
      {
        startSec: o2 ? o2.startSec : s4.startSec + 6.0,
        endSec: doorMark ? doorMark.startSec : s4.endSec - 1.2,
        posStart: [2.7, 1.85, 4.0],
        posEnd: [2.9, 1.85, 3.4],
        lookStart: [3.0, 1.76, 1.0],
        lookEnd: [3.0, 1.76, 1.0],
        fov: 40,
      },
      {
        startSec: doorMark ? doorMark.startSec : s4.endSec - 1.2,
        endSec: s4.endSec,
        posStart: [0.4, 1.35, 4.6],
        posEnd: [0.3, 1.15, 3.1],
        lookStart: [0.2, 1.2, 1.2],
        lookEnd: [0.2, 1.1, 1.4],
        fov: 40,
      },
    ]);

    sceneNode = (
      <>
        <ScriptedMainStreet preset="night" timeSec={timeSec} />
        <CellGrowVFX
          position={[0, 0, 0]}
          growAgeSec={10}
          doorOpenAngle={doorAngle}
          barrierFlash={barrierFlash}
          timeSec={timeSec}
        />
        <ScriptedCharacter
          id="milo"
          position={[0, 0, 0]}
          rotationY={0.45}
          action={pushingDoor ? 'push_door' : 'shake_bars'}
          expression={pushingDoor ? 'scared' : 'shock'}
          timeSec={timeSec}
          lipsync={lipsyncChars.milo}
        />
        <ScriptedCharacter
          id="officer_pip"
          position={[3.0, 0, 1.0]}
          rotationY={-0.95}
          action="arms_crossed"
          expression="neutral"
          timeSec={timeSec}
          lipsync={lipsyncChars.officer_pip}
        />
      </>
    );
  } else if (activeId === 's5') {
    // S5 THE OLDEST CELL: Town square night, fountain stopped, Grandma (-3,-2), Milo (3,-2), Mayor at bakery steps (8,-6)
    const g1 = lines.s5_g1;
    const m2 = lines.s5_m2;
    const g3 = lines.s5_g3;
    const n3 = lines.s5_n3;

    cam = evaluateShot(timeSec, [
      {
        startSec: s5.startSec,
        endSec: g1 ? g1.startSec : s5.startSec + 2.0,
        posStart: [0.2, 2.5, 7.8],
        posEnd: [0.0, 2.2, 6.8],
        lookStart: [0.2, 1.35, -2.5],
        lookEnd: [0.0, 1.35, -2.2],
        fov: 44,
      },
      {
        startSec: g1 ? g1.startSec : s5.startSec + 2.0,
        endSec: m2 ? m2.startSec : s5.startSec + 6.5,
        posStart: [-1.4, 1.6, 2.6],
        posEnd: [-2.1, 1.45, 0.9],
        lookStart: [-3.0, 1.35, -2.0],
        lookEnd: [-3.0, 1.38, -2.0],
        fov: 40,
      },
      {
        startSec: m2 ? m2.startSec : s5.startSec + 6.5,
        endSec: g3 ? g3.startSec : s5.startSec + 8.0,
        posStart: [1.8, 1.8, 2.0],
        posEnd: [2.1, 1.8, 1.4],
        lookStart: [3.0, 1.65, -2.0],
        lookEnd: [3.0, 1.65, -2.0],
        fov: 40,
      },
      {
        startSec: g3 ? g3.startSec : s5.startSec + 8.0,
        endSec: n3 ? n3.startSec : s5.endSec - 2.0,
        posStart: [-2.0, 1.48, 1.0],
        posEnd: [-2.2, 1.45, 0.6],
        lookStart: [-3.0, 1.36, -2.0],
        lookEnd: [-3.0, 1.36, -2.0],
        fov: 38,
      },
      {
        startSec: n3 ? n3.startSec : s5.endSec - 2.0,
        endSec: s5.endSec,
        posStart: [4.8, 1.95, -2.2],
        posEnd: [5.6, 1.85, -3.2],
        lookStart: [8.0, 1.48, -6.0],
        lookEnd: [8.0, 1.48, -6.0],
        fov: 40,
      },
    ]);

    sceneNode = (
      <>
        <ScriptedTownSquare preset="night" timeSec={timeSec} fountainRunning={false} showBakerySteps />
        <CellGrowVFX position={[-3, 0, -2]} growAgeSec={10} ivyVariant timeSec={timeSec} />
        <ScriptedCharacter
          id="grandma_dot"
          position={[-3, 0, -2]}
          rotationY={Math.PI / 2 - 0.15}
          action="sit_stool"
          expression="smile"
          timeSec={timeSec}
          lipsync={lipsyncChars.grandma_dot}
        />
        <CellGrowVFX position={[3, 0, -2]} growAgeSec={10} timeSec={timeSec} />
        <ScriptedCharacter
          id="milo"
          position={[3, 0, -2]}
          rotationY={-Math.PI / 2 + 0.15}
          action="idle"
          expression="neutral"
          timeSec={timeSec}
          lipsync={lipsyncChars.milo}
        />
        {/* Mayor standing far away at bakery steps holding covered cake, looking away */}
        <ScriptedCharacter
          id="mayor_bramble"
          position={[8.0, 0.28, -6.0]}
          rotationY={0.4}
          action="idle"
          expression="neutral"
          timeSec={timeSec}
          props={['covered_cake_held']}
        />
      </>
    );
  } else if (activeId === 's6') {
    // S6 THE MAYOR KEEPS IT [TWIST + EMOTIONAL PEAK]
    const walkMark = marks.s6_walk;
    const candlesMark = marks.s6_candles;
    const y1 = lines.s6_y1;
    const y2 = lines.s6_y2;
    const g1 = lines.s6_g1;
    const blowMark = marks.s6_blow;
    const dissolveMark = marks.s6_dissolve;

    const walkP = walkMark ? segProgress(timeSec, walkMark.startSec, walkMark.endSec) : 1;
    const mayorPos = lerpVec3([8.0, 0.28, -6.0], [-0.9, 0, -1.5], smoothstep(walkP));
    const isWalking = walkMark && timeSec >= walkMark.startSec && timeSec < walkMark.endSec;
    const cakeOnGround = !walkMark || timeSec >= walkMark.endSec - 0.25;
    const isKneeling = candlesMark && timeSec >= candlesMark.startSec && (!dissolveMark || timeSec < dissolveMark.startSec + 0.5);

    // 6 candles light one by one during s6_candles!
    let litCount = 0;
    if (candlesMark && timeSec >= candlesMark.startSec) {
      litCount = Math.min(6, Math.floor(segProgress(timeSec, candlesMark.startSec, candlesMark.endSec) * 6.4));
    }
    const flameBoost = y2 && timeSec >= y2.startSec ? smoothstep(segProgress(timeSec, y2.startSec, y2.endSec)) : 0;
    const blownOut = Boolean(blowMark && timeSec >= blowMark.startSec + 0.25);
    const dissolveAge = dissolveMark && timeSec >= dissolveMark.startSec ? timeSec - dissolveMark.startSec : -1;
    const warmLerpT = candlesMark && timeSec >= candlesMark.startSec
      ? smoothstep(segProgress(timeSec, candlesMark.startSec, (g1?.endSec ?? s6.endSec)))
      : 0;

    cam = evaluateShot(timeSec, [
      {
        startSec: s6.startSec,
        endSec: walkMark ? walkMark.endSec : s6.startSec + 2.5,
        posStart: [2.2, 2.0, 3.8],
        posEnd: [1.0, 1.85, 2.4],
        lookStart: [mayorPos[0], 1.5, mayorPos[2]],
        lookEnd: [-1.4, 1.4, -1.7],
        fov: 42,
      },
      {
        startSec: y1 ? y1.startSec : s6.startSec + 2.5,
        endSec: candlesMark ? candlesMark.endSec : s6.startSec + 6.0,
        posStart: [-1.1, 1.62, 2.55],
        posEnd: [-1.45, 1.48, 2.15],
        lookStart: [-1.55, 1.15, -1.65],
        lookEnd: [-1.85, 0.85, -1.75],
        fov: 42,
      },
      {
        startSec: y2 ? y2.startSec - 0.9 : s6.startSec + 6.0,
        endSec: g1 ? g1.startSec : s6.startSec + 8.5,
        posStart: [-1.8, 1.35, 2.2],
        posEnd: [-1.8, 1.28, 1.5],
        lookStart: [-1.8, 1.15, -1.8],
        lookEnd: [-2.1, 1.25, -1.9],
        fov: 40,
      },
      {
        startSec: g1 ? g1.startSec : s6.startSec + 8.5,
        endSec: dissolveMark ? dissolveMark.startSec : s6.endSec - 1.8,
        posStart: [-0.45, 1.55, 1.35],
        posEnd: [-0.95, 1.52, 0.75],
        lookStart: [-3.0, 1.36, -2.0],
        lookEnd: [-3.0, 1.38, -2.0],
        fov: 38,
      },
      {
        startSec: dissolveMark ? dissolveMark.startSec : s6.endSec - 1.8,
        endSec: s6.endSec,
        posStart: [-1.8, 1.55, 3.4],
        posEnd: [-1.6, 3.6, 5.2],
        lookStart: [-2.2, 1.45, -1.8],
        lookEnd: [-2.2, 1.95, -1.8],
        fov: 42,
      },
    ]);

    sceneNode = (
      <>
        <ScriptedTownSquare
          preset="night"
          lerpTo="warm_night"
          lerpT={warmLerpT}
          timeSec={timeSec}
          fountainRunning={false}
          showBakerySteps
        />
        <CellGrowVFX
          position={[-3, 0, -2]}
          growAgeSec={10}
          dissolveAgeSec={dissolveAge}
          ivyVariant
          timeSec={timeSec}
        />
        <ScriptedCharacter
          id="grandma_dot"
          position={[-3, 0, -2]}
          rotationY={Math.PI / 2 - 0.1}
          action="sit_stool"
          expression={g1 && timeSec >= g1.startSec ? 'smile' : 'neutral'}
          timeSec={timeSec}
          lipsync={lipsyncChars.grandma_dot}
        />
        <ScriptedCharacter
          id="mayor_bramble"
          position={mayorPos}
          rotationY={-Math.PI / 2 + 0.15}
          action={isWalking ? 'walk' : isKneeling ? 'kneel_light' : 'idle'}
          expression={y2 && timeSec >= y2.startSec ? 'smile' : 'neutral'}
          timeSec={timeSec}
          lipsync={lipsyncChars.mayor_bramble}
          props={cakeOnGround ? [] : ['covered_cake_held']}
        />
        {cakeOnGround && (
          <BirthdayCake3D
            position={[-1.85, 0, -1.75]}
            litCount={litCount}
            flameBoost={flameBoost}
            blownOut={blownOut}
            timeSec={timeSec}
          />
        )}
        {/* Milo watching from background cell */}
        <CellGrowVFX position={[3, 0, -2]} growAgeSec={10} timeSec={timeSec} />
        <ScriptedCharacter
          id="milo"
          position={[3, 0, -2]}
          rotationY={-Math.PI / 2 + 0.2}
          action="talk_gesture"
          expression="smile"
          timeSec={timeSec}
          lipsync={lipsyncChars.milo}
        />
      </>
    );
  } else {
    // S7 FREED + LOOP ENDING
    const hugMark = marks.s7_hug;
    const g1 = lines.s7_g1;
    const freeMark = marks.s7_free;
    const n4 = lines.s7_n4;

    const inHug = !g1 || timeSec < g1.startSec - 0.1;
    const miloDissolveAge = freeMark && timeSec >= freeMark.startSec ? timeSec - freeMark.startSec : -1;
    const runP = freeMark && timeSec >= freeMark.startSec + 0.7 ? segProgress(timeSec, freeMark.startSec + 0.7, freeMark.endSec + 0.6) : 0;

    const grandmaPos: [number, number, number] = inHug
      ? [-1.35, 0, 0]
      : runP > 0
      ? lerpVec3([1.4, 0, -1.3], [7.5, 0, -7.5], runP)
      : lerpVec3([-1.35, 0, 0], [1.4, 0, -1.3], smoothstep(segProgress(timeSec, (hugMark?.endSec ?? s7.startSec + 1.4) - 0.3, g1 ? g1.startSec + 0.4 : s7.startSec + 2.2)));

    const miloPos: [number, number, number] = runP > 0
      ? lerpVec3([3, 0, -2], [8.8, 0, -8.2], runP)
      : [3, 0, -2];

    cam = evaluateShot(timeSec, [
      {
        startSec: s7.startSec,
        endSec: g1 ? g1.startSec : s7.startSec + 1.8,
        posStart: [-1.0, 1.65, 3.6],
        posEnd: [-1.0, 1.72, 2.9],
        lookStart: [-1.0, 1.48, 0.0],
        lookEnd: [-1.0, 1.50, 0.0],
        fov: 40,
      },
      {
        startSec: g1 ? g1.startSec : s7.startSec + 1.8,
        endSec: freeMark ? freeMark.startSec : s7.startSec + 5.8,
        posStart: [2.2, 1.78, 2.4],
        posEnd: [2.1, 1.78, 1.8],
        lookStart: [2.3, 1.55, -1.7],
        lookEnd: [2.3, 1.55, -1.7],
        fov: 42,
      },
      {
        startSec: freeMark ? freeMark.startSec : s7.startSec + 5.8,
        endSec: n4 ? n4.startSec : s7.endSec - 3.5,
        posStart: [2.5, 1.9, 3.6],
        posEnd: [3.2, 2.3, 4.6],
        lookStart: [4.2, 1.5, -3.5],
        lookEnd: [5.5, 1.5, -5.0],
        fov: 44,
      },
      {
        // Final eerie front-facing shot toward viewer as bars rise across lens!
        startSec: n4 ? n4.startSec : s7.endSec - 3.5,
        endSec: s7.endSec,
        posStart: [0, 1.85, 4.8],
        posEnd: [0, 1.75, 2.8],
        lookStart: [0, 2.2, -10],
        lookEnd: [0, 2.5, -14],
        fov: 40,
      },
    ]);

    sceneNode = (
      <>
        <ScriptedTownSquare preset="warm_night" timeSec={timeSec} fountainRunning={false} showBakerySteps />
        <ScriptedCharacter
          id="mayor_bramble"
          position={[-0.65, 0, 0]}
          rotationY={inHug ? -Math.PI / 2 : 0.6}
          action={inHug ? 'hug_right' : 'wave'}
          expression="smile"
          timeSec={timeSec}
        />
        <ScriptedCharacter
          id="grandma_dot"
          position={grandmaPos}
          rotationY={inHug ? Math.PI / 2 : runP > 0 ? 0.8 : 1.15}
          action={inHug ? 'hug_left' : runP > 0 ? 'run' : 'talk_gesture'}
          expression="smile"
          timeSec={timeSec}
          lipsync={lipsyncChars.grandma_dot}
        />
        <CellGrowVFX
          position={[3, 0, -2]}
          growAgeSec={10}
          dissolveAgeSec={miloDissolveAge}
          timeSec={timeSec}
        />
        <ScriptedCharacter
          id="milo"
          position={miloPos}
          rotationY={runP > 0 ? 0.8 : -1.1}
          action={runP > 0 ? 'run' : 'talk_gesture'}
          expression="smile"
          timeSec={timeSec}
          lipsync={lipsyncChars.milo}
        />
      </>
    );
  }

  return (
    <AbsoluteFill style={{ opacity: dissolveAlpha }}>
      <AbsoluteFill
        style={{
          transform: containerTransform,
          filter: glitchShift ? 'hue-rotate(35deg) contrast(1.3)' : 'saturate(1.08) contrast(1.05)',
        }}
      >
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

      <SunsetClockWidget visible={clockVisible} remaining={clockRemaining} timeSec={timeSec} />
      <ScreenSpaceBarsOverlay progress={screenBarsProg} />
    </AbsoluteFill>
  );
};
