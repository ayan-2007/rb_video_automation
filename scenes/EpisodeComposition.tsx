import React, { useEffect, useMemo, useState } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  AbsoluteFill,
  Audio,
  continueRender,
  delayRender,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  BrandedIntroSting,
  RuleTitleCard,
  StoryStatusHUD,
  WordCaptions,
} from '../captions/CaptionOverlay';
import type { WordTimestamp } from '../captions/timing';
import { PIPELINE_CONFIG } from '../config/config';
import type { StoryScene, Storyboard } from '../story/schema';
import {
  areBlenderAssetsReady,
  BlockyCharacter,
  preloadBlenderCharacters,
  type LipsyncFrameData,
} from './components/BlockyCharacter';
import { TownCrowd } from './components/TownCrowd';
import { LOCATION_CAMERAS } from './locations/LocationCameras';
import { LocationRenderer } from './locations/LocationRenderer';

export type EpisodeCompositionProps = {
  storyboard: Storyboard;
  words: WordTimestamp[];
  lipsyncFrames?: LipsyncFrameData[];
  audioFileName: string;
};

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function computeElasticScale(
  startScale: number,
  endScale: number,
  sceneProgress: number,
  triggerFrac: number
): { scale: number; squash: [number, number, number]; popBurst: number } {
  if (Math.abs(endScale - startScale) < 0.005) {
    return { scale: startScale, squash: [1, 1, 1], popBurst: 0 };
  }
  const transitionWindow = 0.18;
  if (sceneProgress < triggerFrac) {
    return { scale: startScale, squash: [1, 1, 1], popBurst: 0 };
  }

  const rawP = Math.min(1, (sceneProgress - triggerFrac) / transitionWindow);
  const ease = 1 - Math.pow(1 - rawP, 3);
  const overshoot = Math.sin(rawP * Math.PI) * 0.08 * (endScale > startScale ? 1 : -1);
  const scale = Math.max(0.14, startScale + (endScale - startScale) * ease + overshoot);

  const impulse = Math.sin(rawP * Math.PI) * Math.exp(-rawP * 2.2);
  const isShrinking = endScale < startScale;
  const sx = 1 + (isShrinking ? 0.16 : -0.14) * impulse;
  const sy = 1 + (isShrinking ? -0.18 : 0.20) * impulse;
  return { scale, squash: [sx, sy, sx], popBurst: Math.sin(rawP * Math.PI) };
}

const AnimatedCameraRig: React.FC<{
  position: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
}> = ({ position, lookAt, fov }) => {
  const { camera } = useThree();
  camera.position.set(position[0], position[1], position[2]);
  if ('fov' in camera) {
    (camera as { fov: number; updateProjectionMatrix: () => void }).fov = fov;
    (camera as { updateProjectionMatrix: () => void }).updateProjectionMatrix();
  }
  camera.lookAt(lookAt[0], lookAt[1], lookAt[2]);
  camera.updateMatrixWorld(true);
  useEffect(() => {
    camera.position.set(position[0], position[1], position[2]);
    camera.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    camera.updateMatrixWorld(true);
  }, [camera, position, lookAt, fov]);
  return null;
};

interface EvaluatedChar {
  id: string;
  position: [number, number, number];
  rotationY: number;
  scale: number;
  squash: [number, number, number];
  popBurst: number;
  floatLiftY: number;
  shadowRunDist: number;
  animation: StoryScene['characters'][number]['animation'];
  blendToAnimation?: StoryScene['characters'][number]['animation'];
  transitionAlpha: number;
  expression: StoryScene['characters'][number]['expression'];
  vfx: StoryScene['characters'][number]['vfx'];
  vfxIntensity: number;
  heightScale: number;
  storyProps?: StoryScene['characters'][number]['props'];
}

function evaluateCharacters(scene: StoryScene, sceneProgress: number): EvaluatedChar[] {
  return scene.characters.map((c) => {
    const cfg = PIPELINE_CONFIG.characters[c.id];
    const heightScale = cfg?.appearance?.heightScale ?? 1.0;

    const moveT = smoothstep(0.0, 0.92, sceneProgress);
    const endPos = c.endPosition ?? c.position;
    const position: [number, number, number] = [
      c.position[0] + (endPos[0] - c.position[0]) * moveT,
      c.position[1] + (endPos[1] - c.position[1]) * moveT,
      c.position[2] + (endPos[2] - c.position[2]) * moveT,
    ];

    const endRot = c.endRotationY ?? c.rotationY;
    const rotationY = c.rotationY + (endRot - c.rotationY) * moveT;

    const triggerFrac = c.triggerFrac ?? 0.5;
    const afterTrigger = sceneProgress >= triggerFrac;
    // Smooth 0.08-fraction (~0.45s) cross-fade between poses so limbs NEVER snap abruptly!
    const transitionAlpha = c.afterTriggerAnimation
      ? smoothstep(triggerFrac - 0.02, triggerFrac + 0.07, sceneProgress)
      : 0;
    const afterP = afterTrigger
      ? smoothstep(triggerFrac, Math.min(1, triggerFrac + 0.35), sceneProgress)
      : 0;

    const { scale, squash, popBurst } = computeElasticScale(
      c.scaleMultiplier ?? 1,
      c.endScaleMultiplier ?? c.scaleMultiplier ?? 1,
      sceneProgress,
      triggerFrac
    );

    const floatLiftY =
      c.vfx === 'float' ? (c.vfxIntensity > 0 ? afterP * 1.15 * c.vfxIntensity : 0) : 0;
    const shadowRunDist =
      c.vfx === 'shadow_run_away' ? (0.35 + afterP * 2.6) * Math.max(0.4, c.vfxIntensity) : 0;

    return {
      id: c.id,
      position,
      rotationY,
      scale,
      squash,
      popBurst,
      floatLiftY,
      shadowRunDist,
      animation: c.animation,
      blendToAnimation: c.afterTriggerAnimation,
      transitionAlpha,
      expression:
        afterTrigger && c.afterTriggerExpression ? c.afterTriggerExpression : c.expression,
      vfx: c.vfx,
      vfxIntensity: Math.max(popBurst, afterTrigger ? c.vfxIntensity * 0.7 : c.vfxIntensity * 0.3),
      heightScale,
      storyProps: afterTrigger && c.afterTriggerProps ? c.afterTriggerProps : c.props,
    };
  });
}

function computeCameraForBeat(
  scene: StoryScene,
  chars: EvaluatedChar[],
  localSec: number,
  timeSec: number
): { position: [number, number, number]; lookAt: [number, number, number]; fov: number } {
  let beatIdx = 0;
  for (let i = 0; i < scene.visualBeats.length; i++) {
    if (localSec >= scene.visualBeats[i].offsetSec) {
      beatIdx = i;
    }
  }
  const beat = scene.visualBeats[beatIdx];
  const nextOffset =
    beatIdx + 1 < scene.visualBeats.length
      ? scene.visualBeats[beatIdx + 1].offsetSec
      : scene.durationSec;
  const beatDur = Math.max(0.5, nextOffset - beat.offsetSec);
  const beatProgress = smoothstep(0, 1, (localSec - beat.offsetSec) / beatDur);

  const focusChar = chars.find((c) => c.id === beat.focusCharacterId) ?? chars[0];
  const fx = focusChar ? focusChar.position[0] : 0;
  const fy = focusChar ? focusChar.position[1] + (focusChar.floatLiftY ?? 0) : 0;
  const fz = focusChar ? focusChar.position[2] : 1.5;
  const effScale = (focusChar?.scale ?? 1) * (focusChar?.heightScale ?? 1);
  const headY = fy + 1.88 * effScale;
  const chestY = fy + 1.42 * effScale;

  const locCams = LOCATION_CAMERAS[scene.location];
  let pos: [number, number, number];
  let look: [number, number, number];
  let fov = 42;

  if (beat.shot === 'wide') {
    pos = [...locCams.wide.position];
    look = [
      fx * 0.45 + locCams.wide.lookAt[0] * 0.55,
      chestY + 0.45,
      fz * 0.45 + locCams.wide.lookAt[2] * 0.55,
    ];
    fov = locCams.wide.fov;
  } else if (beat.shot === 'high_overview') {
    pos = [fx + 6.4, 7.2, fz + 8.6];
    look = [fx, chestY, fz];
    fov = 45;
  } else if (beat.shot === 'tiny_pov') {
    pos = [fx + 0.85, Math.max(0.32, fy + 0.45), fz + 2.2];
    look = [fx - 0.35, Math.max(0.65, fy + 0.95), fz - 0.5];
    fov = 46;
  } else if (beat.shot === 'low_drama') {
    const dist = Math.max(2.5, 3.9 * Math.max(0.6, effScale));
    pos = [fx + 0.7, Math.max(0.55, fy + 0.75 * effScale), fz + dist];
    look = [fx, headY - 0.1 * effScale, fz];
    fov = 42;
  } else if (beat.shot === 'two_shot' && chars.length >= 2) {
    // Dedicated two-character framing: keeps BOTH host and co-star + handheld props
    // comfortably framed side-by-side inside vertical 9:16 with generous side margins!
    const cA = chars[0];
    const cB = chars.find((c) => c.id === beat.focusCharacterId && c.id !== cA.id) ?? chars[1];
    const mx = (cA.position[0] + cB.position[0]) * 0.5;
    const mz = (cA.position[2] + cB.position[2]) * 0.5;
    const sep = Math.hypot(cA.position[0] - cB.position[0], cA.position[2] - cB.position[2]);
    const dist = Math.max(5.9, 4.55 + sep * 1.25);
    pos = [mx + 0.25, 2.02, mz + dist];
    look = [mx, 1.56, mz];
    fov = 46;
  } else if (beat.shot === 'close') {
    // Crisp vlog/host head-and-shoulders close-up with generous headroom for hats, rainclouds & hops!
    const hasOverheadProp = Boolean(
      focusChar?.storyProps?.some((p) => p === 'raincloud_small' || p === 'raincloud_storm' || p === 'rainbow_halo')
    );
    const dist = Math.max(
      1.55,
      (hasOverheadProp ? 4.05 : 3.42) * Math.max(0.48, effScale)
    );
    pos = [fx + 0.16, headY + (hasOverheadProp ? 0.32 : 0.14) * effScale, fz + dist];
    look = [fx, headY + (hasOverheadProp ? 0.12 : -0.10) * effScale, fz];
    fov = hasOverheadProp ? 43 : 40;
  } else {
    // Warm charismatic medium host shot (also comfortably shows co-star props!)
    const dist = Math.max(2.4, 4.9 * Math.max(0.65, effScale));
    pos = [fx + 0.50, chestY + 0.48, fz + dist];
    look = [fx, chestY + 0.10, fz];
    fov = 43;
  }

  const dx = look[0] - pos[0];
  const dy = look[1] - pos[1];
  const dz = look[2] - pos[2];

  switch (beat.cameraMove) {
    case 'push_in': {
      const k = beatProgress * 0.12;
      pos = [pos[0] + dx * k, pos[1] + dy * k, pos[2] + dz * k];
      break;
    }
    case 'pull_out': {
      const k = -beatProgress * 0.12;
      pos = [pos[0] + dx * k, pos[1] + dy * k, pos[2] + dz * k];
      break;
    }
    case 'pan_left': {
      pos = [pos[0] - (beatProgress - 0.5) * 1.0, pos[1], pos[2]];
      break;
    }
    case 'pan_right': {
      pos = [pos[0] + (beatProgress - 0.5) * 1.0, pos[1], pos[2]];
      break;
    }
    case 'track': {
      pos = [pos[0] + (beatProgress - 0.5) * 0.55, pos[1], pos[2] - beatProgress * 0.35];
      break;
    }
    case 'whip_in': {
      const k = (beatProgress - 0.5) * 0.14;
      pos = [pos[0] + dx * k, pos[1] + dy * k, pos[2] + dz * k];
      break;
    }
    case 'shake': {
      const decay = Math.exp(-beatProgress * 4.5);
      const sx = Math.sin(timeSec * 34) * 0.07 * decay;
      const sy = Math.cos(timeSec * 40) * 0.05 * decay;
      pos = [pos[0] + sx, pos[1] + sy, pos[2]];
      look = [look[0] + sx * 0.4, look[1] + sy * 0.4, look[2]];
      break;
    }
  }

  return { position: pos, lookAt: look, fov };
}

export const EpisodeComposition: React.FC<EpisodeCompositionProps> = ({
  storyboard,
  words,
  lipsyncFrames,
  audioFileName,
}) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const timeSec = frame / fps;

  // Preload ALL Blender .glb rigs + 4x3 phoneme face atlases BEFORE mounting ThreeCanvas
  // so every single frame renders synchronously with zero invisible frames!
  const allCastIds = useMemo(
    () =>
      Array.from(
        new Set(storyboard.scenes.flatMap((sc) => sc.characters.map((c) => c.id)))
      ),
    [storyboard]
  );
  const [assetsReady, setAssetsReady] = useState(() => areBlenderAssetsReady(allCastIds));

  useEffect(() => {
    if (areBlenderAssetsReady(allCastIds)) {
      setAssetsReady(true);
      return;
    }
    let cancelled = false;
    const handle = delayRender('Preloading Blender GLB rigs and face atlases');
    preloadBlenderCharacters(allCastIds)
      .then(() => {
        if (!cancelled) setAssetsReady(true);
        continueRender(handle);
      })
      .catch((err) => {
        console.error('[EpisodeComposition] Asset preload error:', err);
        if (!cancelled) setAssetsReady(true);
        continueRender(handle);
      });
    return () => {
      cancelled = true;
    };
  }, [allCastIds]);

  let activeScene = storyboard.scenes[0];
  for (const sc of storyboard.scenes) {
    const s0 = sc.startSec ?? 0;
    const s1 = sc.endSec ?? s0 + sc.durationSec;
    if (timeSec >= s0 && timeSec < s1) {
      activeScene = sc;
    }
  }
  if (timeSec >= (storyboard.scenes[storyboard.scenes.length - 1].endSec ?? 999)) {
    activeScene = storyboard.scenes[storyboard.scenes.length - 1];
  }

  const sceneStart = activeScene.startSec ?? 0;
  const localSec = Math.max(0, timeSec - sceneStart);
  const localFrame = Math.round(localSec * fps);
  const sceneProgress = Math.max(0, Math.min(1, localSec / Math.max(0.5, activeScene.durationSec)));

  const evaluatedChars = evaluateCharacters(activeScene, sceneProgress);
  const moodCfg = PIPELINE_CONFIG.moods[activeScene.musicMood];
  const cam = computeCameraForBeat(activeScene, evaluatedChars, localSec, timeSec);

  // Exact per-frame phoneme lip-sync data for the speaking host character!
  const currentLipsync =
    lipsyncFrames && lipsyncFrames.length > 0
      ? lipsyncFrames[Math.min(frame, lipsyncFrames.length - 1)]
      : undefined;

  // Identify the speaking host character in this scene
  const activeSpeakerId = activeScene.dialogue[0]?.speaker;

  const transProgress = Math.min(1, localFrame / 5);
  let containerTransform = 'none';
  let flashOpacity = 0;

  if (localFrame < 5 && sceneStart > 1.0) {
    if (activeScene.transitionIn === 'zoom_punch') {
      const sc = interpolate(transProgress, [0, 1], [1.06, 1.0]);
      containerTransform = `scale(${sc})`;
    } else if (activeScene.transitionIn === 'swipe') {
      const tx = interpolate(transProgress, [0, 1], [55, 0]);
      containerTransform = `translateX(${tx}px)`;
    } else if (activeScene.transitionIn === 'flash') {
      flashOpacity = interpolate(transProgress, [0, 1], [0.55, 0]);
    }
  }

  return (
    <AbsoluteFill style={{ backgroundColor: '#0E121B', overflow: 'hidden' }}>
      {audioFileName && <Audio src={staticFile(audioFileName)} />}

      <AbsoluteFill style={{ filter: moodCfg.gradeCss, transform: containerTransform }}>
        {assetsReady && (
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
          camera={{ position: cam.position, fov: cam.fov, near: 0.08, far: 160 }}
        >
          <AnimatedCameraRig position={cam.position} lookAt={cam.lookAt} fov={cam.fov} />

          <LocationRenderer
            locationId={activeScene.location}
            timeOfDay={activeScene.timeOfDay}
            timeSec={timeSec}
            rimOverride={moodCfg.rimOverride}
            sceneProgress={sceneProgress}
            hudValue={activeScene.hudValue}
          />

          <TownCrowd
            locationId={activeScene.location}
            sceneProgress={sceneProgress}
            timeSec={timeSec}
            triggered={sceneProgress >= 0.45}
            isCelebration={activeScene.musicMood === 'epic'}
            episodeSeed={storyboard.seed}
          />

          {evaluatedChars.map((ec, idx) => {
            const cfg = PIPELINE_CONFIG.characters[ec.id] ?? PIPELINE_CONFIG.characters.milo;
            const isHostSpeaker =
              ec.id === activeSpeakerId ||
              (activeSpeakerId === 'narrator' && idx === 0);

            return (
              <BlockyCharacter
                key={ec.id}
                character={cfg}
                position={ec.position}
                rotationY={ec.rotationY}
                animation={ec.animation}
                blendToAnimation={ec.blendToAnimation}
                transitionAlpha={ec.transitionAlpha}
                expression={ec.expression}
                timeSec={timeSec}
                isTalking={isHostSpeaker && Boolean(currentLipsync?.speaking)}
                lipsyncFrame={isHostSpeaker ? currentLipsync : undefined}
                vfx={ec.vfx}
                vfxIntensity={ec.vfxIntensity}
                scaleMultiplier={ec.scale}
                squashStretch={ec.squash}
                floatLiftY={ec.floatLiftY}
                shadowRunDist={ec.shadowRunDist}
                storyProps={ec.storyProps}
              />
            );
          })}
        </ThreeCanvas>
        )}
      </AbsoluteFill>

      {/* Subtle Mood Bloom + Vignette */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 42%, ${moodCfg.bloomTint} 0%, transparent 66%)`,
          opacity: moodCfg.bloomOpacity * 0.65,
          mixBlendMode: 'screen',
          pointerEvents: 'none',
        }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 48%, transparent 58%, rgba(6,8,14,${moodCfg.vignetteOpacity * 0.85}) 100%)`,
          pointerEvents: 'none',
        }}
      />

      {flashOpacity > 0.01 && (
        <AbsoluteFill
          style={{ backgroundColor: '#FFFFFF', opacity: flashOpacity, pointerEvents: 'none' }}
        />
      )}

      <StoryStatusHUD label={activeScene.hudLabel} value={activeScene.hudValue} />

      {activeScene.ruleNumber && activeScene.ruleText && (
        <RuleTitleCard
          ruleNumber={activeScene.ruleNumber}
          ruleText={activeScene.ruleText}
          localFrame={localFrame}
        />
      )}

      <WordCaptions words={words} />
      <BrandedIntroSting townName={storyboard.townName} />
    </AbsoluteFill>
  );
};
