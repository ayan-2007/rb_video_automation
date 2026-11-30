# "IN THIS TOWN..." Automated 3D Vertical Video Pipeline

Fully code-driven pipeline that turns a single starting rule (or no input at all) into an upload-ready `1080x1920`, `30fps`, `H.264 / AAC` vertical video set in **Bramblebrook**.

## Quick Start

```bash
# 1. Build / refresh the Stage 0 World Kit contact sheet (/output/world-kit.png)
npx tsx scripts/build-world-kit.ts

# 2. Generate a full episode from a starting rule (or omit rule to invent a fresh one)
npm run make -- "In this town, if you tell a lie, you shrink by one inch."
npm run make

# 3. Re-render a single scene in isolation using cached story/audio/captions
npm run render-scene -- <episodeId> <sceneId>
```

## Folder Layout

- `/config` — Central knobs (`config.ts`) and visual reference bible (`style-guide.md`)
- `/story` — Series bible (`town.json`), character roster (`cast.json`), Zod schema (`schema.ts`), storyboard generator (`generate_story.ts`)
- `/blender` — Blender 4.x headless `bpy` character generator (`generate_characters.py`) + runner with Three.js procedural fallback (`export.ts`)
- `/scenes` — Reusable 3D World Kit: 8 locations (`locations/`), blocky character rig (`components/BlockyCharacter.tsx`), 12 consequence VFX (`components/ConsequenceVFX.tsx`), 16 procedural animations (`lib/animations.ts`), seeded NPC generator (`lib/npcGenerator.ts`), and Remotion compositions
- `/audio` — Stage 2 TTS + FFmpeg `librubberband`/`loudnorm` processor (`voice.ts`), Stage 4 Python NumPy/SciPy 16-SFX & 6-mood multi-layer music engine (`sfx_music.py`, `mix.ts`)
- `/captions` — Stage 3 `@remotion/install-whisper-cpp` word timing with forced-alignment fallback (`timing.ts`) + safe-zone bold word-by-word captions, title cards, rule counter, and branded intro sting (`CaptionOverlay.tsx`)
- `/reference` — Numbered visual target frames (`ref-01.png` – `ref-16.png`)
- `/output` — Final renders (`world-kit.png`, `ep_*.mp4`)

---

## How to Extend the World Kit

### 1. Add a New Character
1. Append an entry to `characters[]` in `/story/cast.json` with `id`, `displayName`, `role`, `personality`, `voice` (`edgeVoice`, `speed`, `pitchSemitones`), `captionColor`, and `appearance` (`skinColor`, `shirtColor`, `accentColor`, `pantsColor`, `shoeColor`, `outfitPattern`, `hairStyle`, `hairColor`, `accessory`, `heightScale`, `widthScale`).
2. Run `npm run characters` to generate the character's 6 face expression textures (and `.glb` when Blender is installed).
3. Reference the new `id` in any storyboard scene.

### 2. Add a New Location
1. Add the new ID to `LocationId` in `/config/config.ts`, `LocationIdSchema` in `/story/schema.ts`, and `locations[]` in `/story/town.json`.
2. Build a Three.js scene component using modular props from `/scenes/locations/Props.tsx` (`SceneLighting`, `SkyBackdrop`, `BlockyHouse`, `BlockyTree`, `StreetLamp`, `SignBoard`, etc.) supporting `day`, `sunset`, and `night`.
3. Add 3 camera presets (`wide`, `medium`, `close`) in `/scenes/locations/LocationCameras.ts` and register the component in `/scenes/locations/LocationRenderer.tsx`.

### 3. Add a New Consequence VFX
1. Add the effect name to `ConsequenceVFXType` in `/config/config.ts` and `ConsequenceVFXSchema` in `/story/schema.ts`.
2. Add character transform behavior (if any) in `/scenes/components/BlockyCharacter.tsx` and 3D particle/geometry elements in `/scenes/components/ConsequenceVFX.tsx`.

### 4. Add a New SFX
1. Add a new branch inside `synth_sfx()` in `/audio/sfx_music.py` using NumPy/SciPy synthesis primitives.
2. Add its name to `SfxCueNameSchema` in `/story/schema.ts`.

### 5. Add a New Music Preset
1. Add a new key to `PIPELINE_CONFIG.musicPresets` and `PIPELINE_CONFIG.moods` in `/config/config.ts` (set `bpm`, `rootMidi`, `scale`, `progression`, `swing`, and per-layer gains).
2. Add the mood name to `MoodName` in `/config/config.ts` and `MoodSchema` in `/story/schema.ts`.
