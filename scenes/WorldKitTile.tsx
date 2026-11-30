import React, { useEffect, useState } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import {
  AbsoluteFill,
  continueRender,
  delayRender,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  PIPELINE_CONFIG,
  type AnimationName,
  type ConsequenceVFXType,
  type ExpressionName,
  type LocationId,
  type TimeOfDay,
} from '../config/config';
import {
  areBlenderAssetsReady,
  BlockyCharacter,
  preloadBlenderCharacters,
} from './components/BlockyCharacter';
import { ConsequenceVFX } from './components/ConsequenceVFX';
import { generateRandomNpc } from './lib/npcGenerator';
import { LOCATION_CAMERAS, type ShotPresetName } from './locations/LocationCameras';
import { LocationRenderer } from './locations/LocationRenderer';
import { SceneLighting, SkyBackdrop } from './locations/Props';

export type WorldKitTileProps = {
  mode: 'location' | 'character' | 'vfx';
  locationId?: LocationId;
  timeOfDay?: TimeOfDay;
  shot?: ShotPresetName;
  characterId?: string;
  npcSeed?: number;
  animation?: AnimationName;
  expression?: ExpressionName;
  vfx?: ConsequenceVFXType;
  timeSec?: number;
};

const CameraRig: React.FC<{
  position: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
}> = ({ position, lookAt, fov }) => {
  const { camera } = useThree();
  // Apply synchronously BEFORE WebGL renders the current deterministic frame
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

/**
 * Renders a single high-quality 3D tile for the Stage 0F World Kit contact sheet:
 * - mode="location": showcases one of the 8 town locations with day/sunset/night lighting + hero character for scale
 * - mode="character": showcases one cast member or random NPC on a clean sunlit Bramblebrook turntable plinth
 * - mode="vfx": showcases one of the 12 Consequence VFX on Milo in Bramblebrook Town Square
 */
export const WorldKitTile: React.FC<WorldKitTileProps> = ({
  mode,
  locationId = 'town_square',
  timeOfDay = 'day',
  shot = 'wide',
  characterId = 'milo',
  npcSeed,
  animation = 'wave',
  expression = 'smile',
  vfx = 'shrink',
  timeSec,
}) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = timeSec ?? frame / fps + 0.65;

  const character =
    npcSeed !== undefined
      ? generateRandomNpc(npcSeed)
      : PIPELINE_CONFIG.characters[characterId] ?? PIPELINE_CONFIG.characters.milo;

  const neededIds =
    mode === 'location'
      ? [locationId === 'control_room' ? 'the_architect' : 'milo']
      : mode === 'vfx'
      ? ['milo']
      : [character.id];
  const [assetsReady, setAssetsReady] = useState(() => areBlenderAssetsReady(neededIds));

  useEffect(() => {
    if (areBlenderAssetsReady(neededIds)) {
      setAssetsReady(true);
      return;
    }
    const handle = delayRender(`Preloading WorldKitTile GLB ${neededIds.join(',')}`);
    preloadBlenderCharacters(neededIds)
      .then(() => {
        setAssetsReady(true);
        continueRender(handle);
      })
      .catch(() => {
        setAssetsReady(true);
        continueRender(handle);
      });
  }, [neededIds.join(',')]);

  const locCam = LOCATION_CAMERAS[locationId][shot];

  const camPosition: [number, number, number] =
    mode === 'location'
      ? locCam.position
      : mode === 'character'
      ? [0.45, 1.55, 5.1]
      : vfx === 'grow'
      ? [0.55, 2.35, 7.6]
      : vfx === 'duplicate'
      ? [0.35, 1.75, 6.8]
      : [0.45, 1.85, 6.0];

  const camLookAt: [number, number, number] =
    mode === 'location'
      ? locCam.lookAt
      : mode === 'character'
      ? [0, 1.38, 0]
      : vfx === 'grow'
      ? [0, 1.95, 0]
      : vfx === 'float'
      ? [0, 1.85, 0]
      : [0, 1.32, 0];

  const camFov = mode === 'location' ? locCam.fov : mode === 'character' ? 42 : 46;

  // Position a scale-reference resident naturally inside location shots
  const locationHeroPos: [number, number, number] =
    locationId === 'town_square'
      ? [2.6, 0, 3.4]
      : locationId === 'main_street'
      ? [0.0, 0, 4.0]
      : locationId === 'house'
      ? [0.4, 0, 0.2]
      : locationId === 'school_hall'
      ? [-1.2, 0, -2.5]
      : locationId === 'park'
      ? [-2.8, 0, 2.2]
      : locationId === 'spooky_alley'
      ? [0.0, 0, 1.5]
      : locationId === 'town_entrance'
      ? [0.8, 0, 4.8]
      : locationId === 'lantern_bridge'
      ? [0.0, 0, 0.8]
      : locationId === 'treehouse_meadow'
      ? [0.0, 0, 1.5]
      : locationId === 'bramblebrook_jail'
      ? [0.0, 0, -0.5]
      : locationId === 'sunflower_cafe'
      ? [0.0, 0, 1.8]
      : [0.0, 0, 0.8];

  const vfxCharacterPos: [number, number, number] = [0, 0, 0];

  return (
    <AbsoluteFill style={{ backgroundColor: '#12151C' }}>
      {assetsReady && (
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        dpr={1}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
        camera={{ position: camPosition, fov: camFov, near: 0.1, far: 160 }}
      >
        <CameraRig position={camPosition} lookAt={camLookAt} fov={camFov} />

        {mode === 'location' && (
          <>
            <LocationRenderer locationId={locationId} timeOfDay={timeOfDay} timeSec={t} />
            <BlockyCharacter
              character={
                locationId === 'control_room'
                  ? PIPELINE_CONFIG.characters.the_architect
                  : PIPELINE_CONFIG.characters.milo
              }
              position={locationHeroPos}
              rotationY={locationId === 'town_entrance' ? Math.PI : 0.25}
              animation={locationId === 'control_room' ? 'point' : 'walk'}
              expression={locationId === 'spooky_alley' ? 'scared' : 'smile'}
              timeSec={t}
            />
          </>
        )}

        {mode === 'character' && (
          <>
            <SceneLighting
              timeOfDay={character.id === 'the_architect' ? 'night' : 'day'}
              rimOverride={character.id === 'the_architect' ? '#FFE169' : '#FFF4D2'}
            />
            <SkyBackdrop
              timeOfDay={character.id === 'the_architect' ? 'night' : 'day'}
              includeHills
            />
            {/* Turntable lawn & stone studio plinth */}
            <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[80, 80]} />
              <meshStandardMaterial
                color={character.id === 'the_architect' ? '#24293D' : '#4C7A3D'}
                roughness={0.9}
              />
            </mesh>
            <mesh position={[0, 0.04, 0]} receiveShadow>
              <cylinderGeometry args={[1.35, 1.48, 0.10, 28]} />
              <meshStandardMaterial color="#C8CFD6" roughness={0.78} />
            </mesh>
            <mesh position={[0, 0.095, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[1.22, 1.32, 28]} />
              <meshBasicMaterial color={character.captionColor} />
            </mesh>
            <BlockyCharacter
              character={character}
              position={[0, 0.09, 0]}
              rotationY={0.22}
              animation={animation}
              expression={expression}
              timeSec={t}
            />
          </>
        )}

        {mode === 'vfx' && (
          <>
            <SceneLighting
              timeOfDay={vfx === 'glitch' || vfx === 'slow_motion' ? 'night' : 'day'}
              rimOverride="#FFE169"
            />
            <SkyBackdrop
              timeOfDay={vfx === 'glitch' || vfx === 'slow_motion' ? 'night' : 'day'}
              includeHills
            />
            {/* Clean town square pavement plinth for clear VFX readability */}
            <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <planeGeometry args={[80, 80]} />
              <meshStandardMaterial color="#4A515C" roughness={0.88} />
            </mesh>
            <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <circleGeometry args={[2.4, 28]} />
              <meshStandardMaterial color="#9CA3AA" roughness={0.85} />
            </mesh>
            <BlockyCharacter
              character={PIPELINE_CONFIG.characters.milo}
              position={vfxCharacterPos}
              rotationY={0.18}
              animation={
                vfx === 'speed_up'
                  ? 'run'
                  : vfx === 'float'
                  ? 'fall'
                  : vfx === 'freeze'
                  ? 'shock'
                  : 'shock'
              }
              expression={vfx === 'grow' ? 'smile' : 'shock'}
              timeSec={t}
              vfx={vfx}
              vfxIntensity={0.88}
              turnObjectKind="cone"
            />
            <ConsequenceVFX
              type={vfx}
              position={vfxCharacterPos}
              timeSec={t}
              intensity={0.92}
            />
          </>
        )}
      </ThreeCanvas>
      )}
    </AbsoluteFill>
  );
};
