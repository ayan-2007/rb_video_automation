import React, { useEffect, useMemo, useState } from 'react';
import {
  AbsoluteFill,
  Audio,
  continueRender,
  delayRender,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {
  areBlenderAssetsReady,
  preloadBlenderCharacters,
} from '../components/BlockyCharacter';
import { Ep1Scene } from './episodes/Ep1Scene';
import { Ep2Scene } from './episodes/Ep2Scene';
import { Ep3Scene } from './episodes/Ep3Scene';
import { Ep4Scene } from './episodes/Ep4Scene';
import { Ep5Scene } from './episodes/Ep5Scene';
import { Ep6Scene } from './episodes/Ep6Scene';
import { Ep7Scene } from './episodes/Ep7Scene';
import { Ep8Scene } from './episodes/Ep8Scene';
import { Ep9Scene } from './episodes/Ep9Scene';
import { Ep10Scene } from './episodes/Ep10Scene';
import { Ep11Scene } from './episodes/Ep11Scene';
import {
  computeCardShakeOffset,
  ExactRuleTitleCard,
  RuleCounterPill,
  SpeakerCaptions,
  VignetteBloomOverlay,
} from './ScriptedOverlays';
import type { CharMouthState, ResolvedEpisode } from './types';

export interface ScriptedEpisodeCompProps {
  episode: ResolvedEpisode;
}

const EPISODE_CAST_IDS: Record<number, string[]> = {
  1: ['milo', 'grandma_dot', 'officer_pip', 'mayor_bramble'],
  2: ['milo', 'clara', 'officer_pip'],
  3: ['milo', 'toby', 'grandma_dot'],
  4: ['milo', 'toby', 'the_architect', 'clara', 'chef_bruno', 'ms_maple'],
  6: ['milo', 'toby', 'sam'],
  7: ['barnabas', 'sam', 'officer_pip'],
  8: ['toby', 'clara', 'mayor_bramble'],
  9: ['milo', 'chef_bruno'],
  10: ['sam', 'clara'],
  11: ['toby', 'mayor_bramble', 'officer_pip', 'barnabas'],
  5: ['milo', 'grandma_dot', 'clara', 'chef_bruno', 'mayor_bramble', 'ms_maple'],
};

export const ScriptedEpisodeComp: React.FC<ScriptedEpisodeCompProps> = ({ episode }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const timeSec = frame / fps;

  const castIds = useMemo(() => EPISODE_CAST_IDS[episode.number] ?? ['milo'], [episode.number]);
  const [ready, setReady] = useState(() => areBlenderAssetsReady(castIds));

  useEffect(() => {
    if (areBlenderAssetsReady(castIds)) {
      setReady(true);
      return;
    }
    let cancelled = false;
    const handle = delayRender(`Preloading GLB rigs for Ep ${episode.number}`);
    preloadBlenderCharacters(castIds)
      .then(() => {
        if (!cancelled) setReady(true);
        continueRender(handle);
      })
      .catch((err) => {
        console.error('[ScriptedEpisodeComp] preload error:', err);
        if (!cancelled) setReady(true);
        continueRender(handle);
      });
    return () => {
      cancelled = true;
    };
  }, [castIds, episode.number]);

  const lipsyncChars: Record<string, CharMouthState> =
    episode.lipsyncFrames && episode.lipsyncFrames.length > 0
      ? episode.lipsyncFrames[Math.min(frame, episode.lipsyncFrames.length - 1)]?.chars ?? {}
      : {};

  // 6px screen shake for 6 frames whenever any Rule Title Card slams in!
  const [shakeX, shakeY] = computeCardShakeOffset(episode.cards, timeSec, fps);

  const renderProps = {
    episode,
    timeSec,
    frame,
    width,
    height,
    lipsyncChars,
  };

  return (
    <AbsoluteFill style={{ backgroundColor: '#0A0D18', overflow: 'hidden' }}>
      {episode.audioFileName && <Audio src={staticFile(episode.audioFileName)} />}

      <AbsoluteFill
        style={{
          transform: shakeX !== 0 || shakeY !== 0 ? `translate(${shakeX.toFixed(1)}px, ${shakeY.toFixed(1)}px)` : 'none',
        }}
      >
        {ready && episode.number === 1 && <Ep1Scene {...renderProps} />}
        {ready && episode.number === 2 && <Ep2Scene {...renderProps} />}
        {ready && episode.number === 3 && <Ep3Scene {...renderProps} />}
        {ready && episode.number === 4 && <Ep4Scene {...renderProps} />}
        {ready && episode.number === 5 && <Ep5Scene {...renderProps} />}
        {ready && episode.number === 6 && <Ep6Scene {...renderProps} />}
        {ready && episode.number === 7 && <Ep7Scene {...renderProps} />}
        {ready && episode.number === 8 && <Ep8Scene {...renderProps} />}
        {ready && episode.number === 9 && <Ep9Scene {...renderProps} />}
        {ready && episode.number === 10 && <Ep10Scene {...renderProps} />}
        {ready && episode.number === 11 && <Ep11Scene {...renderProps} />}

        <VignetteBloomOverlay bloomStrength={0.4} vignetteStrength={0.35} />
        <RuleCounterPill events={episode.counterEvents} />
        <SpeakerCaptions words={episode.words} cards={episode.cards} />
        <ExactRuleTitleCard cards={episode.cards} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
