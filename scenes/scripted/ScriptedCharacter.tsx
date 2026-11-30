import React, { useEffect, useMemo, useState } from 'react';
import { continueRender, delayRender } from 'remotion';
import * as THREE from 'three';
import { PIPELINE_CONFIG, type ExpressionName } from '../../config/config';
import {
  BLENDER_CAST_IDS,
  getCachedBlenderAsset,
  loadBlenderAsset,
  type LipsyncFrameData,
} from '../components/BlockyCharacter';
import { computeCharacterPose, type CharacterPose } from '../lib/animations';
import { getOutfitTexture } from '../lib/faceTextures';
import { hashString } from '../lib/random';
import type { CharMouthState } from './types';

export type ScriptedAction =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'sit'
  | 'wave'
  | 'point'
  | 'laugh'
  | 'shock'
  | 'cower'
  | 'talk_gesture'
  | 'sit_stool'
  | 'sit_sad'
  | 'arcade_mash'
  | 'shake_bars'
  | 'push_door'
  | 'arms_crossed'
  | 'kneel_light'
  | 'hug_left'
  | 'hug_right'
  | 'carry_boxes'
  | 'frozen_catch_pose'
  | 'glare'
  | 'frozen_plank'
  | 'frozen_funny_1'
  | 'frozen_funny_2'
  | 'frozen_funny_3'
  | 'drag_carry'
  | 'float_dangle'
  | 'float_panic'
  | 'hang_ankle'
  | 'reach_up'
  | 'reach_down'
  | 'hold_hands_left'
  | 'hold_hands_right'
  | 'cover_mouth'
  | 'phone_scroll'
  | 'jump_spot'
  | 'peek_tree'
  | 'tip_hat';

export type ScriptedCharProp =
  | 'pocket_watch_swing'
  | 'covered_cake_held'
  | 'bakery_boxes_6'
  | 'headphones_neck'
  | 'phone_held'
  | 'wide_brim_hat_coat'
  | 'scarf';

const ATLAS_CELLS: Record<string, [number, number]> = {
  closed_smile: [0, 0],
  closed_neutral: [1, 0],
  talk_A: [2, 0],
  talk_O: [3, 0],
  talk_E: [0, 1],
  talk_M: [1, 1],
  shock: [2, 1],
  scared: [3, 1],
  blink_smile: [0, 2],
  blink_neutral: [1, 2],
  angry: [2, 2],
  laugh_open: [3, 2],
};

function computeScriptedPose(
  action: ScriptedAction,
  timeSec: number,
  seedOffset: number,
  speaking: boolean,
  bodyEnergy: number,
  speedMul = 1.42
): CharacterPose {
  const t = timeSec * speedMul + seedOffset * 1.37;
  // Base animations delegate cleanly to core library
  const coreActions = new Set([
    'idle',
    'walk',
    'run',
    'jump',
    'sit',
    'wave',
    'point',
    'laugh',
    'shock',
    'cower',
    'talk_gesture',
  ]);
  if (coreActions.has(action)) {
    return computeCharacterPose(
      action as Parameters<typeof computeCharacterPose>[0],
      timeSec * speedMul,
      seedOffset,
      speaking,
      bodyEnergy
    );
  }

  const pose = computeCharacterPose('idle', timeSec * speedMul, seedOffset, speaking, bodyEnergy);

  switch (action) {
    case 'sit_stool':
      pose.rootY = -0.32;
      pose.torsoTiltX = 0.05;
      pose.leftLegX = -1.42;
      pose.rightLegX = -1.42;
      pose.leftArmX = -0.82;
      pose.rightArmX = -0.82;
      pose.leftArmZ = -0.22;
      pose.rightArmZ = 0.22;
      pose.headRotX = 0.08 + Math.sin(t * 0.9) * 0.03;
      pose.headRotY = Math.sin(t * 0.55) * 0.14;
      break;

    case 'sit_sad':
      pose.rootY = -0.34;
      pose.torsoTiltX = 0.16;
      pose.leftLegX = -1.42;
      pose.rightLegX = -1.42;
      pose.leftArmX = -0.58;
      pose.rightArmX = -0.58;
      pose.leftArmZ = 0.1;
      pose.rightArmZ = -0.1;
      pose.headRotX = 0.34 + Math.sin(t * 1.4) * 0.04;
      pose.headRotY = Math.sin(t * 0.5) * 0.06;
      break;

    case 'arcade_mash': {
      const m1 = Math.sin(t * 14);
      const m2 = Math.cos(t * 16);
      pose.rootY = Math.abs(m1) * 0.025;
      pose.torsoTiltX = 0.18;
      pose.torsoTwistY = m1 * 0.08;
      pose.leftArmX = -1.32 + m1 * 0.22;
      pose.rightArmX = -1.32 + m2 * 0.22;
      pose.leftArmZ = -0.12;
      pose.rightArmZ = 0.12;
      pose.headRotX = -0.05 + m1 * 0.04;
      break;
    }

    case 'shake_bars': {
      const sh = Math.sin(t * 12);
      pose.torsoTiltX = 0.14;
      pose.torsoTwistY = sh * 0.09;
      pose.leftArmX = -1.55 + sh * 0.12;
      pose.rightArmX = -1.55 - sh * 0.12;
      pose.leftArmZ = 0.18;
      pose.rightArmZ = -0.18;
      pose.headRotY = sh * 0.12;
      break;
    }

    case 'push_door': {
      const push = Math.sin(t * 3.8);
      pose.torsoTiltX = 0.18;
      pose.rightArmX = -1.45 - push * 0.2;
      pose.rightArmZ = -0.22;
      pose.leftArmX = -0.6;
      pose.leftArmZ = 0.24;
      pose.rightLegX = -0.35 + push * 0.2;
      break;
    }

    case 'arms_crossed':
      pose.torsoTiltX = -0.02;
      pose.leftArmX = -0.95;
      pose.rightArmX = -0.95;
      pose.leftArmZ = -0.45;
      pose.rightArmZ = 0.45;
      pose.headRotY = Math.sin(t * 0.8) * 0.12;
      break;

    case 'kneel_light':
      pose.rootY = -0.46;
      pose.torsoTiltX = 0.34;
      pose.leftLegX = -1.35;
      pose.rightLegX = 0.95;
      pose.rightArmX = -1.32 + Math.sin(t * 3.2) * 0.12;
      pose.rightArmZ = -0.15;
      pose.leftArmX = -0.65;
      pose.headRotX = 0.22;
      break;

    case 'hug_left':
      pose.torsoTiltX = 0.12;
      pose.torsoTwistY = 0.14;
      pose.leftArmX = -1.35;
      pose.rightArmX = -1.35;
      pose.leftArmZ = -0.32;
      pose.rightArmZ = 0.24;
      pose.headRotZ = 0.16;
      break;

    case 'hug_right':
      pose.torsoTiltX = 0.12;
      pose.torsoTwistY = -0.14;
      pose.leftArmX = -1.35;
      pose.rightArmX = -1.35;
      pose.leftArmZ = -0.24;
      pose.rightArmZ = 0.32;
      pose.headRotZ = -0.16;
      break;

    case 'carry_boxes': {
      const w = t * 5.2;
      const swing = Math.sin(w);
      pose.rootY = Math.abs(swing) * 0.06;
      pose.rootTiltZ = Math.cos(w) * 0.04;
      pose.torsoTiltX = -0.06;
      pose.leftLegX = swing * 0.48;
      pose.rightLegX = -swing * 0.48;
      pose.leftArmX = -1.35;
      pose.rightArmX = -1.35;
      pose.leftArmZ = -0.18;
      pose.rightArmZ = 0.18;
      break;
    }

    case 'frozen_catch_pose':
      pose.rootY = 0.02;
      pose.torsoTiltX = -0.12;
      pose.leftArmX = -1.95;
      pose.rightArmX = -1.95;
      pose.leftArmZ = 0.35;
      pose.rightArmZ = -0.35;
      pose.headRotX = -0.25;
      pose.isBlinking = false;
      break;

    case 'glare':
      pose.torsoTiltX = 0.12;
      pose.leftArmX = -0.85;
      pose.rightArmX = -0.85;
      pose.leftArmZ = -0.42;
      pose.rightArmZ = 0.42;
      pose.headRotX = 0.08;
      pose.isBlinking = false;
      break;

    case 'frozen_plank':
      pose.rootY = 0.08;
      pose.rootTiltZ = 0.22;
      pose.torsoTiltX = -0.06;
      pose.leftArmX = -1.45;
      pose.rightArmX = -1.45;
      pose.leftArmZ = 0.32;
      pose.rightArmZ = -0.32;
      pose.isBlinking = false;
      break;

    case 'frozen_funny_1':
      pose.rootY = 0.05;
      pose.torsoTiltX = -0.16;
      pose.leftArmX = -2.65;
      pose.rightArmX = -2.65;
      pose.leftArmZ = 0.48;
      pose.rightArmZ = -0.48;
      pose.leftLegX = -0.22;
      pose.rightLegX = 0.22;
      pose.headRotZ = 0.18;
      pose.isBlinking = false;
      break;

    case 'frozen_funny_2':
      pose.rootY = 0.12;
      pose.rootTiltZ = -0.18;
      pose.leftArmX = -1.4;
      pose.rightArmX = -2.3;
      pose.leftArmZ = 0.85;
      pose.rightArmZ = -0.75;
      pose.leftLegX = -1.1;
      pose.rightLegX = 0.15;
      pose.headRotZ = -0.22;
      pose.isBlinking = false;
      break;

    case 'frozen_funny_3':
      pose.rootY = 0.06;
      pose.torsoTwistY = 0.35;
      pose.leftArmX = -2.8;
      pose.rightArmX = -0.9;
      pose.leftArmZ = 0.55;
      pose.rightArmZ = -0.85;
      pose.leftLegX = 0.35;
      pose.rightLegX = -0.95;
      pose.headRotY = -0.28;
      pose.isBlinking = false;
      break;

    case 'drag_carry': {
      const r = t * 8.5;
      const sw = Math.sin(r);
      pose.rootY = Math.abs(sw) * 0.09;
      pose.torsoTiltX = -0.12;
      pose.leftLegX = sw * 0.68;
      pose.rightLegX = -sw * 0.68;
      pose.leftArmX = -1.35;
      pose.rightArmX = -1.35;
      pose.leftArmZ = 0.12;
      pose.rightArmZ = -0.12;
      break;
    }

    case 'float_dangle': {
      const sw = Math.sin(t * 2.8);
      pose.rootY = Math.sin(t * 2.1) * 0.08;
      pose.rootTiltZ = sw * 0.10;
      pose.torsoTiltX = -0.08;
      pose.leftArmX = -1.45 + sw * 0.18;
      pose.rightArmX = -1.45 - sw * 0.18;
      pose.leftArmZ = 0.72 + Math.cos(t * 2.4) * 0.12;
      pose.rightArmZ = -0.72 - Math.cos(t * 2.4) * 0.12;
      pose.leftLegX = 0.25 + Math.sin(t * 3.4) * 0.32;
      pose.rightLegX = 0.25 - Math.sin(t * 3.4) * 0.32;
      pose.leftLegZ = 0.12;
      pose.rightLegZ = -0.12;
      pose.headRotX = -0.12;
      break;
    }

    case 'float_panic': {
      const f = Math.sin(t * 9.5);
      pose.rootTiltZ = Math.sin(t * 4.2) * 0.16;
      pose.leftArmX = -2.1 + f * 0.45;
      pose.rightArmX = -2.1 - f * 0.45;
      pose.leftArmZ = 0.65;
      pose.rightArmZ = -0.65;
      pose.leftLegX = f * 0.55;
      pose.rightLegX = -f * 0.55;
      pose.headRotX = 0.22;
      break;
    }

    case 'hang_ankle': {
      const k = Math.sin(t * 8.2);
      pose.rootTiltZ = Math.sin(t * 3.1) * 0.12;
      pose.leftArmX = -2.95;
      pose.rightArmX = -2.95;
      pose.leftArmZ = 0.14;
      pose.rightArmZ = -0.14;
      pose.leftLegX = k * 0.62;
      pose.rightLegX = -k * 0.62;
      pose.headRotX = -0.25;
      break;
    }

    case 'reach_up':
      pose.torsoTiltX = -0.14;
      pose.rightArmX = -2.75;
      pose.rightArmZ = -0.18;
      pose.leftArmX = -0.5;
      pose.headRotX = -0.35;
      break;

    case 'reach_down':
      pose.torsoTiltX = 0.22;
      pose.rightArmX = -0.75;
      pose.rightArmZ = -0.22;
      pose.leftArmX = -1.6;
      pose.leftArmZ = 0.55;
      pose.leftLegX = 0.35 + Math.sin(t * 3.0) * 0.2;
      pose.rightLegX = 0.35 - Math.sin(t * 3.0) * 0.2;
      pose.headRotX = 0.32;
      break;

    case 'hold_hands_left':
      pose.rootY = Math.sin(t * 2.0) * 0.05;
      pose.rightArmX = -1.25;
      pose.rightArmZ = -0.68;
      pose.leftArmX = -0.4;
      pose.leftArmZ = 0.25;
      pose.leftLegX = 0.16 + Math.sin(t * 2.5) * 0.12;
      pose.rightLegX = 0.16 - Math.sin(t * 2.5) * 0.12;
      pose.headRotY = 0.25;
      break;

    case 'hold_hands_right':
      pose.rootY = Math.sin(t * 2.0 + 0.4) * 0.05;
      pose.leftArmX = -1.25;
      pose.leftArmZ = 0.68;
      pose.rightArmX = -0.4;
      pose.rightArmZ = -0.25;
      pose.leftLegX = 0.16 + Math.sin(t * 2.5) * 0.12;
      pose.rightLegX = 0.16 - Math.sin(t * 2.5) * 0.12;
      pose.headRotY = -0.25;
      break;

    case 'cover_mouth':
      pose.leftArmX = -2.15;
      pose.rightArmX = -2.15;
      pose.leftArmZ = -0.48;
      pose.rightArmZ = 0.48;
      pose.headRotX = -0.05;
      break;

    case 'phone_scroll': {
      const w = t * 4.8;
      const sw = Math.sin(w);
      pose.rootY = Math.abs(sw) * 0.05;
      pose.torsoTiltX = 0.10;
      pose.leftLegX = sw * 0.46;
      pose.rightLegX = -sw * 0.46;
      pose.leftArmX = -1.05;
      pose.rightArmX = -1.12;
      pose.leftArmZ = -0.26;
      pose.rightArmZ = 0.26;
      pose.headRotX = 0.36;
      break;
    }

    case 'jump_spot': {
      const j = Math.abs(Math.sin(t * 6.5));
      pose.rootY = j * 0.55;
      pose.leftArmX = -2.35 * j - 0.35;
      pose.rightArmX = -2.35 * j - 0.35;
      pose.leftArmZ = 0.55;
      pose.rightArmZ = -0.55;
      pose.leftLegX = -0.35 * j;
      pose.rightLegX = 0.35 * j;
      break;
    }

    case 'peek_tree':
      pose.rootTiltZ = 0.22;
      pose.torsoTwistY = 0.28;
      pose.headRotY = 0.32;
      pose.leftArmX = -0.9;
      pose.rightArmX = -0.5;
      break;

    case 'tip_hat':
      pose.torsoTiltX = 0.04;
      pose.rightArmX = -2.45;
      pose.rightArmZ = 0.22;
      pose.headRotX = 0.12;
      break;
  }

  if (speaking && !action.startsWith('frozen_')) {
    const e = Math.max(0.2, Math.min(0.85, bodyEnergy));
    pose.headRotX += Math.sin(t * 2.8) * 0.03 * e;
    pose.headRotZ += Math.cos(t * 2.1) * 0.025 * e;
  }

  return pose;
}

function resolveAtlasCell(
  expression: ExpressionName,
  isBlinking: boolean,
  lipsync?: CharMouthState | LipsyncFrameData
): string {
  if (lipsync && lipsync.speaking) {
    if (expression === 'shock') return lipsync.energy > 0.38 ? 'shock' : 'talk_O';
    if (expression === 'scared') return lipsync.energy > 0.34 ? 'scared' : 'talk_E';
    return lipsync.mouth in ATLAS_CELLS ? lipsync.mouth : 'talk_A';
  }
  if (expression === 'shock') return 'shock';
  if (expression === 'scared') return 'scared';
  if (expression === 'angry') return 'angry';
  if (expression === 'smile') return isBlinking ? 'blink_smile' : 'closed_smile';
  if (expression === 'talk') return 'talk_A';
  return isBlinking ? 'blink_neutral' : 'closed_neutral';
}

export interface ScriptedCharacterProps {
  id: string;
  position: [number, number, number];
  rotationY?: number;
  action?: ScriptedAction;
  expression?: ExpressionName;
  timeSec: number;
  lipsync?: CharMouthState;
  scale?: number;
  /** Freezes animation at this exact timeSec, desaturates to 0.2 & adds ice outline */
  frozen?: boolean;
  freezeTimeSec?: number;
  /** 0..1 progressive fade (Ep4: hands fade first, body opacity down to 0.3) */
  fadeProgress?: number;
  /** 0..1 desaturation toward heavy gray (Ep3 Grandma) */
  grayShift?: number;
  /** Enable/disable contact & long ground shadow */
  castGroundShadow?: boolean;
  /** Optional dramatic elongated ground shadow for low 12° golden-hour sun (Ep4) */
  longShadow?: { dirX: number; dirZ: number; length: number; opacity?: number };
  /** Character-attached props */
  props?: ScriptedCharProp[];
  /** Optional ghost afterimages for speed-up VFX (Ep2 S3) */
  ghostTrail?: Array<{ position: [number, number, number]; rotationY: number; opacity: number }>;
  /** Extra rim glow for The Keeper */
  keeperGhostGlow?: boolean;
  /** Per-episode outfit restyle: material name (Shirt, ShirtFrontMat, Sleeve, Pants, Shoe, Hair, Accent, Backpack, Skin) -> hex */
  palette?: Record<string, string>;
  /** Mesh-name prefixes to hide (e.g. caps/hats: 'cap', 'beanie', 'hat', 'chef', 'hood', 'backpack') */
  hide?: string[];
  /** Procedural hairstyle attached to the head (use with hide to swap a hat for hair) */
  hair?: { style: 'short' | 'spiky' | 'curly' | 'long' | 'bun' | 'mohawk'; color: string };
  /** Scarf color when props includes 'scarf' */
  scarfColor?: string;
  /** Speed multiplier for lively animation pacing (default 1.42) */
  animSpeed?: number;
}

export const ScriptedCharacter: React.FC<ScriptedCharacterProps> = ({
  id,
  position,
  rotationY = 0,
  action = 'idle',
  expression = 'neutral',
  timeSec,
  lipsync,
  scale = 1,
  frozen = false,
  freezeTimeSec,
  fadeProgress = 0,
  grayShift = 0,
  castGroundShadow = true,
  longShadow,
  props = [],
  ghostTrail,
  keeperGhostGlow = false,
  animSpeed = 1.42,
  palette,
  hide,
  hair,
  scarfColor = "#C0392B",
}) => {
  const cfg = PIPELINE_CONFIG.characters[id] ?? PIPELINE_CONFIG.characters.milo;
  const app = cfg.appearance!;
  const isBlender = BLENDER_CAST_IDS.has(id);

  const [loaded, setLoaded] = useState<Awaited<ReturnType<typeof loadBlenderAsset>> | null>(
    () => (isBlender ? getCachedBlenderAsset(id) : null)
  );

  useEffect(() => {
    if (!isBlender) return;
    const cached = getCachedBlenderAsset(id);
    if (cached) {
      setLoaded(cached);
      return;
    }
    let cancelled = false;
    const handle = delayRender(`ScriptedCharacter load ${id}`);
    loadBlenderAsset(id)
      .then((asset) => {
        if (!cancelled) setLoaded(asset);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            continueRender(handle);
          });
        });
      })
      .catch((err) => {
        console.error(`[ScriptedCharacter] failed loading ${id}:`, err);
        continueRender(handle);
      });
    return () => {
      cancelled = true;
    };
  }, [id, isBlender]);

  const outfitTex = useMemo(
    () => getOutfitTexture(app.outfitPattern, app.shirtColor, app.accentColor, app.pantsColor),
    [app.outfitPattern, app.shirtColor, app.accentColor, app.pantsColor]
  );

  // Clone GLB scene AND every material so fadeProgress/frozen/grayShift NEVER pollute shared assets
  const rigInstance = useMemo(() => {
    if (!loaded) return null;
    const root = loaded.gltf.scene.clone(true);
    const faceTex = loaded.baseAtlas.clone();
    faceTex.colorSpace = THREE.SRGBColorSpace;
    faceTex.flipY = false;
    faceTex.repeat.set(0.25, 1 / 3);
    faceTex.needsUpdate = true;

    const gltfOutfit = outfitTex.clone();
    gltfOutfit.colorSpace = THREE.SRGBColorSpace;
    gltfOutfit.flipY = false;
    gltfOutfit.needsUpdate = true;

    const matEntries: Array<{
      meshName: string;
      matName: string;
      mat: THREE.MeshStandardMaterial;
      origColor: THREE.Color;
      origEmissive: THREE.Color;
      isFace: boolean;
      isHand: boolean;
    }> = [];

    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const isHand = /hand|sleeve/i.test(mesh.name);
        if (mesh.name === 'faceQuad') {
          mesh.castShadow = false;
          mesh.receiveShadow = true;
          mesh.renderOrder = 3;
          const m = new THREE.MeshStandardMaterial({
            map: faceTex,
            transparent: true,
            depthWrite: false,
            roughness: 0.36,
            metalness: 0.02,
          });
          mesh.material = m;
          matEntries.push({
            meshName: mesh.name,
            matName: 'FaceMat',
            mat: m,
            origColor: new THREE.Color('#FFFFFF'),
            origEmissive: new THREE.Color('#000000'),
            isFace: true,
            isHand: false,
          });
        } else if (mesh.name === 'torsoFront') {
          mesh.castShadow = false;
          mesh.receiveShadow = true;
          const m = new THREE.MeshStandardMaterial({
            map: gltfOutfit,
            roughness: 0.62,
            metalness: 0.03,
          });
          mesh.material = m;
          matEntries.push({
            meshName: mesh.name,
            matName: 'ShirtFrontMat',
            mat: m,
            origColor: new THREE.Color('#FFFFFF'),
            origEmissive: new THREE.Color('#000000'),
            isFace: false,
            isHand: false,
          });
        } else {
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          const srcMat = mesh.material as THREE.MeshStandardMaterial;
          const clonedMat = srcMat && typeof srcMat.clone === 'function'
            ? srcMat.clone()
            : new THREE.MeshStandardMaterial({ color: app.shirtColor, roughness: 0.65 });
          mesh.material = clonedMat;
          matEntries.push({
            meshName: mesh.name,
            matName: srcMat?.name ?? '',
            mat: clonedMat,
            origColor: clonedMat.color ? clonedMat.color.clone() : new THREE.Color('#FFFFFF'),
            origEmissive: clonedMat.emissive ? clonedMat.emissive.clone() : new THREE.Color('#000000'),
            isFace: false,
            isHand,
          });
        }
      }
    });

    // Hide hats/caps etc. per episode
    if (hide && hide.length) {
      root.traverse((obj) => {
        if (hide.some((h) => obj.name.toLowerCase().startsWith(h.toLowerCase()))) obj.visible = false;
      });
    }
    // Procedural hair, sized from the head mesh's own bounds so it fits every rig
    if (hair) {
      let headMesh: THREE.Mesh | null = null;
      root.traverse((obj) => {
        if (!headMesh && (obj as THREE.Mesh).isMesh && /^headMesh/.test(obj.name)) headMesh = obj as THREE.Mesh;
      });
      const hm = headMesh as THREE.Mesh | null;
      if (hm) {
        hm.geometry.computeBoundingBox();
        const bb = hm.geometry.boundingBox!;
        const w = bb.max.x - bb.min.x, d = bb.max.z - bb.min.z, h = bb.max.y - bb.min.y;
        const cx = (bb.max.x + bb.min.x) / 2, cz = (bb.max.z + bb.min.z) / 2, top = bb.max.y;
        // Sleek fitted hair: a closed crown + open back shell at the SAME radius as the (cylindrical) head,
        // so there is never a gap between hair and head, plus a soft rounded dome on top.
        const mat = new THREE.MeshStandardMaterial({ color: hair.color, roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide });
        const g = new THREE.Group();
        const add = (geo: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sc?: [number, number, number]) => {
          const m = new THREE.Mesh(geo, mat);
          m.position.set(cx + x, y, cz + z);
          m.rotation.set(rx, ry, rz);
          if (sc) m.scale.set(sc[0], sc[1], sc[2]);
          m.castShadow = true;
          g.add(m);
        };
        const r = (Math.max(w, d) / 2) * 1.05;
        const SEG = 40;
        const fringeLo = top - h * 0.21, crownHi = top + h * 0.06;
        // crown band (full 360�, doubles as the fringe line across the forehead)
        add(new THREE.CylinderGeometry(r, r, crownHi - fringeLo, SEG, 1, false), 0, (crownHi + fringeLo) / 2, 0);
        // rounded dome on top
        add(new THREE.SphereGeometry(r, SEG, 12, 0, Math.PI * 2, 0, Math.PI / 2), 0, crownHi - 0.001, 0, 0, 0, 0, [1, 0.32, 1]);
        // back + sides shell (open at the face). theta 0 = +Z (face); cover the back `cover` radians.
        const shell = (yLo: number, cover: number, rr = r) => {
          const hgt = crownHi - yLo;
          add(new THREE.CylinderGeometry(rr, rr, hgt, SEG, 1, true, Math.PI - cover / 2, cover), 0, yLo + hgt / 2, 0);
          // close the bottom edge so the shell reads as solid hair, not a sheet
          add(new THREE.RingGeometry(rr * 0.9, rr, SEG, 1, -Math.PI / 2 - cover / 2, cover), 0, yLo + 0.002, 0, Math.PI / 2, 0, 0);
        };
        if (hair.style === 'short') {
          shell(top - h * 0.5, Math.PI * 1.25);
        } else if (hair.style === 'spiky') {
          shell(top - h * 0.42, Math.PI * 1.2);
          for (let i = 0; i < 5; i++) add(new THREE.ConeGeometry(r * 0.26, h * 0.3, 6), (i - 2) * r * 0.38, crownHi + h * 0.1, (i % 2 ? -0.15 : 0.12) * r, (i % 2 ? -0.3 : 0.25), 0, (i - 2) * 0.16);
        } else if (hair.style === 'curly') {
          shell(top - h * 0.45, Math.PI * 1.25);
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2;
            const front = Math.cos(a) > 0.55; // keep curls off the face
            add(new THREE.SphereGeometry(r * 0.3, 14, 10), Math.sin(a) * r * 0.86, crownHi + (front ? h * 0.02 : -h * 0.02), Math.cos(a) * r * 0.86);
          }
          add(new THREE.SphereGeometry(r * 0.62, 18, 12), 0, crownHi + h * 0.08, -r * 0.05, 0, 0, 0, [1, 0.55, 1]);
        } else if (hair.style === 'long') {
          shell(top - h * 1.15, Math.PI * 1.15);
        } else if (hair.style === 'bun') {
          shell(top - h * 0.55, Math.PI * 1.25);
          add(new THREE.SphereGeometry(r * 0.48, 20, 14), 0, crownHi + h * 0.12, -r * 0.55);
        } else if (hair.style === 'mohawk') {
          shell(top - h * 0.3, Math.PI * 1.1);
          add(new THREE.BoxGeometry(r * 0.32, h * 0.34, r * 1.9), 0, crownHi + h * 0.14, 0);
        }
        hm.add(g);
        g.traverse((o) => {
          if ((o as THREE.Mesh).isMesh)
            matEntries.push({ meshName: 'hairStyle', matName: 'HairStyle', mat, origColor: mat.color.clone(), origEmissive: new THREE.Color('#000000'), isFace: false, isHand: false });
        });
      }
    }

    return { root, faceTex, matEntries };
  }, [loaded, outfitTex, app.shirtColor, JSON.stringify(hide ?? []), hair?.style, hair?.color]);

  const seedOffset = useMemo(() => (hashString(id) % 1000) / 100, [id]);
  const effectiveTime = frozen ? (freezeTimeSec ?? 0) : timeSec;
  const speakingNow = frozen ? false : Boolean(lipsync?.speaking);
  const bodyEnergyNow = frozen ? 0 : (lipsync?.bodyEnergy ?? 0);

  const pose = computeScriptedPose(action, effectiveTime, seedOffset, speakingNow, bodyEnergyNow, animSpeed);
  if (frozen) pose.isBlinking = false;

  const atlasCell = resolveAtlasCell(expression, pose.isBlinking, frozen ? undefined : lipsync);

  if (rigInstance) {
    const [col, row] = ATLAS_CELLS[atlasCell] ?? ATLAS_CELLS.closed_smile;
    rigInstance.faceTex.offset.set(col * 0.25, row / 3);

    const torso = rigInstance.root.getObjectByName('torso');
    const head = rigInstance.root.getObjectByName('head');
    const leftArm = rigInstance.root.getObjectByName('leftArm');
    const rightArm = rigInstance.root.getObjectByName('rightArm');
    const leftLeg = rigInstance.root.getObjectByName('leftLeg');
    const rightLeg = rigInstance.root.getObjectByName('rightLeg');

    if (torso) torso.rotation.set(pose.torsoTiltX, pose.torsoTwistY, 0);
    if (head) head.rotation.set(pose.headRotX, pose.headRotY, pose.headRotZ);
    if (leftArm) leftArm.rotation.set(pose.leftArmX, 0, pose.leftArmZ);
    if (rightArm) rightArm.rotation.set(pose.rightArmX, 0, pose.rightArmZ);
    if (leftLeg) leftLeg.rotation.set(pose.leftLegX, 0, pose.leftLegZ);
    if (rightLeg) rightLeg.rotation.set(pose.rightLegX, 0, pose.rightLegZ);

    // Apply live visual modifiers (frozen ice desat, grayShift, fadeProgress hands-first, Keeper rim glow)
    const icePulse = 0.48 + 0.18 * Math.sin(timeSec * 6.5);
    const hsl = { h: 0, s: 0, l: 0 };

    for (const entry of rigInstance.matEntries) {
      const ov = palette?.[entry.matName];
      const c = ov ? new THREE.Color(ov) : entry.origColor.clone();
      let targetSatMul = 1.0;
      if (frozen) targetSatMul = Math.min(targetSatMul, 0.22);
      if (grayShift > 0.01) targetSatMul = Math.min(targetSatMul, 1 - 0.95 * grayShift);
      if (fadeProgress > 0.01) targetSatMul = Math.min(targetSatMul, 1 - 0.68 * fadeProgress);

      if (targetSatMul < 0.99 && !entry.isFace) {
        c.getHSL(hsl);
        c.setHSL(hsl.h, hsl.s * targetSatMul, hsl.l);
      }
      if (frozen && !entry.isFace) {
        c.lerp(new THREE.Color('#B8EAFF'), 0.26);
      }
      if (grayShift > 0.01 && !entry.isFace) {
        c.lerp(new THREE.Color('#8E939C'), 0.35 * grayShift);
      }
      entry.mat.color.copy(c);

      if (frozen && !entry.isFace) {
        entry.mat.emissive.set('#67E8F9');
        entry.mat.emissiveIntensity = icePulse;
      } else if (keeperGhostGlow && !entry.isFace) {
        entry.mat.emissive.set('#7DD3FC');
        entry.mat.emissiveIntensity = 0.28 + 0.1 * Math.sin(timeSec * 3.5);
      } else {
        entry.mat.emissive.copy(entry.origEmissive);
        entry.mat.emissiveIntensity = 0;
      }

      // Hands fade first!
      const localFade = entry.isHand
        ? Math.min(1, fadeProgress * 1.35)
        : fadeProgress;
      const opacity = entry.isFace
        ? Math.max(0.28, 1 - localFade * 0.7)
        : Math.max(0.28, 1 - localFade * 0.72);
      entry.mat.transparent = entry.isFace || opacity < 0.99;
      entry.mat.opacity = opacity;
      if (!entry.isFace) {
        entry.mat.depthWrite = opacity > 0.85;
      }
    }
  }

  const hasProp = (p: ScriptedCharProp) => props.includes(p);

  return (
    <group>
      {/* Speed-up Ghost Afterimages (Ep2 S3) */}
      {ghostTrail &&
        ghostTrail.map((g, gi) => (
          <group key={gi} position={g.position} rotation={[0, g.rotationY, 0]} scale={[scale, scale, scale]}>
            <mesh position={[0, 1.22, 0]}>
              <boxGeometry args={[0.84, 0.86, 0.44]} />
              <meshStandardMaterial
                color="#4DD2FF"
                emissive="#38BDF8"
                emissiveIntensity={1.2}
                transparent
                opacity={g.opacity}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[0, 1.92, 0]}>
              <cylinderGeometry args={[0.28, 0.28, 0.52, 16]} />
              <meshStandardMaterial
                color="#7DD3FC"
                emissive="#38BDF8"
                emissiveIntensity={1.2}
                transparent
                opacity={g.opacity}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[-0.21, 0.42, 0]}>
              <boxGeometry args={[0.34, 0.78, 0.34]} />
              <meshStandardMaterial
                color="#4DD2FF"
                emissive="#38BDF8"
                emissiveIntensity={1.0}
                transparent
                opacity={g.opacity * 0.85}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[0.21, 0.42, 0]}>
              <boxGeometry args={[0.34, 0.78, 0.34]} />
              <meshStandardMaterial
                color="#4DD2FF"
                emissive="#38BDF8"
                emissiveIntensity={1.0}
                transparent
                opacity={g.opacity * 0.85}
                depthWrite={false}
              />
            </mesh>
          </group>
        ))}

      <group position={position} rotation={[0, rotationY, 0]}>
        {/* Ground Contact AO Shadow (auto-fades at high altitude so aerial POVs stay clean) */}
        {castGroundShadow && position[1] < 4.2 && (
          <mesh position={[0, 0.016 - Math.min(0, position[1]), 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.56 * app.widthScale * scale * Math.max(0.3, 1 - Math.max(0, position[1]) * 0.08), 22]} />
            <meshBasicMaterial
              color="#0D121A"
              transparent
              opacity={0.36 * Math.max(0.2, 1 - Math.max(0, position[1]) * 0.1) * (1 - fadeProgress * 0.75)}
            />
          </mesh>
        )}

        {/* Dramatic Elongated 12°-Sun Golden-Hour Silhouette Shadow (Ep4!) */}
        {castGroundShadow && longShadow && (
          <group
            position={[0, 0.022 - position[1], 0]}
            rotation={[0, Math.atan2(longShadow.dirX, longShadow.dirZ), 0]}
          >
            {/* Torso shadow */}
            <mesh position={[0, 0, longShadow.length * 0.48]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.82 * scale, longShadow.length * 0.62]} />
              <meshBasicMaterial
                color="#090B12"
                transparent
                opacity={longShadow.opacity ?? 0.72}
                depthWrite={false}
              />
            </mesh>
            {/* Head shadow */}
            <mesh position={[0, 0.002, longShadow.length * 0.88]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.34 * scale, 16]} />
              <meshBasicMaterial
                color="#090B12"
                transparent
                opacity={longShadow.opacity ?? 0.74}
                depthWrite={false}
              />
            </mesh>
            {/* Legs shadow */}
            <mesh position={[-0.2, 0.001, longShadow.length * 0.14]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.26 * scale, longShadow.length * 0.30]} />
              <meshBasicMaterial
                color="#090B12"
                transparent
                opacity={longShadow.opacity ?? 0.72}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[0.2, 0.001, longShadow.length * 0.14]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.26 * scale, longShadow.length * 0.30]} />
              <meshBasicMaterial
                color="#090B12"
                transparent
                opacity={longShadow.opacity ?? 0.72}
                depthWrite={false}
              />
            </mesh>
          </group>
        )}

        {/* Main Sculpted Blender GLB Character */}
        <group
          position={[0, pose.rootY, 0]}
          rotation={[pose.rootTiltX, pose.rootYawOffset, pose.rootTiltZ]}
          scale={[app.widthScale * scale, app.heightScale * scale, app.widthScale * scale]}
        >
          {rigInstance && <primitive object={rigInstance.root} />}

          {/* Frozen Pale-Blue Ice-Crystal Rim Aura (Ep2 freeze-zone!) */}
          {frozen && (
            <group position={[0, 1.05, 0]}>
              <mesh>
                <boxGeometry args={[1.38, 2.26, 0.88]} />
                <meshStandardMaterial
                  color="#BAE6FD"
                  emissive="#38BDF8"
                  emissiveIntensity={0.65 + 0.25 * Math.sin(timeSec * 6)}
                  transparent
                  opacity={0.18}
                  roughness={0.15}
                  depthWrite={false}
                />
              </mesh>
              {[0, 1, 2, 3].map((ci) => {
                const a = (ci / 4) * Math.PI * 2 + 0.4;
                return (
                  <mesh key={ci} position={[Math.cos(a) * 0.65, -0.82, Math.sin(a) * 0.48]} rotation={[0.25, a, -0.25]}>
                    <coneGeometry args={[0.14, 0.48, 5]} />
                    <meshStandardMaterial
                      color="#E0F7FF"
                      emissive="#7DD3FC"
                      emissiveIntensity={0.8}
                      transparent
                      opacity={0.72}
                    />
                  </mesh>
                );
              })}
            </group>
          )}

          {/* Story-Specific Props Attached to Blender Torso / Head / Arms */}
          <group position={[0, 1.22, 0]} rotation={[pose.torsoTiltX, pose.torsoTwistY, 0]}>
            {hasProp('scarf') && (
              <group position={[0, 0.33, 0.02]}>
                <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.75]} castShadow>
                  <torusGeometry args={[0.31, 0.055, 10, 28]} />
                  <meshStandardMaterial color={scarfColor} roughness={0.95} />
                </mesh>
                <mesh position={[0.15, -0.26, 0.31]} rotation={[0.1, 0, -0.08]} castShadow>
                  <boxGeometry args={[0.13, 0.42, 0.045]} />
                  <meshStandardMaterial color={scarfColor} roughness={0.95} />
                </mesh>
                <mesh position={[0.15, -0.46, 0.32]} rotation={[0.1, 0, -0.08]}>
                  <boxGeometry args={[0.14, 0.04, 0.05]} />
                  <meshStandardMaterial color="#F2F2F2" roughness={1} />
                </mesh>
              </group>
            )}
            {/* Headphones Around Neck (Ep4 Newcomer) */}
            {hasProp('headphones_neck') && (
              <group position={[0, 0.42, 0.04]}>
                <mesh rotation={[Math.PI / 2 + 0.18, 0, 0]}>
                  <torusGeometry args={[0.27, 0.045, 8, 20, Math.PI * 1.35]} />
                  <meshStandardMaterial color="#1E2430" roughness={0.45} />
                </mesh>
                {[-0.25, 0.25].map((hx, hi) => (
                  <group key={hi} position={[hx, -0.02, 0.16]}>
                    <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                      <cylinderGeometry args={[0.105, 0.105, 0.09, 14]} />
                      <meshStandardMaterial color="#1E2430" roughness={0.4} />
                    </mesh>
                    <mesh position={[hx > 0 ? 0.048 : -0.048, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                      <cylinderGeometry args={[0.068, 0.068, 0.02, 12]} />
                      <meshStandardMaterial color="#4DD2FF" emissive="#4DD2FF" emissiveIntensity={0.45} />
                    </mesh>
                  </group>
                ))}
              </group>
            )}

            {/* Wide-Brim Hat & Long Coat Flare (Ep4 The Keeper) */}
            {hasProp('wide_brim_hat_coat') && (
              <>
                <group position={[0, 0.43, 0]} rotation={[pose.headRotX, pose.headRotY, pose.headRotZ]}>
                  <mesh position={[0, 0.62, 0]} castShadow>
                    <cylinderGeometry args={[0.66, 0.68, 0.06, 20]} />
                    <meshStandardMaterial
                      color="#161926"
                      emissive="#38BDF8"
                      emissiveIntensity={keeperGhostGlow ? 0.2 : 0}
                      transparent={fadeProgress > 0.01}
                      opacity={Math.max(0.28, 1 - fadeProgress * 0.72)}
                      roughness={0.7}
                    />
                  </mesh>
                  <mesh position={[0, 0.84, 0]} castShadow>
                    <cylinderGeometry args={[0.31, 0.36, 0.42, 16]} />
                    <meshStandardMaterial
                      color="#161926"
                      transparent={fadeProgress > 0.01}
                      opacity={Math.max(0.28, 1 - fadeProgress * 0.72)}
                      roughness={0.7}
                    />
                  </mesh>
                  <mesh position={[0, 0.68, 0]}>
                    <cylinderGeometry args={[0.365, 0.365, 0.065, 16]} />
                    <meshStandardMaterial
                      color="#FFE169"
                      emissive="#FFE169"
                      emissiveIntensity={0.5}
                      transparent={fadeProgress > 0.01}
                      opacity={Math.max(0.32, 1 - fadeProgress * 0.68)}
                    />
                  </mesh>
                </group>
                {/* Long coat skirt trailing below torso */}
                <mesh position={[0, -0.68, -0.04]}>
                  <boxGeometry args={[0.96, 0.88, 0.56]} />
                  <meshStandardMaterial
                    color="#151824"
                    emissive="#38BDF8"
                    emissiveIntensity={keeperGhostGlow ? 0.18 : 0}
                    transparent={fadeProgress > 0.01}
                    opacity={Math.max(0.26, 1 - fadeProgress * 0.72)}
                    roughness={0.78}
                  />
                </mesh>
              </>
            )}

            {/* Right-Hand Held Props */}
            <group position={[0.60, 0.34, 0]} rotation={[pose.rightArmX, 0, pose.rightArmZ]}>
              {/* Swinging Pocket Watch (Ep1 S2) */}
              {hasProp('pocket_watch_swing') && (
                <group position={[0, -0.74, 0.08]} rotation={[-pose.rightArmX * 0.85, 0, Math.sin(timeSec * 6.5) * 0.25]}>
                  {/* Chain */}
                  <mesh position={[0, -0.10, 0]}>
                    <cylinderGeometry args={[0.014, 0.014, 0.22, 6]} />
                    <meshStandardMaterial color="#FFD166" metalness={0.75} roughness={0.25} />
                  </mesh>
                  {/* Golden Watch Case */}
                  <mesh position={[0, -0.26, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                    <cylinderGeometry args={[0.16, 0.16, 0.06, 20]} />
                    <meshStandardMaterial color="#FFD166" emissive="#FFB703" emissiveIntensity={0.55} metalness={0.7} roughness={0.22} />
                  </mesh>
                  <mesh position={[0, -0.26, 0.032]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.125, 0.125, 0.01, 18]} />
                    <meshStandardMaterial color="#FFFDF5" />
                  </mesh>
                </group>
              )}

              {/* Smartphone Held (Ep4 S2) */}
              {hasProp('phone_held') && (
                <group position={[-0.22, -0.58, 0.16]} rotation={[-pose.rightArmX + 0.35, 0, 0.15]}>
                  <mesh castShadow>
                    <boxGeometry args={[0.20, 0.34, 0.03]} />
                    <meshStandardMaterial color="#181C24" roughness={0.3} />
                  </mesh>
                  <mesh position={[0, 0, 0.018]}>
                    <planeGeometry args={[0.16, 0.28]} />
                    <meshStandardMaterial color="#7DD3FC" emissive="#38BDF8" emissiveIntensity={1.2} />
                  </mesh>
                </group>
              )}
            </group>

            {/* Covered Birthday Cake Held by Mayor in Front (Ep1 S5) */}
            {hasProp('covered_cake_held') && (
              <group position={[0, -0.18, 0.62]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.38, 0.40, 0.06, 20]} />
                  <meshStandardMaterial color="#E2E8F0" roughness={0.4} />
                </mesh>
                {/* Cloth-draped cake dome */}
                <mesh position={[0, 0.24, 0]} castShadow>
                  <cylinderGeometry args={[0.30, 0.36, 0.44, 18]} />
                  <meshStandardMaterial color="#FFF8EC" roughness={0.85} />
                </mesh>
                <mesh position={[0, 0.48, 0]}>
                  <sphereGeometry args={[0.07, 10, 8]} />
                  <meshStandardMaterial color="#F59E0B" roughness={0.5} />
                </mesh>
              </group>
            )}

            {/* Tower of 6 Stackable Bakery Boxes Carried Up To Chin (Ep2 S2-S3) */}
            {hasProp('bakery_boxes_6') && (
              <group position={[0, -0.20, 0.64]}>
                {[0, 1, 2, 3, 4, 5].map((bi) => {
                  const wob = Math.sin(timeSec * 7.5 + bi * 0.7) * 0.018 * bi;
                  return (
                    <group key={bi} position={[wob, bi * 0.21, Math.cos(timeSec * 6.5 + bi) * 0.01 * bi]} rotation={[0, (bi % 2 === 0 ? 1 : -1) * 0.06, wob * 0.5]}>
                      <mesh castShadow>
                        <boxGeometry args={[0.62, 0.19, 0.54]} />
                        <meshStandardMaterial color={bi % 2 === 0 ? '#FFF5E4' : '#FFD6E0'} roughness={0.72} />
                      </mesh>
                      {/* Red bakery ribbon */}
                      <mesh position={[0, 0, 0]}>
                        <boxGeometry args={[0.635, 0.04, 0.08]} />
                        <meshStandardMaterial color="#E11D48" roughness={0.5} />
                      </mesh>
                      <mesh position={[0, 0, 0]}>
                        <boxGeometry args={[0.08, 0.20, 0.555]} />
                        <meshStandardMaterial color="#E11D48" roughness={0.5} />
                      </mesh>
                    </group>
                  );
                })}
              </group>
            )}
          </group>
        </group>
      </group>
    </group>
  );
};
