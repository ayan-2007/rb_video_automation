import type { WordTimestamp } from '../../captions/timing';

export interface ScriptSfxCue {
  n: string;
  at: number;
  dur?: number;
  gain?: number;
  pitch?: number;
  from?: 'start' | 'end' | 'sceneStart' | 'sceneEnd';
  count?: number;
  step?: number;
}

export interface ScriptBedCue {
  n: string;
  from: 'sceneStart';
  dur: 'scene' | number;
  gain?: number;
}

export interface ScriptItem {
  t: 'line' | 'mark';
  id: string;
  who?: string;
  text?: string;
  pre?: number;
  dur?: number;
  card?: number;
  finalCard?: boolean;
  rate?: number;
  pitchAdd?: number;
  muffle?: boolean;
  reverb?: boolean;
  gain?: number;
  noCaption?: boolean;
  bg?: { with: string; at: number };
  music?: string;
  musicOut?: boolean;
  sfx?: ScriptSfxCue[];
}

export interface ScriptScene {
  id: string;
  music: string;
  beds?: ScriptBedCue[];
  sfx?: ScriptSfxCue[];
  items: ScriptItem[];
}

export interface ScriptRule {
  n: number;
  text: string;
  card: string;
  keys: string[];
}

export interface EpisodeScript {
  id: string;
  number: number;
  title: string;
  rules: ScriptRule[];
  finalRule: {
    text: string;
    card: string;
    keys: string[];
  };
  scenes: ScriptScene[];
}

export interface ResolvedScene {
  id: string;
  startSec: number;
  endSec: number;
  durationSec: number;
  music: string;
}

export interface ResolvedLine {
  id: string;
  sceneId: string;
  who: string;
  speakers: string[];
  text: string;
  startSec: number;
  endSec: number;
  audioFile: string;
  card?: number;
  noCaption?: boolean;
  gain?: number;
  isBg?: boolean;
}

export interface ResolvedMark {
  id: string;
  sceneId: string;
  startSec: number;
  endSec: number;
  finalCard?: boolean;
  music?: string;
  musicOut?: boolean;
}

export interface ResolvedCard {
  kind: 'rule' | 'final';
  ruleNumber?: number;
  label: string;
  text: string;
  keys: string[];
  startSec: number;
  holdEndSec: number;
  exitEndSec: number;
}

export interface RuleCounterEvent {
  count: number;
  atSec: number;
}

export interface CharMouthState {
  mouth: string;
  energy: number;
  bodyEnergy: number;
  speaking: boolean;
  blink: boolean;
}

export interface MultiCharLipsyncFrame {
  frame: number;
  chars: Record<string, CharMouthState>;
}

export interface ResolvedEpisode {
  id: string;
  number: number;
  title: string;
  rules: ScriptRule[];
  finalRule: {
    text: string;
    card: string;
    keys: string[];
  };
  fps: number;
  totalDurationSec: number;
  totalFrames: number;
  scenes: Record<string, ResolvedScene>;
  sceneList: ResolvedScene[];
  lines: Record<string, ResolvedLine>;
  lineList: ResolvedLine[];
  marks: Record<string, ResolvedMark>;
  cards: ResolvedCard[];
  counterEvents: RuleCounterEvent[];
  words: WordTimestamp[];
  lipsyncFrames: MultiCharLipsyncFrame[];
  audioFileName: string;
}

export const SPEAKER_CAPTION_COLORS: Record<string, string> = {
  narrator: '#FFFFFF',
  milo: '#4DD2FF',
  toby: '#FF7AC6',
  grandma_dot: '#FFB86B',
  mayor_bramble: '#B28DFF',
  officer_pip: '#6BFF9E',
  clara: '#FFE14D',
  the_architect: '#FF5C5C',
  sam: '#C9B8FF',
  barnabas: '#FF9F45',
  chef_bruno: '#FFD27A',
  ms_maple: '#7FE0C2',
  'clara+officer_pip': '#FFE14D',
};

export interface SpeakerVoiceSpec {
  edgeVoice: string;
  sapiVoice: string;
  speed: number;
  pitchSemitones: number;
  reverb?: boolean;
  /** extra ffmpeg EQ appended to the voice shaping chain (e.g. to match a reference voice) */
  eq?: string;
}

/**
 * High-speed, high-pitched viral storytelling voices (~1.25x-1.48x speed, bright pitch lift)
 * while preserving each character's unmistakable personality and contrast!
 */
export const SPEAKER_VOICE_SPECS: Record<string, SpeakerVoiceSpec> = {
  // Matched to the user's reference voiceover (cache/ref/analysis.json): f0 ~169 Hz, 3.55 words/s talking,
  // warmer tone (-8 dB at 180 Hz boom, -6 dB shelf above 4 kHz vs our raw TTS).
  ref_narrator: {
    edgeVoice: 'en-US-BrianMultilingualNeural',
    sapiVoice: 'Microsoft Zira Desktop',
    speed: 1.28,
    pitchSemitones: 5.4,
    eq: 'equalizer=f=140:t=q:w=1.0:g=1.5,equalizer=f=300:t=q:w=1.2:g=4,highshelf=f=4500:g=-5',
  },
  // Ep7/Ep8: very fast, high, thin narrator (edge-tts prosody only, no pitch shifter)
  thin_narrator: {
    edgeVoice: 'en-US-BrianMultilingualNeural',
    sapiVoice: 'Microsoft Zira Desktop',
    speed: 1.55,
    pitchSemitones: 9.0,
  },
  // first-person hero narrator (elii-style): warm young voice, ~2.5 words/s overall
  kid_narrator: {
    edgeVoice: 'en-US-AndrewNeural',
    sapiVoice: 'Microsoft David Desktop',
    speed: 1.08,
    pitchSemitones: 2.0,
  },
  narrator: {
    edgeVoice: 'en-US-BrianMultilingualNeural',
    sapiVoice: 'Microsoft Zira Desktop',
    speed: 1.42,
    pitchSemitones: 4.0,
  },
  milo: {
    edgeVoice: 'en-US-AndrewNeural',
    sapiVoice: 'Microsoft David Desktop',
    speed: 1.42,
    pitchSemitones: 4.2,
  },
  toby: {
    edgeVoice: 'en-US-AnaNeural',
    sapiVoice: 'Microsoft Zira Desktop',
    speed: 1.48,
    pitchSemitones: 4.6,
  },
  grandma_dot: {
    edgeVoice: 'en-US-MichelleNeural',
    sapiVoice: 'Microsoft Zira Desktop',
    speed: 1.28,
    pitchSemitones: 2.0,
  },
  mayor_bramble: {
    edgeVoice: 'en-US-GuyNeural',
    sapiVoice: 'Microsoft David Desktop',
    speed: 1.34,
    pitchSemitones: 1.2,
  },
  officer_pip: {
    edgeVoice: 'en-US-ChristopherNeural',
    sapiVoice: 'Microsoft David Desktop',
    speed: 1.36,
    pitchSemitones: 1.5,
  },
  clara: {
    edgeVoice: 'en-US-EmmaMultilingualNeural',
    sapiVoice: 'Microsoft Zira Desktop',
    speed: 1.40,
    pitchSemitones: 3.2,
  },
  sam: {
    edgeVoice: 'en-US-EricNeural',
    sapiVoice: 'Microsoft David Desktop',
    speed: 1.34,
    pitchSemitones: 2.6,
    reverb: true,
  },
  the_architect: {
    edgeVoice: 'en-GB-RyanNeural',
    sapiVoice: 'Microsoft David Desktop',
    speed: 1.22,
    pitchSemitones: -1.0,
    reverb: true,
  },
};
