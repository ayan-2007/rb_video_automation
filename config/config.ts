import castData from '../story/cast.json';

export type MoodName =
  | 'funny'
  | 'mystery'
  | 'spooky'
  | 'tense'
  | 'epic'
  | 'sad'
  | 'romantic'
  | 'nostalgic';
export type TimeOfDay = 'day' | 'sunset' | 'night';

export type LocationId =
  | 'town_square'
  | 'main_street'
  | 'house'
  | 'school_hall'
  | 'park'
  | 'spooky_alley'
  | 'town_entrance'
  | 'control_room'
  | 'lantern_bridge'
  | 'treehouse_meadow'
  | 'bramblebrook_jail'
  | 'sunflower_cafe';

export type StoryPropId =
  | 'frosting_nose'
  | 'cupcake_held'
  | 'quiz_paper_f'
  | 'paper_lantern_rising'
  | 'lantern_burst'
  | 'rose_bouquet'
  | 'toy_plane_bright'
  | 'toy_plane_gray'
  | 'cocoa_mug'
  | 'gold_watch'
  | 'jail_magnet_clip'
  | 'raincloud_small'
  | 'raincloud_storm'
  | 'umbrella_held'
  | 'rainbow_halo'
  | 'golden_heart_glow'
  | 'memory_dust_gray';

export type ExpressionName =
  | 'neutral'
  | 'talk'
  | 'shock'
  | 'smile'
  | 'scared'
  | 'angry';

export type AnimationName =
  | 'idle'
  | 'blink'
  | 'head_turn'
  | 'walk'
  | 'run'
  | 'jump'
  | 'fall'
  | 'sit'
  | 'wave'
  | 'point'
  | 'laugh'
  | 'shock'
  | 'cower'
  | 'sneak'
  | 'dance'
  | 'talk_gesture';

export type ConsequenceVFXType =
  | 'none'
  | 'shrink'
  | 'grow'
  | 'float'
  | 'freeze'
  | 'glitch'
  | 'color_shift'
  | 'duplicate'
  | 'vanish'
  | 'shadow_run_away'
  | 'turn_into_object'
  | 'speed_up'
  | 'slow_motion';

export type OutfitPattern =
  | 'varsity'
  | 'suit'
  | 'apron'
  | 'uniform'
  | 'striped'
  | 'overalls'
  | 'cardigan'
  | 'hoodie'
  | 'chef'
  | 'cloak';

export type HairStyle =
  | 'beanie'
  | 'tophat'
  | 'bun'
  | 'cap'
  | 'backward_cap'
  | 'spiky'
  | 'bob'
  | 'chef_hat'
  | 'hood';

export type AccessoryType =
  | 'none'
  | 'glasses'
  | 'shades'
  | 'mustache'
  | 'shades_mustache'
  | 'backpack'
  | 'bowtie'
  | 'headphones'
  | 'gold_visor';

export interface CharacterAppearance {
  skinColor: string;
  shirtColor: string;
  accentColor: string;
  pantsColor: string;
  shoeColor: string;
  outfitPattern: OutfitPattern;
  hairStyle: HairStyle;
  hairColor: string;
  accessory: AccessoryType;
  heightScale: number;
  widthScale: number;
}

export interface CharacterConfig {
  id: string;
  displayName: string;
  role: 'narrator' | 'newcomer' | 'resident' | 'authority' | 'mystery';
  personality: string;
  voice: {
    edgeVoice: string;
    sapiVoice: string;
    speed: number; // 1.12 - 1.20
    pitchSemitones: number; // +1 to +3
  };
  captionColor: string;
  faces: ExpressionName[];
  appearance?: CharacterAppearance;
}

export interface TimeOfDayLighting {
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  sunColor: string;
  sunIntensity: number;
  sunPosition: [number, number, number];
  ambientColor: string;
  ambientIntensity: number;
  hemisphereSky: string;
  hemisphereGround: string;
  rimColor: string;
  rimIntensity: number;
  lampsOn: boolean;
}

export interface MoodVisualConfig {
  defaultTimeOfDay: TimeOfDay;
  vignetteOpacity: number;
  bloomTint: string;
  bloomOpacity: number;
  gradeCss: string;
  rimOverride?: string;
}

export interface MusicPresetConfig {
  bpm: number;
  rootMidi: number;
  scale: number[];
  progression: number[][];
  swing: number;
  bassGain: number;
  padGain: number;
  arpGain: number;
  drumGain: number;
  leadGain: number;
  hihatDensity: number;
}

const characterMap: Record<string, CharacterConfig> = {
  narrator: castData.narrator as CharacterConfig,
};
for (const c of castData.characters) {
  characterMap[c.id] = c as CharacterConfig;
}

export const PIPELINE_CONFIG = {
  seed: 42071,

  video: {
    width: 1080,
    height: 1920,
    fps: 30,
    codec: 'h264' as const,
    audioCodec: 'aac' as const,
    crf: 18,
    pixelFormat: 'yuv420p' as const,
    minDurationSec: 45,
    maxDurationSec: 75,
    targetDurationSec: 56,
    glRenderer: 'angle' as 'angle' | 'swangle',
    qaPreviewScale: 0.5,
  },

  brand: {
    seriesName: 'IN THIS TOWN...',
    townName: 'BRAMBLEBROOK',
    tagline: 'OBEY EVERY RULE',
    stingDurationSec: 0,
    primaryColor: '#FFE14D',
    dangerColor: '#FF4757',
    badgeBg: '#12151C',
  },

  paths: {
    root:
      typeof process !== 'undefined' && typeof process.cwd === 'function'
        ? process.cwd()
        : '',
    blender: 'blender',
    scenes: 'scenes',
    audio: 'audio',
    captions: 'captions',
    story: 'story',
    config: 'config',
    reference: 'reference',
    output: 'output',
    cache: 'cache',
    publicDir: 'public',
    townBible: 'story/town.json',
    castFile: 'story/cast.json',
  },

  characters: characterMap,

  lightingPresets: {
    day: {
      skyTop: '#6A8CB5',
      skyBottom: '#B8CBE0',
      fogColor: '#B8CBE0',
      fogNear: 30,
      fogFar: 98,
      sunColor: '#FFF6E5',
      sunIntensity: 2.25,
      sunPosition: [14, 24, 12],
      ambientColor: '#FFFFFF',
      ambientIntensity: 0.72,
      hemisphereSky: '#A6C8EB',
      hemisphereGround: '#5A7348',
      rimColor: '#FFF5D6',
      rimIntensity: 0.75,
      lampsOn: false,
    },
    sunset: {
      skyTop: '#566E91',
      skyBottom: '#D4BC9C',
      fogColor: '#C4B39D',
      fogNear: 24,
      fogFar: 86,
      sunColor: '#FFD199',
      sunIntensity: 2.0,
      sunPosition: [-18, 12, 10],
      ambientColor: '#E5D9CC',
      ambientIntensity: 0.55,
      hemisphereSky: '#7C93B5',
      hemisphereGround: '#4A4E3C',
      rimColor: '#FFAF60',
      rimIntensity: 1.15,
      lampsOn: true,
    },
    night: {
      skyTop: '#15182E',
      skyBottom: '#31284F',
      fogColor: '#252140',
      fogNear: 14,
      fogFar: 58,
      sunColor: '#9DC0FF',
      sunIntensity: 1.1,
      sunPosition: [-10, 18, 8],
      ambientColor: '#6C65A8',
      ambientIntensity: 0.52,
      hemisphereSky: '#433B78',
      hemisphereGround: '#1F2C2F',
      rimColor: '#54E5C8',
      rimIntensity: 1.4,
      lampsOn: true,
    },
  } as Record<TimeOfDay, TimeOfDayLighting>,

  moods: {
    funny: {
      defaultTimeOfDay: 'day',
      vignetteOpacity: 0.16,
      bloomTint: '#FFEFA8',
      bloomOpacity: 0.12,
      gradeCss: 'saturate(1.08) contrast(1.04)',
    },
    mystery: {
      defaultTimeOfDay: 'sunset',
      vignetteOpacity: 0.26,
      bloomTint: '#FFD280',
      bloomOpacity: 0.18,
      gradeCss: 'saturate(1.04) contrast(1.08)',
    },
    spooky: {
      defaultTimeOfDay: 'night',
      vignetteOpacity: 0.40,
      bloomTint: '#54E8D8',
      bloomOpacity: 0.24,
      gradeCss: 'saturate(1.12) contrast(1.12)',
      rimOverride: '#48E5C2',
    },
    tense: {
      defaultTimeOfDay: 'sunset',
      vignetteOpacity: 0.34,
      bloomTint: '#FF8552',
      bloomOpacity: 0.20,
      gradeCss: 'saturate(0.96) contrast(1.14)',
      rimOverride: '#FF6B57',
    },
    epic: {
      defaultTimeOfDay: 'sunset',
      vignetteOpacity: 0.28,
      bloomTint: '#FFE169',
      bloomOpacity: 0.30,
      gradeCss: 'saturate(1.18) contrast(1.12)',
      rimOverride: '#FFE169',
    },
    sad: {
      defaultTimeOfDay: 'sunset',
      vignetteOpacity: 0.30,
      bloomTint: '#A5C8FF',
      bloomOpacity: 0.14,
      gradeCss: 'saturate(0.84) contrast(1.06)',
    },
    romantic: {
      defaultTimeOfDay: 'night',
      vignetteOpacity: 0.24,
      bloomTint: '#FFB8D2',
      bloomOpacity: 0.28,
      gradeCss: 'saturate(1.16) contrast(1.06)',
      rimOverride: '#FFD28A',
    },
    nostalgic: {
      defaultTimeOfDay: 'sunset',
      vignetteOpacity: 0.22,
      bloomTint: '#FFE3A3',
      bloomOpacity: 0.24,
      gradeCss: 'saturate(1.12) contrast(1.04) sepia(0.08)',
      rimOverride: '#FFD580',
    },
  } as Record<MoodName, MoodVisualConfig>,

  voiceProcessing: {
    sampleRate: 48000,
    targetLufs: -14,
    truePeakDb: -1.5,
    lra: 7,
    highpassHz: 85,
    lowpassHz: 14500,
    silenceThresholdDb: -42,
    silenceTrimMinSec: 0.06,
    interLineGapSec: 0.15,
  },

  audioMix: {
    sampleRate: 48000,
    musicBaseGainDb: -15.5,
    musicDuckDb: -10.5,
    duckAttackSec: 0.08,
    duckReleaseSec: 0.24,
    sfxBaseGainDb: -3.5,
    finalTargetLufs: -14.0,
    finalTruePeakDb: -1.5,
    musicSeed: 42071,
  },

  musicPresets: {
    funny: {
      bpm: 124,
      rootMidi: 60,
      scale: [0, 2, 4, 5, 7, 9, 11],
      progression: [
        [0, 2, 4],
        [3, 5, 7],
        [4, 6, 8],
        [0, 2, 4],
      ],
      swing: 0.16,
      bassGain: 0.42,
      padGain: 0.22,
      arpGain: 0.34,
      drumGain: 0.48,
      leadGain: 0.28,
      hihatDensity: 2,
    },
    mystery: {
      bpm: 108,
      rootMidi: 57,
      scale: [0, 2, 3, 5, 7, 8, 10],
      progression: [
        [0, 2, 4],
        [5, 7, 9],
        [2, 4, 6],
        [4, 6, 8],
      ],
      swing: 0.12,
      bassGain: 0.46,
      padGain: 0.32,
      arpGain: 0.30,
      drumGain: 0.38,
      leadGain: 0.22,
      hihatDensity: 2,
    },
    tense: {
      bpm: 128,
      rootMidi: 55,
      scale: [0, 1, 3, 5, 7, 8, 10],
      progression: [
        [0, 2, 4],
        [0, 2, 4],
        [5, 7, 9],
        [4, 6, 8],
      ],
      swing: 0.08,
      bassGain: 0.54,
      padGain: 0.28,
      arpGain: 0.38,
      drumGain: 0.55,
      leadGain: 0.25,
      hihatDensity: 4,
    },
    spooky: {
      bpm: 100,
      rootMidi: 54,
      scale: [0, 2, 3, 6, 7, 8, 11],
      progression: [
        [0, 2, 4],
        [3, 5, 7],
        [0, 2, 4],
        [6, 8, 10],
      ],
      swing: 0.10,
      bassGain: 0.45,
      padGain: 0.40,
      arpGain: 0.28,
      drumGain: 0.32,
      leadGain: 0.26,
      hihatDensity: 2,
    },
    epic: {
      bpm: 132,
      rootMidi: 57,
      scale: [0, 2, 3, 5, 7, 8, 10],
      progression: [
        [0, 2, 4],
        [5, 7, 9],
        [2, 4, 6],
        [4, 6, 8],
      ],
      swing: 0.06,
      bassGain: 0.58,
      padGain: 0.38,
      arpGain: 0.40,
      drumGain: 0.62,
      leadGain: 0.36,
      hihatDensity: 4,
    },
    sad: {
      bpm: 92,
      rootMidi: 57,
      scale: [0, 2, 3, 5, 7, 8, 10],
      progression: [
        [0, 2, 4],
        [3, 5, 7],
        [5, 7, 9],
        [4, 6, 8],
      ],
      swing: 0.08,
      bassGain: 0.35,
      padGain: 0.42,
      arpGain: 0.24,
      drumGain: 0.22,
      leadGain: 0.30,
      hihatDensity: 1,
    },
    romantic: {
      bpm: 96,
      rootMidi: 62,
      scale: [0, 2, 4, 5, 7, 9, 11],
      progression: [
        [0, 2, 4, 6],
        [5, 7, 9, 11],
        [3, 5, 7, 9],
        [4, 6, 8, 10],
      ],
      swing: 0.10,
      bassGain: 0.30,
      padGain: 0.46,
      arpGain: 0.38,
      drumGain: 0.18,
      leadGain: 0.36,
      hihatDensity: 1,
    },
    nostalgic: {
      bpm: 94,
      rootMidi: 60,
      scale: [0, 2, 4, 5, 7, 9, 11],
      progression: [
        [0, 2, 4, 6],
        [3, 5, 7, 9],
        [5, 7, 9, 11],
        [4, 6, 8, 10],
      ],
      swing: 0.12,
      bassGain: 0.32,
      padGain: 0.44,
      arpGain: 0.32,
      drumGain: 0.20,
      leadGain: 0.34,
      hihatDensity: 1,
    },
  } as Record<MoodName, MusicPresetConfig>,

  captions: {
    fontFamily: 'Montserrat',
    displayFontFamily: 'Luckiest Guy',
    maxWordsPerChunk: 3,
    safeMarginX: 150,
    safeTopY: 250,
    safeBottomY: 400,
    captionCenterY: 1210,
    baseFontSize: 72,
    strokeWidth: 10,
    activeScale: 1.15,
    titleCardY: 430,
    ruleCounterY: 270,
  },

  qa: {
    minDurationSec: 45,
    maxDurationSec: 75,
    maxVisualBeatIntervalSec: 3.0,
    hookDeadlineSec: 2.0,
    targetLufs: -14.0,
    lufsTolerance: 1.0,
    maxTruePeakDb: -0.5,
    maxSilenceGapSec: 0.4,
    syncToleranceFrames: 2,
    sampleFrameIntervalSec: 2.0,
  },
} as const;
