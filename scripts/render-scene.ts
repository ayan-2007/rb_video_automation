import fs from 'node:fs';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import type { WordTimestamp } from '../captions/timing';
import { PIPELINE_CONFIG } from '../config/config';
import type { Storyboard } from '../story/schema';

/**
 * Single-scene isolated re-renderer using cached storyboard, captions, and audio mix.
 * Usage: npm run render-scene -- <episodeId> <sceneId>
 */
async function main() {
  const [episodeId, sceneId] = process.argv.slice(2);
  if (!episodeId || !sceneId) {
    console.error('Usage: npm run render-scene -- <episodeId> <sceneId>');
    process.exit(1);
  }

  const root = process.cwd();
  const cacheDir = path.join(root, 'cache', episodeId);
  const storyboard = JSON.parse(
    fs.readFileSync(path.join(cacheDir, 'storyboard.json'), 'utf-8')
  ) as Storyboard;
  const words = JSON.parse(
    fs.readFileSync(path.join(cacheDir, 'captions.json'), 'utf-8')
  ) as WordTimestamp[];

  const scene = storyboard.scenes.find((s) => s.id === sceneId);
  if (!scene || scene.startSec === undefined || scene.endSec === undefined) {
    console.error(`Scene "${sceneId}" not found in ${episodeId}`);
    process.exit(1);
  }

  const fps = PIPELINE_CONFIG.video.fps;
  const startFrame = Math.floor(scene.startSec * fps);
  const endFrame = Math.max(startFrame + 1, Math.ceil(scene.endSec * fps) - 1);

  const serveUrl = await bundle({
    entryPoint: path.join(root, 'scenes', 'index.ts'),
  });

  const inputProps = {
    storyboard,
    words,
    audioFileName: `${episodeId}_master.wav`,
  } as Record<string, unknown>;

  const comp = await selectComposition({
    serveUrl,
    id: 'EpisodeVideo',
    inputProps,
    chromiumOptions: { gl: PIPELINE_CONFIG.video.glRenderer },
  });

  const outPath = path.join(cacheDir, `scene_${sceneId}.mp4`);
  await renderMedia({
    composition: {
      ...comp,
      durationInFrames: Math.ceil((storyboard.totalDurationSec ?? 60) * fps),
    },
    serveUrl,
    frameRange: [startFrame, endFrame],
    codec: PIPELINE_CONFIG.video.codec,
    audioCodec: PIPELINE_CONFIG.video.audioCodec,
    crf: PIPELINE_CONFIG.video.crf,
    pixelFormat: PIPELINE_CONFIG.video.pixelFormat,
    outputLocation: outPath,
    inputProps,
    chromiumOptions: { gl: PIPELINE_CONFIG.video.glRenderer },
  });

  console.log(`[render-scene] Rendered ${sceneId} (frames ${startFrame}-${endFrame}) -> ${outPath}`);
}

main().catch((err) => {
  console.error('[render-scene] FATAL:', err);
  process.exit(1);
});
