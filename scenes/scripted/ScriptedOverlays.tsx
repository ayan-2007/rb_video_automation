import React, { useMemo } from 'react';
import { loadFont as loadMontserrat } from '@remotion/google-fonts/Montserrat';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { WordTimestamp } from '../../captions/timing';
import type { ResolvedCard, RuleCounterEvent } from './types';

const { fontFamily: montserratFamily } = loadMontserrat('normal', {
  weights: ['700', '800', '900'],
  subsets: ['latin'],
});

/**
 * GLOBAL CONVENTION — EXACT RULE TITLE CARD:
 * - Rounded rectangle 940x360 centered at x=540, y=620
 * - Fill rgba(10,10,30,0.85), 8px border #FFD93D
 * - Top label "TOWN RULE #N" in 56px, rule text in 72px ExtraBlack white (auto-fitted cleanly) with key words in #FFD93D
 * - Slam in from scale 1.6 -> 0.94 -> 1.0 over 8 frames
 * - Holds until narrator finishes rule + 10 frames; exits scale 0.9 & fade over 6 frames
 * - Dims scene to 60% behind it
 */
export const ExactRuleTitleCard: React.FC<{
  cards: ResolvedCard[];
}> = ({ cards }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeSec = frame / fps;

  const active = cards.find((c) => timeSec >= c.startSec && timeSec <= c.exitEndSec);
  if (!active) return null;

  const ageFrames = (timeSec - active.startSec) * fps;
  const holdFrames = (active.holdEndSec - active.startSec) * fps;
  const totalFrames = (active.exitEndSec - active.startSec) * fps;

  let scale = 1.0;
  let opacity = 1.0;

  if (ageFrames < 5) {
    scale = interpolate(ageFrames, [0, 5], [1.6, 0.94], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    opacity = interpolate(ageFrames, [0, 2], [0.25, 1.0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  } else if (ageFrames < 8) {
    scale = interpolate(ageFrames, [5, 8], [0.94, 1.0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  } else if (ageFrames > holdFrames) {
    const exitP = Math.min(1, (ageFrames - holdFrames) / Math.max(1, totalFrames - holdFrames));
    scale = 1.0 - exitP * 0.10; // 1.0 -> 0.9
    opacity = 1.0 - exitP;
  }

  // Highlight key words in #FFD93D cleanly
  const keySet = new Set(active.keys.map((k) => k.toUpperCase().replace(/[^A-Z0-9]/g, '')));
  const words = active.text.split(/\s+/);
  const charCount = active.text.length;
  // Default 72px per spec; gently scales down only for long rules so 940x360 box NEVER clips!
  const fontSize = charCount <= 28 ? 72 : charCount <= 44 ? 62 : charCount <= 60 ? 54 : 48;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 70 }}>
      {/* Dim scene to 60% behind card */}
      <AbsoluteFill
        style={{
          backgroundColor: `rgba(0, 0, 0, ${0.40 * opacity})`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 540 - 470,
          top: 620 - 180,
          width: 940,
          height: 360,
          borderRadius: 28,
          backgroundColor: 'rgba(10, 10, 30, 0.85)',
          border: '8px solid #FFD93D',
          boxShadow: '0 0 48px rgba(255, 217, 61, 0.45), 0 18px 40px rgba(0,0,0,0.72)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '22px 42px',
          boxSizing: 'border-box',
          transform: `scale(${scale})`,
          opacity,
          gap: 14,
        }}
      >
        <div
          style={{
            fontFamily: montserratFamily,
            fontWeight: 900,
            fontSize: 56,
            lineHeight: 1.05,
            color: '#FFD93D',
            letterSpacing: 3,
            textTransform: 'uppercase',
            textShadow: '0 4px 12px rgba(0,0,0,0.65)',
          }}
        >
          {active.label}
        </div>
        <div
          style={{
            fontFamily: montserratFamily,
            fontWeight: 900,
            fontSize,
            lineHeight: 1.12,
            color: '#FFFFFF',
            textAlign: 'center',
            textShadow: '0 5px 14px rgba(0,0,0,0.75)',
          }}
        >
          {words.map((w, i) => {
            const clean = w.toUpperCase().replace(/[^A-Z0-9]/g, '');
            const isKey = keySet.has(clean);
            return (
              <React.Fragment key={i}>
                <span style={{ color: isKey ? '#FFD93D' : '#FFFFFF' }}>{w}</span>
                {i < words.length - 1 ? ' ' : ''}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Computes the 6px screen shake offset for 6 frames whenever a rule card slams in!
 */
export function computeCardShakeOffset(cards: ResolvedCard[], timeSec: number, fps: number): [number, number] {
  for (const c of cards) {
    const f = (timeSec - c.startSec) * fps;
    if (f >= 0 && f < 6) {
      const decay = 1 - f / 6;
      const dx = Math.sin(f * 3.1) * 6 * decay;
      const dy = Math.cos(f * 3.9) * 6 * decay;
      return [dx, dy];
    }
  }
  return [0, 0];
}

/**
 * GLOBAL CONVENTION — RULE COUNTER PILL:
 * Pill centered at x=900, y=280, text "RULE n/3", pops scale 1.3 -> 1.0 over 6 frames on change!
 */
export const RuleCounterPill: React.FC<{
  events: RuleCounterEvent[];
}> = ({ events }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeSec = frame / fps;

  let current: RuleCounterEvent | null = null;
  for (const ev of events) {
    if (timeSec >= ev.atSec) current = ev;
  }
  if (!current) return null;

  const ageF = (timeSec - current.atSec) * fps;
  const scale = ageF < 6 ? interpolate(ageF, [0, 6], [1.3, 1.0], { extrapolateRight: 'clamp' }) : 1.0;

  return (
    <div
      style={{
        position: 'absolute',
        left: 900,
        top: 280,
        transform: `translate(-50%, -50%) scale(${scale})`,
        backgroundColor: 'rgba(10, 10, 30, 0.88)',
        border: '5px solid #FFD93D',
        borderRadius: 999,
        padding: '10px 26px',
        boxShadow: '0 6px 18px rgba(0,0,0,0.55)',
        zIndex: 60,
        pointerEvents: 'none',
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{
          fontFamily: montserratFamily,
          fontWeight: 900,
          fontSize: 32,
          color: '#FFD93D',
          letterSpacing: 1.5,
        }}
      >
        RULE {current.count}/3
      </span>
    </div>
  );
};

/**
 * GLOBAL CONVENTION — SPEAKER-COLORED WORD-BY-WORD CAPTIONS:
 * - Lower-middle safe zone (y 1100-1520, centered at y=1320)
 * - Exact per-speaker colors (Narrator white, Newcomer #4DD2FF, Kid #FF7AC6, Grandma #FFB86B,
 *   Mayor #B28DFF, Officer #6BFF9E, Shopkeeper #FFE14D, Keeper #FF5C5C)
 * - PAUSES automatically while any Rule Title Card is up!
 */
export const SpeakerCaptions: React.FC<{
  words: WordTimestamp[];
  cards: ResolvedCard[];
}> = ({ words, cards }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeSec = frame / fps;

  const chunks = useMemo(() => {
    const out: Array<{ items: WordTimestamp[]; startSec: number; endSec: number }> = [];
    let i = 0;
    while (i < words.length) {
      const first = words[i];
      const group: WordTimestamp[] = [first];
      i++;
      // Pair up to 2 short words from the same dialogue line without crossing sentence breaks
      if (
        i < words.length &&
        words[i].lineId === first.lineId &&
        !first.sentenceBreakAfter &&
        first.word.length + words[i].word.length <= 13
      ) {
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

  // Pause captions while any Rule Title Card is visible (placed AFTER all hooks!)
  const cardUp = cards.some((c) => timeSec >= c.startSec && timeSec <= c.exitEndSec);
  if (cardUp) return null;

  const activeChunk = chunks.find((c) => timeSec >= c.startSec && timeSec <= c.endSec);
  if (!activeChunk) return null;

  return (
    <div
      style={{
        position: 'absolute',
        top: 1300,
        left: 110,
        right: 110,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        flexWrap: 'nowrap',
        columnGap: 28,
        zIndex: 55,
        pointerEvents: 'none',
      }}
    >
      {activeChunk.items.map((w, idx) => {
        const isActive = timeSec >= w.startSec && timeSec <= w.endSec + 0.04;
        const ageF = Math.max(0, (timeSec - w.startSec) * fps);
        const pop = isActive
          ? spring({ frame: ageF, fps, config: { damping: 14, stiffness: 380, mass: 0.42 } })
          : 0;
        const scale = isActive ? 0.94 + pop * 0.16 : 0.98;
        const color = isActive ? w.color : '#EAF0F6';

        return (
          <span
            key={`${w.lineId}_${w.startSec}_${idx}`}
            style={{
              fontFamily: montserratFamily,
              fontWeight: 900,
              fontSize: w.emphasis ? 80 : 72,
              lineHeight: 1.06,
              color,
              transform: `scale(${scale})`,
              display: 'inline-block',
              whiteSpace: 'nowrap',
              WebkitTextStroke: '11px #080A10',
              paintOrder: 'stroke fill',
              textShadow: '0 8px 0 #080A10, 0 14px 28px rgba(0,0,0,0.65)',
            }}
          >
            {w.word}
          </span>
        );
      })}
    </div>
  );
};

/**
 * STORY 1 WIDGET: Sunset Clock Widget at top-left (x=140, y=280)
 */
export const SunsetClockWidget: React.FC<{
  visible: boolean;
  /** 1.0 = 10:00 remaining, 0.0 = 0:00 (red flash!) */
  remaining: number;
  timeSec: number;
}> = ({ visible, remaining, timeSec }) => {
  if (!visible) return null;
  const r = Math.max(0, Math.min(1, remaining));
  const isZero = r <= 0.005;
  const flash = isZero ? (Math.sin(timeSec * 14) > 0 ? '#FF3B30' : '#FF8A80') : '#FF9F1C';
  const mins = Math.ceil(r * 10);
  const label = isZero ? '0:00' : `SUNSET IN ${mins} MIN`;

  return (
    <div
      style={{
        position: 'absolute',
        left: 60,
        top: 240,
        width: 340,
        backgroundColor: 'rgba(10, 10, 30, 0.88)',
        border: `5px solid ${flash}`,
        borderRadius: 20,
        padding: '12px 20px',
        boxShadow: isZero ? '0 0 28px rgba(255,59,48,0.6)' : '0 6px 18px rgba(0,0,0,0.55)',
        zIndex: 60,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          fontFamily: montserratFamily,
          fontWeight: 900,
          fontSize: isZero ? 34 : 24,
          color: isZero ? flash : '#FFE08A',
          letterSpacing: 1.2,
          textAlign: 'center',
          marginBottom: 8,
        }}
      >
        {label}
      </div>
      <div
        style={{
          width: '100%',
          height: 14,
          borderRadius: 999,
          backgroundColor: 'rgba(255,255,255,0.16)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${r * 100}%`,
            height: '100%',
            background: isZero ? '#FF3B30' : 'linear-gradient(90deg, #FF5E3A, #FFB703)',
            borderRadius: 999,
          }}
        />
      </div>
    </div>
  );
};

/**
 * STORY 2 WIDGET: Freeze Countdown Ring (5-4-3-2-1) at x=540, y=420 draining clockwise!
 */
export const FreezeCountdownRing: React.FC<{
  visible: boolean;
  /** Seconds remaining (5.0 -> 0.0) */
  secondsLeft: number;
  gold?: boolean;
}> = ({ visible, secondsLeft, gold = false }) => {
  if (!visible) return null;
  const clamped = Math.max(0, Math.min(5, secondsLeft));
  const displayNum = Math.max(1, Math.min(5, Math.ceil(clamped)));
  const frac = clamped / 5;
  const r = 82;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - frac);
  const strokeCol = gold ? '#FFD93D' : '#FFFFFF';
  const glowCol = gold ? 'rgba(255, 217, 61, 0.65)' : 'rgba(125, 211, 252, 0.7)';

  return (
    <div
      style={{
        position: 'absolute',
        left: 540,
        top: 420,
        transform: 'translate(-50%, -50%)',
        width: 210,
        height: 210,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 62,
        pointerEvents: 'none',
        filter: `drop-shadow(0 0 18px ${glowCol})`,
      }}
    >
      <svg width="210" height="210" viewBox="0 0 210 210" style={{ position: 'absolute', transform: 'rotate(-90deg)' }}>
        <circle cx="105" cy="105" r={r} fill="rgba(10, 14, 30, 0.72)" stroke="rgba(255,255,255,0.22)" strokeWidth="14" />
        <circle
          cx="105"
          cy="105"
          r={r}
          fill="none"
          stroke={strokeCol}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <span
        style={{
          fontFamily: montserratFamily,
          fontWeight: 900,
          fontSize: 92,
          color: strokeCol,
          textShadow: '0 6px 14px rgba(0,0,0,0.75)',
        }}
      >
        {displayNum}
      </span>
    </div>
  );
};

/**
 * STORY 2 WIDGET: Pixel-style Thought Bubble with 24 chars/sec typewriter effect!
 */
export const PixelThoughtBubble: React.FC<{
  visible: boolean;
  text: string;
  ageSec: number;
  x: number;
  y: number;
  accent?: string;
}> = ({ visible, text, ageSec, x, y, accent = '#FFFFFF' }) => {
  if (!visible || ageSec < 0) return null;
  const chars = Math.min(text.length, Math.floor(ageSec * 24));
  const shown = text.slice(0, chars);
  if (shown.length === 0) return null;

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: 'translate(-50%, -50%)',
        maxWidth: 430,
        backgroundColor: 'rgba(250, 252, 255, 0.96)',
        border: `6px solid #121624`,
        boxShadow: `6px 6px 0 #121624, 0 0 22px ${accent}55`,
        padding: '16px 24px',
        zIndex: 63,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          fontFamily: '"Courier New", monospace',
          fontWeight: 900,
          fontSize: 32,
          lineHeight: 1.2,
          color: '#121624',
          textAlign: 'center',
        }}
      >
        {shown}
      </div>
      {/* Pixel thought dots below bubble */}
      <div style={{ position: 'absolute', bottom: -22, left: '50%', transform: 'translateX(-50%)', width: 16, height: 16, backgroundColor: '#FFFFFF', border: '4px solid #121624' }} />
      <div style={{ position: 'absolute', bottom: -40, left: '50%', transform: 'translateX(-50%)', width: 11, height: 11, backgroundColor: '#FFFFFF', border: '3px solid #121624' }} />
    </div>
  );
};

/**
 * STORY 3 WIDGET: Vertical Height Meter on left edge (x=70, y=500..1500)
 */
export interface HeightMarker {
  label: string;
  height: number; // -1..10
  color: string;
  glow?: string;
}

export const HeightMeterWidget: React.FC<{
  visible: boolean;
  markers: HeightMarker[];
}> = ({ visible, markers }) => {
  if (!visible) return null;
  const topY = 500;
  const botY = 1500;
  const minH = -1;
  const maxH = 10;
  const hToY = (h: number) => {
    const clamped = Math.max(minH, Math.min(maxH, h));
    return botY - ((clamped - minH) / (maxH - minH)) * (botY - topY);
  };

  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: 220, height: 1920, pointerEvents: 'none', zIndex: 60 }}>
      {/* Track Bar centered at x=70 */}
      <div
        style={{
          position: 'absolute',
          left: 60,
          top: topY,
          width: 20,
          height: botY - topY,
          borderRadius: 999,
          backgroundColor: 'rgba(10, 14, 30, 0.80)',
          border: '4px solid rgba(255,255,255,0.55)',
          boxShadow: '0 4px 16px rgba(0,0,0,0.5)',
        }}
      />
      {/* Ground (0m) tick */}
      <div
        style={{
          position: 'absolute',
          left: 44,
          top: hToY(0) - 2,
          width: 52,
          height: 5,
          backgroundColor: '#FFD93D',
        }}
      />
      {/* Altitude labels */}
      {[9, 6, 3, 0].map((v) => (
        <div
          key={v}
          style={{
            position: 'absolute',
            left: 16,
            top: hToY(v) - 13,
            fontFamily: montserratFamily,
            fontWeight: 900,
            fontSize: 22,
            color: v === 9 ? '#FF5C5C' : '#FFFFFF',
            textShadow: '0 2px 6px rgba(0,0,0,0.9)',
          }}
        >
          {v}
        </div>
      ))}
      {/* Character Markers */}
      {markers.map((m, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: 90,
            top: hToY(m.height) - 22,
            backgroundColor: m.color,
            border: '4px solid #0B0E18',
            borderRadius: 12,
            padding: '4px 14px',
            boxShadow: m.glow ? `0 0 22px ${m.glow}` : '0 4px 10px rgba(0,0,0,0.6)',
            whiteSpace: 'nowrap',
          }}
        >
          <span style={{ fontFamily: montserratFamily, fontWeight: 900, fontSize: 22, color: '#0B0E18' }}>
            {m.label} {m.height.toFixed(1)}
          </span>
        </div>
      ))}
    </div>
  );
};

/**
 * STORY 3 CALLOUT: "LAUGH + CRY = LAND" floating banner
 */
export const FloatingCalloutText: React.FC<{ visible: boolean; text: string }> = ({ visible, text }) => {
  if (!visible) return null;
  return (
    <div
      style={{
        position: 'absolute',
        top: 410,
        left: 0,
        right: 0,
        display: 'flex',
        justifyContent: 'center',
        zIndex: 62,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          fontFamily: montserratFamily,
          fontWeight: 900,
          fontSize: 54,
          color: '#FFD93D',
          backgroundColor: 'rgba(10, 14, 30, 0.82)',
          border: '5px solid #FFD93D',
          borderRadius: 20,
          padding: '12px 34px',
          boxShadow: '0 0 32px rgba(255, 217, 61, 0.45)',
        }}
      >
        {text}
      </div>
    </div>
  );
};

/**
 * STORY 1 S7: Screen-Space Jail Bars rising right across the viewer's lens!
 */
export const ScreenSpaceBarsOverlay: React.FC<{ progress: number }> = ({ progress }) => {
  const p = Math.max(0, Math.min(1, progress));
  if (p <= 0.005) return null;
  const barCount = 7;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 66 }}>
      {Array.from({ length: barCount }).map((_, i) => {
        const barP = Math.max(0, Math.min(1, (p - i * 0.06) / 0.58));
        const translateY = (1 - barP) * 1950;
        const leftPct = 8 + (i / (barCount - 1)) * 84;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: `${leftPct}%`,
              top: 0,
              width: 44,
              height: 1920,
              transform: `translate(-50%, ${translateY}px)`,
              background: 'linear-gradient(90deg, #C89B3C 0%, #FFE08A 45%, #FFF4CC 58%, #B0802A 100%)',
              boxShadow: '0 0 32px rgba(255, 224, 138, 0.65), 8px 0 16px rgba(0,0,0,0.6)',
              borderRadius: 8,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/**
 * GLOBAL CONVENTION: Vignette 0.35 + Bloom 0.40 polish overlay
 */
export const VignetteBloomOverlay: React.FC<{
  bloomTint?: string;
  bloomStrength?: number;
  vignetteStrength?: number;
}> = ({ bloomTint = '#FFE4A3', bloomStrength = 0.4, vignetteStrength = 0.35 }) => (
  <>
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% 42%, ${bloomTint} 0%, transparent 64%)`,
        opacity: bloomStrength * 0.42,
        mixBlendMode: 'screen',
        pointerEvents: 'none',
        zIndex: 45,
      }}
    />
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% 50%, transparent 52%, rgba(4, 6, 14, ${vignetteStrength}) 100%)`,
        pointerEvents: 'none',
        zIndex: 46,
      }}
    />
  </>
);
