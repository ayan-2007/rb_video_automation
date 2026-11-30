import React from 'react';
import { Composition } from 'remotion';
import { PIPELINE_CONFIG } from '../config/config';
import type { Storyboard } from '../story/schema';
import { EpisodeComposition, type EpisodeCompositionProps } from './EpisodeComposition';
import { ScriptedEpisodeComp, type ScriptedEpisodeCompProps } from './scripted/ScriptedEpisodeComp';
import type { ResolvedEpisode } from './scripted/types';
import { WorldKitTile, type WorldKitTileProps } from './WorldKitTile';

const defaultTileProps: WorldKitTileProps = {
  mode: 'location',
  locationId: 'town_square',
  timeOfDay: 'day',
  shot: 'wide',
};

const placeholderStoryboard: Storyboard = {
  episodeId: 'preview',
  title: 'In This Town Preview',
  townName: 'Bramblebrook',
  startingRule: 'In this town, if you tell a lie, you shrink by one inch.',
  endingRule: 'In this town, honesty really makes you stand tall.',
  seed: 42071,
  rulesIntroduced: ['In this town, if you tell a lie, you shrink by one inch.'],
  consistentNarratorOnly: true,
  scenes: [
    {
      id: 'preview_scene',
      phase: 'hook',
      location: 'town_square',
      timeOfDay: 'day',
      shotType: 'medium',
      transitionIn: 'cut',
      visualBeats: [{ offsetSec: 0, shot: 'medium', cameraMove: 'push_in', focusCharacterId: 'milo' }],
      characters: [
        {
          id: 'milo',
          position: [0, 0, 2.2],
          rotationY: 0,
          animation: 'wave',
          expression: 'smile',
          vfx: 'none',
          vfxIntensity: 0,
          scaleMultiplier: 1,
          triggerFrac: 0.5,
        },
      ],
      dialogue: [
        {
          id: 'p1',
          speaker: 'narrator',
          text: 'Welcome to Bramblebrook.',
          emotion: 'smile',
          emphasisWords: ['Bramblebrook'],
          startSec: 1.3,
          endSec: 3.0,
        },
      ],
      consequenceVFX: 'none',
      sfxCues: [],
      musicMood: 'funny',
      durationSec: 4,
      startSec: 1.25,
      endSec: 5.25,
    },
  ],
  totalDurationSec: 5.5,
};

const defaultEpisodeProps: EpisodeCompositionProps = {
  storyboard: placeholderStoryboard,
  words: [],
  audioFileName: '',
};

const placeholderResolvedEpisode: ResolvedEpisode = {
  id: 'ep1_cell_that_grew',
  number: 1,
  title: 'THE CELL THAT GREW',
  rules: [],
  finalRule: { text: '', card: '', keys: [] },
  fps: 30,
  totalDurationSec: 60,
  totalFrames: 1800,
  scenes: {},
  sceneList: [],
  lines: {},
  lineList: [],
  marks: {},
  cards: [],
  counterEvents: [],
  words: [],
  lipsyncFrames: [],
  audioFileName: '',
};

const defaultScriptedProps: ScriptedEpisodeCompProps = {
  episode: placeholderResolvedEpisode,
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="WorldKitTile"
        component={WorldKitTile}
        durationInFrames={30}
        fps={PIPELINE_CONFIG.video.fps}
        width={480}
        height={600}
        defaultProps={defaultTileProps}
      />
      <Composition
        id="EpisodeVideo"
        component={EpisodeComposition}
        durationInFrames={PIPELINE_CONFIG.video.fps * 56}
        fps={PIPELINE_CONFIG.video.fps}
        width={PIPELINE_CONFIG.video.width}
        height={PIPELINE_CONFIG.video.height}
        defaultProps={defaultEpisodeProps}
      />
      <Composition
        id="ScriptedEpisode"
        component={ScriptedEpisodeComp}
        durationInFrames={PIPELINE_CONFIG.video.fps * 60}
        fps={PIPELINE_CONFIG.video.fps}
        width={PIPELINE_CONFIG.video.width}
        height={PIPELINE_CONFIG.video.height}
        defaultProps={defaultScriptedProps}
      />
    </>
  );
};
