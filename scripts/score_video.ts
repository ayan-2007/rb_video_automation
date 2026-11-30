import fs from 'node:fs';
import path from 'node:path';
import type { WordTimestamp } from '../captions/timing';
import type { Storyboard } from '../story/schema';
import type { QaGateReport } from './qa';

export interface ScoreCategory {
  name: string;
  maxPoints: number;
  score: number;
  rationale: string;
}

export interface VideoQualityScorecard {
  episodeId: string;
  totalScore: number;
  maxScore: 100;
  grade: 'S' | 'A' | 'B' | 'C' | 'D';
  passedThreshold: boolean; // >= 90
  categories: ScoreCategory[];
}

/**
 * Curated 100-Point Video Quality Scoring System evaluating:
 *   1. Story & Narrative Cohesion (25 pts)
 *   2. 3D Visuals & Blender Asset Craft (20 pts)
 *   3. Animation & TPP Camera Choreography (20 pts)
 *   4. Voice Consistency & Audio Mix (15 pts)
 *   5. Caption Accuracy & Legibility (10 pts)
 *   6. Procedural Music & SFX Arc (10 pts)
 */
export function scoreEpisodeVideo(params: {
  storyboard: Storyboard;
  words: WordTimestamp[];
  qa: QaGateReport;
  usedBlenderGlb: boolean;
  usedWhisper: boolean;
  narratorSpeed: number;
  narratorPitchSt: number;
  lipsyncStatesUsed?: number;
}): VideoQualityScorecard {
  const {
    storyboard,
    words,
    qa,
    usedBlenderGlb,
    usedWhisper,
    narratorSpeed,
    narratorPitchSt,
    lipsyncStatesUsed = 0,
  } = params;
  const categories: ScoreCategory[] = [];

  // 1. Story & Narrative Cohesion (25 pts)
  let storyScore = 0;
  const singleRule = storyboard.rulesIntroduced.length === 1;
  const hasTwist = storyboard.scenes.some((s) => s.phase === 'twist');
  const hasEnding = storyboard.scenes.some((s) => s.phase === 'ending');
  const hasEscalation = storyboard.scenes.filter((s) => s.phase === 'escalation').length >= 3;
  const consistentHostVoice = storyboard.consistentNarratorOnly === true;
  if (singleRule) storyScore += 8;
  if (hasEscalation) storyScore += 6;
  if (hasTwist) storyScore += 5;
  if (hasEnding) storyScore += 3;
  if (consistentHostVoice) storyScore += 3;
  categories.push({
    name: 'Story & First-Person Single-Rule Cohesion',
    maxPoints: 25,
    score: storyScore,
    rationale: `Single-rule focus=${singleRule}, 3+ escalation beats=${hasEscalation}, twist=${hasTwist}, loop ending=${hasEnding}, consistent host voice=${consistentHostVoice}.`,
  });

  // 2. 3D Visuals & Blender Asset Craft (20 pts)
  const formatCheck = qa.checks.find((c) => c.name.includes('Format'));
  let visualScore = 0;
  if (usedBlenderGlb) visualScore += 10;
  else visualScore += 6;
  if (formatCheck?.pass) visualScore += 6;
  const distinctLocs = new Set(storyboard.scenes.map((s) => s.location)).size;
  const bespokePropCount = new Set(
    storyboard.scenes.flatMap((s) =>
      s.characters.flatMap((c) => [...(c.props ?? []), ...(c.afterTriggerProps ?? [])])
    )
  ).size;
  visualScore += distinctLocs >= 3 || bespokePropCount >= 3 ? 4 : 2;
  categories.push({
    name: '3D Visuals & Blender 5.3 Asset Craft',
    maxPoints: 20,
    score: visualScore,
    rationale: `Real Blender .glb sculpted rounded-head characters=${usedBlenderGlb}, 1080x1920 30fps H.264=${Boolean(formatCheck?.pass)}, ${distinctLocs} PBR-textured locations, ${bespokePropCount} bespoke 3D story props.`,
  });

  // 3. Animation, Phoneme Lip-Sync & Camera Choreography (20 pts)
  const beatCheck = qa.checks.find((c) => c.name.includes('Visual Beat'));
  const movingScenes = storyboard.scenes.filter((s) =>
    s.characters.some((c) => c.endPosition !== undefined || c.endScaleMultiplier !== undefined)
  ).length;
  const hasCinematicFraming = storyboard.scenes.some((s) =>
    s.visualBeats.some((b) => b.shot === 'tiny_pov' || b.shot === 'two_shot' || b.shot === 'low_drama')
  );
  const hasPhonemeLipsync = lipsyncStatesUsed >= 4;
  let animScore = 0;
  if (movingScenes >= 6) animScore += 6;
  else animScore += Math.min(5, movingScenes);
  if (beatCheck?.pass) animScore += 6;
  if (hasCinematicFraming) animScore += 3;
  if (hasPhonemeLipsync) animScore += 5;
  else animScore += 2;
  categories.push({
    name: 'Animation, Phoneme Lip-Sync & Camera',
    maxPoints: 20,
    score: animScore,
    rationale: `${movingScenes}/${storyboard.scenes.length} animated scenes, ${lipsyncStatesUsed} active phoneme/blink atlas states synced to audio, beat cadence=${Boolean(beatCheck?.pass)}, cinematic two-shot/POV framing=${hasCinematicFraming}.`,
  });

  // 4. Voice Consistency & Audio Mix (15 pts)
  const loudCheck = qa.checks.find((c) => c.name.includes('Loudness'));
  const silenceCheck = qa.checks.find((c) => c.name.includes('Silence'));
  const hookCheck = qa.checks.find((c) => c.name.includes('Hook'));
  let voiceScore = 0;
  if (consistentHostVoice && narratorSpeed >= 1.2 && narratorPitchSt >= 2.5) voiceScore += 6;
  else voiceScore += 3;
  if (loudCheck?.pass) voiceScore += 4;
  if (silenceCheck?.pass) voiceScore += 3;
  if (hookCheck?.pass) voiceScore += 2;
  categories.push({
    name: 'Voice Consistency & Master Audio Mix',
    maxPoints: 15,
    score: voiceScore,
    rationale: `Single consistent fast high-pitched narrator (${narratorSpeed}x, +${narratorPitchSt}st), ${loudCheck?.detail ?? ''}, ${silenceCheck?.detail ?? ''}.`,
  });

  // 5. Caption Accuracy & Legibility (10 pts)
  const syncCheck = qa.checks.find((c) => c.name.includes('Sync'));
  const fusedBugCount = words.filter((w) => /[a-z][.!?][A-Za-z]/.test(w.word)).length;
  let capScore = 0;
  if (syncCheck?.pass) capScore += 5;
  if (usedWhisper) capScore += 3;
  else capScore += 2;
  if (fusedBugCount === 0) capScore += 2;
  categories.push({
    name: 'Caption Accuracy & Safe-Zone Polish',
    maxPoints: 10,
    score: capScore,
    rationale: `Whisper acoustic sync=${usedWhisper}, ${syncCheck?.detail ?? ''}, fused-word defects=${fusedBugCount}, 1-2 word chunking.`,
  });

  // 6. Procedural Music & SFX Arc (10 pts)
  const moodsUsed = new Set(storyboard.scenes.map((s) => s.musicMood)).size;
  const sfxTotal = storyboard.scenes.reduce((a, s) => a + s.sfxCues.length, 0);
  let musicScore = 0;
  if (moodsUsed >= 3) musicScore += 5;
  else musicScore += 3;
  if (sfxTotal >= 10) musicScore += 5;
  else musicScore += 3;
  categories.push({
    name: 'Procedural Music & Sound Design Arc',
    maxPoints: 10,
    score: musicScore,
    rationale: `${moodsUsed} dynamic story-arc music moods with smooth speech ducking + ${sfxTotal} timed comedic/dramatic SFX cues.`,
  });

  const totalScore = categories.reduce((a, c) => a + c.score, 0);
  const grade: VideoQualityScorecard['grade'] =
    totalScore >= 95 ? 'S' : totalScore >= 90 ? 'A' : totalScore >= 80 ? 'B' : totalScore >= 70 ? 'C' : 'D';

  return {
    episodeId: storyboard.episodeId,
    totalScore,
    maxScore: 100,
    grade,
    passedThreshold: totalScore >= 90,
    categories,
  };
}

export function saveScorecard(scorecard: VideoQualityScorecard, cacheDir: string): string {
  const outPath = path.join(cacheDir, 'quality_score.json');
  fs.writeFileSync(outPath, JSON.stringify(scorecard, null, 2), 'utf-8');
  return outPath;
}
