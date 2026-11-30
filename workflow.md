# "IN THIS TOWN..." — Complete 3D Vertical Video Generation Workflow

This document summarizes the entire project evolution, every creative and technical requirement you specified, and the exact end-to-end automated pipeline used to generate 1080×1920 3D vertical videos set in **Bramblebrook**.

---

## 1. Project Evolution & What You Asked For

Across all iterations of this project, the pipeline evolved from a reusable blocky 3D starter kit into a full studio-grade scripted 3D episode production engine:

1. **Visual Reference & World Kit Foundation (Stage 0)**
   - Analyzed 16 visual reference frames (`ref-01.png` – `ref-16.png`) into a formal style bible (`config/style-guide.md`) targeting crisp, sunlit-to-moody blocky 3D toy aesthetics with zero copyrighted assets.
   - Built sculpted **Blender `.glb` characters** (`public/models/*.glb`) with smooth rounded heads, curved face wrap decals, and named animation pivots (`torso`, `head`, `leftArm`, `rightArm`, `leftLeg`, `rightLeg`) for 11 recurring cast members (`milo`, `clara`, `toby`, `grandma_dot`, `mayor_bramble`, `officer_pip`, `sam`, `chef_bruno`, `ms_maple`, `barnabas`, `the_architect`) plus seeded random NPCs.
   - Built reusable modular 3D locations (`town_square`, `main_street`, `house`, `school_hall`, `park`, `spooky_alley`, `town_entrance`, `control_room`, `lantern_bridge`, `treehouse_meadow`, `bramblebrook_jail`, `sunflower_cafe`) and 12 core consequence VFX (`shrink`, `grow`, `float`, `freeze`, `glitch`, `color_shift`, `duplicate`, `vanish`, `shadow_run_away`, `turn_into_object`, `speed_up`, `slow_motion`).

2. **Single-Rule Viral Storyteller Iteration (`ep_002` – `ep_011`)**
   - Upgraded to studio-grade **2048×1536 4×3 transparent anti-aliased phoneme face atlases** (`public/textures/atlases/*_atlas.png`) driven frame-by-frame by vocal RMS + Whisper alignment.
   - Eliminated limb jitter/shivering via low-pass smoothed body-energy envelopes and cubic smoothstep pose blending.
   - Added a 100-point automated Quality Scorecard (`scripts/score_video.ts`) and full QA Gate (`scripts/qa.ts`).

3. **Your Creative & Quality Requirements for the 4 Scripted Episodes (`ep1` – `ep4`)**
   - **Full 3D Cinematic Quality:** Every scene rendered in real 3D (Blender `.glb` rigs, real shadows, ACES Filmic tone mapping, dynamic lighting lerps, vignette `0.35`, bloom `0.40`) with zero minor visual, framing, audio, or timing defects.
   - **High-Pitched, High-Speed, Energetic Feel (~1.4×–1.5× pacing):**
     - Snappy, bright, high-pitched neural voices (~1.25×–1.55× speed with upward pitch shift via FFmpeg `librubberband`) while keeping every character immediately distinct (Narrator, Newcomer, Kid, Grandma, Mayor, Officer, Shopkeeper, and eerie reverbed Keeper).
     - Brisk, upbeat procedural music & kinetic 3D character animation speed (`~1.42×`) while preserving quiet emotional pauses, frozen beats, and slow-motion moments.
   - **World & Characters Behaving According to Every Story Beat:**
     - **Dynamic Environments:** Skies lerping from sunset to dark purple in the arcade; stopped vs. running fountain; bakery interior with tilting 3-layer cake & mid-air flour puffs; crisp-to-smudged chalk line dividing Bakery & Police Station; day-to-golden-hour reconciliation; cracked ground crater healing with grass; Town Square transforming into a 150-petal pastel flower field; 12° low golden-hour sun casting long shadows; flickering dusk streetlamp.
     - **Bespoke 3D Kit Pieces (Growth Rule):** `cell-grow` (12 staggered emissive bars + torus ring drop), ivy-and-flower old cell with stool, swinging lockless door + invisible barrier shimmer, 45-particle gold/petal `cell-dissolve`, swinging & XCU ticking pocket watch, 6-candle birthday cake with warm light, bus stop sign, `freeze-zone` ice desaturation & pulsing frost rim, 3-ghost `speed-up` trail, comedy frozen poses, pixel typewriter thought bubbles (`24 cps`), clockwise `5–1` freeze countdown ring, `float` & altitude clouds, `sink-heavy` gray desaturation & Harold's glowing chair, vertical split-screen `weight-transfer`, slow-motion rising-and-curling blue tears, live height meter, `shadow-stay` sticky-peel silhouette + flapping shadow-puppet bird, hands-first `fade` transparency, `shadow-return` gold click ring, and viewer's creeping shadow.
   - **Exact Format, Rule Cards, Captions & Export Standards:**
     - Vertical `1080×1920`, `30fps`, `H.264 / AAC` (`crf 18`, `yuv420p`), duration strictly `45–75s`, hook spoken within `2s`.
     - Exact `940×360` `#FFD93D`-bordered Rule Title Cards at `(540, 620)` with 8-frame `1.6 → 0.94 → 1.0` slam, 6-frame `6px` screen shake, 60% scene dim, riser-into-slam SFX, auto-pausing captions, and popping `RULE n/3` pill at `(900, 280)`.
     - Lower-middle safe-zone (`y: 1100–1520`) Whisper-synced word-by-word captions color-coded per speaker.
     - Family-friendly tone and every rule appended to `story/town.json`.

---

## 2. Architecture Overview

```text
[1] Storyboard JSON (story/episodes/ep*.json)
          │
          ▼
[2] Neural TTS + Speed/Pitch DSP (scripts/build_episode_audio.ts)
    • edge-tts distinct neural voices → FFmpeg librubberband (high speed & bright pitch)
    • Custom vocal FX (muffled boxes EQ, escalating pitch, unison mix, Keeper reverb)
    • Computes exact master timeline (scenes, lines, action marks, rule cards, counter pops)
          │
          ▼
[3] Whisper Word Timing + Multi-Character Phoneme Lip-Sync
    • @remotion/install-whisper-cpp (tiny.en) extracts acoustic word timestamps
    • audio/scripted_audio.py computes 30fps vocal RMS + vowel/consonant mouth shapes
      independently for EVERY speaking character (mapped to 4×3 face sprite atlases)
          │
          ▼
[4] Procedural Soundtrack, 55+ SFX & Broadcast Mix (audio/scripted_audio.py + FFmpeg)
    • 22 story-arc music moods + 55+ synthesized SFX cues + automatic card riser/slam
    • Envelope-following -10 dB speech ducking + subtle ambient bed (0.00s silence gaps)
    • Two-pass FFmpeg EBU R128 loudnorm → exact -14.00 LUFS, -1.50 dBTP
          │
          ▼
[5] 3D Scene Composition & Pre-Render Still Audit (Remotion + React Three Fiber)
    • Preloads Blender .glb rigs + face atlases synchronously before frame 0
    • Renders 3D locations, dynamic lighting, story VFX, custom character acting, & HUD overlays
    • Quick --stills contact-sheet audit catches any framing/asset bug before full render
          │
          ▼
[6] Full 1080×1920 30fps Render (scripts/render_scripted_episodes.ts)
    • Remotion ANGLE hardware-accelerated WebGL → H.264 (CRF 18) / AAC MP4
          │
          ▼
[7] Automated QA Gate + Town Bible Update
    • Verifies resolution, FPS, codecs, 45–75s duration, LUFS/TP, silence gaps,
      hook timing, rule cards, and <=2 frame caption sync
    • Exports QA frame grid PNG & records all episode rules into story/town.json
```

---

## 3. Step-by-Step Pipeline Breakdown

### Step 1: Storyboard Definition (`story/episodes/ep*.json`)
Each episode is authored as a declarative timeline JSON containing:
- **Rules & Final Rule:** Exact spoken text, Title Card text, and `#FFD93D` highlighted keywords.
- **Scenes (`s1` – `s7`):** Initial music mood, continuous scene ambient beds (ticking clock, wind, footsteps, arcade, lamp hum), and an ordered sequence of `line` (dialogue/narration) and `mark` (timed visual action/VFX/transition) items with exact SFX offsets and optional mid-scene mood shifts or silence drops.

### Step 2: Voice Synthesis & Master Timeline Resolution (`scripts/build_episode_audio.ts`)
- Maps each character (`narrator`, `milo`, `toby`, `grandma_dot`, `mayor_bramble`, `officer_pip`, `clara`, `the_architect`) to a dedicated Microsoft neural voice via `python -m edge_tts` (with offline Windows SAPI fallback) and caches every processed line by SHA-1 hash in `cache/voices_scripted/`.
- Processes every WAV through FFmpeg (`highpass`, `lowpass`, `librubberband` tempo + pitch shift, presence EQ, silence trimming, dynamic compression, optional reverb/muffle, and `-14 LUFS` leveling). Unison lines (e.g., `clara+officer_pip`) are mixed seamlessly via `amix`.
- Measures exact `ffprobe` durations for every line to calculate frame-accurate `startSec`/`endSec` timestamps for every scene, line, action mark, Rule Title Card (holding `lineEnd + 10 frames`, exiting over `6 frames`), automatic `0.8s` riser + `title_card_slam` SFX, and `RULE n/3` counter pops.

### Step 3: Word-Level Captions & Per-Character Lip-Sync
- **Caption Alignment:** Converts each line WAV to 16 kHz mono and runs local Whisper.cpp (`tiny.en`) to align clean script words to exact acoustic timestamps with zero typos or fused words (`0.00` frames max drift).
- **Multi-Character Lip-Sync (`audio/scripted_audio.py`):** Computes per-frame (`30fps`) vocal RMS energy and smoothed body-gesture energy independently for every cast member, selecting exact mouth sprites (`talk_A`, `talk_O`, `talk_E`, `talk_M`, `laugh_open`, `closed_smile`, `blink_smile`, `shock`, `scared`, `angry`) on their 4×3 face atlas (`public/textures/atlases/*_atlas.png`).

### Step 4: Procedural Music, 55+ SFX & Master Mix (`audio/scripted_audio.py`)
- Synthesizes all 55+ scripted sound effects offline using NumPy/SciPy acoustic modeling (FM bells, filtered noise sweeps, sub-bass punches, footsteps, arcade bleeps, candle pops, ice shimmers, typewriter clicks, sticky stretch, wind chimes, etc.).
- Generates 22 distinct story-arc music moods with stereo pads, felt piano, celesta, playful marimba/pizzicato, arcade chips, solo cello, music box, and warm orchestral swells, crossfading smoothly between beats.
- Ducks the music bed by ~10 dB under dialogue via an envelope follower, adds a subtle continuous room-air floor to prevent dead-silence gaps, and runs two-pass FFmpeg EBU R128 `loudnorm` to hit exact **`-14.00 LUFS` / `-1.50 dBTP`**. Output is saved to `public/<epId>_master.wav` and `cache/<epId>/resolved_episode.json`.

### Step 5: 3D World, Characters, VFX & Overlays (`scenes/scripted/`)
- **Characters (`ScriptedCharacter.tsx`):** Synchronously clones preloaded Blender `.glb` rigs and materials per instance so per-character visual effects (`fadeProgress` hands-first transparency, `frozen` desaturated ice rim, `grayShift` melancholic desaturation, `keeperGhostGlow`, `ghostTrail` afterimages, `longShadow`, and 35+ custom story animations) animate cleanly without cross-contaminating assets.
- **Locations (`ScriptedLocations.tsx`):** Dynamic lighting engine supporting smooth preset lerps (`day`, `sunset`, `sunset_right`, `sunset_low12`, `dusk`, `night`, `warm_night`, `golden_hour`) across bespoke sets (`ScriptedTownSquare`, `ScriptedTownEntrance`, `ScriptedArcadeInterior`, `ScriptedBakeryInterior`, `ScriptedMainStreet`, `ScriptedPark`).
- **Kit VFX & Props (`KitVFX.tsx`):** Houses all episode-specific 3D VFX (`CellGrowVFX`, `BirthdayCake3D`, `PocketWatchXCU3D`, `BusStopSign3D`, `TieredCake3D`, `GoldenDustMotes3D`, `FloatCloudPuffs3D`, `CrackedCrater3D`, `HaroldsChair3D`, `FlowerPetalField3D`, `SlowMoTears3D`, `DeflatedBalloon3D`, `IndependentShadow3D`, `ViewerShadow3D`).
- **Episode Choreography (`scenes/scripted/episodes/Ep1Scene.tsx` – `Ep4Scene.tsx`):** Keyframes every scene's cameras, cuts (every ≤3s), orbits, split-screens, transitions, character trajectories, and story triggers directly against the resolved timeline markers.
- **UI & Polish (`ScriptedOverlays.tsx`):** Renders `ExactRuleTitleCard`, `RuleCounterPill`, `SpeakerCaptions` (pausing automatically while cards are visible), `VignetteBloomOverlay`, and story HUDs (`SunsetClockWidget`, `FreezeCountdownRing`, `PixelThoughtBubble`, `HeightMeterWidget`, `FloatingCalloutText`, `ScreenSpaceBarsOverlay`).

### Step 6: Fast Still Verification & Full Video Render (`scripts/render_scripted_episodes.ts`)
1. **Type-Check:** `npx tsc --noEmit` ensures zero TypeScript errors.
2. **Pre-Render Visual Audit (`--stills`):** Renders 14 key frames per episode into `cache/<epId>/stills_grid.png` in seconds so camera angles, props, lighting, and UI spacing are verified visually before committing to full renders.
3. **Full Render:** Bundles via `@remotion/bundler` and renders `ScriptedEpisode` using ANGLE GPU WebGL (`1080×1920`, `30fps`, `h264`, `aac`, `crf 18`, `yuv420p`) into `output/`.

### Step 7: Automated QA Gate & Town Bible Update
Every rendered MP4 automatically passes 7 hard checks before completion:
- Resolution & codecs (`1080×1920 @ 30fps`, `h264/aac`)
- Duration (`45–75s`)
- Loudness (`-14 LUFS ± 1`, true peak `<= -0.5 dBTP`)
- Silence detection (`max gap <= 0.4s`)
- Hook delivery (`<= 2.0s`)
- Rule cards (`3` rules + `1` final rule)
- Audio/caption sync (`<= 2 frames` drift)

Finally, a full QA frame contact sheet is exported to `output/<epId>_qa_grid.png`, and all episode rules are recorded permanently in `story/town.json`.

---

## 4. Quick Commands Reference

```bash
# 1. Build/rebuild audio, Whisper captions, lipsync & master mix for all 4 scripted episodes
npx tsx scripts/build_episode_audio.ts

# 2. Fast visual still-frame QA contact sheets (before full rendering)
npx tsx scripts/render_scripted_episodes.ts --stills --ep=1,2,3,4

# 3. Render full 1080x1920 30fps MP4s + run QA Gate + update story/town.json
npx tsx scripts/render_scripted_episodes.ts --ep=1,2,3,4

# 4. Run the original generative single-rule episode pipeline
npm run make -- "In this town, if you tell a lie, you shrink by one inch."
```

## 5. Key Project Files & Outputs

- **Scripts & Timelines:** `story/episodes/ep1_cell_that_grew.json` – `ep4_shadow_that_stayed.json`, `story/cast.json`, `story/town.json`
- **Audio Engine:** `scripts/build_episode_audio.ts`, `audio/scripted_audio.py`, `audio/lipsync.py`
- **3D Kit & Episodes:** `scenes/scripted/ScriptedEpisodeComp.tsx`, `ScriptedCharacter.tsx`, `ScriptedLocations.tsx`, `KitVFX.tsx`, `ScriptedOverlays.tsx`, `scenes/scripted/episodes/Ep1Scene.tsx` – `Ep4Scene.tsx`
- **Renderer & QA:** `scripts/render_scripted_episodes.ts`, `scripts/qa.ts`, `scripts/score_video.ts`
- **Final 4 Rendered Videos:**
  - `output/ep1_the_cell_that_grew.mp4` (65.83s)
  - `output/ep2_the_five_second_sorry.mp4` (54.57s)
  - `output/ep3_the_laugh_that_lifts.mp4` (64.38s)
  - `output/ep4_the_shadow_that_stayed.mp4` (56.11s)
