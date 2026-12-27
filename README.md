<p><img src=".github/banner.svg" width="100%" alt="In This Town: one rule in, one finished short out"></p>

Give it a rule. It writes the story, casts the town, builds the 3D scenes, records the voices, adds the captions and hands you a vertical video.

```bash
npm run make -- "In this town, if you tell a lie, you shrink by one inch."
```

Leave the rule out and it invents one.

**The town of Bramblebrook:** 11 residents · 12 places · 12 strange consequences, from *shrink* to *your shadow runs away*

## Set it up

You need Node.js, Python and FFmpeg. Blender is optional.

```bash
git clone https://github.com/ayan-2007/rb_video_automation.git
cd rb_video_automation
npm install
npm run world-kit      # preview the whole town
```

**Built with** Remotion, Three.js, edge-tts and Whisper.

[Add your own characters, places and effects](docs/GUIDE.md)
