import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { PIPELINE_CONFIG } from '../config/config';

export interface CharacterExportResult {
  usedBlender: boolean;
  blenderPath?: string;
  fallbackReason?: string;
  generatedModels: string[];
}

function findBlenderBinary(): string | null {
  const candidates = [
    'D:\\blender.exe',
    'C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe',
    'C:\\Program Files\\Blender Foundation\\Blender 5.0\\blender.exe',
    'C:\\Program Files\\Blender Foundation\\Blender 4.3\\blender.exe',
    'C:\\Program Files\\Blender Foundation\\Blender 4.2\\blender.exe',
    'D:\\Tools\\Blender\\blender.exe',
    'blender',
  ];
  for (const bin of candidates) {
    if (bin !== 'blender' && !fs.existsSync(bin)) continue;
    const res = spawnSync(bin, ['--version'], { stdio: 'pipe', shell: bin === 'blender' });
    if (res.status === 0) return bin;
  }
  return null;
}

/**
 * Generates high-craft sculpted & beveled character .glb models via headless
 * Blender 5.3 (`D:\blender.exe -b -P blender/generate_characters.py`).
 */
export function exportCharacters(): CharacterExportResult {
  const root = process.cwd();
  const cacheDir = path.join(root, PIPELINE_CONFIG.paths.cache);
  const modelsDir = path.join(root, PIPELINE_CONFIG.paths.publicDir, 'models');
  fs.mkdirSync(cacheDir, { recursive: true });
  fs.mkdirSync(modelsDir, { recursive: true });

  const specPath = path.join(cacheDir, 'characters.json');
  const charList = Object.values(PIPELINE_CONFIG.characters).filter((c) => Boolean(c.appearance));
  fs.writeFileSync(specPath, JSON.stringify(charList, null, 2), 'utf-8');

  const scriptPath = path.join(root, 'blender', 'generate_characters.py');
  const blenderBin = findBlenderBinary();

  let usedBlender = false;
  let fallbackReason: string | undefined;

  if (blenderBin) {
    try {
      execFileSync(
        blenderBin,
        ['-b', '-P', scriptPath, '--', '--spec', specPath, '--out', modelsDir],
        { stdio: 'inherit' }
      );
      usedBlender = true;
    } catch (err) {
      fallbackReason = `Blender headless execution failed (${String(err)}); using Three.js fallback.`;
    }
  } else {
    fallbackReason = 'Blender binary not found; using Three.js fallback.';
  }

  const generatedModels = fs.existsSync(modelsDir)
    ? fs.readdirSync(modelsDir).filter((f) => f.endsWith('.glb'))
    : [];

  return {
    usedBlender,
    blenderPath: blenderBin ?? undefined,
    fallbackReason,
    generatedModels,
  };
}

if (process.argv[1]?.endsWith('export.ts')) {
  const result = exportCharacters();
  console.log('[characters]', JSON.stringify(result, null, 2));
}
