import React, { useMemo } from 'react';
import { loadFont as loadMontserrat } from '@remotion/google-fonts/Montserrat';
import { loadFont as loadLuckiestGuy } from '@remotion/google-fonts/LuckiestGuy';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { PIPELINE_CONFIG } from '../config/config';
import type { WordTimestamp } from './timing';

const { fontFamily: montserratFamily } = loadMontserrat('normal', {
  weights: ['800', '900'],
  subsets: ['latin'],
});

const { fontFamily: luckiestFamily } = loadLuckiestGuy('normal', {
  weights: ['400'],
  subsets: ['latin'],
});

/**
 * Branded <1.25s Intro Sting: Clock-Key Town Emblem + "IN THIS TOWN..." slam.
 */
export const BrandedIntroSting: React.FC<{ townName: string }> = ({ townName }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const stingFrames = Math.round(PIPELINE_CONFIG.brand.stingDurationSec * fps);
  if (stingFrames <= 0 || frame >= stingFrames) return null;

  const slam = spring({
    frame,
    fps,
    config: { damping: 12, stiffness: 260, mass: 0.65 },
  });
  const fadeOut = interpolate(frame, [stingFrames - 7, stingFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        background: 'radial-gradient(circle at 50% 44%, #243356 0%, #0E121D 78%)',
        justifyContent: 'center',
        alignItems: 'center',
        opacity: fadeOut,
        zIndex: 60,
      }}
    >
      <div
        style={{
          transform: `scale(${0.5 + slam * 0.5})`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 20,
        }}
      >
        <div
          style={{
            width: 164,
            height: 164,
            borderRadius: '50%',
            backgroundColor: '#121623',
            border: '11px solid #FFE14D',
            boxShadow: '0 0 42px rgba(255,225,77,0.5), 0 10px 0 #090B12',
            position: 'relative',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <div
            style={{
              width: 11,
              height: 54,
              backgroundColor: '#FFE14D',
              borderRadius: 6,
              position: 'absolute',
              top: 30,
            }}
          />
          <div
            style={{
              width: 44,
              height: 11,
              backgroundColor: '#FF4757',
              borderRadius: 6,
              position: 'absolute',
              right: 32,
            }}
          />
        </div>

        <div
          style={{
            fontFamily: luckiestFamily,
            fontSize: 94,
            color: '#FFE14D',
            letterSpacing: 4,
            textAlign: 'center',
            WebkitTextStroke: '14px #0B0D14',
            paintOrder: 'stroke fill',
            textShadow: '0 10px 0 #0B0D14',
          }}
        >
          {PIPELINE_CONFIG.brand.seriesName}
        </div>

        <div
          style={{
            fontFamily: montserratFamily,
            fontWeight: 900,
            fontSize: 32,
            color: '#FFFFFF',
            backgroundColor: '#FF4757',
            padding: '9px 28px',
            borderRadius: 14,
            border: '5px solid #0B0D14',
            letterSpacing: 3,
            boxShadow: '0 6px 0 #0B0D14',
          }}
        >
          {townName.toUpperCase()}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Clean minimal Rule Hook Banner at opening (only shows the core rule text briefly
 * over the live 3D scene without cluttering the frame).
 */
export const RuleTitleCard: React.FC<{
  ruleNumber: number;
  ruleText: string;
  localFrame: number;
}> = ({ ruleNumber, localFrame }) => {
  const { fps } = useVideoConfig();
  const cardDuration = Math.round(3.0 * fps);
  if (localFrame < 0 || localFrame > cardDuration) return null;

  const enter = spring({
    frame: localFrame,
    fps,
    config: { damping: 14, stiffness: 260, mass: 0.65 },
  });
  const exit = interpolate(localFrame, [cardDuration - 7, cardDuration], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Compact top-left badge mirroring the top-right HUD so the host's face is 100% unobstructed!
  return (
    <div
      style={{
        position: 'absolute',
        top: PIPELINE_CONFIG.captions.ruleCounterY,
        left: PIPELINE_CONFIG.captions.safeMarginX,
        backgroundColor: 'rgba(14, 18, 28, 0.90)',
        border: '4px solid #FF4757',
        borderRadius: 16,
        padding: '10px 22px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 2,
        transform: `scale(${0.75 + enter * 0.25})`,
        opacity: exit,
        boxShadow: '0 6px 0 rgba(0,0,0,0.65)',
        zIndex: 42,
        pointerEvents: 'none',
      }}
    >
      <span
        style={{
          fontFamily: montserratFamily,
          fontWeight: 800,
          fontSize: 18,
          color: '#FFB3BA',
          letterSpacing: 2,
        }}
      >
        TOWN LAW
      </span>
      <span
        style={{
          fontFamily: montserratFamily,
          fontWeight: 900,
          fontSize: 32,
          color: '#FFE14D',
          letterSpacing: 1,
        }}
      >
        RULE #{ruleNumber}
      </span>
    </div>
  );
};

/**
 * Dynamic Single-Rule Story Tracker HUD (e.g. "MILO'S HEIGHT: 0'6\""),
 * positioned strictly inside top-right safe zone (below 250px, 150px margin).
 */
export const StoryStatusHUD: React.FC<{
  label?: string;
  value?: string;
}> = ({ label, value }) => {
  if (!label || !value) return null;
  const isDanger =
    value.includes(`0'6"`) ||
    value.includes(`0'3"`) ||
    value.includes('35 FT') ||
    value.includes('4 FT') ||
    value.includes('2 FT') ||
    value.includes('1 FT') ||
    value.includes('STORM') ||
    value.includes('THUNDER') ||
    value.includes('GRAY') ||
    value.includes('FADING') ||
    value.includes('ESCAPED') ||
    value.includes('10 SECONDS') ||
    value.includes('ALLEY');
  return (
    <div
      style={{
        position: 'absolute',
        top: PIPELINE_CONFIG.captions.ruleCounterY,
        right: PIPELINE_CONFIG.captions.safeMarginX,
        backgroundColor: 'rgba(14, 18, 28, 0.90)',
        border: `4px solid ${isDanger ? '#FF4757' : '#FFE14D'}`,
        borderRadius: 16,
        padding: '10px 22px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        gap: 2,
        boxShadow: '0 6px 0 rgba(0,0,0,0.65)',
        zIndex: 40,
      }}
    >
      <span
        style={{
          fontFamily: montserratFamily,
          fontWeight: 800,
          fontSize: 18,
          color: '#B8C4D8',
          letterSpacing: 2,
        }}
      >
        {label}
      </span>
      <span
        style={{
          fontFamily: montserratFamily,
          fontWeight: 900,
          fontSize: 34,
          color: isDanger ? '#FF5E6C' : '#FFE14D',
          letterSpacing: 1,
        }}
      >
        {value}
      </span>
    </div>
  );
};

/**
 * Crisp Viral Short-Form Word-by-Word Captions:
 * - Max 2 short words (or 1 bold impact word on long/emphasized words)
 * - NEVER fuses words across sentence boundaries
 * - Clean white fill + bold yellow/red accent on active/emphasized words
 * - Generous spacing & clean 10px outline, strictly inside safe zone
 */
export const WordCaptions: React.FC<{ words: WordTimestamp[] }> = ({ words }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeSec = frame / fps;

  const chunks = useMemo(() => {
    const out: Array<{
      items: WordTimestamp[];
      startSec: number;
      endSec: number;
    }> = [];

    let i = 0;
    while (i < words.length) {
      const first = words[i];
      const group: WordTimestamp[] = [first];
      i++;

      // Pair at most 2 short words when neither ends a sentence & neither is a huge power word
      const canPair =
        i < words.length &&
        words[i].lineId === first.lineId &&
        !first.sentenceBreakAfter &&
        !first.emphasis &&
        !words[i].emphasis &&
        first.word.length + words[i].word.length <= 11;

      if (canPair) {
        group.push(words[i]);
        i++;
      }

      out.push({
        items: group,
        startSec: group[0].startSec,
        endSec: group[group.length - 1].endSec + 0.04,
      });
    }
    return out;
  }, [words]);

  const activeChunk = chunks.find((c) => timeSec >= c.startSec && timeSec <= c.endSec);
  if (!activeChunk) return null;

  return (
    <div
      style={{
        position: 'absolute',
        top: 1235,
        left: PIPELINE_CONFIG.captions.safeMarginX,
        right: PIPELINE_CONFIG.captions.safeMarginX,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        flexWrap: 'nowrap',
        columnGap: 32,
        zIndex: 50,
        pointerEvents: 'none',
      }}
    >
      {activeChunk.items.map((w, idx) => {
        const isActive = timeSec >= w.startSec && timeSec <= w.endSec + 0.04;
        const wordAgeFrames = Math.max(0, (timeSec - w.startSec) * fps);
        const pop = isActive
          ? spring({
              frame: wordAgeFrames,
              fps,
              config: { damping: 14, stiffness: 360, mass: 0.45 },
            })
          : 0;
        const scale = isActive ? 0.94 + pop * 0.16 : 0.98;
        const textColor = w.emphasis
          ? '#FFE14D'
          : isActive
          ? '#FFFFFF'
          : '#E8EEF5';

        return (
          <span
            key={`${w.lineId}_${w.startSec}_${idx}`}
            style={{
              fontFamily: montserratFamily,
              fontWeight: 900,
              fontSize: w.emphasis ? 84 : 76,
              lineHeight: 1.06,
              color: textColor,
              transform: `scale(${scale})`,
              display: 'inline-block',
              whiteSpace: 'nowrap',
              WebkitTextStroke: '11px #080A10',
              paintOrder: 'stroke fill',
              textShadow: '0 8px 0 #080A10, 0 14px 26px rgba(0,0,0,0.6)',
              letterSpacing: 0.5,
            }}
          >
            {w.word}
          </span>
        );
      })}
    </div>
  );
};
