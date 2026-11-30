import React, { useMemo } from 'react';
import type { TimeOfDay } from '../../config/config';
import { getWorldTexture } from '../lib/worldTextures';
import {
  AtmosphericMotes,
  BlockyCar,
  BlockyHouse,
  BlockyTree,
  FairyStringLights,
  ParkBench,
  PicketFenceRow,
  SceneLighting,
  SignBoard,
  SkyBackdrop,
  StreetLamp,
} from './Props';

export interface LocationSceneProps {
  timeOfDay: TimeOfDay;
  timeSec: number;
  rimOverride?: string;
}

/**
 * 1. TOWN SQUARE — Signature Bramblebrook landmark with tiered blue-water
 * fountain, towering golden-accent Clock Tower, benches, shrubs, and houses.
 */
export const TownSquareLocation: React.FC<LocationSceneProps> = ({
  timeOfDay,
  timeSec,
  rimOverride,
}) => {
  const lit = timeOfDay !== 'day';
  const grassTex = useMemo(() => getWorldTexture('grass', '#4C7A3D', 18, 18), []);
  const stoneTex = useMemo(() => getWorldTexture('stone', '#9CA3AA', 6, 1), []);
  const towerStoneTex = useMemo(() => getWorldTexture('brick', '#D4CFC2', 3, 5), []);
  const asphaltTex = useMemo(() => getWorldTexture('asphalt', '#383C42', 12, 2), []);
  return (
    <group>
      <SceneLighting timeOfDay={timeOfDay} rimOverride={rimOverride} />
      <SkyBackdrop timeOfDay={timeOfDay} />

      {/* Park Turf Ground */}
      <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[110, 110]} />
        <meshStandardMaterial map={grassTex} roughness={0.92} />
      </mesh>

      {/* Stone Cross Walkways (matches ref-15!) */}
      <mesh position={[0, 0.01, 0]} receiveShadow>
        <boxGeometry args={[24, 0.06, 2.6]} />
        <meshStandardMaterial map={stoneTex} roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.01, 0]} receiveShadow>
        <boxGeometry args={[2.6, 0.06, 24]} />
        <meshStandardMaterial map={stoneTex} roughness={0.88} />
      </mesh>

      {/* Perimeter Asphalt Roads */}
      <mesh position={[0, 0.005, 11.5]} receiveShadow>
        <boxGeometry args={[48, 0.04, 5.2]} />
        <meshStandardMaterial map={asphaltTex} roughness={0.9} />
      </mesh>
      {[-8, -4, 0, 4, 8].map((x) => (
        <mesh key={x} position={[x, 0.03, 11.5]}>
          <boxGeometry args={[1.6, 0.02, 0.22]} />
          <meshStandardMaterial color="#E0B422" roughness={0.8} />
        </mesh>
      ))}

      {/* Central Tiered Blue Fountain (matches ref-15!) */}
      <group position={[0, 0, -0.5]}>
        <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[2.8, 3.0, 0.56, 24]} />
          <meshStandardMaterial color="#C8CFD6" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.44, 0]}>
          <cylinderGeometry args={[2.45, 2.45, 0.28, 24]} />
          <meshStandardMaterial color="#4E88C7" roughness={0.25} metalness={0.12} />
        </mesh>
        <mesh position={[0, 1.25, 0]} castShadow>
          <cylinderGeometry args={[0.52, 0.68, 1.5, 16]} />
          <meshStandardMaterial color="#BCC4CC" roughness={0.76} />
        </mesh>
        <mesh position={[0, 2.02, 0]} castShadow>
          <cylinderGeometry args={[1.38, 0.95, 0.34, 20]} />
          <meshStandardMaterial color="#D1D7DD" roughness={0.75} />
        </mesh>
        {/* Animated water sparkles */}
        {[0, 1, 2, 3].map((i) => {
          const ang = (i / 4) * Math.PI * 2 + timeSec * 1.4;
          return (
            <mesh key={i} position={[Math.cos(ang) * 0.75, 2.32 + Math.sin(timeSec * 5 + i) * 0.12, Math.sin(ang) * 0.75]}>
              <sphereGeometry args={[0.14, 8, 8]} />
              <meshStandardMaterial color="#93C5FD" emissive="#60A5FA" emissiveIntensity={0.4} transparent opacity={0.85} />
            </mesh>
          );
        })}
      </group>

      {/* SIGNATURE LANDMARK: Bramblebrook Clock Tower */}
      <group position={[0, 0, -9.5]}>
        {/* Base textured stone tower */}
        <mesh position={[0, 4.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.8, 8.8, 3.8]} />
          <meshStandardMaterial map={towerStoneTex} roughness={0.82} />
        </mesh>
        {/* Trim cornice */}
        <mesh position={[0, 8.95, 0]} castShadow>
          <boxGeometry args={[4.3, 0.42, 4.3]} />
          <meshStandardMaterial color="#8A7761" roughness={0.78} />
        </mesh>
        {/* Spire roof */}
        <mesh position={[0, 10.9, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[3.0, 3.6, 4]} />
          <meshStandardMaterial color="#2E353E" roughness={0.72} />
        </mesh>
        {/* Golden spire finial */}
        <mesh position={[0, 13.1, 0]}>
          <cylinderGeometry args={[0.08, 0.14, 1.2, 8]} />
          <meshStandardMaterial color="#FFE169" emissive="#FFE14D" emissiveIntensity={0.7} />
        </mesh>
        {/* Glowing Clock Face */}
        <mesh position={[0, 6.7, 1.96]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.38, 1.38, 0.10, 24]} />
          <meshStandardMaterial
            color="#FFFDF5"
            emissive="#FFE8A3"
            emissiveIntensity={lit ? 0.95 : 0.25}
          />
        </mesh>
        {/* Clock Hands */}
        <mesh position={[0, 7.05, 2.04]} rotation={[0, 0, -timeSec * 0.25]}>
          <boxGeometry args={[0.12, 0.85, 0.06]} />
          <meshStandardMaterial color="#181C24" />
        </mesh>
        <mesh position={[0.28, 6.7, 2.04]} rotation={[0, 0, Math.PI / 2]}>
          <boxGeometry args={[0.12, 0.64, 0.06]} />
          <meshStandardMaterial color="#C93B32" />
        </mesh>
        {/* Arched Tower Door */}
        <mesh position={[0, 1.3, 1.94]}>
          <boxGeometry args={[1.4, 2.6, 0.12]} />
          <meshStandardMaterial color="#593B28" roughness={0.8} />
        </mesh>
        <SignBoard
          position={[0, 3.6, 1.98]}
          size={[3.1, 0.85]}
          title="BRAMBLEBROOK"
          subtitle="EST. RULE #1"
          bgColor="#1A2233"
          textColor="#FFE14D"
          borderColor="#FFE14D"
          emissive={lit}
        />
      </group>

      {/* Benches, Trees, Colorful Shrubs, Streetlamps, Houses */}
      <ParkBench position={[-4.6, 0, 2.8]} rotationY={Math.PI * 0.25} />
      <ParkBench position={[4.6, 0, 2.8]} rotationY={-Math.PI * 0.25} />
      <ParkBench position={[-4.6, 0, -3.6]} rotationY={Math.PI * 0.75} />
      <ParkBench position={[4.6, 0, -3.6]} rotationY={-Math.PI * 0.75} />

      <BlockyTree position={[-7.5, 0, -5.5]} variant="autumn" scale={1.15} />
      <BlockyTree position={[7.5, 0, -5.5]} variant="autumn" scale={1.1} />
      <BlockyTree position={[-8.2, 0, 5.0]} variant="pine" scale={1.2} />
      <BlockyTree position={[8.2, 0, 5.0]} variant="pine" scale={1.2} />
      <BlockyTree position={[-11.5, 0, -1.5]} variant="leafy" scale={1.05} />
      <BlockyTree position={[11.5, 0, -1.5]} variant="leafy" scale={1.05} />

      {/* Pastel Flower Shrubs around fountain (matches ref-15!) */}
      {[
        [-3.4, 0.22, 1.6, '#9B5DE5'],
        [3.4, 0.22, 1.6, '#F5B700'],
        [-3.4, 0.22, -2.5, '#E63946'],
        [3.4, 0.22, -2.5, '#9B5DE5'],
      ].map(([x, y, z, col], i) => (
        <mesh key={i} position={[x as number, y as number, z as number]} scale={[1.3, 0.65, 1.3]} castShadow>
          <dodecahedronGeometry args={[0.42, 0]} />
          <meshStandardMaterial color={col as string} roughness={0.85} />
        </mesh>
      ))}

      <StreetLamp position={[-7.8, 0, 7.2]} rotationY={0} lit={lit} />
      <StreetLamp position={[7.8, 0, 7.2]} rotationY={Math.PI} lit={lit} />
      <StreetLamp position={[-6.2, 0, -7.2]} rotationY={0} lit={lit} />
      <StreetLamp position={[6.2, 0, -7.2]} rotationY={Math.PI} lit={lit} />

      <BlockyHouse position={[-13.5, 0, -12.5]} rotationY={0.2} wallColor="#C8A84B" roofColor="#2E353E" windowsLit={lit} />
      <BlockyHouse position={[13.5, 0, -12.5]} rotationY={-0.2} wallColor="#9E533B" roofColor="#2E353E" windowsLit={lit} />
      <BlockyHouse position={[-15.5, 0, 4.5]} rotationY={Math.PI / 2} wallColor="#5C7388" roofColor="#7D3B32" windowsLit={lit} />
      <BlockyHouse position={[15.5, 0, 4.5]} rotationY={-Math.PI / 2} wallColor="#8A7761" roofColor="#2E353E" windowsLit={lit} />

      <BlockyCar position={[6.5, 0, 11.2]} rotationY={Math.PI / 2} color="#E2BA2C" />
      <AtmosphericMotes timeSec={timeSec} kind={lit ? 'fireflies' : 'sunbeams'} count={20} radius={9.5} />
      {lit && (
        <>
          <FairyStringLights start={[-7.8, 4.4, 7.0]} end={[7.8, 4.4, 7.0]} sag={0.75} count={13} color="#FFE08A" />
          <FairyStringLights start={[-6.2, 4.4, -7.0]} end={[6.2, 4.4, -7.0]} sag={0.65} count={11} color="#FFD280" />
        </>
      )}
    </group>
  );
};

/**
 * 2. MAIN STREET — Bustling town avenue with Bakery, Arcade, and Clothing Shop,
 * repeating black L-shaped streetlamps, zebra crosswalks, and parked blocky cars.
 */
export const MainStreetLocation: React.FC<LocationSceneProps> = ({
  timeOfDay,
  rimOverride,
}) => {
  const lit = timeOfDay !== 'day';
  const grassTex = useMemo(() => getWorldTexture('grass', '#4C7A3D', 18, 18), []);
  const asphaltTex = useMemo(() => getWorldTexture('asphalt', '#383C42', 3, 18), []);
  const stoneTex = useMemo(() => getWorldTexture('stone', '#A8AFB5', 2, 16), []);
  const bakeryBrick = useMemo(() => getWorldTexture('brick', '#E4C9A8', 4, 3), []);
  const threadsBrick = useMemo(() => getWorldTexture('brick', '#6A8EA8', 4, 3), []);
  return (
    <group>
      <SceneLighting timeOfDay={timeOfDay} rimOverride={rimOverride} />
      <SkyBackdrop timeOfDay={timeOfDay} />

      {/* Ground grass */}
      <mesh position={[0, -0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial map={grassTex} roughness={0.92} />
      </mesh>

      {/* Main Asphalt Road */}
      <mesh position={[0, 0.0, -6]} receiveShadow>
        <boxGeometry args={[8.4, 0.04, 58]} />
        <meshStandardMaterial map={asphaltTex} roughness={0.9} />
      </mesh>

      {/* Raised Concrete Sidewalks */}
      <mesh position={[-6.0, 0.08, -6]} receiveShadow>
        <boxGeometry args={[3.6, 0.18, 58]} />
        <meshStandardMaterial map={stoneTex} roughness={0.86} />
      </mesh>
      <mesh position={[6.0, 0.08, -6]} receiveShadow>
        <boxGeometry args={[3.6, 0.18, 58]} />
        <meshStandardMaterial map={stoneTex} roughness={0.86} />
      </mesh>

      {/* Yellow Dashed Road Line */}
      {Array.from({ length: 14 }).map((_, i) => (
        <mesh key={i} position={[0, 0.03, 16 - i * 3.8]}>
          <boxGeometry args={[0.24, 0.02, 1.8]} />
          <meshStandardMaterial color="#E0B422" roughness={0.8} />
        </mesh>
      ))}

      {/* Crisp White Zebra Crosswalk (matches ref-12 & ref-16!) */}
      {[-3.0, -1.8, -0.6, 0.6, 1.8, 3.0].map((x, idx) => (
        <mesh key={idx} position={[x, 0.035, 3.2]}>
          <boxGeometry args={[0.72, 0.02, 2.4]} />
          <meshStandardMaterial color="#EAEEF2" roughness={0.8} />
        </mesh>
      ))}

      {/* Repeating Black L-Shaped Streetlamps (matches ref-01!) */}
      {[-14, -6, 2, 10].map((z) => (
        <React.Fragment key={z}>
          <StreetLamp position={[-4.5, 0.14, z]} rotationY={0} lit={lit} />
          <StreetLamp position={[4.5, 0.14, z]} rotationY={Math.PI} lit={lit} />
        </React.Fragment>
      ))}

      {/* SHOP 1: BRAMBLEBROOK BAKERY (Left Near) */}
      <group position={[-10.4, 0, 1.5]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 2.7, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.4, 5.4, 5.2]} />
          <meshStandardMaterial map={bakeryBrick} roughness={0.82} />
        </mesh>
        {/* Striped Awning with Scallop Trim */}
        <mesh position={[0, 2.7, 3.0]} rotation={[0.35, 0, 0]} castShadow>
          <boxGeometry args={[5.8, 0.18, 1.4]} />
          <meshStandardMaterial color="#D95D5D" roughness={0.7} />
        </mesh>
        {[-2.1, -0.7, 0.7, 2.1].map((ax, i) => (
          <mesh key={i} position={[ax, 2.74, 3.0]} rotation={[0.35, 0, 0]}>
            <boxGeometry args={[0.65, 0.19, 1.42]} />
            <meshStandardMaterial color="#FFF6E5" roughness={0.7} />
          </mesh>
        ))}
        <mesh position={[0, 1.2, 2.65]}>
          <boxGeometry args={[1.3, 2.4, 0.12]} />
          <meshStandardMaterial color="#6D4730" roughness={0.75} />
        </mesh>
        {/* Warm Bakery Pastry Display Window */}
        <mesh position={[-2.0, 1.5, 2.65]}>
          <boxGeometry args={[1.8, 1.6, 0.10]} />
          <meshStandardMaterial color="#FFE5A8" emissive="#FFD166" emissiveIntensity={lit ? 1.2 : 0.25} />
        </mesh>
        <mesh position={[2.0, 1.5, 2.65]}>
          <boxGeometry args={[1.8, 1.6, 0.10]} />
          <meshStandardMaterial color="#FFE5A8" emissive="#FFD166" emissiveIntensity={lit ? 1.2 : 0.25} />
        </mesh>
        <SignBoard
          position={[0, 4.4, 2.68]}
          size={[4.8, 1.15]}
          title="BAKERY"
          subtitle="FRESH PASTRIES"
          bgColor="#FFF3D6"
          textColor="#9E3B2B"
          borderColor="#D95D5D"
          emissive={lit}
        />
      </group>

      {/* SHOP 2: PIXEL ARCADE (Right Near) */}
      <group position={[10.4, 0, -1.5]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 3.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.8, 6.0, 5.2]} />
          <meshStandardMaterial color="#312E59" roughness={0.76} />
        </mesh>
        <mesh position={[0, 2.8, 3.0]} rotation={[0.35, 0, 0]} castShadow>
          <boxGeometry args={[6.0, 0.18, 1.4]} />
          <meshStandardMaterial color="#2EC4B6" roughness={0.55} />
        </mesh>
        <mesh position={[0, 1.2, 2.65]}>
          <boxGeometry args={[1.5, 2.4, 0.12]} />
          <meshStandardMaterial color="#181A24" />
        </mesh>
        <SignBoard
          position={[0, 4.7, 2.68]}
          size={[5.2, 1.25]}
          title="ARCADE"
          subtitle="PLAY TO WIN"
          bgColor="#16142B"
          textColor="#00F5D4"
          borderColor="#FF2E93"
          emissive
        />
      </group>

      {/* SHOP 3: STITCH CLOTHING SHOP (Left Mid) */}
      <group position={[-10.4, 0, -7.8]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 2.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[6.2, 5.2, 5.0]} />
          <meshStandardMaterial map={threadsBrick} roughness={0.82} />
        </mesh>
        <mesh position={[0, 2.6, 2.9]} rotation={[0.35, 0, 0]} castShadow>
          <boxGeometry args={[5.6, 0.18, 1.3]} />
          <meshStandardMaterial color="#F2C94C" roughness={0.7} />
        </mesh>
        <SignBoard
          position={[0, 4.3, 2.58]}
          size={[4.8, 1.1]}
          title="THREADS"
          subtitle="CLOTHING SHOP"
          bgColor="#FFFFFF"
          textColor="#25364A"
          borderColor="#2F528F"
          emissive={lit}
        />
      </group>

      {/* Background houses down Main Street */}
      <BlockyHouse position={[10.8, 0, -10.5]} rotationY={-Math.PI / 2} wallColor="#9E533B" roofColor="#2E353E" windowsLit={lit} />
      <BlockyHouse position={[-10.8, 0, -17.5]} rotationY={Math.PI / 2} wallColor="#C8A84B" roofColor="#7D3B32" windowsLit={lit} />
      <BlockyHouse position={[10.8, 0, -18.5]} rotationY={-Math.PI / 2} wallColor="#D4CFC2" roofColor="#2E353E" windowsLit={lit} />

      {/* Parked Toy Cars (matches ref-01 & ref-12!) */}
      <BlockyCar position={[-2.6, 0, -3.5]} rotationY={0} color="#2F8A4F" />
      <BlockyCar position={[2.6, 0, -9.5]} rotationY={Math.PI} color="#D9822B" />
      <BlockyCar position={[-2.6, 0, -14.5]} rotationY={0} color="#B83830" />

      {/* Distant Bramblebrook Skyline at end of Main Street for cinematic depth */}
      <group position={[0, 0, -34]}>
        {/* Distant Clock Tower silhouette with cornice, hands & golden finial */}
        <mesh position={[0, 5.2, 0]} castShadow>
          <boxGeometry args={[4.2, 10.4, 4.2]} />
          <meshStandardMaterial color="#D4CFC2" roughness={0.85} />
        </mesh>
        <mesh position={[0, 10.5, 0]}>
          <boxGeometry args={[4.6, 0.45, 4.6]} />
          <meshStandardMaterial color="#8A7761" roughness={0.8} />
        </mesh>
        <mesh position={[0, 12.6, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[3.4, 4.2, 4]} />
          <meshStandardMaterial color="#2E353E" roughness={0.78} />
        </mesh>
        <mesh position={[0, 15.1, 0]}>
          <cylinderGeometry args={[0.10, 0.16, 1.2, 8]} />
          <meshStandardMaterial color="#FFE169" emissive="#FFE14D" emissiveIntensity={0.6} />
        </mesh>
        <mesh position={[0, 7.6, 2.16]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.45, 1.45, 0.12, 24]} />
          <meshStandardMaterial color="#FFFDF5" emissive="#FFE8A3" emissiveIntensity={lit ? 0.9 : 0.2} />
        </mesh>
        <mesh position={[0, 7.98, 2.26]}>
          <boxGeometry args={[0.14, 0.95, 0.06]} />
          <meshStandardMaterial color="#181C24" />
        </mesh>
        <mesh position={[0.32, 7.6, 2.26]} rotation={[0, 0, Math.PI / 2]}>
          <boxGeometry args={[0.14, 0.72, 0.06]} />
          <meshStandardMaterial color="#C93B32" />
        </mesh>
        <BlockyHouse position={[-8.8, 0, 1.5]} rotationY={0.1} wallColor="#C8A84B" roofColor="#2E353E" windowsLit={lit} />
        <BlockyHouse position={[8.8, 0, 1.5]} rotationY={-0.1} wallColor="#9E533B" roofColor="#7D3B32" windowsLit={lit} />
        <BlockyTree position={[-4.8, 0, 3.5]} variant="autumn" scale={1.35} />
        <BlockyTree position={[4.8, 0, 3.5]} variant="pine" scale={1.45} />
        <BlockyTree position={[-13.5, 0, 4.5]} variant="leafy" scale={1.3} />
        <BlockyTree position={[13.5, 0, 4.5]} variant="leafy" scale={1.3} />
      </group>

      <BlockyTree position={[-8.8, 0, 7.8]} variant="leafy" />
      <BlockyTree position={[8.8, 0, 6.2]} variant="autumn" />
    </group>
  );
};

/**
 * 3. HOUSE INTERIOR — Cozy modular living room + kitchen + bedroom nook.
 */
export const HouseInteriorLocation: React.FC<LocationSceneProps> = ({
  timeOfDay,
  rimOverride,
}) => {
  const isNight = timeOfDay === 'night';
  const woodTex = useMemo(() => getWorldTexture('wood', '#B98E62', 5, 5), []);
  return (
    <group>
      <SceneLighting timeOfDay={timeOfDay} rimOverride={rimOverride} isInterior />
      <color attach="background" args={[isNight ? '#1E2235' : '#D8CFC2']} />

      {/* Hardwood Floor */}
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[14, 0.1, 12]} />
        <meshStandardMaterial map={woodTex} roughness={0.78} />
      </mesh>
      {/* Cozy Living Room Rug */}
      <mesh position={[-1.4, 0.015, 0.8]} receiveShadow>
        <boxGeometry args={[4.4, 0.03, 3.2]} />
        <meshStandardMaterial color="#3B7A7A" roughness={0.92} />
      </mesh>

      {/* Back Wall & Side Walls */}
      <mesh position={[0, 2.8, -5.2]} receiveShadow>
        <boxGeometry args={[14, 5.6, 0.3]} />
        <meshStandardMaterial color="#E6DEC8" roughness={0.86} />
      </mesh>
      <mesh position={[-6.8, 2.8, 0]} receiveShadow>
        <boxGeometry args={[0.3, 5.6, 12]} />
        <meshStandardMaterial color="#DDD4BC" roughness={0.86} />
      </mesh>
      <mesh position={[6.8, 2.8, 0]} receiveShadow>
        <boxGeometry args={[0.3, 5.6, 12]} />
        <meshStandardMaterial color="#DDD4BC" roughness={0.86} />
      </mesh>

      {/* Ceiling & Warm Lamp */}
      <mesh position={[0, 5.6, 0]}>
        <boxGeometry args={[14, 0.2, 12]} />
        <meshStandardMaterial color="#F2EFE8" roughness={0.9} />
      </mesh>
      <mesh position={[0, 5.2, 0]}>
        <cylinderGeometry args={[0.6, 0.85, 0.35, 16]} />
        <meshStandardMaterial color="#FFF6D6" emissive="#FFE599" emissiveIntensity={isNight ? 1.6 : 0.7} />
      </mesh>
      <pointLight position={[0, 4.6, 0.5]} color="#FFF1D0" intensity={isNight ? 10 : 5} distance={14} />

      {/* LIVING ROOM: Chunky Sofa + Coffee Table + Framed Picture */}
      <group position={[-2.2, 0, -3.4]}>
        <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.4, 0.96, 1.35]} />
          <meshStandardMaterial color="#D96B52" roughness={0.85} />
        </mesh>
        <mesh position={[0, 1.12, -0.48]} castShadow>
          <boxGeometry args={[3.4, 0.9, 0.38]} />
          <meshStandardMaterial color="#C85D44" roughness={0.85} />
        </mesh>
        {[-1.55, 1.55].map((x, idx) => (
          <mesh key={idx} position={[x, 0.85, 0]} castShadow>
            <boxGeometry args={[0.34, 0.75, 1.35]} />
            <meshStandardMaterial color="#C85D44" roughness={0.85} />
          </mesh>
        ))}
      </group>
      {/* Coffee Table + Two Cozy Cocoa Mugs waiting! */}
      <mesh position={[-2.2, 0.45, -1.2]} castShadow>
        <boxGeometry args={[2.0, 0.14, 1.0]} />
        <meshStandardMaterial color="#7A563A" roughness={0.78} />
      </mesh>
      {[-2.55, -1.85].map((mx, i) => (
        <group key={i} position={[mx, 0.62, -1.2]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.10, 0.09, 0.18, 12]} />
            <meshStandardMaterial color={i === 0 ? '#E76F51' : '#4A90D9'} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.07, 0]}>
            <cylinderGeometry args={[0.085, 0.085, 0.04, 12]} />
            <meshStandardMaterial color="#593520" />
          </mesh>
        </group>
      ))}
      {[-0.85, 0.85].map((x) =>
        [-0.38, 0.38].map((z) => (
          <mesh key={`${x}_${z}`} position={[-2.2 + x, 0.22, -1.2 + z]}>
            <boxGeometry args={[0.12, 0.44, 0.12]} />
            <meshStandardMaterial color="#5E402A" />
          </mesh>
        ))
      )}

      {/* KITCHEN NOOK (Right Back): Counter + Cabinets + Fridge */}
      <group position={[3.2, 0, -4.1]}>
        <mesh position={[0, 0.62, 0]} castShadow>
          <boxGeometry args={[3.6, 1.24, 1.25]} />
          <meshStandardMaterial color="#F2EFE8" roughness={0.7} />
        </mesh>
        <mesh position={[0, 1.28, 0]}>
          <boxGeometry args={[3.7, 0.12, 1.32]} />
          <meshStandardMaterial color="#6D7A85" roughness={0.5} />
        </mesh>
        {/* Mint Retro Fridge */}
        <mesh position={[2.4, 1.4, 0]} castShadow>
          <boxGeometry args={[1.3, 2.8, 1.3]} />
          <meshStandardMaterial color="#8ED1B7" roughness={0.45} />
        </mesh>
      </group>

      {/* BEDROOM CORNER (Far Left): Bed + Pillow + Nightstand */}
      <group position={[-5.1, 0, 1.6]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[2.2, 0.72, 2.9]} />
          <meshStandardMaterial color="#4C73A8" roughness={0.88} />
        </mesh>
        <mesh position={[0, 0.88, -1.0]} castShadow>
          <boxGeometry args={[1.6, 0.24, 0.6]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.9, -1.42]} castShadow>
          <boxGeometry args={[2.28, 1.2, 0.18]} />
          <meshStandardMaterial color="#6E4A32" roughness={0.8} />
        </mesh>
      </group>

      {/* Window on Back Wall showing outdoor sky */}
      <group position={[-2.2, 3.1, -5.02]}>
        <mesh>
          <boxGeometry args={[2.4, 1.8, 0.12]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0, 0.04]}>
          <boxGeometry args={[2.0, 1.45, 0.06]} />
          <meshStandardMaterial
            color={isNight ? '#1E2749' : timeOfDay === 'sunset' ? '#E8B88A' : '#8EC5EC'}
            emissive={isNight ? '#192242' : '#9FD2F7'}
            emissiveIntensity={0.4}
          />
        </mesh>
      </group>

      {/* Framed House Rules Poster */}
      <SignBoard
        position={[0.8, 3.2, -5.0]}
        size={[2.2, 1.35]}
        title="HOME SWEET"
        subtitle="BRAMBLEBROOK"
        bgColor="#FFF9E8"
        textColor="#2A3548"
        borderColor="#7A563A"
      />

      {/* Cozy Bookshelf & Potted Plant on Right-Back Side for Rich Interior Depth */}
      <group position={[0.9, 0, -4.55]}>
        <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.65, 2.2, 0.55]} />
          <meshStandardMaterial color="#6E4A32" roughness={0.8} />
        </mesh>
        {[0.55, 1.15, 1.75].map((sy, rIdx) => (
          <group key={rIdx} position={[0, sy, 0.08]}>
            {[-0.5, -0.22, 0.06, 0.34, 0.55].map((bx, bIdx) => (
              <mesh key={bIdx} position={[bx, 0.14, 0]}>
                <boxGeometry args={[0.16, 0.34, 0.32]} />
                <meshStandardMaterial
                  color={['#D95D5D', '#4A90D9', '#F2C94C', '#4CAF70', '#9B5DE5'][(rIdx + bIdx) % 5]}
                  roughness={0.72}
                />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      {/* Warm Standing Floor Lamp next to Sofa */}
      <group position={[-4.35, 0, -3.5]}>
        <mesh position={[0, 0.08, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.32, 0.16, 14]} />
          <meshStandardMaterial color="#3A3F4B" roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.25, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 2.4, 10]} />
          <meshStandardMaterial color="#4A505E" roughness={0.45} />
        </mesh>
        <mesh position={[0, 2.55, 0]}>
          <cylinderGeometry args={[0.24, 0.44, 0.52, 16]} />
          <meshStandardMaterial color="#FFF3CC" emissive="#FFE08A" emissiveIntensity={isNight ? 1.5 : 0.6} />
        </mesh>
      </group>
    </group>
  );
};

/**
 * 4. SCHOOL / TOWN HALL — Inspired directly by ref-09!
 * Bright tiled hall with ceiling lights, whiteboard, alphabet tiles, clock,
 * and rows of blocky student desks with open notebooks.
 */
export const SchoolHallLocation: React.FC<LocationSceneProps> = ({
  timeOfDay,
  rimOverride,
}) => {
  const isNight = timeOfDay === 'night';
  return (
    <group>
      <SceneLighting timeOfDay={timeOfDay} rimOverride={rimOverride} isInterior />
      <color attach="background" args={[isNight ? '#1F2536' : '#C2CED9']} />

      {/* Pale Speckled Tile Floor */}
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[16, 0.1, 16]} />
        <meshStandardMaterial color="#CFD9E2" roughness={0.65} />
      </mesh>

      {/* Cool Light-Gray Classroom Walls (matches ref-09!) */}
      <mesh position={[0, 3.0, -6.2]} receiveShadow>
        <boxGeometry args={[16, 6.0, 0.3]} />
        <meshStandardMaterial color="#A8B4BE" roughness={0.86} />
      </mesh>
      <mesh position={[-7.8, 3.0, 0]} receiveShadow>
        <boxGeometry args={[0.3, 6.0, 16]} />
        <meshStandardMaterial color="#9BA8B4" roughness={0.86} />
      </mesh>
      <mesh position={[7.8, 3.0, 0]} receiveShadow>
        <boxGeometry args={[0.3, 6.0, 16]} />
        <meshStandardMaterial color="#9BA8B4" roughness={0.86} />
      </mesh>

      {/* Suspended Grid Ceiling + Fluorescent Panels (matches ref-09!) */}
      <mesh position={[0, 6.0, 0]}>
        <boxGeometry args={[16, 0.2, 16]} />
        <meshStandardMaterial color="#DDE3E8" roughness={0.9} />
      </mesh>
      {[-3.2, 3.2].map((x) =>
        [-2.5, 2.5].map((z) => (
          <mesh key={`${x}_${z}`} position={[x, 5.88, z]}>
            <boxGeometry args={[2.2, 0.08, 1.1]} />
            <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={isNight ? 1.2 : 0.85} />
          </mesh>
        ))
      )}

      {/* Large Focal Whiteboard (universal Bramblebrook School signage!) */}
      <SignBoard
        position={[0.0, 2.9, -5.98]}
        size={[7.4, 2.6]}
        title="POP QUIZ DAY"
        subtitle="BRAMBLEBROOK ACADEMY"
        bgColor="#F7F9FC"
        textColor="#C93B32"
        borderColor="#64748B"
      />

      {/* Pastel Alphabet Banner Tiles above Whiteboard (matches ref-09!) */}
      {['#F29C9C', '#9CC8F2', '#F2E09C', '#9CE0B4', '#C6A8F2', '#F2B89C'].map((col, idx) => (
        <mesh key={idx} position={[-3.4 + idx * 1.15, 4.7, -5.98]}>
          <boxGeometry args={[0.82, 0.82, 0.08]} />
          <meshStandardMaterial color={col} roughness={0.75} />
        </mesh>
      ))}

      {/* Wall Analog Clock */}
      <mesh position={[4.1, 4.7, -5.96]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.56, 0.56, 0.12, 20]} />
        <meshStandardMaterial color="#1E222B" />
      </mesh>
      <mesh position={[4.1, 4.7, -5.89]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.46, 0.46, 0.06, 20]} />
        <meshStandardMaterial color="#FFFFFF" />
      </mesh>

      {/* Teacher Desk / Podium */}
      <group position={[-2.6, 0, -4.0]}>
        <mesh position={[0, 0.58, 0]} castShadow>
          <boxGeometry args={[2.4, 1.16, 1.1]} />
          <meshStandardMaterial color="#8A6542" roughness={0.8} />
        </mesh>
        {/* Red Apple on Desk */}
        <mesh position={[0.6, 1.28, 0.15]} castShadow>
          <sphereGeometry args={[0.14, 10, 8]} />
          <meshStandardMaterial color="#D93829" roughness={0.5} />
        </mesh>
      </group>

      {/* Left & Right Rows of Student Desks (clean unobstructed center aisle!) */}
      {[-3.2, 3.2].map((dx) =>
        [-1.0, 2.2].map((dz) => (
          <group key={`${dx}_${dz}`} position={[dx, 0, dz]}>
            <mesh position={[0, 0.92, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.65, 0.12, 1.1]} />
              <meshStandardMaterial color="#D6C6A5" roughness={0.78} />
            </mesh>
            {[-0.72, 0.72].map((lx) =>
              [-0.44, 0.44].map((lz) => (
                <mesh key={`${lx}_${lz}`} position={[lx, 0.46, lz]}>
                  <boxGeometry args={[0.08, 0.92, 0.08]} />
                  <meshStandardMaterial color="#4B5563" />
                </mesh>
              ))
            )}
            {/* Open White Notebook */}
            <mesh position={[0, 1.0, 0]}>
              <boxGeometry args={[0.92, 0.05, 0.64]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.85} />
            </mesh>
            {/* Student Chair with 4 Grounded Legs */}
            <mesh position={[0, 0.52, 0.95]} castShadow>
              <boxGeometry args={[0.92, 0.10, 0.85]} />
              <meshStandardMaterial color="#3B6998" roughness={0.75} />
            </mesh>
            <mesh position={[0, 0.98, 1.32]} castShadow>
              <boxGeometry args={[0.92, 0.85, 0.10]} />
              <meshStandardMaterial color="#3B6998" roughness={0.75} />
            </mesh>
            {[-0.38, 0.38].map((cx) =>
              [0.60, 1.30].map((cz) => (
                <mesh key={`ch_${cx}_${cz}`} position={[cx, 0.26, cz]} castShadow>
                  <boxGeometry args={[0.07, 0.52, 0.07]} />
                  <meshStandardMaterial color="#374151" />
                </mesh>
              ))
            )}
          </group>
        ))
      )}

      {/* Left Wall Windows looking onto Trees */}
      {[-2.2, 1.6].map((wz, i) => (
        <group key={i} position={[-7.6, 3.0, wz]} rotation={[0, Math.PI / 2, 0]}>
          <mesh>
            <boxGeometry args={[2.6, 2.2, 0.12]} />
            <meshStandardMaterial color="#FFFFFF" />
          </mesh>
          <mesh position={[0, 0, 0.04]}>
            <boxGeometry args={[2.2, 1.85, 0.06]} />
            <meshStandardMaterial color={isNight ? '#1E2749' : '#6DA34D'} />
          </mesh>
        </group>
      ))}
    </group>
  );
};
