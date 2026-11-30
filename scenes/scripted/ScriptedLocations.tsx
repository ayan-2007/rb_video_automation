import React, { useMemo } from 'react';
import * as THREE from 'three';
import { getWorldTexture } from '../lib/worldTextures';
import {
  AtmosphericMotes,
  BlockyCar,
  BlockyHouse,
  BlockyTree,
  FairyStringLights,
  ParkBench,
  SignBoard,
  StreetLamp,
} from '../locations/Props';
import { BusStopSign3D } from './KitVFX';

export type ScriptedLightingPreset =
  | 'day'
  | 'sunset'
  | 'sunset_right'
  | 'sunset_low12'
  | 'dusk'
  | 'night'
  | 'warm_night'
  | 'golden_hour';

interface LightSpec {
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  sunColor: string;
  sunInt: number;
  sunPos: [number, number, number];
  ambColor: string;
  ambInt: number;
  hemiSky: string;
  hemiGnd: string;
  rimColor: string;
  rimInt: number;
  lampsOn: boolean;
}

const PRESETS: Record<ScriptedLightingPreset, LightSpec> = {
  day: {
    skyTop: '#5B8FD9',
    skyBottom: '#BCE0FF',
    fogColor: '#BCE0FF',
    sunColor: '#FFF7E8',
    sunInt: 2.3,
    sunPos: [14, 24, 12],
    ambColor: '#FFFFFF',
    ambInt: 0.78,
    hemiSky: '#A6D1FA',
    hemiGnd: '#5A7B48',
    rimColor: '#FFF4D4',
    rimInt: 0.75,
    lampsOn: false,
  },
  sunset: {
    skyTop: '#3E4F7A',
    skyBottom: '#F29F6D',
    fogColor: '#DF9B76',
    sunColor: '#FFB870',
    sunInt: 2.15,
    sunPos: [-20, 8.5, 8],
    ambColor: '#F2CFAF',
    ambInt: 0.58,
    hemiSky: '#8290C2',
    hemiGnd: '#4D4738',
    rimColor: '#FF9A4D',
    rimInt: 1.25,
    lampsOn: true,
  },
  sunset_right: {
    // Ep1 S2: low sun, long orange light from the RIGHT (+X)
    skyTop: '#42527A',
    skyBottom: '#F5A169',
    fogColor: '#E29E73',
    sunColor: '#FFA95C',
    sunInt: 2.25,
    sunPos: [24, 6.2, 6],
    ambColor: '#F2D0B0',
    ambInt: 0.58,
    hemiSky: '#8A94C4',
    hemiGnd: '#544637',
    rimColor: '#FF8C42',
    rimInt: 1.35,
    lampsOn: true,
  },
  sunset_low12: {
    // Ep4: golden hour low (12 degrees elevation -> long dramatic shadows!)
    skyTop: '#3B4270',
    skyBottom: '#F69D62',
    fogColor: '#DE926A',
    sunColor: '#FFA45B',
    sunInt: 2.35,
    sunPos: [-26, 5.5, -10],
    ambColor: '#EBC5A5',
    ambInt: 0.54,
    hemiSky: '#7A7FB8',
    hemiGnd: '#4A4336',
    rimColor: '#FF9E54',
    rimInt: 1.35,
    lampsOn: true,
  },
  dusk: {
    skyTop: '#1D1838',
    skyBottom: '#5B396E',
    fogColor: '#422B56',
    sunColor: '#B589D6',
    sunInt: 1.05,
    sunPos: [-16, 6, 8],
    ambColor: '#846FA8',
    ambInt: 0.48,
    hemiSky: '#584282',
    hemiGnd: '#2B2B38',
    rimColor: '#C084FC',
    rimInt: 1.15,
    lampsOn: true,
  },
  night: {
    skyTop: '#0E1228',
    skyBottom: '#252147',
    fogColor: '#1E1B3B',
    sunColor: '#9DC4FF',
    sunInt: 1.05,
    sunPos: [-12, 18, 8],
    ambColor: '#6972A8',
    ambInt: 0.48,
    hemiSky: '#3F467A',
    hemiGnd: '#1E2A32',
    rimColor: '#7DD3FC',
    rimInt: 1.25,
    lampsOn: true,
  },
  warm_night: {
    skyTop: '#141730',
    skyBottom: '#3D2E54',
    fogColor: '#322645',
    sunColor: '#FFD599',
    sunInt: 1.35,
    sunPos: [-8, 14, 10],
    ambColor: '#A88978',
    ambInt: 0.60,
    hemiSky: '#6E5A82',
    hemiGnd: '#3D322A',
    rimColor: '#FFD166',
    rimInt: 1.45,
    lampsOn: true,
  },
  golden_hour: {
    skyTop: '#4A6FA5',
    skyBottom: '#FFD28A',
    fogColor: '#F0C486',
    sunColor: '#FFD07B',
    sunInt: 2.3,
    sunPos: [-18, 9.5, 10],
    ambColor: '#FFE0B5',
    ambInt: 0.68,
    hemiSky: '#9BB7E0',
    hemiGnd: '#5D5A3E',
    rimColor: '#FFD166',
    rimInt: 1.35,
    lampsOn: true,
  },
};

function lerpHex(a: string, b: string, t: number): string {
  const ca = new THREE.Color(a);
  const cb = new THREE.Color(b);
  ca.lerp(cb, Math.max(0, Math.min(1, t)));
  return '#' + ca.getHexString();
}

function resolveLight(
  preset: ScriptedLightingPreset,
  lerpTo?: ScriptedLightingPreset,
  lerpT = 0
): LightSpec {
  const a = PRESETS[preset];
  if (!lerpTo || lerpT <= 0.001) return a;
  const b = PRESETS[lerpTo];
  const t = Math.max(0, Math.min(1, lerpT));
  return {
    skyTop: lerpHex(a.skyTop, b.skyTop, t),
    skyBottom: lerpHex(a.skyBottom, b.skyBottom, t),
    fogColor: lerpHex(a.fogColor, b.fogColor, t),
    sunColor: lerpHex(a.sunColor, b.sunColor, t),
    sunInt: a.sunInt + (b.sunInt - a.sunInt) * t,
    sunPos: [
      a.sunPos[0] + (b.sunPos[0] - a.sunPos[0]) * t,
      a.sunPos[1] + (b.sunPos[1] - a.sunPos[1]) * t,
      a.sunPos[2] + (b.sunPos[2] - a.sunPos[2]) * t,
    ],
    ambColor: lerpHex(a.ambColor, b.ambColor, t),
    ambInt: a.ambInt + (b.ambInt - a.ambInt) * t,
    hemiSky: lerpHex(a.hemiSky, b.hemiSky, t),
    hemiGnd: lerpHex(a.hemiGnd, b.hemiGnd, t),
    rimColor: lerpHex(a.rimColor, b.rimColor, t),
    rimInt: a.rimInt + (b.rimInt - a.rimInt) * t,
    lampsOn: t > 0.4 ? b.lampsOn : a.lampsOn,
  };
}

export const DynamicEnvironment: React.FC<{
  preset: ScriptedLightingPreset;
  lerpTo?: ScriptedLightingPreset;
  lerpT?: number;
  isInterior?: boolean;
  includeHills?: boolean;
}> = ({ preset, lerpTo, lerpT = 0, isInterior = false, includeHills = true }) => {
  const L = resolveLight(preset, lerpTo, lerpT);
  const isNight = preset === 'night' || preset === 'warm_night' || (lerpTo === 'night' && lerpT > 0.6);

  const skyTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, L.skyTop);
    g.addColorStop(0.68, L.skyBottom);
    g.addColorStop(1, L.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [L.skyTop, L.skyBottom]);

  return (
    <group>
      {!isInterior && <color attach="background" args={[L.skyBottom]} />}
      {!isInterior && <fog attach="fog" args={[L.fogColor, 24, 92]} />}
      <ambientLight color={L.ambColor} intensity={isInterior ? 0.95 : L.ambInt} />
      <hemisphereLight args={[L.hemiSky, L.hemiGnd, isInterior ? 0.65 : 0.88]} />
      <directionalLight
        position={L.sunPos}
        color={L.sunColor}
        intensity={isInterior ? 1.35 : L.sunInt}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
      />
      <directionalLight
        position={[-L.sunPos[0] * 0.65, 10, -L.sunPos[2] * 0.7]}
        color={L.rimColor}
        intensity={L.rimInt}
      />

      {!isInterior && (
        <>
          <mesh>
            <sphereGeometry args={[86, 24, 16]} />
            <meshBasicMaterial map={skyTex} side={THREE.BackSide} fog={false} />
          </mesh>
          {/* Low glowing sunset sun disc */}
          {(preset === 'sunset' || preset === 'sunset_right' || preset === 'sunset_low12' || preset === 'golden_hour') && (
            <mesh position={[L.sunPos[0] * 2.2, Math.max(8, L.sunPos[1] * 2.0), -54]}>
              <sphereGeometry args={[4.4, 20, 20]} />
              <meshBasicMaterial color="#FFE4A3" fog={false} />
            </mesh>
          )}
          {/* Clouds during daytime / sunset */}
          {!isNight && (
            <group position={[0, 20, -34]}>
              {[
                [-18, 4, -6, 1.3],
                [-4, 8, -10, 1.1],
                [14, 5, -4, 1.4],
                [24, 10, -14, 1.0],
              ].map(([x, y, z, s], i) => (
                <group key={i} position={[x, y, z]} scale={[s, s * 0.52, s]}>
                  <mesh>
                    <sphereGeometry args={[2.5, 12, 10]} />
                    <meshStandardMaterial color={preset === 'day' ? '#F1F5F9' : '#F8D4B8'} roughness={0.95} fog={false} />
                  </mesh>
                  <mesh position={[-2.0, -0.3, 0]}>
                    <sphereGeometry args={[1.8, 10, 8]} />
                    <meshStandardMaterial color={preset === 'day' ? '#E8EFF5' : '#EFC4A5'} roughness={0.95} fog={false} />
                  </mesh>
                  <mesh position={[2.0, -0.25, 0]}>
                    <sphereGeometry args={[1.9, 10, 8]} />
                    <meshStandardMaterial color={preset === 'day' ? '#E8EFF5' : '#EFC4A5'} roughness={0.95} fog={false} />
                  </mesh>
                </group>
              ))}
            </group>
          )}
          {/* Moon & stars at night */}
          {isNight && (
            <group>
              <mesh position={[-16, 26, -48]}>
                <sphereGeometry args={[3.2, 16, 16]} />
                <meshBasicMaterial color="#FFF7D6" fog={false} />
              </mesh>
              {[
                [-26, 32, -52], [-10, 38, -50], [8, 35, -52], [22, 30, -48],
                [-32, 22, -44], [28, 25, -45], [0, 39, -54], [14, 20, -46],
              ].map(([x, y, z], i) => (
                <mesh key={i} position={[x, y, z]}>
                  <octahedronGeometry args={[0.35, 0]} />
                  <meshBasicMaterial color="#FFFBEB" fog={false} />
                </mesh>
              ))}
            </group>
          )}
          {/* Rolling mossy horizon hills */}
          {includeHills && (
            <group>
              {[
                [-26, -4, -46, 26, 14, 18],
                [4, -5, -52, 32, 16, 20],
                [32, -4, -44, 24, 13, 18],
              ].map(([x, y, z, sx, sy, sz], i) => (
                <mesh key={i} position={[x, y, z]} scale={[sx, sy, sz]}>
                  <sphereGeometry args={[1, 18, 12]} />
                  <meshStandardMaterial color={isNight ? '#213428' : '#4C7A3D'} roughness={0.92} />
                </mesh>
              ))}
            </group>
          )}
        </>
      )}
    </group>
  );
};

/**
 * 1. SCRIPTED TOWN SQUARE — Fountain at center (running toggle!), Clock Tower at (0, 0, -14),
 * Bakery steps at (8, 0, -6), bus stop sign, benches, trees, streetlamps.
 */
export const ScriptedTownSquare: React.FC<{
  preset: ScriptedLightingPreset;
  lerpTo?: ScriptedLightingPreset;
  lerpT?: number;
  timeSec: number;
  fountainRunning?: boolean;
  showBakerySteps?: boolean;
  showGrandmaBench?: boolean;
}> = ({
  preset,
  lerpTo,
  lerpT = 0,
  timeSec,
  fountainRunning = true,
  showBakerySteps = true,
  showGrandmaBench = false,
}) => {
  const lit = preset !== 'day';
  const grassTex = useMemo(() => getWorldTexture('grass', '#4C7A3D', 18, 18), []);
  const stoneTex = useMemo(() => getWorldTexture('stone', '#9EA6AE', 8, 8), []);
  const towerStone = useMemo(() => getWorldTexture('brick', '#D4CFC2', 3, 5), []);

  return (
    <group>
      <DynamicEnvironment preset={preset} lerpTo={lerpTo} lerpT={lerpT} />

      {/* Park Grass Ground */}
      <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial map={grassTex} roughness={0.92} />
      </mesh>

      {/* Central Cobble Plaza */}
      <mesh position={[0, 0.008, -1]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[11.5, 36]} />
        <meshStandardMaterial map={stoneTex} roughness={0.86} />
      </mesh>

      {/* Central Tiered Fountain at (0, 0, -1.8) */}
      <group position={[0, 0, -1.8]}>
        <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[2.2, 2.4, 0.56, 24]} />
          <meshStandardMaterial color="#C8CFD6" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.44, 0]}>
          <cylinderGeometry args={[1.95, 1.95, 0.28, 24]} />
          <meshStandardMaterial
            color={fountainRunning ? '#4E94D4' : '#334E68'}
            roughness={fountainRunning ? 0.22 : 0.45}
            metalness={0.14}
          />
        </mesh>
        <mesh position={[0, 1.15, 0]} castShadow>
          <cylinderGeometry args={[0.42, 0.56, 1.4, 16]} />
          <meshStandardMaterial color="#BCC4CC" roughness={0.76} />
        </mesh>
        <mesh position={[0, 1.88, 0]} castShadow>
          <cylinderGeometry args={[1.15, 0.82, 0.30, 20]} />
          <meshStandardMaterial color="#D1D7DD" roughness={0.75} />
        </mesh>
        {fountainRunning &&
          [0, 1, 2, 3, 4, 5].map((i) => {
            const ang = (i / 6) * Math.PI * 2 + timeSec * 1.9;
            return (
              <mesh
                key={i}
                position={[
                  Math.cos(ang) * 0.65,
                  2.15 + Math.sin(timeSec * 6.5 + i) * 0.18,
                  Math.sin(ang) * 0.65,
                ]}
              >
                <sphereGeometry args={[0.13, 8, 8]} />
                <meshStandardMaterial color="#93C5FD" emissive="#60A5FA" emissiveIntensity={0.45} transparent opacity={0.85} />
              </mesh>
            );
          })}
      </group>

      {/* Clock Tower at back (x=0, z=-14) per Story 1 & 3 specs! */}
      <group position={[0, 0, -14]}>
        <mesh position={[0, 4.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.0, 9.2, 4.0]} />
          <meshStandardMaterial map={towerStone} roughness={0.82} />
        </mesh>
        <mesh position={[0, 9.35, 0]} castShadow>
          <boxGeometry args={[4.5, 0.44, 4.5]} />
          <meshStandardMaterial color="#8A7761" roughness={0.78} />
        </mesh>
        <mesh position={[0, 11.4, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[3.2, 3.8, 4]} />
          <meshStandardMaterial color="#2E353E" roughness={0.72} />
        </mesh>
        <mesh position={[0, 13.7, 0]}>
          <cylinderGeometry args={[0.08, 0.14, 1.2, 8]} />
          <meshStandardMaterial color="#FFE169" emissive="#FFE14D" emissiveIntensity={0.8} />
        </mesh>
        <mesh position={[0, 6.9, 2.05]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.45, 1.45, 0.10, 24]} />
          <meshStandardMaterial color="#FFFDF5" emissive="#FFE8A3" emissiveIntensity={lit ? 1.15 : 0.25} />
        </mesh>
        <mesh position={[0, 7.25, 2.13]} rotation={[0, 0, -timeSec * 0.35]}>
          <boxGeometry args={[0.12, 0.90, 0.06]} />
          <meshStandardMaterial color="#181C24" />
        </mesh>
        <mesh position={[0.30, 6.9, 2.13]} rotation={[0, 0, Math.PI / 2]}>
          <boxGeometry args={[0.12, 0.66, 0.06]} />
          <meshStandardMaterial color="#C93B32" />
        </mesh>
        <SignBoard
          position={[0, 3.7, 2.08]}
          size={[3.2, 0.88]}
          title="BRAMBLEBROOK"
          subtitle="EST. RULE #1"
          bgColor="#1A2233"
          textColor="#FFE14D"
          borderColor="#FFE14D"
          emissive={lit}
        />
      </group>

      {/* Bakery Building & Steps at (x=11.8, z=-9.2) for Ep1 S5-S6 — open steps at (8.0, -6.0) */}
      {showBakerySteps && (
        <group position={[11.6, 0, -9.2]} rotation={[0, -0.55, 0]}>
          <BlockyHouse position={[0, 0, 0]} wallColor="#E4C9A8" roofColor="#8B3A2B" width={5.6} height={4.4} depth={4.8} windowsLit={lit} />
          <SignBoard
            position={[0, 3.8, 2.48]}
            size={[3.4, 0.85]}
            title="BAKERY"
            bgColor="#FFF3D6"
            textColor="#9E3B2B"
            borderColor="#D95D5D"
            emissive={lit}
          />
          {/* Stone bakery steps extending cleanly into moonlight */}
          <mesh position={[0, 0.14, 3.25]} receiveShadow>
            <boxGeometry args={[2.6, 0.28, 1.4]} />
            <meshStandardMaterial color="#B8C0C8" roughness={0.85} />
          </mesh>
        </group>
      )}

      {/* Optional Bench at (-4, 0, 1.8) for Ep3 S4-S6 */}
      {showGrandmaBench && <ParkBench position={[-4.0, 0, 1.8]} rotationY={0.18} />}

      {/* Bus Stop Sign Kit Piece */}
      <BusStopSign3D position={[6.8, 0, 4.2]} rotationY={-0.6} />

      {/* Perimeter Trees, Streetlamps & Houses */}
      <BlockyTree position={[-9.5, 0, -6.5]} variant="autumn" scale={1.15} />
      <BlockyTree position={[9.5, 0, 3.5]} variant="pine" scale={1.15} />
      <BlockyTree position={[-10.5, 0, 4.5]} variant="leafy" scale={1.1} />
      <BlockyTree position={[-12.5, 0, -12.0]} variant="pine" scale={1.25} />
      <BlockyTree position={[12.5, 0, -12.0]} variant="autumn" scale={1.2} />

      <StreetLamp position={[-7.5, 0, 5.2]} rotationY={0.2} lit={lit} />
      <StreetLamp position={[7.5, 0, 5.2]} rotationY={Math.PI - 0.2} lit={lit} />
      <StreetLamp position={[-6.8, 0, -8.5]} rotationY={0} lit={lit} />
      <StreetLamp position={[6.8, 0, -8.5]} rotationY={Math.PI} lit={lit} />

      <BlockyHouse position={[-14.5, 0, -11.5]} rotationY={0.35} wallColor="#C8A84B" roofColor="#2E353E" windowsLit={lit} />
      <BlockyHouse position={[-16.0, 0, 3.5]} rotationY={Math.PI / 2} wallColor="#5C7388" roofColor="#7D3B32" windowsLit={lit} />

      {lit && <FairyStringLights start={[-7.2, 4.4, 5.0]} end={[7.2, 4.4, 5.0]} sag={0.75} count={13} color="#FFE08A" />}
      <AtmosphericMotes timeSec={timeSec} kind={lit ? 'fireflies' : 'sunbeams'} count={20} radius={10} />
    </group>
  );
};

/**
 * 2. SCRIPTED TOWN ENTRANCE — Dirt road toward camera, wooden "WELCOME" sign at (3, -3),
 * street lamp at (-4, -5), optional park-side bench at (6, -4) for Ep4 S2!
 */
export const ScriptedTownEntrance: React.FC<{
  preset: ScriptedLightingPreset;
  timeSec: number;
  showParkBench?: boolean;
}> = ({ preset, timeSec, showParkBench = false }) => {
  const lit = preset !== 'day';
  const grassTex = useMemo(() => getWorldTexture('grass', '#4C7A3D', 18, 18), []);

  return (
    <group>
      <DynamicEnvironment preset={preset} />
      <mesh position={[0, -0.05, -6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial map={grassTex} roughness={0.92} />
      </mesh>
      {/* Warm dirt entrance road leading toward camera */}
      <mesh position={[0, 0.015, -6]} receiveShadow>
        <boxGeometry args={[5.2, 0.04, 48]} />
        <meshStandardMaterial color="#8B6F52" roughness={0.95} />
      </mesh>
      {/* Stone road edges */}
      {[-2.7, 2.7].map((x, i) => (
        <mesh key={i} position={[x, 0.04, -6]} receiveShadow>
          <boxGeometry args={[0.28, 0.08, 48]} />
          <meshStandardMaterial color="#9CA3AF" roughness={0.9} />
        </mesh>
      ))}
      {/* Wooden "WELCOME" Sign at (x=3, z=-3) per Story 1 S2! */}
      <group position={[3.0, 0, -3.0]} rotation={[0, -0.25, 0]}>
        <mesh position={[-1.0, 1.3, 0]} castShadow>
          <boxGeometry args={[0.20, 2.6, 0.20]} />
          <meshStandardMaterial color="#6B4A30" roughness={0.88} />
        </mesh>
        <mesh position={[1.0, 1.3, 0]} castShadow>
          <boxGeometry args={[0.20, 2.6, 0.20]} />
          <meshStandardMaterial color="#6B4A30" roughness={0.88} />
        </mesh>
        <SignBoard
          position={[0, 2.15, 0.04]}
          size={[2.8, 1.15]}
          title="WELCOME"
          subtitle="TO BRAMBLEBROOK"
          bgColor="#7A5234"
          textColor="#FFE14D"
          borderColor="#4E331F"
        />
      </group>
      {/* Street Lamp at (-4, -5) */}
      <StreetLamp position={[-4.0, 0, -5.0]} rotationY={0} lit={lit} />
      <StreetLamp position={[4.2, 0, -14.0]} rotationY={Math.PI} lit={lit} />

      {/* Optional Park Bench at (6, -4) for Ep4 S2 */}
      {showParkBench && <ParkBench position={[6.0, 0, -4.0]} rotationY={-Math.PI * 0.42} />}

      <BlockyTree position={[-7.5, 0, -8.5]} variant="autumn" scale={1.25} />
      <BlockyTree position={[8.2, 0, -9.5]} variant="leafy" scale={1.2} />
      <BlockyTree position={[-6.8, 0, -17.5]} variant="pine" scale={1.35} />
      <BlockyTree position={[7.4, 0, -18.0]} variant="pine" scale={1.3} />
      <BlockyHouse position={[-11.5, 0, -24.0]} rotationY={0.2} wallColor="#C8A84B" roofColor="#2E353E" windowsLit={lit} />
      <BlockyHouse position={[11.5, 0, -24.5]} rotationY={-0.2} wallColor="#9E533B" roofColor="#2E353E" windowsLit={lit} />
      <AtmosphericMotes timeSec={timeSec} kind={lit ? 'fireflies' : 'sunbeams'} count={16} radius={9} />
    </group>
  );
};

/**
 * 3. SCRIPTED ARCADE INTERIOR (Ep1 S3) — Row of neon pink & blue arcade machines,
 * panoramic street window showing sky lerping from sunset to dark purple, screens flicker to static!
 */
export const ScriptedArcadeInterior: React.FC<{
  skyProgress: number; // 0 = sunset orange, 1 = dark purple dusk/night
  staticMode: boolean;
  timeSec: number;
}> = ({ skyProgress, staticMode, timeSec }) => {
  const skyCol = lerpHex('#F59E6C', '#1D1135', skyProgress);
  const flash = Math.sin(timeSec * 16) > 0;
  return (
    <group>
      <DynamicEnvironment preset="sunset" lerpTo="dusk" lerpT={skyProgress} isInterior />
      <color attach="background" args={[skyCol]} />

      {/* Dark Arcade Carpet Floor */}
      <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 16]} />
        <meshStandardMaterial color="#1B1936" roughness={0.85} />
      </mesh>
      {/* Neon Carpet Stripes */}
      {[-3, 0, 3].map((x) => (
        <mesh key={x} position={[x, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.18, 14]} />
          <meshStandardMaterial color="#FF2E93" emissive="#FF2E93" emissiveIntensity={0.6} />
        </mesh>
      ))}

      {/* Side Walls + Panoramic Back Street Window */}
      <mesh position={[-6.5, 3.0, 0]}>
        <boxGeometry args={[0.4, 6.0, 14]} />
        <meshStandardMaterial color="#231F44" roughness={0.8} />
      </mesh>
      <mesh position={[6.5, 3.0, 0]}>
        <boxGeometry args={[0.4, 6.0, 14]} />
        <meshStandardMaterial color="#231F44" roughness={0.8} />
      </mesh>
      {/* Window Header & Sill */}
      <mesh position={[0, 4.9, -4.2]}>
        <boxGeometry args={[13.2, 2.2, 0.4]} />
        <meshStandardMaterial color="#1E1B3A" />
      </mesh>
      <mesh position={[0, 0.5, -4.2]}>
        <boxGeometry args={[13.2, 1.0, 0.4]} />
        <meshStandardMaterial color="#1E1B3A" />
      </mesh>
      {/* Glowing Sky Backdrop Outside Arcade Window */}
      <mesh position={[0, 2.8, -11.5]}>
        <planeGeometry args={[28, 12]} />
        <meshBasicMaterial color={skyCol} />
      </mesh>
      {/* Distant Street Silhouette outside window */}
      <BlockyHouse position={[-6.0, 0, -9.2]} wallColor="#4A4260" roofColor="#1C192E" windowsLit={skyProgress > 0.35} />
      <BlockyHouse position={[6.0, 0, -9.2]} wallColor="#5C4458" roofColor="#1C192E" windowsLit={skyProgress > 0.35} />
      <StreetLamp position={[-2.2, 0, -6.5]} lit={skyProgress > 0.25} />

      {/* Neon Wall Sign */}
      <SignBoard
        position={[0, 4.6, -3.9]}
        size={[5.4, 1.1]}
        title="PIXEL ARCADE"
        bgColor="#120F26"
        textColor="#00F5D4"
        borderColor="#FF2E93"
        emissive
      />

      {/* Row of 5 Neon Pink & Blue Arcade Machines (Machine #2 is at x=0, z=-1.2!) */}
      {[-3.4, -1.7, 0, 1.7, 3.4].map((mx, idx) => {
        const isPink = idx % 2 === 0;
        const accent = isPink ? '#FF2E93' : '#00F5D4';
        const staticFlick = (Math.floor(timeSec * 24 + idx * 3) % 2) === 0;
        const scrCol = staticMode
          ? (staticFlick ? '#CBD5E1' : '#334155')
          : (flash && idx % 2 === 0 ? '#00F5D4' : '#FF7AC6');
        return (
          <group key={idx} position={[mx, 0, -1.35]}>
            {/* Cabinet Base */}
            <mesh position={[0, 1.25, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.18, 2.5, 1.1]} />
              <meshStandardMaterial color="#231E48" roughness={0.5} />
            </mesh>
            {/* Neon Side Trim */}
            {[-0.60, 0.60].map((tx, ti) => (
              <mesh key={ti} position={[tx, 1.35, 0.45]}>
                <boxGeometry args={[0.05, 2.3, 0.14]} />
                <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={staticMode ? 0.3 : 1.5} />
              </mesh>
            ))}
            {/* Control Deck + Joystick & Buttons */}
            <mesh position={[0, 1.02, 0.65]} castShadow>
              <boxGeometry args={[1.18, 0.18, 0.48]} />
              <meshStandardMaterial color="#181533" />
            </mesh>
            <mesh position={[-0.25, 1.18, 0.68]}>
              <sphereGeometry args={[0.07, 10, 8]} />
              <meshStandardMaterial color="#FF2E93" emissive="#FF2E93" emissiveIntensity={0.6} />
            </mesh>
            <mesh position={[0.18, 1.13, 0.68]}>
              <cylinderGeometry args={[0.06, 0.06, 0.04, 10]} />
              <meshStandardMaterial color="#FFE14D" emissive="#FFE14D" emissiveIntensity={0.6} />
            </mesh>
            <mesh position={[0.36, 1.13, 0.68]}>
              <cylinderGeometry args={[0.06, 0.06, 0.04, 10]} />
              <meshStandardMaterial color="#00F5D4" emissive="#00F5D4" emissiveIntensity={0.6} />
            </mesh>
            {/* Glowing Screen */}
            <mesh position={[0, 1.68, 0.56]} rotation={[-0.18, 0, 0]}>
              <planeGeometry args={[0.92, 0.72]} />
              <meshStandardMaterial
                color={scrCol}
                emissive={scrCol}
                emissiveIntensity={staticMode ? 0.65 : 1.45}
              />
            </mesh>
            {/* Marquee Header */}
            <mesh position={[0, 2.30, 0.57]}>
              <boxGeometry args={[1.04, 0.30, 0.06]} />
              <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={staticMode ? 0.2 : 1.2} />
            </mesh>
          </group>
        );
      })}
      <pointLight position={[0, 3.2, 1.5]} color={staticMode ? '#A5B4FC' : '#FF7AC6'} intensity={staticMode ? 2.2 : 4.2} distance={12} />
      <pointLight position={[2.8, 2.8, 1.2]} color="#00F5D4" intensity={staticMode ? 1.0 : 3.2} distance={10} />
    </group>
  );
};

/**
 * 4. SCRIPTED BAKERY INTERIOR (Ep2 S1 & S3) — Checkered floor, counter, display case,
 * high shelf at (0, 3.2, -3) (or (-2, 3, -1) in hook), entrance doorway with brass doorbell!
 */
export const ScriptedBakeryInterior: React.FC<{
  hookShelfPos?: [number, number, number];
  frozenTint?: boolean;
}> = ({ hookShelfPos = [0, 3.15, -3.0], frozenTint = false }) => (
  <group>
    <DynamicEnvironment preset="day" isInterior />
    <color attach="background" args={[frozenTint ? '#D8F1FF' : '#FFF4E2']} />

    {/* Warm Tile Floor */}
    <mesh position={[0, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[18, 18]} />
      <meshStandardMaterial color={frozenTint ? '#DCEAF2' : '#F4E4CE'} roughness={0.65} />
    </mesh>
    {/* Back & Side Pastel Bakery Walls */}
    <mesh position={[0, 3.0, -3.5]} receiveShadow>
      <boxGeometry args={[14, 6.4, 0.3]} />
      <meshStandardMaterial color={frozenTint ? '#D6E8F2' : '#FBE7CF'} roughness={0.85} />
    </mesh>
    <mesh position={[-5.8, 3.0, 0]}>
      <boxGeometry args={[0.3, 6.4, 12]} />
      <meshStandardMaterial color="#F5D9B8" roughness={0.85} />
    </mesh>
    <mesh position={[5.8, 3.0, 0]}>
      <boxGeometry args={[0.3, 6.4, 12]} />
      <meshStandardMaterial color="#F5D9B8" roughness={0.85} />
    </mesh>
    {/* Pink/White Awning Accent inside */}
    <SignBoard
      position={[0, 4.65, -3.3]}
      size={[4.8, 0.95]}
      title="SWEET BAKERY"
      bgColor="#FFF3D6"
      textColor="#9E3B2B"
      borderColor="#FF7AC6"
    />

    {/* Bakery Counter at (0, 0, -1.6) */}
    <group position={[0, 0, -1.55]}>
      <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
        <boxGeometry args={[5.6, 1.12, 1.05]} />
        <meshStandardMaterial color="#A46B46" roughness={0.75} />
      </mesh>
      <mesh position={[0, 1.14, 0]} castShadow>
        <boxGeometry args={[5.8, 0.10, 1.18]} />
        <meshStandardMaterial color="#FFF8EC" roughness={0.4} />
      </mesh>
      {/* Pastry Display Case */}
      <mesh position={[-1.5, 1.52, 0.08]}>
        <boxGeometry args={[1.9, 0.66, 0.78]} />
        <meshStandardMaterial color="#E0F2FE" transparent opacity={0.36} roughness={0.1} />
      </mesh>
      {[-1.9, -1.4, -0.9].map((px, i) => (
        <mesh key={i} position={[px, 1.32, 0.08]}>
          <cylinderGeometry args={[0.18, 0.16, 0.16, 12]} />
          <meshStandardMaterial color={i === 1 ? '#FF7AC6' : '#F59E0B'} />
        </mesh>
      ))}
    </group>

    {/* High Wooden Cake Shelf */}
    <group position={[hookShelfPos[0], hookShelfPos[1] - 0.10, hookShelfPos[2]]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[2.6, 0.16, 0.95]} />
        <meshStandardMaterial color="#8B5A38" roughness={0.78} />
      </mesh>
      {[-0.95, 0.95].map((bx, i) => (
        <mesh key={i} position={[bx, -0.26, -0.28]}>
          <boxGeometry args={[0.14, 0.42, 0.35]} />
          <meshStandardMaterial color="#5E3C24" />
        </mesh>
      ))}
    </group>

    {/* Entrance Doorframe & Brass Doorbell at right (x=3.4, z=2.0) */}
    <group position={[3.8, 0, 2.0]} rotation={[0, -Math.PI / 2, 0]}>
      <mesh position={[-0.95, 1.45, 0]} castShadow>
        <boxGeometry args={[0.20, 2.9, 0.24]} />
        <meshStandardMaterial color="#6D4730" />
      </mesh>
      <mesh position={[0.95, 1.45, 0]} castShadow>
        <boxGeometry args={[0.20, 2.9, 0.24]} />
        <meshStandardMaterial color="#6D4730" />
      </mesh>
      <mesh position={[0, 2.85, 0]} castShadow>
        <boxGeometry args={[2.1, 0.22, 0.26]} />
        <meshStandardMaterial color="#6D4730" />
      </mesh>
      {/* Brass Doorbell */}
      <mesh position={[0, 2.60, 0.12]}>
        <coneGeometry args={[0.16, 0.24, 12]} />
        <meshStandardMaterial color="#FFD166" metalness={0.75} roughness={0.25} />
      </mesh>
    </group>

    <pointLight position={[0, 4.4, 0.5]} color={frozenTint ? '#BAE6FD' : '#FFF2D6'} intensity={3.8} distance={14} />
  </group>
);

/**
 * 5. SCRIPTED MAIN STREET (Ep1 S4, Ep2 S2/S4/S5/S6/S7, Ep4 S3/S5):
 * Bakery on left (x=-6 door), Police Station on right (x=+6 door), optional chalk line at z=0
 * (crisp or smudged), optional flickering streetlamp (Ep4 S5), reflective shop window (Ep4 S3)!
 */
export const ScriptedMainStreet: React.FC<{
  preset: ScriptedLightingPreset;
  lerpTo?: ScriptedLightingPreset;
  lerpT?: number;
  timeSec: number;
  chalkMode?: 'none' | 'crisp' | 'smudged';
  lampFlickerOn?: boolean;
  showReflectiveWindow?: boolean;
}> = ({
  preset,
  lerpTo,
  lerpT = 0,
  timeSec,
  chalkMode = 'none',
  lampFlickerOn = true,
  showReflectiveWindow = false,
}) => {
  const lit = preset !== 'day' || (lerpTo !== undefined && lerpT > 0.35);
  const grassTex = useMemo(() => getWorldTexture('grass', '#4C7A3D', 18, 18), []);
  const asphaltTex = useMemo(() => getWorldTexture('asphalt', '#383C44', 3, 18), []);
  const stoneTex = useMemo(() => getWorldTexture('stone', '#A8AFB5', 2, 16), []);
  const bakeryBrick = useMemo(() => getWorldTexture('brick', '#E6C8A4', 4, 3), []);
  const policeBrick = useMemo(() => getWorldTexture('brick', '#557094', 4, 3), []);

  return (
    <group>
      <DynamicEnvironment preset={preset} lerpTo={lerpTo} lerpT={lerpT} />

      <mesh position={[0, -0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial map={grassTex} roughness={0.92} />
      </mesh>

      {/* Asphalt Road */}
      <mesh position={[0, 0.0, -6]} receiveShadow>
        <boxGeometry args={[9.2, 0.04, 58]} />
        <meshStandardMaterial map={asphaltTex} roughness={0.9} />
      </mesh>

      {/* Sidewalks */}
      <mesh position={[-6.4, 0.08, -6]} receiveShadow>
        <boxGeometry args={[3.6, 0.18, 58]} />
        <meshStandardMaterial map={stoneTex} roughness={0.86} />
      </mesh>
      <mesh position={[6.4, 0.08, -6]} receiveShadow>
        <boxGeometry args={[3.6, 0.18, 58]} />
        <meshStandardMaterial map={stoneTex} roughness={0.86} />
      </mesh>

      {/* Center Yellow Dashes */}
      {Array.from({ length: 14 }).map((_, i) => (
        <mesh key={i} position={[0, 0.025, 16 - i * 3.8]}>
          <boxGeometry args={[0.22, 0.02, 1.7]} />
          <meshStandardMaterial color="#E0B422" roughness={0.8} />
        </mesh>
      ))}

      {/* WHITE CHALK LINE ACROSS THE ROAD AT z=0 (Story 2!) */}
      {chalkMode !== 'none' && (
        <group position={[0, 0.032, 0]}>
          <mesh>
            <boxGeometry args={[11.6, 0.018, chalkMode === 'smudged' ? 0.34 : 0.14]} />
            <meshStandardMaterial
              color="#FFFFFF"
              emissive="#FFFFFF"
              emissiveIntensity={chalkMode === 'crisp' ? 0.35 : 0.05}
              transparent
              opacity={chalkMode === 'smudged' ? 0.38 : 0.96}
              roughness={0.95}
            />
          </mesh>
        </group>
      )}

      {/* Streetlamps (center-right lamp supports Ep4 S5 flicker!) */}
      <StreetLamp position={[-4.6, 0.14, 0.0]} rotationY={0} lit={lit && lampFlickerOn} />
      <StreetLamp position={[4.6, 0.14, 0.0]} rotationY={Math.PI} lit={lit && lampFlickerOn} />
      <StreetLamp position={[-4.6, 0.14, -9.0]} rotationY={0} lit={lit} />
      <StreetLamp position={[4.6, 0.14, -9.0]} rotationY={Math.PI} lit={lit} />
      <StreetLamp position={[-4.6, 0.14, 8.0]} rotationY={0} lit={lit} />
      <StreetLamp position={[4.6, 0.14, 8.0]} rotationY={Math.PI} lit={lit} />

      {/* LEFT BUILDING: BAKERY (door faces road at x=-6, z=0!) */}
      <group position={[-10.2, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 2.7, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.4, 5.4, 5.2]} />
          <meshStandardMaterial map={bakeryBrick} roughness={0.82} />
        </mesh>
        <mesh position={[0, 2.75, 3.0]} rotation={[0.35, 0, 0]} castShadow>
          <boxGeometry args={[5.8, 0.18, 1.4]} />
          <meshStandardMaterial color="#D95D5D" roughness={0.7} />
        </mesh>
        {[-2.1, -0.7, 0.7, 2.1].map((ax, i) => (
          <mesh key={i} position={[ax, 2.79, 3.0]} rotation={[0.35, 0, 0]}>
            <boxGeometry args={[0.65, 0.19, 1.42]} />
            <meshStandardMaterial color="#FFF6E5" roughness={0.7} />
          </mesh>
        ))}
        {/* Doorway */}
        <mesh position={[0, 1.2, 2.65]}>
          <boxGeometry args={[1.3, 2.4, 0.12]} />
          <meshStandardMaterial color="#6D4730" />
        </mesh>
        {/* Clear / Reflective Windows */}
        {[-2.0, 2.0].map((wx, wi) => (
          <mesh key={wi} position={[wx, 1.6, 2.65]}>
            <boxGeometry args={[1.7, 1.6, 0.10]} />
            <meshStandardMaterial
              color={showReflectiveWindow ? '#BAE6FD' : '#FFE8B0'}
              emissive="#FFD166"
              emissiveIntensity={lit ? 0.9 : 0.22}
              metalness={showReflectiveWindow ? 0.7 : 0.1}
              roughness={showReflectiveWindow ? 0.12 : 0.35}
            />
          </mesh>
        ))}
        <SignBoard
          position={[0, 4.45, 2.68]}
          size={[4.8, 1.15]}
          title="BAKERY"
          subtitle="FRESH CAKES"
          bgColor="#FFF3D6"
          textColor="#9E3B2B"
          borderColor="#D95D5D"
          emissive={lit}
        />
      </group>

      {/* RIGHT BUILDING: POLICE STATION (door faces road at x=+6, z=0!) */}
      <group position={[10.2, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 2.8, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.4, 5.6, 5.2]} />
          <meshStandardMaterial map={policeBrick} roughness={0.8} />
        </mesh>
        <mesh position={[0, 2.8, 3.0]} rotation={[0.35, 0, 0]} castShadow>
          <boxGeometry args={[5.8, 0.18, 1.4]} />
          <meshStandardMaterial color="#1E3A8A" roughness={0.65} />
        </mesh>
        <mesh position={[0, 1.2, 2.65]}>
          <boxGeometry args={[1.35, 2.4, 0.12]} />
          <meshStandardMaterial color="#1E293B" />
        </mesh>
        {[-2.0, 2.0].map((wx, wi) => (
          <mesh key={wi} position={[wx, 1.6, 2.65]}>
            <boxGeometry args={[1.7, 1.6, 0.10]} />
            <meshStandardMaterial
              color="#93C5FD"
              emissive="#60A5FA"
              emissiveIntensity={lit ? 0.85 : 0.25}
              roughness={0.25}
            />
          </mesh>
        ))}
        <SignBoard
          position={[0, 4.55, 2.68]}
          size={[4.9, 1.18]}
          title="POLICE"
          subtitle="BRAMBLEBROOK PD"
          bgColor="#172554"
          textColor="#FFD93D"
          borderColor="#60A5FA"
          emissive={lit}
        />
      </group>

      {/* Bus Stop Sign */}
      <BusStopSign3D position={[-5.2, 0.16, 7.6]} rotationY={Math.PI / 2} />

      {/* Background houses & parked cars down Main Street */}
      <BlockyHouse position={[-10.8, 0, -11.5]} rotationY={Math.PI / 2} wallColor="#C8A84B" roofColor="#2E353E" windowsLit={lit} />
      <BlockyHouse position={[10.8, 0, -11.5]} rotationY={-Math.PI / 2} wallColor="#9E533B" roofColor="#2E353E" windowsLit={lit} />
      <BlockyHouse position={[-10.8, 0, -20.5]} rotationY={Math.PI / 2} wallColor="#6A8EA8" roofColor="#7D3B32" windowsLit={lit} />
      <BlockyHouse position={[10.8, 0, -20.5]} rotationY={-Math.PI / 2} wallColor="#D4CFC2" roofColor="#2E353E" windowsLit={lit} />
      <BlockyCar position={[-2.9, 0, -10.5]} rotationY={0} color="#2F8A4F" />
      <BlockyCar position={[2.9, 0, -15.5]} rotationY={Math.PI} color="#D9822B" />

      {/* Distant Clock Tower at far end of Main Street */}
      <group position={[0, 0, -34]}>
        <mesh position={[0, 5.2, 0]}>
          <boxGeometry args={[4.2, 10.4, 4.2]} />
          <meshStandardMaterial color="#D4CFC2" roughness={0.85} />
        </mesh>
        <mesh position={[0, 12.6, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[3.4, 4.2, 4]} />
          <meshStandardMaterial color="#2E353E" />
        </mesh>
        <mesh position={[0, 7.6, 2.16]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.45, 1.45, 0.12, 24]} />
          <meshStandardMaterial color="#FFFDF5" emissive="#FFE8A3" emissiveIntensity={lit ? 1.0 : 0.2} />
        </mesh>
      </group>
      <AtmosphericMotes timeSec={timeSec} kind={lit ? 'fireflies' : 'sunbeams'} count={16} radius={9} />
    </group>
  );
};

/**
 * 6. SCRIPTED PARK (Ep3 S2 & Ep4 S1/S4/S6/S7):
 * Bench at (0, 0, 0), duck pond to right at (6, 0, -2), hiding tree at (-5, 0, -3),
 * warm park lamps & lush trees flanking both sides!
 */
export const ScriptedPark: React.FC<{
  preset: ScriptedLightingPreset;
  lerpTo?: ScriptedLightingPreset;
  lerpT?: number;
  timeSec: number;
  warmLampBoost?: number;
}> = ({ preset, lerpTo, lerpT = 0, timeSec, warmLampBoost = 0 }) => {
  const lit = preset !== 'day';
  const grassTex = useMemo(() => getWorldTexture('grass', '#4A7A3A', 18, 18), []);

  return (
    <group>
      <DynamicEnvironment preset={preset} lerpTo={lerpTo} lerpT={lerpT} />

      <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial map={grassTex} roughness={0.92} />
      </mesh>

      {/* Stone Park Path */}
      <mesh position={[0, 0.01, 1.8]} receiveShadow>
        <boxGeometry args={[28, 0.04, 2.4]} />
        <meshStandardMaterial color="#9EA5AC" roughness={0.88} />
      </mesh>

      {/* Center Hero Bench at (0, 0, 0) */}
      <ParkBench position={[0, 0, 0]} rotationY={0} />

      {/* Duck Pond to the right at (6, 0, -2) per Story 3 S2 */}
      <group position={[6.2, 0.02, -2.5]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[3.4, 26]} />
          <meshStandardMaterial color="#3E82B8" roughness={0.2} metalness={0.16} />
        </mesh>
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 3.35, 0.14, Math.sin(a) * 3.35]} scale={[1.1, 0.6, 1.0]} castShadow>
              <dodecahedronGeometry args={[0.42, 0]} />
              <meshStandardMaterial color="#8E969E" roughness={0.9} />
            </mesh>
          );
        })}
        <mesh position={[Math.sin(timeSec * 0.9) * 0.8, 0.18, Math.cos(timeSec * 0.9) * 0.6]} castShadow>
          <boxGeometry args={[0.42, 0.26, 0.54]} />
          <meshStandardMaterial color="#FFE14D" roughness={0.5} />
        </mesh>
      </group>

      {/* Hiding Tree at (-5, 0, -3) (Ep4 S4!) + flanking trees */}
      <BlockyTree position={[-5.0, 0, -3.0]} variant="leafy" scale={1.35} />
      <BlockyTree position={[-8.2, 0, -7.2]} variant="pine" scale={1.4} />
      <BlockyTree position={[8.4, 0, -7.8]} variant="autumn" scale={1.3} />
      <BlockyTree position={[-9.5, 0, 2.8]} variant="autumn" scale={1.15} />
      <BlockyTree position={[10.5, 0, 2.4]} variant="pine" scale={1.2} />
      <BlockyTree position={[1.5, 0, -9.5]} variant="leafy" scale={1.3} />

      <StreetLamp position={[-3.2, 0, -1.8]} rotationY={0.25} lit={lit} />
      <StreetLamp position={[4.2, 0, 2.8]} rotationY={Math.PI - 0.25} lit={lit} />
      {warmLampBoost > 0.05 && (
        <pointLight position={[0, 3.2, 1.2]} color="#FFD68A" intensity={warmLampBoost * 5.0} distance={14} />
      )}
      <AtmosphericMotes timeSec={timeSec} kind={lit ? 'fireflies' : 'sunbeams'} count={20} radius={9} />
    </group>
  );
};
