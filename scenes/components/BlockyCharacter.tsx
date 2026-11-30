import React, { useEffect, useMemo, useState } from 'react';
import { continueRender, delayRender, staticFile } from 'remotion';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type {
  AnimationName,
  CharacterConfig,
  ConsequenceVFXType,
  ExpressionName,
  StoryPropId,
} from '../../config/config';
import { blendPoses, computeCharacterPose, type CharacterPose } from '../lib/animations';
import { getFaceTexture, getOutfitTexture } from '../lib/faceTextures';
import { hashString } from '../lib/random';
import { CharacterStoryProps } from './StoryProps';

export const BLENDER_CAST_IDS = new Set([
  'milo',
  'clara',
  'toby',
  'grandma_dot',
  'mayor_bramble',
  'officer_pip',
  'sam',
  'chef_bruno',
  'ms_maple',
  'barnabas',
  'the_architect',
]);

// Matches audio/lipsync.py 4x3 Face Sprite Atlas grid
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

const FALLBACK_GEO = {
  torso: new RoundedBoxGeometry(0.84, 0.84, 0.44, 3, 0.055),
  head: new THREE.CylinderGeometry(0.28, 0.28, 0.54, 24),
  limb: new RoundedBoxGeometry(0.32, 0.78, 0.32, 3, 0.045),
  leg: new RoundedBoxGeometry(0.37, 0.78, 0.39, 3, 0.042),
};

export interface LipsyncFrameData {
  frame: number;
  mouth: string;
  energy: number;
  bodyEnergy?: number;
  speaking: boolean;
  blink: boolean;
}

export interface BlockyCharacterProps {
  character: CharacterConfig;
  position?: [number, number, number];
  rotationY?: number;
  animation?: AnimationName;
  /** Optional target animation to blend smoothly into across transitionAlpha (0..1) */
  blendToAnimation?: AnimationName;
  transitionAlpha?: number;
  expression?: ExpressionName;
  timeSec: number;
  isTalking?: boolean;
  lipsyncFrame?: LipsyncFrameData;
  vfx?: ConsequenceVFXType;
  vfxIntensity?: number;
  scaleMultiplier?: number;
  squashStretch?: [number, number, number];
  floatLiftY?: number;
  shadowRunDist?: number;
  turnObjectKind?: 'cone' | 'tree';
  storyProps?: StoryPropId[];
}

function resolveAtlasState(
  expression: ExpressionName,
  isBlinking: boolean,
  lipsyncFrame?: LipsyncFrameData
): string {
  // Dramatic non-neutral reactions override resting smile while silent,
  // while active phoneme shapes always drive the mouth during speech!
  if (lipsyncFrame) {
    if (lipsyncFrame.speaking) {
      if (expression === 'shock') return lipsyncFrame.energy > 0.4 ? 'shock' : 'talk_O';
      if (expression === 'scared') return lipsyncFrame.energy > 0.35 ? 'scared' : 'talk_E';
      return lipsyncFrame.mouth in ATLAS_CELLS ? lipsyncFrame.mouth : 'talk_A';
    }
    if (expression === 'shock') return 'shock';
    if (expression === 'scared') return 'scared';
    if (expression === 'angry') return 'angry';
    return lipsyncFrame.blink ? 'blink_smile' : 'closed_smile';
  }

  if (expression === 'shock') return 'shock';
  if (expression === 'scared') return 'scared';
  if (expression === 'angry') return 'angry';
  if (expression === 'smile') return isBlinking ? 'blink_smile' : 'closed_smile';
  if (expression === 'talk') return 'talk_A';
  return isBlinking ? 'blink_neutral' : 'closed_neutral';
}

interface LoadedBlenderAsset {
  gltf: GLTF;
  baseAtlas: THREE.Texture;
}

const glbLoader = new GLTFLoader();
const texLoader = new THREE.TextureLoader();
const blenderAssetSync = new Map<string, LoadedBlenderAsset>();
const blenderAssetPromises = new Map<string, Promise<LoadedBlenderAsset>>();

export function loadBlenderAsset(charId: string): Promise<LoadedBlenderAsset> {
  const existing = blenderAssetPromises.get(charId);
  if (existing) return existing;
  const promise = Promise.all([
    glbLoader.loadAsync(staticFile(`models/${charId}.glb`)),
    texLoader.loadAsync(staticFile(`textures/atlases/${charId}_atlas.png`)),
  ]).then(([gltf, baseAtlas]) => {
    const asset = { gltf, baseAtlas };
    blenderAssetSync.set(charId, asset);
    return asset;
  });
  blenderAssetPromises.set(charId, promise);
  return promise;
}

export function areBlenderAssetsReady(charIds: string[]): boolean {
  return charIds.every((id) => !BLENDER_CAST_IDS.has(id) || blenderAssetSync.has(id));
}

export function getCachedBlenderAsset(charId: string): LoadedBlenderAsset | null {
  return blenderAssetSync.get(charId) ?? null;
}

export function preloadBlenderCharacters(charIds: string[]): Promise<void> {
  const uniqueIds = Array.from(new Set(charIds)).filter((id) => BLENDER_CAST_IDS.has(id));
  return Promise.all(uniqueIds.map((id) => loadBlenderAsset(id))).then(() => undefined);
}

/**
 * Renders a real Blender 5.3.0 sculpted .glb character with:
 * - Deterministic Remotion delayRender() preloading (guaranteed zero invisible frames!)
 * - Smooth vertical-cylinder rounded toy head & curved cylindrical face wrap
 * - Live UV-offset phoneme lip-sync from 2048x1536 transparent anti-aliased Face Atlas PNG
 * - Smooth procedural pivot animation on named Blender nodes (torso, head,
 *   leftArm, rightArm, leftLeg, rightLeg)
 */
const BlenderGlbRig: React.FC<{
  character: CharacterConfig;
  pose: CharacterPose;
  atlasState: string;
  outfitTexture: THREE.CanvasTexture;
  widthScale: number;
  heightScale: number;
  squashStretch: [number, number, number];
}> = ({
  character,
  pose,
  atlasState,
  outfitTexture,
  widthScale,
  heightScale,
  squashStretch,
}) => {
  const [loaded, setLoaded] = useState<LoadedBlenderAsset | null>(
    () => blenderAssetSync.get(character.id) ?? null
  );

  useEffect(() => {
    const cached = blenderAssetSync.get(character.id);
    if (cached) {
      setLoaded(cached);
      return;
    }
    let cancelled = false;
    const handle = delayRender(`Loading Blender GLB + Face Atlas for ${character.id}`);
    loadBlenderAsset(character.id)
      .then((asset) => {
        const box = new THREE.Box3().setFromObject(asset.gltf.scene);
        const meshes: string[] = [];
        asset.gltf.scene.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) meshes.push(o.name);
        });
        console.log(
          `[BlenderGlbRig] Loaded ${character.id}: meshes=${meshes.length} (${meshes.slice(0, 6).join(',')}), bboxY=[${box.min.y.toFixed(2)}, ${box.max.y.toFixed(2)}], bboxZ=[${box.min.z.toFixed(2)}, ${box.max.z.toFixed(2)}]`
        );
        if (!cancelled) {
          setLoaded(asset);
        }
        // Wait 2 animation frames so R3F renders the newly mounted GLB before Remotion captures!
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            continueRender(handle);
          });
        });
      })
      .catch((err) => {
        console.error(`[BlenderGlbRig] Failed loading ${character.id}:`, err);
        continueRender(handle);
      });
    return () => {
      cancelled = true;
    };
  }, [character.id]);

  // Per-instance cloned scene + per-instance UV-offsettable transparent face decal atlas
  const instance = useMemo(() => {
    if (!loaded) return null;
    const root = loaded.gltf.scene.clone(true);
    const tex = loaded.baseAtlas.clone();
    tex.colorSpace = THREE.SRGBColorSpace;
    // glTF 2.0 flips V on export so V=0 is top of faceQuad and V=1 is bottom.
    // With flipY = false, V=0 samples PNG top (row 0) and V=1 samples PNG bottom (row 2)!
    tex.flipY = false;
    tex.repeat.set(0.25, 1 / 3);
    tex.needsUpdate = true;

    const gltfOutfitTex = outfitTexture.clone();
    gltfOutfitTex.colorSpace = THREE.SRGBColorSpace;
    gltfOutfitTex.flipY = false;
    gltfOutfitTex.needsUpdate = true;

    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (mesh.name === 'faceQuad') {
          mesh.castShadow = false;
          mesh.receiveShadow = true;
          mesh.renderOrder = 2;
          const m = new THREE.MeshStandardMaterial({
            map: tex,
            transparent: true,
            depthWrite: false,
            roughness: 0.36,
            metalness: 0.02,
          });
          mesh.material = m;
        } else if (mesh.name === 'torsoFront') {
          mesh.castShadow = false;
          mesh.receiveShadow = true;
          const m = new THREE.MeshStandardMaterial({
            map: gltfOutfitTex,
            roughness: 0.64,
            metalness: 0.03,
          });
          mesh.material = m;
        } else {
          mesh.castShadow = true;
          mesh.receiveShadow = true;
        }
      }
    });

    return { cloned: root, faceAtlasTex: tex };
  }, [loaded, outfitTexture]);

  if (!instance) return null;
  const { cloned, faceAtlasTex } = instance;

  // Apply exact phoneme sprite cell UV offset synchronously for this frame!
  const [col, row] = ATLAS_CELLS[atlasState] ?? ATLAS_CELLS.closed_smile;
  faceAtlasTex.offset.set(col * 0.25, row / 3);

  // Apply smooth pose rotations directly to Blender's named pivots
  const torso = cloned.getObjectByName('torso');
  const head = cloned.getObjectByName('head');
  const leftArm = cloned.getObjectByName('leftArm');
  const rightArm = cloned.getObjectByName('rightArm');
  const leftLeg = cloned.getObjectByName('leftLeg');
  const rightLeg = cloned.getObjectByName('rightLeg');

  if (torso) torso.rotation.set(pose.torsoTiltX, pose.torsoTwistY, 0);
  if (head) head.rotation.set(pose.headRotX, pose.headRotY, pose.headRotZ);
  if (leftArm) leftArm.rotation.set(pose.leftArmX, 0, pose.leftArmZ);
  if (rightArm) rightArm.rotation.set(pose.rightArmX, 0, pose.rightArmZ);
  if (leftLeg) leftLeg.rotation.set(pose.leftLegX, 0, pose.leftLegZ);
  if (rightLeg) rightLeg.rotation.set(pose.rightLegX, 0, pose.rightLegZ);

  return (
    <group
      position={[0, pose.rootY, 0]}
      rotation={[pose.rootTiltX, pose.rootYawOffset, pose.rootTiltZ]}
      scale={[
        widthScale * squashStretch[0],
        heightScale * squashStretch[1],
        widthScale * squashStretch[2],
      ]}
    >
      <primitive object={cloned} />
    </group>
  );
};

/**
 * Unified Character Renderer:
 * - Uses REAL Blender 5.3.0 sculpted .glb + 12-state phoneme atlas for all 11 cast members!
 * - Uses lightweight beveled procedural rig for dynamically generated Random NPC crowd extras.
 */
export const BlockyCharacter: React.FC<BlockyCharacterProps> = ({
  character,
  position = [0, 0, 0],
  rotationY = 0,
  animation = 'idle',
  blendToAnimation,
  transitionAlpha = 0,
  expression = 'neutral',
  timeSec,
  isTalking = false,
  lipsyncFrame,
  vfx = 'none',
  vfxIntensity = 0,
  scaleMultiplier = 1,
  squashStretch = [1, 1, 1],
  floatLiftY = 0,
  shadowRunDist = 0,
  storyProps,
}) => {
  const app = character.appearance;
  if (!app) return null;

  const seedOffset = useMemo(() => (hashString(character.id) % 1000) / 100, [character.id]);
  const speakingNow = lipsyncFrame ? lipsyncFrame.speaking : isTalking;
  // Use heavily smoothed bodyEnergy so arms & head move with calm studio weight (zero shivering!)
  const bodyEnergyNow = lipsyncFrame
    ? (lipsyncFrame.bodyEnergy ?? lipsyncFrame.energy * 0.65)
    : isTalking
    ? 0.45
    : 0;

  const basePose = computeCharacterPose(animation, timeSec, seedOffset, speakingNow, bodyEnergyNow);
  const pose =
    blendToAnimation && transitionAlpha > 0.001
      ? blendPoses(
          basePose,
          computeCharacterPose(blendToAnimation, timeSec, seedOffset, speakingNow, bodyEnergyNow),
          transitionAlpha
        )
      : basePose;

  const outfitTexture = useMemo(
    () =>
      getOutfitTexture(
        app.outfitPattern,
        app.shirtColor,
        app.accentColor,
        app.pantsColor
      ),
    [app.outfitPattern, app.shirtColor, app.accentColor, app.pantsColor]
  );

  const npcFaceTexture = useMemo(
    () =>
      BLENDER_CAST_IDS.has(character.id)
        ? null
        : getFaceTexture(app.skinColor, expression, pose.isBlinking, false),
    [character.id, app.skinColor, expression, pose.isBlinking]
  );

  const atlasState = resolveAtlasState(expression, pose.isBlinking, lipsyncFrame);
  const isBlenderCast = BLENDER_CAST_IDS.has(character.id);
  const p = Math.max(0, Math.min(1, vfxIntensity));

  const isShadowDetached = vfx === 'shadow_run_away' && shadowRunDist > 0.05;
  const floatBob =
    vfx === 'float' && floatLiftY > 0.05 ? Math.sin(timeSec * 3.8 + seedOffset) * 0.14 : 0;
  const totalLift = floatLiftY + floatBob;
  const floatTiltZ =
    vfx === 'float' && floatLiftY > 0.05 ? Math.sin(timeSec * 2.4 + seedOffset) * 0.10 : 0;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Soft grounded contact AO shadow */}
      {!isShadowDetached && (
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry
            args={[
              0.56 * app.widthScale * scaleMultiplier * Math.max(0.35, 1 - totalLift * 0.12),
              22,
            ]}
          />
          <meshBasicMaterial
            color="#151C26"
            transparent
            opacity={0.36 * Math.max(0.25, 1 - totalLift * 0.14)}
          />
        </mesh>
      )}

      {/* Detached Runaway Shadow VFX */}
      {isShadowDetached && (
        <group position={[shadowRunDist * 0.85, 0.03, shadowRunDist * 0.65]} rotation={[0, 0.55, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.76, 0.92]} />
            <meshBasicMaterial color="#0A0C12" transparent opacity={0.88} />
          </mesh>
          <mesh position={[0, 0.004, -0.66]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.30, 16]} />
            <meshBasicMaterial color="#0A0C12" transparent opacity={0.9} />
          </mesh>
          <mesh position={[-0.22, 0.004, 0.56 + Math.sin(timeSec * 16) * 0.24]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.25, 0.54]} />
            <meshBasicMaterial color="#0A0C12" transparent opacity={0.86} />
          </mesh>
          <mesh position={[0.22, 0.004, 0.56 - Math.sin(timeSec * 16) * 0.24]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.25, 0.54]} />
            <meshBasicMaterial color="#0A0C12" transparent opacity={0.86} />
          </mesh>
          <mesh position={[-0.10, 0.012, -0.70]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.055, 10]} />
            <meshBasicMaterial color="#FFE14D" />
          </mesh>
          <mesh position={[0.10, 0.012, -0.70]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.055, 10]} />
            <meshBasicMaterial color="#FFE14D" />
          </mesh>
        </group>
      )}

      <group
        position={[0, totalLift, 0]}
        rotation={[0, 0, floatTiltZ]}
        scale={[scaleMultiplier, scaleMultiplier, scaleMultiplier]}
      >
        {isBlenderCast ? (
          <BlenderGlbRig
            character={character}
            pose={pose}
            atlasState={atlasState}
            outfitTexture={outfitTexture}
            widthScale={app.widthScale}
            heightScale={app.heightScale}
            squashStretch={squashStretch}
          />
        ) : (
          /* Lightweight beveled procedural rig for Random NPC background crowd */
          <group
            position={[0, pose.rootY, 0]}
            rotation={[pose.rootTiltX, pose.rootYawOffset, pose.rootTiltZ]}
            scale={[app.widthScale, app.heightScale, app.widthScale]}
          >
            <group position={[0, 1.22, 0]} rotation={[pose.torsoTiltX, pose.torsoTwistY, 0]}>
              <mesh geometry={FALLBACK_GEO.torso} castShadow receiveShadow>
                <meshStandardMaterial color={app.shirtColor} roughness={0.68} />
              </mesh>
              <mesh position={[0, 0, 0.224]}>
                <planeGeometry args={[0.72, 0.72]} />
                <meshStandardMaterial map={outfitTexture} roughness={0.68} />
              </mesh>
              <group position={[0, 0.44, 0]} rotation={[pose.headRotX, pose.headRotY, pose.headRotZ]}>
                <mesh geometry={FALLBACK_GEO.head} position={[0, 0.30, 0]} castShadow>
                  <meshStandardMaterial color={app.skinColor} roughness={0.58} />
                </mesh>
                {npcFaceTexture && (
                  <mesh position={[0, 0.30, 0.285]}>
                    <planeGeometry args={[0.38, 0.36]} />
                    <meshStandardMaterial map={npcFaceTexture} roughness={0.54} />
                  </mesh>
                )}
                <mesh position={[0, 0.56, 0]} castShadow>
                  <sphereGeometry args={[0.295, 14, 10]} />
                  <meshStandardMaterial color={app.hairColor} roughness={0.68} />
                </mesh>
              </group>
              <group position={[-0.60, 0.34, 0]} rotation={[pose.leftArmX, 0, pose.leftArmZ]}>
                <mesh geometry={FALLBACK_GEO.limb} position={[0, -0.35, 0]} castShadow>
                  <meshStandardMaterial color={app.shirtColor} roughness={0.7} />
                </mesh>
              </group>
              <group position={[0.60, 0.34, 0]} rotation={[pose.rightArmX, 0, pose.rightArmZ]}>
                <mesh geometry={FALLBACK_GEO.limb} position={[0, -0.35, 0]} castShadow>
                  <meshStandardMaterial color={app.shirtColor} roughness={0.7} />
                </mesh>
              </group>
            </group>
            <group position={[-0.21, 0.80, 0]} rotation={[pose.leftLegX, 0, pose.leftLegZ]}>
              <mesh geometry={FALLBACK_GEO.leg} position={[0, -0.39, 0]} castShadow>
                <meshStandardMaterial color={app.pantsColor} roughness={0.74} />
              </mesh>
            </group>
            <group position={[0.21, 0.80, 0]} rotation={[pose.rightLegX, 0, pose.rightLegZ]}>
              <mesh geometry={FALLBACK_GEO.leg} position={[0, -0.39, 0]} castShadow>
                <meshStandardMaterial color={app.pantsColor} roughness={0.74} />
              </mesh>
            </group>
          </group>
        )}
        {/* Bespoke 3D Story-Detail Props attached seamlessly to character pivots! */}
        {storyProps && storyProps.length > 0 && (
          <CharacterStoryProps
            propsList={storyProps}
            pose={pose}
            timeSec={timeSec}
            widthScale={app.widthScale * squashStretch[0]}
            heightScale={app.heightScale * squashStretch[1]}
          />
        )}
      </group>

      {/* Clean subtle magic sparkles on shrink/grow/float */}
      {(vfx === 'shrink' || vfx === 'grow' || vfx === 'float') && p > 0.08 && (
        <group position={[0, vfx === 'float' ? totalLift * 0.75 : 0, 0]}>
          {vfx === 'float' && (
            <mesh position={[0, -0.15, 0]} rotation={[Math.PI / 2, 0, timeSec * 1.8]}>
              <torusGeometry args={[0.72, 0.035, 8, 28]} />
              <meshStandardMaterial
                color="#6CE5FF"
                emissive="#38BDF8"
                emissiveIntensity={1.4}
                transparent
                opacity={0.72 * p}
              />
            </mesh>
          )}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const ang = (i / 6) * Math.PI * 2 + timeSec * 2.2;
            const r = (0.68 + Math.sin(timeSec * 4 + i) * 0.12) * Math.max(0.45, scaleMultiplier);
            const dir = vfx === 'shrink' ? -1.2 : 1.4;
            const y =
              (0.35 + ((timeSec * dir + i * 0.4 + 10) % 1.8)) *
              Math.max(0.45, scaleMultiplier);
            const col = vfx === 'grow' ? '#FFE169' : vfx === 'float' ? '#6CE5FF' : '#FF7A90';
            const em = vfx === 'grow' ? '#FFB703' : vfx === 'float' ? '#38BDF8' : '#FF4757';
            return (
              <mesh key={i} position={[Math.cos(ang) * r, y, Math.sin(ang) * r]} rotation={[timeSec * 2, timeSec * 3, 0]}>
                <octahedronGeometry args={[0.075 * Math.max(0.55, scaleMultiplier), 0]} />
                <meshStandardMaterial
                  color={col}
                  emissive={em}
                  emissiveIntensity={1.5}
                  transparent
                  opacity={0.85 * p}
                />
              </mesh>
            );
          })}
        </group>
      )}
    </group>
  );
};
