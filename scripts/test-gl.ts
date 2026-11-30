import path from 'node:path';
import fs from 'node:fs';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import { PIPELINE_CONFIG } from '../config/config';

async function main() {
  const root = process.cwd();
  const outDir = path.join(root, 'cache');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'gl_test_frame.png');

  const serveUrl = await bundle({
    entryPoint: path.join(root, 'scenes', 'index.ts'),
  });

  const inputProps = {
    mode: 'location',
    locationId: 'town_square',
    timeOfDay: 'day',
    shot: 'wide',
  } as Record<string, unknown>;

  for (const gl of [PIPELINE_CONFIG.video.glRenderer, 'swangle'] as const) {
    try {
      const comp = await selectComposition({
        serveUrl,
        id: 'WorldKitTile',
        inputProps,
        chromiumOptions: { gl },
      });
      await renderStill({
        composition: comp,
        serveUrl,
        output: outPath,
        frame: 10,
        inputProps,
        chromiumOptions: { gl },
      });
      console.log(`[test-gl] SUCCESS with --gl=${gl} -> ${outPath}`);
      return;
    } catch (err) {
      console.warn(`[test-gl] --gl=${gl} failed:`, err);
    }
  }
  process.exit(1);
}

main();
