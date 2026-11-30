import fs from 'node:fs';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { generateStoryboard } from '../story/generate_story';

async function main() {
  const root = process.cwd();
  const outDir = path.join(root, 'cache', 'four_worlds_verify');
  fs.mkdirSync(outDir, { recursive: true });

  console.log('[verify-4] Bundling Remotion...');
  const serveUrl = await bundle({
    entryPoint: path.join(root, 'scenes', 'index.ts'),
  });

  const makeProps = (rule: string) => {
    const sb = generateStoryboard(rule);
    let cursor = 0;
    for (const sc of sb.scenes) {
      sc.startSec = cursor;
      sc.endSec = cursor + sc.durationSec;
      cursor = sc.endSec;
    }
    sb.totalDurationSec = cursor;
    const lipsyncFrames = Array.from({ length: 2400 }, (_, i) => ({
      frame: i,
      mouth: i % 40 < 15 ? 'talk_A' : i % 40 < 28 ? 'talk_O' : 'closed_smile',
      energy: 0.7,
      bodyEnergy: 0.55,
      speaking: i % 40 < 28,
      blink: false,
    }));
    return {
      sb,
      inputProps: {
        storyboard: sb,
        words: [],
        lipsyncFrames,
        audioFileName: '',
      } as Record<string, unknown>,
    };
  };

  const love = makeProps('In this town, whenever you think of someone you love, a glowing paper lantern floats out of your pocket.');
  const childhood = makeProps('In this town, if you break a promise to someone who raised you, your brightest childhood memory turns to gray dust.');
  const jail = makeProps('In this town, if you get locked in Bramblebrook Jail, the cell walls slide one foot closer every minute.');
  const rain = makeProps('In this town, whenever you pretend you are fine, a real raincloud forms right over your head.');

  const stills = [
    {
      name: '01_lantern_bridge_twist.png',
      data: love,
      frame: Math.round((love.sb.scenes[5].startSec! + 5.6) * 30),
    },
    {
      name: '02_treehouse_grandma.png',
      data: childhood,
      frame: Math.round((childhood.sb.scenes[1].startSec! + 1.2) * 30),
    },
    {
      name: '03_jail_cell_4ft.png',
      data: jail,
      frame: Math.round((jail.sb.scenes[3].startSec! + 1.2) * 30),
    },
    {
      name: '04_cafe_frosting_nose.png',
      data: rain,
      frame: Math.round((rain.sb.scenes[0].startSec! + 5.3) * 30),
    },
    {
      name: '05_school_teacher_fquiz.png',
      data: rain,
      frame: Math.round((rain.sb.scenes[1].startSec! + 1.4) * 30),
    },
    {
      name: '06_park_toby_rainbow.png',
      data: rain,
      frame: Math.round((rain.sb.scenes[4].startSec! + 5.8) * 30),
    },
  ];

  for (const s of stills) {
    const comp = await selectComposition({
      serveUrl,
      id: 'EpisodeVideo',
      inputProps: s.data.inputProps,
      chromiumOptions: { gl: 'angle' },
    });
    const outPath = path.join(outDir, s.name);
    console.log(`[verify-4] Rendering ${s.name}...`);
    await renderStill({
      composition: { ...comp, durationInFrames: 2400 },
      serveUrl,
      frame: s.frame,
      output: outPath,
      scale: 0.5,
      inputProps: s.data.inputProps,
      chromiumOptions: { gl: 'angle' },
    });
  }
  console.log('[verify-4] All 6 showcase stills complete ->', outDir);
}

main().catch((err) => {
  console.error('[verify-4] FATAL:', err);
  process.exit(1);
});
