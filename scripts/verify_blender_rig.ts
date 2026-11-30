import fs from 'node:fs';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { generateStoryboard } from '../story/generate_story';

async function main() {
  const root = process.cwd();
  const outDir = path.join(root, 'cache', 'rig_verify');
  fs.mkdirSync(outDir, { recursive: true });

  console.log('[verify] Bundling Remotion...');
  const serveUrl = await bundle({
    entryPoint: path.join(root, 'scenes', 'index.ts'),
  });

  const sb = generateStoryboard('In this town, if you tell a lie, you shrink by one inch.');
  // Assign synthetic start/end secs for quick still checks
  let cursor = 0;
  for (const sc of sb.scenes) {
    sc.startSec = cursor;
    sc.endSec = cursor + sc.durationSec;
    cursor = sc.endSec;
  }
  sb.totalDurationSec = cursor;

  const lipsyncFrames = Array.from({ length: 2400 }, (_, i) => {
    // Frame 10 -> closed_smile, Frame 30 -> talk_A, Frame 50 -> talk_O, Frame 70 -> talk_E
    const mouths = ['closed_smile', 'talk_A', 'talk_O', 'talk_E'];
    const m = mouths[Math.floor(i / 20) % 4];
    return {
      frame: i,
      mouth: m,
      energy: m === 'closed_smile' ? 0.0 : 0.78,
      speaking: m !== 'closed_smile',
      blink: false,
    };
  });

  const inputProps = {
    storyboard: sb,
    words: [
      { word: 'IN', startSec: 0, endSec: 2, speaker: 'milo', emphasis: false },
      { word: 'THIS', startSec: 0, endSec: 2, speaker: 'milo', emphasis: false },
      { word: 'TOWN,', startSec: 0, endSec: 2, speaker: 'milo', emphasis: true },
    ],
    lipsyncFrames,
    audioFileName: '',
  } as Record<string, unknown>;

  const comp = await selectComposition({
    serveUrl,
    id: 'EpisodeVideo',
    inputProps,
    chromiumOptions: { gl: 'angle' },
  });

  const tests = [
    { name: '01_close_smile.png', frame: 10 },
    { name: '02_close_talkA.png', frame: 30 },
    { name: '03_close_talkO.png', frame: 50 },
    { name: '04_street_walk_crowd.png', frame: Math.round((sb.scenes[2].startSec! + 2.5) * 30) },
  ];

  for (const t of tests) {
    const outPath = path.join(outDir, t.name);
    console.log(`[verify] Rendering ${t.name} (frame ${t.frame})...`);
    await renderStill({
      composition: { ...comp, durationInFrames: 2400 },
      serveUrl,
      frame: t.frame,
      output: outPath,
      scale: 0.5, // fast 540x960 inspection still
      inputProps,
      chromiumOptions: { gl: 'angle' },
      onBrowserLog: (log) => {
        console.log(`[browser:${log.type}] ${log.text}`);
      },
    });
  }
  console.log('[verify] All 4 test stills rendered cleanly ->', outDir);
}

main().catch((err) => {
  console.error('[verify] ERROR:', err);
  process.exit(1);
});
