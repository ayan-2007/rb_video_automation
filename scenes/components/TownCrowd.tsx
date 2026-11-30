import React, { useMemo } from 'react';
import { PIPELINE_CONFIG, type AnimationName, type ExpressionName, type LocationId } from '../../config/config';
import { generateRandomNpc } from '../lib/npcGenerator';
import { BlockyCharacter } from './BlockyCharacter';

interface CrowdMemberSpec {
  seed: number;
  startPos: [number, number, number];
  endPos: [number, number, number];
  rotationY: number;
  baseAnim: AnimationName;
  reactAnim: AnimationName;
  baseExpr: ExpressionName;
  reactExpr: ExpressionName;
}

const LOCATION_CROWDS: Record<LocationId, CrowdMemberSpec[]> = {
  town_square: [
    { seed: 101, startPos: [-5.2, 0, 1.4], endPos: [-4.4, 0, 1.8], rotationY: 0.9, baseAnim: 'walk', reactAnim: 'shock', baseExpr: 'smile', reactExpr: 'shock' },
    { seed: 102, startPos: [5.4, 0, 1.2], endPos: [4.6, 0, 1.8], rotationY: -0.9, baseAnim: 'idle', reactAnim: 'point', baseExpr: 'neutral', reactExpr: 'shock' },
    { seed: 103, startPos: [-3.8, 0, -4.4], endPos: [-3.2, 0, -3.6], rotationY: 0.45, baseAnim: 'talk_gesture', reactAnim: 'wave', baseExpr: 'smile', reactExpr: 'smile' },
    { seed: 104, startPos: [3.8, 0, -4.2], endPos: [3.4, 0, -3.5], rotationY: -0.5, baseAnim: 'idle', reactAnim: 'jump', baseExpr: 'smile', reactExpr: 'smile' },
  ],
  main_street: [
    { seed: 201, startPos: [-5.6, 0.14, 7.5], endPos: [-5.6, 0.14, -2.5], rotationY: Math.PI, baseAnim: 'walk', reactAnim: 'shock', baseExpr: 'neutral', reactExpr: 'shock' },
    { seed: 202, startPos: [5.6, 0.14, -4.0], endPos: [5.6, 0.14, 5.5], rotationY: 0, baseAnim: 'walk', reactAnim: 'point', baseExpr: 'smile', reactExpr: 'shock' },
    { seed: 203, startPos: [-5.4, 0.14, -6.5], endPos: [-5.0, 0.14, -4.5], rotationY: 0.6, baseAnim: 'talk_gesture', reactAnim: 'shock', baseExpr: 'smile', reactExpr: 'shock' },
  ],
  school_hall: [
    // Students actually seated at classroom desks watching the protagonist!
    { seed: 301, startPos: [-3.2, 0, -0.05], endPos: [-3.2, 0, -0.05], rotationY: Math.PI, baseAnim: 'sit', reactAnim: 'shock', baseExpr: 'neutral', reactExpr: 'shock' },
    { seed: 302, startPos: [3.2, 0, -0.05], endPos: [3.2, 0, -0.05], rotationY: Math.PI, baseAnim: 'sit', reactAnim: 'point', baseExpr: 'smile', reactExpr: 'shock' },
    { seed: 303, startPos: [-3.2, 0, 3.15], endPos: [-3.2, 0, 3.15], rotationY: Math.PI, baseAnim: 'sit', reactAnim: 'shock', baseExpr: 'neutral', reactExpr: 'shock' },
    { seed: 304, startPos: [3.2, 0, 3.15], endPos: [3.2, 0, 3.15], rotationY: Math.PI, baseAnim: 'sit', reactAnim: 'laugh', baseExpr: 'smile', reactExpr: 'smile' },
  ],
  park: [
    { seed: 401, startPos: [5.4, 0, 1.4], endPos: [4.8, 0, 1.4], rotationY: -1.1, baseAnim: 'idle', reactAnim: 'point', baseExpr: 'smile', reactExpr: 'shock' },
    { seed: 402, startPos: [-5.8, 0, -1.8], endPos: [-4.6, 0, 0.6], rotationY: 0.4, baseAnim: 'walk', reactAnim: 'shock', baseExpr: 'smile', reactExpr: 'shock' },
    { seed: 403, startPos: [3.6, 0, -7.2], endPos: [1.8, 0, -7.0], rotationY: -0.6, baseAnim: 'walk', reactAnim: 'wave', baseExpr: 'neutral', reactExpr: 'shock' },
  ],
  town_entrance: [
    { seed: 501, startPos: [3.8, 0, -1.2], endPos: [3.4, 0, 1.8], rotationY: -0.35, baseAnim: 'walk', reactAnim: 'wave', baseExpr: 'smile', reactExpr: 'smile' },
    { seed: 502, startPos: [-4.6, 0, -3.5], endPos: [-4.0, 0, -2.5], rotationY: 0.7, baseAnim: 'idle', reactAnim: 'wave', baseExpr: 'smile', reactExpr: 'smile' },
  ],
  house: [],
  spooky_alley: [],
  control_room: [],
  bramblebrook_jail: [],
  lantern_bridge: [
    { seed: 601, startPos: [-5.8, 0, -1.2], endPos: [-4.6, 0, -1.2], rotationY: 1.2, baseAnim: 'idle', reactAnim: 'wave', baseExpr: 'smile', reactExpr: 'smile' },
    { seed: 602, startPos: [5.6, 0, -1.1], endPos: [4.6, 0, -1.1], rotationY: -1.2, baseAnim: 'talk_gesture', reactAnim: 'jump', baseExpr: 'smile', reactExpr: 'smile' },
  ],
  treehouse_meadow: [
    { seed: 701, startPos: [5.2, 0, -2.4], endPos: [4.5, 0, -1.8], rotationY: -0.9, baseAnim: 'wave', reactAnim: 'jump', baseExpr: 'smile', reactExpr: 'smile' },
  ],
  sunflower_cafe: [
    { seed: 801, startPos: [-4.2, 0, 2.4], endPos: [-4.2, 0, 2.4], rotationY: 0.4, baseAnim: 'sit', reactAnim: 'shock', baseExpr: 'smile', reactExpr: 'shock' },
    { seed: 802, startPos: [4.2, 0, 2.4], endPos: [4.2, 0, 2.4], rotationY: -0.4, baseAnim: 'sit', reactAnim: 'point', baseExpr: 'smile', reactExpr: 'shock' },
    { seed: 803, startPos: [-6.4, 0, -1.2], endPos: [-5.4, 0, 0.2], rotationY: 0.8, baseAnim: 'walk', reactAnim: 'shock', baseExpr: 'neutral', reactExpr: 'shock' },
  ],
};

/**
 * Curated reactive background townsfolk that bring every Bramblebrook location
 * to life — walking sidewalks, sitting at school desks, and reacting dynamically
 * (pointing, gasping, cheering) whenever a town rule consequence triggers!
 */
export const TownCrowd: React.FC<{
  locationId: LocationId;
  sceneProgress: number;
  timeSec: number;
  triggered: boolean;
  isCelebration?: boolean;
  episodeSeed: number;
}> = ({ locationId, sceneProgress, timeSec, triggered, isCelebration = false, episodeSeed }) => {
  const specs = LOCATION_CROWDS[locationId] ?? [];
  const npcs = useMemo(
    () => specs.map((s) => generateRandomNpc(s.seed + (episodeSeed % 500))),
    [locationId, episodeSeed]
  );

  if (specs.length === 0) return null;

  return (
    <group>
      {specs.map((spec, idx) => {
        const npc = npcs[idx];
        const t = Math.max(0, Math.min(1, sceneProgress));
        const pos: [number, number, number] = [
          spec.startPos[0] + (spec.endPos[0] - spec.startPos[0]) * t,
          spec.startPos[1] + (spec.endPos[1] - spec.startPos[1]) * t,
          spec.startPos[2] + (spec.endPos[2] - spec.startPos[2]) * t,
        ];
        const anim: AnimationName = isCelebration
          ? idx % 2 === 0
            ? 'dance'
            : 'jump'
          : triggered
          ? spec.reactAnim
          : spec.baseAnim;
        const expr: ExpressionName = isCelebration
          ? 'smile'
          : triggered
          ? spec.reactExpr
          : spec.baseExpr;

        return (
          <BlockyCharacter
            key={npc.id}
            character={npc}
            position={pos}
            rotationY={spec.rotationY}
            animation={anim}
            expression={expr}
            timeSec={timeSec}
            scaleMultiplier={0.94}
          />
        );
      })}
    </group>
  );
};
