# In This Town — how to make a new episode (fast path)

Follow `workflow.md` for format/quality standards, with these overrides from the user (2026-11-29):

## Creative rules (user's latest direction — these win over workflow.md's 3-card format)
- **ONE rule per episode.** The whole story revolves around that single rule (or a "Once upon a time in this town…" event and its aftermath). No 3-rule structure.
- **No rule title cards / RULE n/3 pill.** Don't set `card` on lines or `finalCard` on marks. Captions carry it.
- **Hook = a character speaking something intriguing within 0.2s** (not the narrator, not a card). The narrator states the rule right after.
- **Tone: suspense and/or emotional**, with a twist and a loop ending (last beat re-opens the mystery).
- **Music must match the beat and never sound like a kids' channel.** Use only the cinematic moods from `audio/scripted_audio.py` `render_cine`: `cine_suspense`, `cine_build`, `cine_void` (silence drop), `cine_climax`, `cine_emotional`, `cine_swell`, `cine_dawn`. Don't use pizzicato / music_box / panic_playful / playful.
- **A unique world every episode.** Build a new location in `scenes/scripted/worlds/` (see `FrostmereBridge.tsx`). Don't reuse TownSquare/MainStreet/Park as the main set.
- **Audio mix (from @elii.rbl reference, see `references/elii_food_banned_analysis.md`):** dark quiet bed ~25 dB under narration, up at escalation, full in voice-free montages (impacts ~1/s), end minor→major (`cine_emotional` → `cine_dawn`/`cine_swell`). Put `"drop": true` on 3–5 key lines (music goes silent 0.7s before). Master −16 LUFS, heavily compressed.
- Pacing: global `PACE = 0.9` and 0.08s line gaps in `build_episode_audio.ts`. Keep shots ≤3s.
- **Voice = natural neural prosody** (edge-tts `--rate/--pitch`, no rubberband pitch shift). Never robotic.
- **No tear effects** (SlowMoTears3D) ever. No caps: `hide={[...]}` + `hair={{style,color}}` + `palette` so every video has a fresh cast.
- Use `shotKit.tsx` (face/shot/useTimeline/transitions/EpisodeCanvas) and `worlds/weatherKit.tsx` (Precip/Ocean/lightning). `face()` distance ×1.6 = chest-up close-up; check stills for cameras inside heads/walls.

## Steps
1. `story/episodes/epN_<slug>.json` (copy `ep6_dont_turn_around.json`). Only use SFX names from `synth_sfx` in `audio/scripted_audio.py`. Check `story/town.json` pastRules.
2. `scenes/scripted/worlds/<World>.tsx` + `scenes/scripted/episodes/EpNScene.tsx` (copy Ep6Scene: `face()`/`shot()` helpers).
   Scale: Milo/Sam ~2.3 tall, face y≈2.0; Toby face y≈1.45. Close-ups ≈2.3 away, ECU ≈1.8 at fov 30.
3. Register in `ScriptedEpisodeComp.tsx` (import, EPISODE_CAST_IDS, render line) and `EPISODES` in `scripts/render_scripted_episodes.ts`. New speakers need `SPEAKER_VOICE_SPECS` + `SPEAKER_CAPTION_COLORS` in `scenes/scripted/types.ts`.
4. From Bash (C: is nearly full, so put temp files on D:): `export TEMP='D:\pipeline\cache\tmp' TMP='D:\pipeline\cache\tmp'`
   - `npx tsx scripts/render_scripted_episodes.ts --ep=N --rebuild-audio --stills` → look at `cache/<id>/stills_grid.png`, fix framing
   - `npx tsx scripts/render_scripted_episodes.ts --ep=N` → `output/`

Single voice: set `"singleVoice": "narrator"` in the episode JSON to have every line spoken in one consistent voice (the user preferred this). Per-episode outfits: pass `palette` (material name -> hex) and `props={["scarf"]}` to ScriptedCharacter so the cast looks different each episode. Walking: move characters about 0.9–1.1 units/s and lock wide shots so the background visibly moves.
Voices: edge-tts + rubberband (`SPEAKER_VOICE_SPECS`). Milo = `en-US-AndrewNeural` (the Multilingual variant randomly rejects lines). TTS retries 6x and refuses the robotic SAPI fallback.
The user does QA themselves: one stills pass for framing, then render and hand over the mp4.
