import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer';
import {
  PIPELINE_CONFIG,
  type AnimationName,
  type ConsequenceVFXType,
  type ExpressionName,
  type LocationId,
  type TimeOfDay,
} from '../config/config';
import type { WorldKitTileProps } from '../scenes/WorldKitTile';

interface TileSpec {
  id: string;
  label: string;
  sublabel: string;
  accent: string;
  props: WorldKitTileProps;
}

const LOCATION_TILES: TileSpec[] = [
  {
    id: 'loc_town_square',
    label: 'Town Square',
    sublabel: 'Clock Tower & Fountain (Day)',
    accent: '#FFE14D',
    props: { mode: 'location', locationId: 'town_square', timeOfDay: 'day', shot: 'wide', timeSec: 1.2 },
  },
  {
    id: 'loc_main_street',
    label: 'Main Street',
    sublabel: 'Bakery, Arcade & Threads (Day)',
    accent: '#5CE1E6',
    props: { mode: 'location', locationId: 'main_street', timeOfDay: 'day', shot: 'wide', timeSec: 1.2 },
  },
  {
    id: 'loc_house',
    label: 'House Interior',
    sublabel: 'Living, Kitchen & Bed (Day)',
    accent: '#FF9F68',
    props: { mode: 'location', locationId: 'house', timeOfDay: 'day', shot: 'wide', timeSec: 1.2 },
  },
  {
    id: 'loc_school_hall',
    label: 'School / Town Hall',
    sublabel: 'Desks & Rules Board (Day)',
    accent: '#FDBA74',
    props: { mode: 'location', locationId: 'school_hall', timeOfDay: 'day', shot: 'wide', timeSec: 1.2 },
  },
  {
    id: 'loc_park',
    label: 'Whispering Park',
    sublabel: 'Duck Pond & Benches (Sunset)',
    accent: '#A3E635',
    props: { mode: 'location', locationId: 'park', timeOfDay: 'sunset', shot: 'wide', timeSec: 1.2 },
  },
  {
    id: 'loc_spooky_alley',
    label: 'Spooky Alley',
    sublabel: 'Abandoned Jail (Night)',
    accent: '#48E5C2',
    props: { mode: 'location', locationId: 'spooky_alley', timeOfDay: 'night', shot: 'wide', timeSec: 1.2 },
  },
  {
    id: 'loc_town_entrance',
    label: 'Town Entrance',
    sublabel: 'Welcome Arch & Road (Sunset)',
    accent: '#FBBF24',
    props: { mode: 'location', locationId: 'town_entrance', timeOfDay: 'sunset', shot: 'wide', timeSec: 1.2 },
  },
  {
    id: 'loc_control_room',
    label: 'Control Room',
    sublabel: 'Rule Engine Core (Night)',
    accent: '#FF4D6D',
    props: { mode: 'location', locationId: 'control_room', timeOfDay: 'night', shot: 'wide', timeSec: 1.2 },
  },
];

const CHARACTER_SPECS: Array<{
  id: string;
  anim: AnimationName;
  expr: ExpressionName;
  roleLabel: string;
}> = [
  { id: 'milo', anim: 'wave', expr: 'smile', roleLabel: 'Newcomer (wave)' },
  { id: 'clara', anim: 'talk_gesture', expr: 'smile', roleLabel: 'Bakery Clerk (talk)' },
  { id: 'toby', anim: 'jump', expr: 'smile', roleLabel: 'Town Kid (jump)' },
  { id: 'grandma_dot', anim: 'idle', expr: 'smile', roleLabel: 'Grandma (idle)' },
  { id: 'mayor_bramble', anim: 'point', expr: 'neutral', roleLabel: 'Mayor (point)' },
  { id: 'officer_pip', anim: 'point', expr: 'angry', roleLabel: 'Officer (point)' },
  { id: 'sam', anim: 'dance', expr: 'smile', roleLabel: 'Arcade Teen (dance)' },
  { id: 'chef_bruno', anim: 'laugh', expr: 'smile', roleLabel: 'Chef (laugh)' },
  { id: 'ms_maple', anim: 'talk_gesture', expr: 'neutral', roleLabel: 'Teacher (talk)' },
  { id: 'barnabas', anim: 'walk', expr: 'angry', roleLabel: 'Handyman (walk)' },
  { id: 'the_architect', anim: 'point', expr: 'neutral', roleLabel: 'Rule Keeper (mystery)' },
];

const VFX_LIST: Array<{ type: ConsequenceVFXType; label: string; sublabel: string; accent: string }> = [
  { type: 'shrink', label: 'Shrink', sublabel: 'Scale down + rings', accent: '#FF5C8A' },
  { type: 'grow', label: 'Grow', sublabel: 'Giant scale + beams', accent: '#FFE14D' },
  { type: 'float', label: 'Float', sublabel: 'Levitate + updraft', accent: '#6CE5FF' },
  { type: 'freeze', label: 'Freeze', sublabel: 'Ice crystal prison', accent: '#38BDF8' },
  { type: 'glitch', label: 'Glitch', sublabel: 'RGB ghost + shards', accent: '#FF2E93' },
  { type: 'color_shift', label: 'Color Shift', sublabel: 'Chromatic tint + halos', accent: '#A855F7' },
  { type: 'duplicate', label: 'Duplicate', sublabel: 'Synced clone copies', accent: '#5CE1E6' },
  { type: 'vanish', label: 'Vanish', sublabel: 'Fade + smoke vortex', accent: '#C4B5FD' },
  { type: 'shadow_run_away', label: 'Shadow Runs', sublabel: 'Detached sprinting shadow', accent: '#FFE14D' },
  { type: 'turn_into_object', label: 'Turn To Object', sublabel: 'Traffic cone + face', accent: '#F97316' },
  { type: 'speed_up', label: 'Speed Up', sublabel: 'Afterimage + streaks', accent: '#FBBF24' },
  { type: 'slow_motion', label: 'Slow Motion', sublabel: 'Time dome + clock ring', accent: '#8B5CF6' },
];

async function renderTileWithGlFallback(
  serveUrl: string,
  tile: TileSpec,
  outPath: string,
  glOrder: Array<'angle' | 'swangle'>,
  puppeteerInstance: Awaited<ReturnType<typeof openBrowser>>
) {
  const inputProps = tile.props as Record<string, unknown>;
  const composition = await selectComposition({
    serveUrl,
    id: 'WorldKitTile',
    inputProps,
    puppeteerInstance,
    chromiumOptions: { gl: glOrder[0] },
  });

  await renderStill({
    composition,
    serveUrl,
    output: outPath,
    frame: 12,
    inputProps,
    puppeteerInstance,
    chromiumOptions: { gl: glOrder[0] },
    imageFormat: 'png',
  });
}

async function main() {
  const root = process.cwd();
  const tilesDir = path.join(root, 'cache', 'world-kit-tiles');
  fs.mkdirSync(tilesDir, { recursive: true });

  console.log('[world-kit] Bundling Remotion 3D World Kit...');
  const serveUrl = await bundle({
    entryPoint: path.join(root, 'scenes', 'index.ts'),
  });

  // 1-frame headless WebGL verification: try --gl=angle first, fall back to swangle
  let chosenGl: 'angle' | 'swangle' = PIPELINE_CONFIG.video.glRenderer;
  let browser = await openBrowser('chrome', {
    chromiumOptions: { gl: chosenGl },
  });

  const testPath = path.join(tilesDir, '_gl_test.png');
  try {
    console.log(`[world-kit] Running 1-frame WebGL verification with --gl=${chosenGl}...`);
    await renderTileWithGlFallback(serveUrl, LOCATION_TILES[0], testPath, [chosenGl], browser);
    console.log(`[world-kit] WebGL verified with --gl=${chosenGl}!`);
  } catch (err) {
    console.warn(`[world-kit] --gl=${chosenGl} failed (${String(err)}), falling back to swangle...`);
    await browser.close({ silent: true });
    chosenGl = 'swangle';
    browser = await openBrowser('chrome', {
      chromiumOptions: { gl: 'swangle' },
    });
    await renderTileWithGlFallback(serveUrl, LOCATION_TILES[0], testPath, ['swangle'], browser);
    console.log('[world-kit] WebGL verified with --gl=swangle!');
  }

  const charTiles: TileSpec[] = [
    ...CHARACTER_SPECS.map((c) => {
      const cfg = PIPELINE_CONFIG.characters[c.id];
      return {
        id: `char_${c.id}`,
        label: cfg.displayName,
        sublabel: c.roleLabel,
        accent: cfg.captionColor,
        props: {
          mode: 'character' as const,
          characterId: c.id,
          animation: c.anim,
          expression: c.expr,
          timeSec: 0.85,
        },
      };
    }),
    {
      id: 'char_random_npc',
      label: 'Random NPC',
      sublabel: 'Seed #7741 (walk)',
      accent: '#67E8F9',
      props: {
        mode: 'character',
        npcSeed: 7741,
        animation: 'walk',
        expression: 'smile',
        timeSec: 0.85,
      },
    },
  ];

  const vfxTiles: TileSpec[] = VFX_LIST.map((v) => ({
    id: `vfx_${v.type}`,
    label: v.label,
    sublabel: v.sublabel,
    accent: v.accent,
    props: {
      mode: 'vfx',
      vfx: v.type,
      timeSec: 0.9,
    },
  }));

  const manifest = {
    glUsed: chosenGl,
    locations: [] as Array<{ path: string; label: string; sublabel: string; accent: string }>,
    characters: [] as Array<{ path: string; label: string; sublabel: string; accent: string }>,
    vfx: [] as Array<{ path: string; label: string; sublabel: string; accent: string }>,
  };

  try {
    console.log('[world-kit] Rendering 8 Locations...');
    for (const tile of LOCATION_TILES) {
      const p = path.join(tilesDir, `${tile.id}.png`);
      await renderTileWithGlFallback(serveUrl, tile, p, [chosenGl], browser);
      manifest.locations.push({ path: p, label: tile.label, sublabel: tile.sublabel, accent: tile.accent });
    }

    console.log('[world-kit] Rendering 12 Characters...');
    for (const tile of charTiles) {
      const p = path.join(tilesDir, `${tile.id}.png`);
      await renderTileWithGlFallback(serveUrl, tile, p, [chosenGl], browser);
      manifest.characters.push({ path: p, label: tile.label, sublabel: tile.sublabel, accent: tile.accent });
    }

    console.log('[world-kit] Rendering 12 Consequence VFX...');
    for (const tile of vfxTiles) {
      const p = path.join(tilesDir, `${tile.id}.png`);
      await renderTileWithGlFallback(serveUrl, tile, p, [chosenGl], browser);
      manifest.vfx.push({ path: p, label: tile.label, sublabel: tile.sublabel, accent: tile.accent });
    }
  } finally {
    await browser.close({ silent: true });
  }

  const manifestPath = path.join(tilesDir, 'manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');

  const outContactSheet = path.join(root, 'output', 'world-kit.png');
  execFileSync(
    'python',
    [path.join(root, 'scripts', 'compose_contact_sheet.py'), manifestPath, outContactSheet],
    { stdio: 'inherit' }
  );

  console.log(`[world-kit] DONE! Contact sheet ready at ${outContactSheet} (GL=${chosenGl})`);
}

main().catch((err) => {
  console.error('[world-kit] FATAL:', err);
  process.exit(1);
});
