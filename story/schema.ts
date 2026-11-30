import { z } from 'zod';

export const LocationIdSchema = z.enum([
  'town_square',
  'main_street',
  'house',
  'school_hall',
  'park',
  'spooky_alley',
  'town_entrance',
  'control_room',
  'lantern_bridge',
  'treehouse_meadow',
  'bramblebrook_jail',
  'sunflower_cafe',
]);

export const TimeOfDaySchema = z.enum(['day', 'sunset', 'night']);
export const MoodSchema = z.enum([
  'funny',
  'mystery',
  'spooky',
  'tense',
  'epic',
  'sad',
  'romantic',
  'nostalgic',
]);

export const StoryPropSchema = z.enum([
  'frosting_nose',
  'cupcake_held',
  'quiz_paper_f',
  'paper_lantern_rising',
  'lantern_burst',
  'rose_bouquet',
  'toy_plane_bright',
  'toy_plane_gray',
  'cocoa_mug',
  'gold_watch',
  'jail_magnet_clip',
  'raincloud_small',
  'raincloud_storm',
  'umbrella_held',
  'rainbow_halo',
  'golden_heart_glow',
  'memory_dust_gray',
]);
export const ExpressionSchema = z.enum(['neutral', 'talk', 'shock', 'smile', 'scared', 'angry']);
export const AnimationSchema = z.enum([
  'idle',
  'blink',
  'head_turn',
  'walk',
  'run',
  'jump',
  'fall',
  'sit',
  'wave',
  'point',
  'laugh',
  'shock',
  'cower',
  'sneak',
  'dance',
  'talk_gesture',
]);

export const ConsequenceVFXSchema = z.enum([
  'none',
  'shrink',
  'grow',
  'float',
  'freeze',
  'glitch',
  'color_shift',
  'duplicate',
  'vanish',
  'shadow_run_away',
  'turn_into_object',
  'speed_up',
  'slow_motion',
]);

export const SfxCueNameSchema = z.enum([
  'whoosh',
  'pop',
  'jump',
  'impact',
  'glitch',
  'jumpscare_sting',
  'coin',
  'fail',
  'click',
  'riser',
  'drone',
  'bruh',
  'title_card_slam',
  'shrink',
  'float',
  'freeze',
  'chime_magic',
  'thunder',
  'cell_grind',
]);

/**
 * Choreographed character placement with real keyframed locomotion, rotation,
 * smooth elastic scale animation, and bespoke 3D story-detail props!
 */
export const SceneCharacterSchema = z.object({
  id: z.string(),
  position: z.tuple([z.number(), z.number(), z.number()]),
  endPosition: z.tuple([z.number(), z.number(), z.number()]).optional(),
  rotationY: z.number().default(0),
  endRotationY: z.number().optional(),
  animation: AnimationSchema,
  afterTriggerAnimation: AnimationSchema.optional(),
  expression: ExpressionSchema,
  afterTriggerExpression: ExpressionSchema.optional(),
  vfx: ConsequenceVFXSchema.default('none'),
  vfxIntensity: z.number().min(0).max(1).default(0),
  scaleMultiplier: z.number().min(0.12).max(2.5).default(1),
  endScaleMultiplier: z.number().min(0.12).max(2.5).optional(),
  /** Fractional time (0..1) inside scene when consequence pop / scale transition hits */
  triggerFrac: z.number().min(0).max(1).default(0.5),
  turnObjectKind: z.enum(['cone', 'tree']).optional(),
  /** Bespoke 3D props attached directly to character (always visible during scene) */
  props: z.array(StoryPropSchema).optional(),
  /** Optional props that replace `props` cleanly once sceneProgress >= triggerFrac */
  afterTriggerProps: z.array(StoryPropSchema).optional(),
});

export const DialogueLineSchema = z.object({
  id: z.string(),
  speaker: z.string(),
  text: z.string().min(2),
  emotion: ExpressionSchema,
  /** Words to emphasize in bright accent color in captions */
  emphasisWords: z.array(z.string()).default([]),
  startSec: z.number().optional(),
  endSec: z.number().optional(),
  audioFile: z.string().optional(),
});

export const SfxCueSchema = z.object({
  type: SfxCueNameSchema,
  offsetSec: z.number().min(0),
  gain: z.number().min(0.1).max(2.0).default(1.0),
});

export const VisualBeatSchema = z.object({
  offsetSec: z.number().min(0),
  shot: z.enum(['wide', 'medium', 'close', 'two_shot', 'low_drama', 'high_overview', 'tiny_pov']),
  cameraMove: z.enum(['push_in', 'pull_out', 'pan_left', 'pan_right', 'track', 'shake', 'whip_in']),
  focusCharacterId: z.string().optional(),
});

export const StorySceneSchema = z.object({
  id: z.string(),
  phase: z.enum(['hook', 'arrival', 'escalation', 'twist', 'ending']),
  location: LocationIdSchema,
  timeOfDay: TimeOfDaySchema,
  characters: z.array(SceneCharacterSchema).min(1),
  shotType: z.enum(['wide', 'medium', 'close', 'two_shot', 'low_drama', 'high_overview', 'tiny_pov']),
  transitionIn: z.enum(['cut', 'zoom_punch', 'flash', 'swipe']).default('cut'),
  visualBeats: z.array(VisualBeatSchema).min(1),
  dialogue: z.array(DialogueLineSchema).min(1),
  /** Optional story milestone banner (Rule #1 at hook, or Height/Lie counter callout) */
  ruleText: z.string().optional(),
  ruleNumber: z.number().int().positive().optional(),
  /** Dynamic HUD meter shown during single-rule escalation (e.g. "5'10\"", "3'8\"", "0'6\"") */
  hudLabel: z.string().optional(),
  hudValue: z.string().optional(),
  triggerAction: z.string().optional(),
  consequenceVFX: ConsequenceVFXSchema.default('none'),
  sfxCues: z.array(SfxCueSchema).default([]),
  musicMood: MoodSchema,
  durationSec: z.number().min(2.0).max(16.0),
  startSec: z.number().optional(),
  endSec: z.number().optional(),
});

export const StoryboardSchema = z.object({
  episodeId: z.string(),
  title: z.string(),
  townName: z.string(),
  /** Single core rule that the ENTIRE story circulates around */
  startingRule: z.string(),
  endingRule: z.string(),
  seed: z.number().int(),
  /** All rules introduced (single core rule for focused single-rule episodes) */
  rulesIntroduced: z.array(z.string()).min(1),
  /** Single consistent narrator mode for viral short-form storytelling */
  consistentNarratorOnly: z.boolean().default(true),
  scenes: z.array(StorySceneSchema).min(6),
  totalDurationSec: z.number().optional(),
});

export type StoryScene = z.infer<typeof StorySceneSchema>;
export type Storyboard = z.infer<typeof StoryboardSchema>;
export type DialogueLine = z.infer<typeof DialogueLineSchema>;
export type SfxCue = z.infer<typeof SfxCueSchema>;

export interface RetentionReport {
  passed: boolean;
  issues: string[];
  stats: {
    estimatedDurationSec: number;
    sceneCount: number;
    singleRuleFocused: boolean;
    maxBeatGapSec: number;
    hasTwist: boolean;
    hasEndingLoop: boolean;
  };
}

/**
 * Self-critique validator ensuring a tight, cohesive, single-rule viral story arc.
 */
export function critiqueStoryboard(sb: Storyboard): RetentionReport {
  const issues: string[] = [];
  const totalDur = sb.scenes.reduce((acc, s) => acc + s.durationSec, 0) + 1.15;

  if (totalDur < 45 || totalDur > 74) {
    issues.push(`Duration ${totalDur.toFixed(1)}s outside 45-74s target.`);
  }

  const hook = sb.scenes[0];
  if (!hook || hook.phase !== 'hook' || !hook.ruleText) {
    issues.push('Scene 1 must open directly with the core town rule hook.');
  }

  // Ensure the entire story circulates around ONE central rule (no unrelated random rules)
  const singleRuleFocused = sb.rulesIntroduced.length === 1;

  let maxBeatGap = 0;
  for (const scene of sb.scenes) {
    for (const line of scene.dialogue) {
      const wordCount = line.text.trim().split(/\s+/).length;
      if (wordCount > 32) {
        issues.push(`Dialogue line ${line.id} has ${wordCount} words (>32); keep beats punchy.`);
      }
    }

    const sortedOffsets = [...scene.visualBeats.map((b) => b.offsetSec), scene.durationSec].sort(
      (a, b) => a - b
    );
    for (let i = 1; i < sortedOffsets.length; i++) {
      maxBeatGap = Math.max(maxBeatGap, sortedOffsets[i] - sortedOffsets[i - 1]);
    }
  }

  if (maxBeatGap > 3.2) {
    issues.push(`Visual beat interval ${maxBeatGap.toFixed(2)}s exceeds target cadence.`);
  }

  const hasTwist = sb.scenes.some((s) => s.phase === 'twist');
  if (!hasTwist) issues.push('Missing twist scene in final act.');

  const hasEndingLoop = sb.scenes.some((s) => s.phase === 'ending') && sb.endingRule.length > 10;
  if (!hasEndingLoop) issues.push('Missing viral cliffhanger/loop ending.');

  return {
    passed: issues.length === 0,
    issues,
    stats: {
      estimatedDurationSec: Number(totalDur.toFixed(2)),
      sceneCount: sb.scenes.length,
      singleRuleFocused,
      maxBeatGapSec: Number(maxBeatGap.toFixed(2)),
      hasTwist,
      hasEndingLoop,
    },
  };
}
