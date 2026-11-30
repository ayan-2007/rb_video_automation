import fs from 'node:fs';
import path from 'node:path';
import { PIPELINE_CONFIG } from '../config/config';
import { hashString } from '../scenes/lib/random';
import {
  StoryboardSchema,
  critiqueStoryboard,
  type Storyboard,
} from './schema';
import {
  buildChildhoodPromiseStory,
  buildJailEscapeStory,
  buildLanternLoveStory,
  buildPersonalRaincloudStory,
} from './stories_collection';
import { buildFloatStory, buildShadowStory } from './stories_library';

interface TownBible {
  townName: string;
  pastRules: string[];
  episodes: Array<{
    episodeId: string;
    title: string;
    startingRule: string;
    rules: string[];
    createdAt: string;
  }>;
  [key: string]: unknown;
}

const FRESH_RULE_POOL: string[] = [
  'In this town, if you whistle after sunset, your shadow sprints away.',
  'In this town, if you brag out loud, you float three feet higher.',
  'In this town, if you tell a lie, you shrink by one inch.',
];

function normalizeRule(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^in this town/i.test(trimmed)) {
    return trimmed.endsWith('.') ? trimmed : `${trimmed}.`;
  }
  return `In this town, ${trimmed.endsWith('.') ? trimmed : `${trimmed}.`}`;
}

export function readTownBible(): TownBible {
  const biblePath = path.join(process.cwd(), PIPELINE_CONFIG.paths.townBible);
  return JSON.parse(fs.readFileSync(biblePath, 'utf-8')) as TownBible;
}

export function recordEpisodeInBible(sb: Storyboard): void {
  const biblePath = path.join(process.cwd(), PIPELINE_CONFIG.paths.townBible);
  const bible = readTownBible();
  const existingSet = new Set(bible.pastRules.map((r) => r.toLowerCase()));
  for (const r of sb.rulesIntroduced) {
    if (!existingSet.has(r.toLowerCase())) {
      bible.pastRules.push(r);
      existingSet.add(r.toLowerCase());
    }
  }
  if (!bible.episodes.some((e) => e.episodeId === sb.episodeId)) {
    bible.episodes.push({
      episodeId: sb.episodeId,
      title: sb.title,
      startingRule: sb.startingRule,
      rules: sb.rulesIntroduced,
      createdAt: new Date().toISOString(),
    });
  }
  fs.writeFileSync(biblePath, JSON.stringify(bible, null, 2), 'utf-8');
}

/**
 * Generates a cinematic, First-Person Host-on-Camera story built 100% around
 * ONE core rule — where the protagonist character is directly on screen
 * speaking to the viewer with phoneme-accurate lip-sync, acting out every
 * escalating beat, with living townspeople reacting around them!
 */
export function generateStoryboard(optionalRule?: string): Storyboard {
  const bible = readTownBible();
  const pastLower = new Set(bible.pastRules.map((r) => r.toLowerCase()));

  let startingRule = normalizeRule(optionalRule ?? '');
  if (!startingRule) {
    const unused = FRESH_RULE_POOL.find((r) => !pastLower.has(r.toLowerCase()));
    startingRule =
      unused ?? 'In this town, if you tell a lie, you shrink by one inch.';
  }

  const seed = hashString(`${startingRule}_blender_host_v5`) % 100000;
  const episodeNum = bible.episodes.length + 1;
  const episodeId = `ep_${String(episodeNum).padStart(3, '0')}_studio_${seed}`;
  const lowerRule = startingRule.toLowerCase();

  if (lowerRule.includes('lantern') || lowerRule.includes('love') || lowerRule.includes('crush')) {
    const sb = StoryboardSchema.parse(
      buildLanternLoveStory(startingRule, episodeId, bible.townName, seed)
    );
    const rep = critiqueStoryboard(sb);
    if (!rep.passed) throw new Error(`Love storyboard failed:\n- ${rep.issues.join('\n- ')}`);
    return sb;
  }

  if (lowerRule.includes('promise') || lowerRule.includes('memory') || lowerRule.includes('raised') || lowerRule.includes('grandma')) {
    const sb = StoryboardSchema.parse(
      buildChildhoodPromiseStory(startingRule, episodeId, bible.townName, seed)
    );
    const rep = critiqueStoryboard(sb);
    if (!rep.passed) throw new Error(`Childhood storyboard failed:\n- ${rep.issues.join('\n- ')}`);
    return sb;
  }

  if (lowerRule.includes('jail') || lowerRule.includes('prison') || lowerRule.includes('cell') || lowerRule.includes('walls')) {
    const sb = StoryboardSchema.parse(
      buildJailEscapeStory(startingRule, episodeId, bible.townName, seed)
    );
    const rep = critiqueStoryboard(sb);
    if (!rep.passed) throw new Error(`Jail storyboard failed:\n- ${rep.issues.join('\n- ')}`);
    return sb;
  }

  if (lowerRule.includes('raincloud') || lowerRule.includes('rain') || lowerRule.includes('pretend') || lowerRule.includes('fine')) {
    const sb = StoryboardSchema.parse(
      buildPersonalRaincloudStory(startingRule, episodeId, bible.townName, seed)
    );
    const rep = critiqueStoryboard(sb);
    if (!rep.passed) throw new Error(`Raincloud storyboard failed:\n- ${rep.issues.join('\n- ')}`);
    return sb;
  }

  if (lowerRule.includes('float') || lowerRule.includes('brag') || lowerRule.includes('fly')) {
    const floatSb = StoryboardSchema.parse(
      buildFloatStory(startingRule, episodeId, bible.townName, seed)
    );
    const rep = critiqueStoryboard(floatSb);
    if (!rep.passed) throw new Error(`Float storyboard failed:\n- ${rep.issues.join('\n- ')}`);
    return floatSb;
  }

  if (lowerRule.includes('shadow') || lowerRule.includes('whistle')) {
    const shadowSb = StoryboardSchema.parse(
      buildShadowStory(startingRule, episodeId, bible.townName, seed)
    );
    const rep = critiqueStoryboard(shadowSb);
    if (!rep.passed) throw new Error(`Shadow storyboard failed:\n- ${rep.issues.join('\n- ')}`);
    return shadowSb;
  }

  const endingLine =
    'So yeah, in this town, honesty really makes you stand tall — unless YOU are claiming you have never told a tiny white lie. Wait... why did the floor just get closer?';

  // Complete First-Person Host-on-Camera 60-second story told directly by Milo!
  const rawStoryboard: Storyboard = {
    episodeId,
    title: 'In This Town — My One-Inch Lie (Blender Studio)',
    townName: bible.townName,
    startingRule,
    endingRule: endingLine,
    seed,
    rulesIntroduced: [startingRule],
    consistentNarratorOnly: true,
    scenes: [
      // SCENE 1: HOST WALKING STRAIGHT TOWARD CAMERA ON MAIN STREET (0–5.5s)
      {
        id: 'scene_01_hook',
        phase: 'hook',
        location: 'main_street',
        timeOfDay: 'day',
        shotType: 'medium',
        transitionIn: 'cut',
        ruleNumber: 1,
        ruleText: startingRule,
        hudLabel: 'MY HEIGHT',
        hudValue: `5'10"`,
        triggerAction: 'Milo walks toward camera introducing the town rule directly to viewer',
        consequenceVFX: 'none',
        musicMood: 'funny',
        durationSec: 5.5,
        characters: [
          {
            id: 'milo',
            position: [0.0, 0, -1.5],
            endPosition: [0.0, 0, 3.2],
            rotationY: 0.0,
            endRotationY: 0.0,
            animation: 'walk',
            afterTriggerAnimation: 'talk_gesture',
            expression: 'smile',
            afterTriggerExpression: 'smile',
            vfx: 'none',
            vfxIntensity: 0,
            scaleMultiplier: 1.0,
            endScaleMultiplier: 1.0,
            triggerFrac: 0.72,
          },
          {
            id: 'toby',
            position: [-2.6, 0, 1.5],
            endPosition: [-2.3, 0, 2.2],
            rotationY: 0.6,
            endRotationY: 0.4,
            animation: 'wave',
            expression: 'smile',
            vfx: 'none',
            vfxIntensity: 0,
            scaleMultiplier: 1.0,
            triggerFrac: 0.5,
          },
        ],
        visualBeats: [
          { offsetSec: 0.0, shot: 'medium', cameraMove: 'track', focusCharacterId: 'milo' },
          { offsetSec: 2.6, shot: 'close', cameraMove: 'push_in', focusCharacterId: 'milo' },
        ],
        dialogue: [
          {
            id: 'h_01',
            speaker: 'milo',
            text: `Yo — ${startingRule} Sounds totally fake, right? Watch what happened to ME on Monday.`,
            emotion: 'smile',
            emphasisWords: ['lie', 'shrink', 'inch', 'ME'],
          },
        ],
        sfxCues: [
          { type: 'whoosh', offsetSec: 0.0, gain: 0.65 },
          { type: 'pop', offsetSec: 1.9, gain: 0.85 },
        ],
      },

      // SCENE 2: WHITE LIE #1 AT HOME WITH MS. MAPLE (5.5–13.0s)
      {
        id: 'scene_02_lie_home',
        phase: 'arrival',
        location: 'house',
        timeOfDay: 'day',
        shotType: 'medium',
        transitionIn: 'cut',
        hudLabel: 'MY HEIGHT',
        hudValue: `5'6"`,
        triggerAction: 'Milo lies to Ms. Maple and shrinks four inches',
        consequenceVFX: 'shrink',
        musicMood: 'funny',
        durationSec: 7.4,
        characters: [
          {
            id: 'milo',
            position: [-0.8, 0, 0.4],
            endPosition: [0.0, 0, 1.2],
            rotationY: 0.35,
            endRotationY: 0.0,
            animation: 'talk_gesture',
            afterTriggerAnimation: 'shock',
            expression: 'smile',
            afterTriggerExpression: 'shock',
            vfx: 'shrink',
            vfxIntensity: 0.45,
            scaleMultiplier: 1.0,
            endScaleMultiplier: 0.85,
            triggerFrac: 0.6,
          },
          {
            id: 'ms_maple',
            position: [1.5, 0, -0.4],
            endPosition: [1.3, 0, 0.1],
            rotationY: -0.65,
            endRotationY: -0.55,
            animation: 'talk_gesture',
            afterTriggerAnimation: 'point',
            expression: 'neutral',
            afterTriggerExpression: 'shock',
            vfx: 'none',
            vfxIntensity: 0,
            scaleMultiplier: 1.0,
            triggerFrac: 0.6,
          },
        ],
        visualBeats: [
          { offsetSec: 0.0, shot: 'medium', cameraMove: 'push_in', focusCharacterId: 'milo' },
          { offsetSec: 2.5, shot: 'close', cameraMove: 'push_in', focusCharacterId: 'milo' },
          { offsetSec: 5.0, shot: 'medium', cameraMove: 'shake', focusCharacterId: 'milo' },
        ],
        dialogue: [
          {
            id: 'h_02',
            speaker: 'milo',
            text: 'I overslept by two hours, and when my teacher asked about homework, I looked her dead in the eye and said: Totally finished it! Pop — four inches gone!',
            emotion: 'shock',
            emphasisWords: ['overslept', 'Totally', 'Pop', 'four', 'inches'],
          },
        ],
        sfxCues: [
          { type: 'pop', offsetSec: 4.3, gain: 0.9 },
          { type: 'shrink', offsetSec: 4.4, gain: 1.0 },
        ],
      },

      // SCENE 3: WHITE LIE #2 AT THE BAKERY WITH CLARA (13.0–21.0s)
      {
        id: 'scene_03_lie_bakery',
        phase: 'escalation',
        location: 'main_street',
        timeOfDay: 'day',
        shotType: 'medium',
        transitionIn: 'swipe',
        hudLabel: 'MY HEIGHT',
        hudValue: `4'4"`,
        triggerAction: 'Milo blames a pigeon for the donut and shrinks to apron height',
        consequenceVFX: 'shrink',
        musicMood: 'funny',
        durationSec: 7.8,
        characters: [
          {
            id: 'milo',
            position: [0.4, 0, 1.2],
            endPosition: [0.2, 0, 2.8],
            rotationY: -0.25,
            endRotationY: 0.0,
            animation: 'talk_gesture',
            afterTriggerAnimation: 'shock',
            expression: 'smile',
            afterTriggerExpression: 'shock',
            vfx: 'shrink',
            vfxIntensity: 0.55,
            scaleMultiplier: 0.85,
            endScaleMultiplier: 0.66,
            triggerFrac: 0.56,
          },
          {
            id: 'clara',
            position: [-1.7, 0, 2.2],
            endPosition: [-1.5, 0, 2.4],
            rotationY: 0.75,
            endRotationY: 0.65,
            animation: 'point',
            afterTriggerAnimation: 'shock',
            expression: 'angry',
            afterTriggerExpression: 'shock',
            vfx: 'none',
            vfxIntensity: 0,
            scaleMultiplier: 1.0,
            triggerFrac: 0.56,
          },
        ],
        visualBeats: [
          { offsetSec: 0.0, shot: 'wide', cameraMove: 'push_in', focusCharacterId: 'milo' },
          { offsetSec: 2.6, shot: 'close', cameraMove: 'push_in', focusCharacterId: 'milo' },
          { offsetSec: 5.2, shot: 'low_drama', cameraMove: 'shake', focusCharacterId: 'milo' },
        ],
        dialogue: [
          {
            id: 'h_03',
            speaker: 'milo',
            text: 'At the bakery, Clara saw pink frosting on my nose and asked who ate the last donut. I panicked and blamed a pigeon! Pop — straight down to her apron!',
            emotion: 'shock',
            emphasisWords: ['frosting', 'donut', 'pigeon', 'Pop', 'apron'],
          },
        ],
        sfxCues: [
          { type: 'shrink', offsetSec: 4.3, gain: 1.0 },
          { type: 'bruh', offsetSec: 5.1, gain: 0.75 },
        ],
      },

      // SCENE 4: COVER-UP LIE #3 IN THE PARK WITH TOBY (21.0–29.0s)
      {
        id: 'scene_04_lie_park',
        phase: 'escalation',
        location: 'park',
        timeOfDay: 'day',
        shotType: 'medium',
        transitionIn: 'cut',
        hudLabel: 'MY HEIGHT',
        hudValue: `2'6"`,
        triggerAction: 'Milo claims he is just crouching and drops below the park bench',
        consequenceVFX: 'shrink',
        musicMood: 'tense',
        durationSec: 7.6,
        characters: [
          {
            id: 'milo',
            position: [-1.6, 0, 1.8],
            endPosition: [-0.8, 0, 2.6],
            rotationY: 0.25,
            endRotationY: 0.0,
            animation: 'talk_gesture',
            afterTriggerAnimation: 'cower',
            expression: 'angry',
            afterTriggerExpression: 'scared',
            vfx: 'shrink',
            vfxIntensity: 0.65,
            scaleMultiplier: 0.66,
            endScaleMultiplier: 0.44,
            triggerFrac: 0.54,
          },
          {
            id: 'toby',
            position: [1.0, 0, 1.8],
            endPosition: [0.8, 0, 2.0],
            rotationY: -0.65,
            endRotationY: -0.55,
            animation: 'laugh',
            afterTriggerAnimation: 'point',
            expression: 'smile',
            afterTriggerExpression: 'shock',
            vfx: 'none',
            vfxIntensity: 0,
            scaleMultiplier: 0.85,
            triggerFrac: 0.54,
          },
        ],
        visualBeats: [
          { offsetSec: 0.0, shot: 'wide', cameraMove: 'push_in', focusCharacterId: 'milo' },
          { offsetSec: 2.5, shot: 'close', cameraMove: 'push_in', focusCharacterId: 'milo' },
          { offsetSec: 5.0, shot: 'low_drama', cameraMove: 'pull_out', focusCharacterId: 'milo' },
        ],
        dialogue: [
          {
            id: 'h_04',
            speaker: 'milo',
            text: 'At the park, Toby cracked up asking why I looked like a toddler. My ego kicked in, so I lied: Relax, I am just crouching! Boom — shorter than the bench!',
            emotion: 'scared',
            emphasisWords: ['toddler', 'crouching', 'Boom', 'bench'],
          },
        ],
        sfxCues: [
          { type: 'shrink', offsetSec: 4.1, gain: 1.05 },
          { type: 'fail', offsetSec: 5.2, gain: 0.72 },
        ],
      },

      // SCENE 5: ULTIMATE LIE TO OFFICER PIP -> 6 INCHES TALL (29.0–37.5s)
      {
        id: 'scene_05_ultimate_lie',
        phase: 'escalation',
        location: 'main_street',
        timeOfDay: 'sunset',
        shotType: 'tiny_pov',
        transitionIn: 'zoom_punch',
        hudLabel: 'MY HEIGHT',
        hudValue: `0'6"`,
        triggerAction: 'Milo yells he has never lied once and drops to 6 inches tall',
        consequenceVFX: 'shrink',
        musicMood: 'tense',
        durationSec: 8.4,
        characters: [
          {
            id: 'milo',
            position: [0.4, 0, 2.4],
            endPosition: [1.1, 0, 4.6],
            rotationY: -0.2,
            endRotationY: 0.12,
            animation: 'talk_gesture',
            afterTriggerAnimation: 'run',
            expression: 'angry',
            afterTriggerExpression: 'scared',
            vfx: 'shrink',
            vfxIntensity: 0.75,
            scaleMultiplier: 0.44,
            endScaleMultiplier: 0.2,
            triggerFrac: 0.46,
          },
          {
            id: 'officer_pip',
            position: [-1.2, 0, 1.6],
            endPosition: [-0.9, 0, 2.2],
            rotationY: 0.45,
            endRotationY: 0.55,
            animation: 'point',
            afterTriggerAnimation: 'shock',
            expression: 'angry',
            afterTriggerExpression: 'shock',
            vfx: 'none',
            vfxIntensity: 0,
            scaleMultiplier: 1.06,
            triggerFrac: 0.46,
          },
        ],
        visualBeats: [
          { offsetSec: 0.0, shot: 'medium', cameraMove: 'push_in', focusCharacterId: 'milo' },
          { offsetSec: 2.7, shot: 'close', cameraMove: 'shake', focusCharacterId: 'milo' },
          { offsetSec: 5.4, shot: 'tiny_pov', cameraMove: 'track', focusCharacterId: 'milo' },
        ],
        dialogue: [
          {
            id: 'h_05a',
            speaker: 'milo',
            text: 'Then Officer Pip stopped me at the crosswalk. I yelled the dumbest lie of my life: Officer, I have NEVER lied once!',
            emotion: 'angry',
            emphasisWords: ['dumbest', 'NEVER', 'lied'],
          },
          {
            id: 'h_05b',
            speaker: 'milo',
            text: 'Instant chain reaction — six inches tall, sprinting past giant sneakers!',
            emotion: 'scared',
            emphasisWords: ['six', 'inches', 'giant', 'sneakers'],
          },
        ],
        sfxCues: [
          { type: 'riser', offsetSec: 1.7, gain: 0.85 },
          { type: 'shrink', offsetSec: 3.4, gain: 1.15 },
          { type: 'impact', offsetSec: 4.3, gain: 0.9 },
        ],
      },

      // SCENE 6: THE TWIST IN THE CONTROL ROOM (37.5–46.5s)
      {
        id: 'scene_06_twist_mayor',
        phase: 'twist',
        location: 'control_room',
        timeOfDay: 'night',
        shotType: 'wide',
        transitionIn: 'flash',
        hudLabel: 'SECRET FOUND',
        hudValue: `MAYOR: 0'3"`,
        triggerAction: 'Tiny Milo discovers 3-inch Mayor Bramble piloting a giant robot suit',
        consequenceVFX: 'none',
        musicMood: 'spooky',
        durationSec: 8.8,
        characters: [
          {
            id: 'milo',
            position: [-1.1, 0, 2.8],
            endPosition: [-0.8, 0, 1.4],
            rotationY: 0.3,
            endRotationY: 0.15,
            animation: 'sneak',
            afterTriggerAnimation: 'shock',
            expression: 'scared',
            afterTriggerExpression: 'shock',
            vfx: 'none',
            vfxIntensity: 0,
            scaleMultiplier: 0.24,
            endScaleMultiplier: 0.24,
            triggerFrac: 0.45,
          },
          {
            id: 'mayor_bramble',
            position: [0.0, 1.44, -2.55],
            endPosition: [0.15, 1.44, -2.55],
            rotationY: 0.0,
            endRotationY: -0.2,
            animation: 'talk_gesture',
            afterTriggerAnimation: 'shock',
            expression: 'smile',
            afterTriggerExpression: 'scared',
            vfx: 'none',
            vfxIntensity: 0,
            scaleMultiplier: 0.18,
            endScaleMultiplier: 0.18,
            triggerFrac: 0.65,
          },
          {
            id: 'the_architect',
            position: [1.8, 0, -2.6],
            endPosition: [1.8, 0, -2.6],
            rotationY: -0.2,
            endRotationY: -0.2,
            animation: 'idle',
            expression: 'neutral',
            vfx: 'none',
            vfxIntensity: 0,
            scaleMultiplier: 1.12,
            triggerFrac: 0.5,
          },
        ],
        visualBeats: [
          { offsetSec: 0.0, shot: 'medium', cameraMove: 'push_in', focusCharacterId: 'milo' },
          { offsetSec: 2.3, shot: 'medium', cameraMove: 'push_in', focusCharacterId: 'mayor_bramble' },
          { offsetSec: 4.6, shot: 'close', cameraMove: 'push_in', focusCharacterId: 'mayor_bramble' },
          { offsetSec: 6.8, shot: 'wide', cameraMove: 'pull_out', focusCharacterId: 'mayor_bramble' },
        ],
        dialogue: [
          {
            id: 'h_06a',
            speaker: 'milo',
            text: 'I dove under the locked Town Hall grate to hide — and my jaw hit the floor.',
            emotion: 'shock',
            emphasisWords: ['Town', 'Hall', 'jaw', 'floor'],
          },
          {
            id: 'h_06b',
            speaker: 'milo',
            text: 'Up on the glowing console stood Mayor Bramble — only THREE inches tall, piloting a giant robot suit!',
            emotion: 'shock',
            emphasisWords: ['Mayor', 'THREE', 'inches', 'robot'],
          },
        ],
        sfxCues: [
          { type: 'drone', offsetSec: 0.2, gain: 0.7 },
          { type: 'jumpscare_sting', offsetSec: 3.9, gain: 0.9 },
          { type: 'impact', offsetSec: 5.5, gain: 0.95 },
        ],
      },

      // SCENE 7: CLIMAX — CONFESSING EVERY LIE & GROWING BACK (46.5–54.5s)
      {
        id: 'scene_07_climax_truth',
        phase: 'twist',
        location: 'town_square',
        timeOfDay: 'sunset',
        shotType: 'medium',
        transitionIn: 'flash',
        hudLabel: 'MY HEIGHT',
        hudValue: `5'10" RESTORED`,
        triggerAction: 'Milo confesses every lie aloud and shoots straight back to full height',
        consequenceVFX: 'grow',
        musicMood: 'epic',
        durationSec: 8.6,
        characters: [
          {
            id: 'milo',
            position: [0.0, 0, 3.4],
            endPosition: [0.0, 0, 3.0],
            rotationY: 0.0,
            endRotationY: 0.0,
            animation: 'talk_gesture',
            afterTriggerAnimation: 'jump',
            expression: 'talk',
            afterTriggerExpression: 'smile',
            vfx: 'grow',
            vfxIntensity: 0.65,
            scaleMultiplier: 0.24,
            endScaleMultiplier: 1.0,
            triggerFrac: 0.42,
          },
          {
            id: 'clara',
            position: [-2.3, 0, 2.2],
            endPosition: [-2.0, 0, 2.4],
            rotationY: 0.55,
            endRotationY: 0.45,
            animation: 'wave',
            afterTriggerAnimation: 'dance',
            expression: 'smile',
            afterTriggerExpression: 'smile',
            vfx: 'none',
            vfxIntensity: 0,
            scaleMultiplier: 1.0,
            triggerFrac: 0.42,
          },
          {
            id: 'toby',
            position: [2.3, 0, 2.2],
            endPosition: [2.0, 0, 2.4],
            rotationY: -0.55,
            endRotationY: -0.45,
            animation: 'jump',
            afterTriggerAnimation: 'dance',
            expression: 'smile',
            afterTriggerExpression: 'smile',
            vfx: 'none',
            vfxIntensity: 0,
            scaleMultiplier: 0.85,
            triggerFrac: 0.42,
          },
        ],
        visualBeats: [
          { offsetSec: 0.0, shot: 'medium', cameraMove: 'push_in', focusCharacterId: 'milo' },
          { offsetSec: 2.3, shot: 'medium', cameraMove: 'pull_out', focusCharacterId: 'milo' },
          { offsetSec: 4.6, shot: 'high_overview', cameraMove: 'push_in', focusCharacterId: 'milo' },
          { offsetSec: 6.7, shot: 'close', cameraMove: 'push_in', focusCharacterId: 'milo' },
        ],
        dialogue: [
          {
            id: 'h_07a',
            speaker: 'milo',
            text: 'He had lied his way into office! I raced to Town Square, exposed him, and confessed EVERY lie I ever told — yes, even the donut!',
            emotion: 'smile',
            emphasisWords: ['exposed', 'EVERY', 'donut'],
          },
          {
            id: 'h_07b',
            speaker: 'milo',
            text: 'With every honest word, I shot straight back up to full height!',
            emotion: 'smile',
            emphasisWords: ['honest', 'full', 'height'],
          },
        ],
        sfxCues: [
          { type: 'whoosh', offsetSec: 0.0, gain: 0.8 },
          { type: 'float', offsetSec: 3.4, gain: 0.95 },
          { type: 'coin', offsetSec: 5.0, gain: 0.9 },
        ],
      },

      // SCENE 8: HOST CLOSE-UP VIRAL LOOP ENDING (54.5–59.5s)
      {
        id: 'scene_08_ending',
        phase: 'ending',
        location: 'main_street',
        timeOfDay: 'sunset',
        shotType: 'close',
        transitionIn: 'cut',
        hudLabel: 'BRAMBLEBROOK',
        hudValue: 'TELL THE TRUTH',
        consequenceVFX: 'shrink',
        musicMood: 'funny',
        durationSec: 5.8,
        characters: [
          {
            id: 'milo',
            position: [0.0, 0, 3.0],
            endPosition: [0.0, 0, 3.2],
            rotationY: 0.0,
            endRotationY: 0.04,
            animation: 'talk_gesture',
            afterTriggerAnimation: 'shock',
            expression: 'smile',
            afterTriggerExpression: 'shock',
            vfx: 'shrink',
            vfxIntensity: 0.3,
            scaleMultiplier: 1.0,
            endScaleMultiplier: 0.9,
            triggerFrac: 0.78,
          },
        ],
        visualBeats: [
          { offsetSec: 0.0, shot: 'close', cameraMove: 'push_in', focusCharacterId: 'milo' },
          { offsetSec: 2.8, shot: 'close', cameraMove: 'push_in', focusCharacterId: 'milo' },
        ],
        dialogue: [
          {
            id: 'h_08',
            speaker: 'milo',
            text: endingLine,
            emotion: 'smile',
            emphasisWords: ['honesty', 'tall', 'YOU', 'lie', 'closer'],
          },
        ],
        sfxCues: [
          { type: 'pop', offsetSec: 4.5, gain: 0.95 },
          { type: 'shrink', offsetSec: 4.6, gain: 0.85 },
        ],
      },
    ],
  };

  const validated = StoryboardSchema.parse(rawStoryboard);
  const report = critiqueStoryboard(validated);
  if (!report.passed) {
    throw new Error(`Storyboard failed critique:\n- ${report.issues.join('\n- ')}`);
  }

  return validated;
}
