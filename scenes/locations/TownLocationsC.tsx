import React, { useMemo } from 'react';
import { getWorldTexture } from '../lib/worldTextures';
import type { LocationSceneProps } from './TownLocationsA';
import {
  AtmosphericMotes,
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

export interface ExtendedLocationProps extends LocationSceneProps {
  /** 0..1 progress inside scene (used for dynamic moving sets like Bramblebrook Jail!) */
  sceneProgress?: number;
  /** Optional HUD value hint (e.g. "12 FT", "4 FT", "2 FT") to drive jail wall squeeze */
  hudValue?: string;
}

/**
 * 9. MOONLIT SAKURA & LANTERN RIVER BRIDGE — Breathtaking twilight/night
 * romance landmark: arched cedar bridge over shimmering dark river, pink cherry
 * blossom trees shedding drifting petals, glowing paper lanterns along railings
 * and rising across the starry night sky!
 */
export const LanternBridgeLocation: React.FC<ExtendedLocationProps> = ({
  timeOfDay,
  timeSec,
  rimOverride,
  hudValue,
}) => {
  const woodTex = useMemo(() => getWorldTexture('wood', '#8F5A3C', 6, 2), []);
  const stoneTex = useMemo(() => getWorldTexture('stone', '#788496', 8, 8), []);
  const lanternSurge =
    hudValue?.includes('100') || hudValue?.includes('SKY') || hudValue?.includes('BOTH');

  return (
    <group>
      <SceneLighting timeOfDay={timeOfDay} rimOverride={rimOverride ?? '#FFD080'} />
      <SkyBackdrop timeOfDay={timeOfDay} includeHills={false} />
      <AtmosphericMotes timeSec={timeSec} kind="sakura" count={32} radius={9.5} />

      {/* Shimmering Midnight River Surface */}
      <mesh position={[0, -0.42, -2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial color="#183454" roughness={0.14} metalness={0.42} />
      </mesh>
      {/* Glowing Golden Water Reflections */}
      {[-5.5, -2.5, 0.5, 3.5, 6.2].map((rx, i) => (
        <mesh key={i} position={[rx, -0.39, -5.5 + (i % 2) * 2.2]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.1 + Math.sin(timeSec * 1.8 + i) * 0.14, 16]} />
          <meshStandardMaterial
            color="#FFD580"
            emissive="#FFA940"
            emissiveIntensity={0.85}
            transparent
            opacity={0.34}
          />
        </mesh>
      ))}

      {/* Riverbanks Left & Right */}
      <mesh position={[-11.5, -0.1, -2]} receiveShadow>
        <boxGeometry args={[13, 0.8, 36]} />
        <meshStandardMaterial map={stoneTex} roughness={0.9} />
      </mesh>
      <mesh position={[11.5, -0.1, -2]} receiveShadow>
        <boxGeometry args={[13, 0.8, 36]} />
        <meshStandardMaterial map={stoneTex} roughness={0.9} />
      </mesh>

      {/* Main Wooden Bridge Deck (clean flat stage at y=0 for character feet!) */}
      <mesh position={[0, -0.06, 0]} receiveShadow castShadow>
        <boxGeometry args={[12.8, 0.22, 6.2]} />
        <meshStandardMaterial map={woodTex} roughness={0.78} />
      </mesh>

      {/* Crimson & Cedar Bridge Railings + Hanging Paper Lantern Posts */}
      {[-3.0, 3.0].map((rz, sideIdx) => (
        <group key={sideIdx} position={[0, 0, rz]}>
          <mesh position={[0, 0.96, 0]} castShadow>
            <boxGeometry args={[12.8, 0.14, 0.16]} />
            <meshStandardMaterial color="#B5382F" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.52, 0]} castShadow>
            <boxGeometry args={[12.8, 0.08, 0.10]} />
            <meshStandardMaterial color="#8F5A3C" roughness={0.72} />
          </mesh>
          {[-5.2, -2.6, 0, 2.6, 5.2].map((px, pIdx) => (
            <group key={pIdx} position={[px, 0, 0]}>
              <mesh position={[0, 0.62, 0]} castShadow>
                <boxGeometry args={[0.24, 1.24, 0.24]} />
                <meshStandardMaterial color="#9E2A2B" roughness={0.58} />
              </mesh>
              <mesh position={[0, 1.32, 0]}>
                <boxGeometry args={[0.32, 0.12, 0.32]} />
                <meshStandardMaterial color="#FFD166" metalness={0.45} roughness={0.35} />
              </mesh>
              {/* Warm Glowing Lantern perched on bridge posts (skip front-center x=0 so close-ups stay 100% unobstructed!) */}
              {pIdx % 2 === 0 && !(sideIdx === 1 && px === 0) && (
                <group position={[0, 1.72, 0]}>
                  <mesh>
                    <cylinderGeometry args={[0.22, 0.17, 0.42, 14]} />
                    <meshStandardMaterial
                      color="#FFE099"
                      emissive="#FF9F1C"
                      emissiveIntensity={2.0}
                    />
                  </mesh>
                </group>
              )}
            </group>
          ))}
        </group>
      ))}
      <pointLight position={[0, 2.8, 0.5]} color="#FFD08A" intensity={9} distance={14} />

      {/* Lush Pink Sakura (Cherry Blossom) Trees framing the Bridge */}
      {[
        [-7.2, 0.2, -4.4, 1.35],
        [7.2, 0.2, -4.4, 1.3],
        [-8.6, 0.2, 3.8, 1.25],
        [8.6, 0.2, 3.8, 1.25],
        [-4.2, 0.2, -10.5, 1.45],
        [4.5, 0.2, -10.5, 1.4],
      ].map(([x, y, z, sc], i) => (
        <group key={i} position={[x, y, z]} scale={[sc, sc, sc]}>
          <mesh position={[0, 1.3, 0]} castShadow>
            <cylinderGeometry args={[0.28, 0.38, 2.6, 10]} />
            <meshStandardMaterial color="#593A2B" roughness={0.88} />
          </mesh>
          <mesh position={[0, 3.2, 0]} castShadow>
            <dodecahedronGeometry args={[1.45, 1]} />
            <meshStandardMaterial color="#FFB3D1" emissive="#FF7EB6" emissiveIntensity={0.22} roughness={0.78} />
          </mesh>
          <mesh position={[0.85, 2.85, 0.4]}>
            <dodecahedronGeometry args={[0.98, 1]} />
            <meshStandardMaterial color="#FFC8DF" emissive="#FF94C2" emissiveIntensity={0.20} roughness={0.78} />
          </mesh>
          <mesh position={[-0.82, 2.9, -0.35]}>
            <dodecahedronGeometry args={[1.02, 1]} />
            <meshStandardMaterial color="#FFA3C8" emissive="#FF7EB6" emissiveIntensity={0.20} roughness={0.78} />
          </mesh>
        </group>
      ))}

      {/* RISING GOLDEN SKY LANTERNS FILLING THE NIGHT SKY! */}
      {Array.from({ length: lanternSurge ? 34 : 18 }).map((_, i) => {
        const cycle = ((timeSec * (0.09 + (i % 4) * 0.025) + i * 0.13) % 1.0);
        const lx = Math.sin(i * 2.4) * (lanternSurge ? 11.5 : 9.0) + Math.sin(timeSec * 0.7 + i) * 0.5;
        const ly = 1.8 + cycle * 12.5;
        const lz = -4.2 - (i % 6) * 2.2;
        const sz = 0.85 + (i % 3) * 0.25;
        return (
          <group key={i} position={[lx, ly, lz]} scale={[sz, sz, sz]}>
            <mesh>
              <cylinderGeometry args={[0.24, 0.18, 0.44, 12]} />
              <meshStandardMaterial
                color={i % 4 === 0 ? '#FFD0DF' : '#FFE08A'}
                emissive={i % 4 === 0 ? '#FF6B9D' : '#FF9F1C'}
                emissiveIntensity={2.2}
              />
            </mesh>
          </group>
        );
      })}

      {/* Distant Warm Lit Riverfront Cottages */}
      <BlockyHouse position={[-13.0, 0.2, -13.5]} rotationY={0.35} wallColor="#C8A84B" roofColor="#262D38" windowsLit />
      <BlockyHouse position={[13.0, 0.2, -13.5]} rotationY={-0.35} wallColor="#9E533B" roofColor="#262D38" windowsLit />
      <FairyStringLights start={[-6.8, 3.8, -3.2]} end={[6.8, 3.8, -3.2]} sag={0.7} count={13} color="#FFD580" />
    </group>
  );
};

/**
 * 10. GOLDEN-HOUR CHILDHOOD TREEHOUSE MEADOW — Iconic nostalgia world:
 * ancient oak tree with handcrafted wooden treehouse, warm window glow, rope
 * ladder, tire swing, red-checkered picnic blanket, wildflower clusters, and
 * dancing golden fireflies!
 */
export const TreehouseMeadowLocation: React.FC<ExtendedLocationProps> = ({
  timeOfDay,
  timeSec,
  rimOverride,
}) => {
  const lit = timeOfDay !== 'day';
  const grassTex = useMemo(() => getWorldTexture('grass', '#5A8F3E', 18, 18), []);
  const woodTex = useMemo(() => getWorldTexture('wood', '#8F623E', 4, 4), []);

  return (
    <group>
      <SceneLighting timeOfDay={timeOfDay} rimOverride={rimOverride ?? '#FFD580'} />
      <SkyBackdrop timeOfDay={timeOfDay} includeHills />
      <AtmosphericMotes timeSec={timeSec} kind={lit ? 'fireflies' : 'sunbeams'} count={28} radius={9.0} />

      {/* Rolling Golden Meadow */}
      <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial map={grassTex} roughness={0.92} />
      </mesh>

      {/* GIANT ANCIENT OAK TREE + WOODEN TREEHOUSE */}
      <group position={[0.4, 0, -5.8]}>
        {/* Sturdy Trunk & Roots */}
        <mesh position={[0, 2.8, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.92, 1.35, 5.6, 14]} />
          <meshStandardMaterial color="#6B4A32" roughness={0.9} />
        </mesh>
        {/* Lush Multi-Cluster Golden-Green Oak Canopy */}
        {[
          [0, 6.8, 0, 3.2, '#4E8A38'],
          [-2.3, 6.0, 0.8, 2.2, '#5E9C42'],
          [2.4, 6.1, 0.6, 2.3, '#69A347'],
          [0, 6.4, -2.0, 2.4, '#437C30'],
          [1.8, 7.6, -0.8, 1.9, '#7CB342'],
        ].map(([cx, cy, cz, r, col], idx) => (
          <mesh key={idx} position={[cx as number, cy as number, cz as number]} castShadow>
            <dodecahedronGeometry args={[r as number, 1]} />
            <meshStandardMaterial color={col as string} roughness={0.84} />
          </mesh>
        ))}

        {/* HANDCRAFTED WOODEN TREEHOUSE PLATFORM & CABIN */}
        <group position={[0.2, 3.6, 1.4]}>
          {/* Platform deck */}
          <mesh position={[0, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[4.2, 0.24, 3.4]} />
            <meshStandardMaterial map={woodTex} roughness={0.82} />
          </mesh>
          {/* Cabin walls */}
          <mesh position={[0, 1.05, -0.35]} castShadow>
            <boxGeometry args={[3.2, 1.9, 2.3]} />
            <meshStandardMaterial map={woodTex} roughness={0.84} />
          </mesh>
          {/* Sloped Roof */}
          <mesh position={[0, 2.55, -0.35]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[2.7, 1.35, 4]} />
            <meshStandardMaterial color="#9E3B2B" roughness={0.76} />
          </mesh>
          {/* Warm Glowing Lookout Window */}
          <mesh position={[0, 1.15, 0.83]}>
            <boxGeometry args={[1.1, 0.95, 0.08]} />
            <meshStandardMaterial color="#FFF4CC" emissive="#FFD166" emissiveIntensity={lit ? 1.6 : 0.4} />
          </mesh>
          {/* Club Sign */}
          <SignBoard
            position={[0, 2.15, 0.88]}
            size={[2.4, 0.65]}
            title="OUR CLUB"
            subtitle="SUNDAY PROMISE"
            bgColor="#FFF6DC"
            textColor="#593520"
            borderColor="#8F5A3C"
          />
          {/* Wooden Rope Ladder hanging to grass */}
          {[-0.4, 0.4].map((lx, i) => (
            <mesh key={i} position={[lx, -1.8, 1.65]}>
              <cylinderGeometry args={[0.04, 0.04, 3.6, 6]} />
              <meshStandardMaterial color="#C8A878" roughness={0.9} />
            </mesh>
          ))}
          {[0, 1, 2, 3, 4, 5, 6].map((rIdx) => (
            <mesh key={rIdx} position={[0, -0.4 - rIdx * 0.48, 1.65]} castShadow>
              <boxGeometry args={[0.92, 0.08, 0.14]} />
              <meshStandardMaterial color="#8B5E3C" roughness={0.85} />
            </mesh>
          ))}
        </group>

        {/* Gently Swaying Tire Swing on Left Branch */}
        <group position={[-2.9, 5.2, 0.6]} rotation={[0, 0, Math.sin(timeSec * 1.4) * 0.12]}>
          <mesh position={[0, -1.7, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 3.4, 6]} />
            <meshStandardMaterial color="#C8A878" />
          </mesh>
          <mesh position={[0, -3.55, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
            <torusGeometry args={[0.42, 0.14, 10, 18]} />
            <meshStandardMaterial color="#252932" roughness={0.85} />
          </mesh>
        </group>
      </group>

      {/* Cozy Red-Checkered Picnic Blanket & Wooden Bench */}
      <group position={[-3.0, 0.02, 0.8]} rotation={[0, 0.25, 0]}>
        <mesh receiveShadow>
          <boxGeometry args={[2.8, 0.04, 2.2]} />
          <meshStandardMaterial color="#E63946" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.025, 0]}>
          <boxGeometry args={[2.3, 0.02, 1.7]} />
          <meshStandardMaterial color="#FFF8EB" roughness={0.9} />
        </mesh>
        {/* Little Vintage Toy Wagon */}
        <mesh position={[-1.9, 0.34, 0.4]} castShadow>
          <boxGeometry args={[0.95, 0.38, 0.62]} />
          <meshStandardMaterial color="#D93829" roughness={0.55} />
        </mesh>
      </group>
      <ParkBench position={[3.8, 0, -0.8]} rotationY={-0.55} />

      {/* Vibrant Wildflower Clusters carpeting the meadow */}
      {[
        [-4.8, 0.14, 3.2, '#FFE14D'],
        [-3.4, 0.14, 4.4, '#FF85A1'],
        [4.2, 0.14, 2.6, '#FFE14D'],
        [5.5, 0.14, 1.2, '#A78BFA'],
        [-5.6, 0.14, -1.8, '#FFFFFF'],
        [5.8, 0.14, -3.4, '#FF9F1C'],
        [-1.8, 0.14, -2.6, '#FFE14D'],
        [2.2, 0.14, 4.0, '#FF85A1'],
      ].map(([fx, fy, fz, col], i) => (
        <group key={i} position={[fx as number, fy as number, fz as number]}>
          <mesh>
            <dodecahedronGeometry args={[0.24, 0]} />
            <meshStandardMaterial color="#4C8A38" roughness={0.88} />
          </mesh>
          <mesh position={[0.06, 0.18, 0.04]}>
            <sphereGeometry args={[0.13, 8, 8]} />
            <meshStandardMaterial color={col as string} emissive={col as string} emissiveIntensity={0.25} />
          </mesh>
          <mesh position={[-0.12, 0.14, -0.06]}>
            <sphereGeometry args={[0.11, 8, 8]} />
            <meshStandardMaterial color={col as string} />
          </mesh>
        </group>
      ))}

      {/* Framing Meadow Trees & White Picket Fence */}
      <BlockyTree position={[-8.4, 0, -4.5]} variant="autumn" scale={1.25} />
      <BlockyTree position={[8.6, 0, -5.0]} variant="leafy" scale={1.3} />
      <BlockyTree position={[-9.2, 0, 3.5]} variant="pine" scale={1.2} />
      <BlockyTree position={[9.0, 0, 4.0]} variant="autumn" scale={1.15} />
      <PicketFenceRow position={[-6.2, 0, -9.2]} count={10} />
      <PicketFenceRow position={[6.8, 0, -9.2]} count={10} />
      <FairyStringLights start={[-2.2, 4.2, -4.4]} end={[3.2, 4.2, -4.4]} sag={0.45} count={9} color="#FFE599" />
    </group>
  );
};

/**
 * 11. BRAMBLEBROOK STONE JAIL (CELL #7) — Dynamic stylized jail interior with
 * PHYSICALLY ANIMATED MOVING STONE WALLS that slide closer as the HUD width
 * drops (12 FT -> 8 FT -> 4 FT -> 2 FT -> 1 FT!), heavy iron bars, glowing
 * wall sconce, loose hidden brick safe, and dramatic moonlit barred window!
 */
export const BramblebrookJailLocation: React.FC<ExtendedLocationProps> = ({
  timeOfDay,
  timeSec,
  rimOverride,
  sceneProgress = 0,
  hudValue = '12 FT',
}) => {
  const stoneBrick = useMemo(() => getWorldTexture('brick', '#5A6370', 4, 3), []);
  const floorStone = useMemo(() => getWorldTexture('stone', '#474F5C', 6, 6), []);

  // Parse HUD width (e.g. "12 FT", "8 FT", "4 FT", "2 FT", "1 FT") -> physical wall half-width!
  const match = hudValue.match(/(\d+)/);
  const feetNum = match ? Number(match[1]) : 12;
  // Smoothly slide walls even closer across the scene!
  const targetHalfX =
    feetNum >= 12
      ? 4.6
      : feetNum >= 8
      ? 3.45
      : feetNum >= 4
      ? 2.25
      : feetNum >= 2
      ? 1.55
      : 1.25;
  const startHalfX = Math.min(5.0, targetHalfX + 0.55);
  const wallHalfX = startHalfX + (targetHalfX - startHalfX) * Math.min(1, sceneProgress * 1.15);

  const flicker = 0.85 + 0.15 * Math.sin(timeSec * 9.5);
  const searchlightAngle = Math.sin(timeSec * 0.9) * 0.45;

  return (
    <group>
      <SceneLighting timeOfDay={timeOfDay} rimOverride={rimOverride ?? '#FF9F43'} isInterior />
      <color attach="background" args={['#141926']} />
      <fog attach="fog" args={['#141926', 10, 28]} />

      {/* Cold Flagstone Jail Floor & Ceiling */}
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[14, 0.1, 14]} />
        <meshStandardMaterial map={floorStone} roughness={0.86} />
      </mesh>
      <mesh position={[0, 5.8, 0]}>
        <boxGeometry args={[14, 0.25, 14]} />
        <meshStandardMaterial color="#2A303D" roughness={0.9} />
      </mesh>

      {/* Back Stone Wall with High Barred Moonlit Window & Hidden Loose Brick Safe! */}
      <mesh position={[0, 2.9, -4.4]} receiveShadow>
        <boxGeometry args={[12, 5.8, 0.45]} />
        <meshStandardMaterial map={stoneBrick} roughness={0.88} />
      </mesh>

      {/* High Barred Moonlit Window + Sweeping Searchlight Beam */}
      <group position={[0, 4.15, -4.12]}>
        <mesh>
          <boxGeometry args={[2.6, 1.35, 0.14]} />
          <meshStandardMaterial color="#2D4A77" emissive="#6FA3EF" emissiveIntensity={1.2} />
        </mesh>
        {[-0.85, -0.3, 0.3, 0.85].map((bx) => (
          <mesh key={bx} position={[bx, 0, 0.08]}>
            <cylinderGeometry args={[0.055, 0.055, 1.38, 10]} />
            <meshStandardMaterial color="#1E232C" metalness={0.65} roughness={0.35} />
          </mesh>
        ))}
        {/* Diagonal Moonlight Shaft */}
        <mesh position={[Math.sin(searchlightAngle) * 0.6, -1.8, 1.8]} rotation={[0.62, searchlightAngle * 0.3, 0]}>
          <coneGeometry args={[1.6, 4.5, 12, 1, true]} />
          <meshBasicMaterial color="#9CC8FF" transparent opacity={0.11} side={2} />
        </mesh>
      </group>

      {/* SECRET LOOSE BRICK SAFE GLOWING FAINTLY GOLD BEHIND MILO! */}
      <group position={[0.65, 1.15, -4.14]}>
        <mesh>
          <boxGeometry args={[0.78, 0.56, 0.12]} />
          <meshStandardMaterial color="#3B4250" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <boxGeometry args={[0.60, 0.38, 0.06]} />
          <meshStandardMaterial color="#FFD166" emissive="#FFB703" emissiveIntensity={feetNum <= 4 ? 1.4 : 0.45} />
        </mesh>
      </group>

      {/* CELL #7 SIGN */}
      <SignBoard
        position={[0, 2.75, -4.12]}
        size={[2.6, 0.82]}
        title="CELL #7"
        subtitle={`WIDTH: ${hudValue}`}
        bgColor="#1A202E"
        textColor={feetNum <= 4 ? '#FF5E6C' : '#FFE14D'}
        borderColor={feetNum <= 4 ? '#FF4757' : '#8C96A6'}
        emissive
      />

      {/* PHYSICALLY ANIMATED SLIDING LEFT & RIGHT STONE CRUSHER WALLS! */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * wallHalfX, 0, -0.4]}>
          <mesh position={[side * 0.55, 2.9, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.1, 5.8, 8.2]} />
            <meshStandardMaterial map={stoneBrick} roughness={0.86} />
          </mesh>
          {/* Yellow/Black Mechanical Hazard Trim Strip on Sliding Wall Base */}
          <mesh position={[0, 0.24, 0]}>
            <boxGeometry args={[0.14, 0.46, 8.22]} />
            <meshStandardMaterial color="#F59E0B" roughness={0.6} />
          </mesh>
          {/* Giant Riveted Iron Gear Mounted on Moving Wall */}
          <mesh position={[-side * 0.04, 2.2, -1.6]} rotation={[0, Math.PI / 2, timeSec * (feetNum <= 8 ? 1.5 * side : 0.4 * side)]}>
            <torusGeometry args={[0.62, 0.12, 8, 12]} />
            <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.35} />
          </mesh>
          {/* Flickering Warm Wall Sconce Lantern */}
          <group position={[-side * 0.14, 3.1, -0.4]}>
            <mesh>
              <boxGeometry args={[0.24, 0.38, 0.24]} />
              <meshStandardMaterial color="#FFF3CC" emissive="#FF9F1C" emissiveIntensity={1.9 * flicker} />
            </mesh>
          </group>
        </group>
      ))}
      <pointLight position={[0, 3.3, -0.8]} color="#FFBA66" intensity={10 * flicker} distance={12} />

      {/* Heavy Front Iron Jail Bars framing the Foreground (wide open center view for camera!) */}
      {[-3.2, -2.4, 2.4, 3.2].map((bx, i) => (
        <mesh key={i} position={[bx, 2.9, 3.15]} castShadow>
          <cylinderGeometry args={[0.065, 0.065, 5.8, 10]} />
          <meshStandardMaterial color="#272D38" metalness={0.75} roughness={0.32} />
        </mesh>
      ))}
    </group>
  );
};

/**
 * 12. SUNFLOWER CUPCAKE CAFÉ TERRACE — Vibrant storybook cobblestone café
 * plaza with pastel striped awning, giant cupcake display window, bright yellow
 * sunflowers, bistro tables with cupcakes & cocoa, and warm fairy string lights!
 */
export const SunflowerCafeLocation: React.FC<ExtendedLocationProps> = ({
  timeOfDay,
  timeSec,
  rimOverride,
}) => {
  const lit = timeOfDay !== 'day';
  const cobbleTex = useMemo(() => getWorldTexture('stone', '#A69D94', 12, 12), []);
  const creamBrick = useMemo(() => getWorldTexture('brick', '#EED8BE', 4, 3), []);

  return (
    <group>
      <SceneLighting timeOfDay={timeOfDay} rimOverride={rimOverride ?? '#FFE4A3'} />
      <SkyBackdrop timeOfDay={timeOfDay} includeHills />
      <AtmosphericMotes timeSec={timeSec} kind={lit ? 'fireflies' : 'sunbeams'} count={20} radius={8.5} />

      {/* Warm Cobblestone Café Plaza */}
      <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[90, 90]} />
        <meshStandardMaterial map={cobbleTex} roughness={0.86} />
      </mesh>

      {/* SUNFLOWER CUPCAKE CAFÉ STOREFRONT */}
      <group position={[0, 0, -5.8]}>
        <mesh position={[0, 3.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[10.4, 6.2, 4.8]} />
          <meshStandardMaterial map={creamBrick} roughness={0.82} />
        </mesh>
        {/* Terracotta Roof Trim */}
        <mesh position={[0, 6.35, 0]} castShadow>
          <boxGeometry args={[10.9, 0.45, 5.3]} />
          <meshStandardMaterial color="#B84B39" roughness={0.72} />
        </mesh>
        {/* Alternating Pink & Cream Striped Scalloped Awning */}
        {[-3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6].map((ax, i) => (
          <mesh key={i} position={[ax, 3.05, 2.95]} rotation={[0.38, 0, 0]} castShadow>
            <boxGeometry args={[1.22, 0.16, 1.65]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#E85D75' : '#FFF8EB'} roughness={0.65} />
          </mesh>
        ))}
        {/* Giant Warm Glowing Bakery Display Windows with Visible Cupcakes Inside! */}
        {[-2.9, 2.9].map((wx, wIdx) => (
          <group key={wIdx} position={[wx, 1.55, 2.45]}>
            <mesh>
              <boxGeometry args={[2.8, 2.0, 0.12]} />
              <meshStandardMaterial color="#FFF7E0" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0, 0.04]}>
              <boxGeometry args={[2.48, 1.68, 0.06]} />
              <meshStandardMaterial color="#FFE5A8" emissive="#FFD166" emissiveIntensity={lit ? 1.3 : 0.35} />
            </mesh>
            {/* Little Display Cupcakes inside window */}
            {[-0.65, 0, 0.65].map((cx, cIdx) => (
              <mesh key={cIdx} position={[cx, -0.32, 0.12]}>
                <sphereGeometry args={[0.18, 10, 8]} />
                <meshStandardMaterial color={['#FF7EB6', '#FFE14D', '#7CE0F9'][cIdx]} roughness={0.4} />
              </mesh>
            ))}
          </group>
        ))}
        {/* Cozy Wooden Double Door */}
        <mesh position={[0, 1.35, 2.46]}>
          <boxGeometry args={[1.65, 2.7, 0.14]} />
          <meshStandardMaterial color="#6D4730" roughness={0.75} />
        </mesh>
        <SignBoard
          position={[0, 4.95, 2.50]}
          size={[6.4, 1.35]}
          title="SUNFLOWER CAFE"
          subtitle="CUPCAKES & WARM COCOA"
          bgColor="#FFF7E2"
          textColor="#9E3B2B"
          borderColor="#E85D75"
          emissive={lit}
        />

        {/* Bright Sunflower Planter Boxes */}
        {[-4.2, 4.2].map((px, pIdx) => (
          <group key={pIdx} position={[px, 0.45, 2.95]}>
            <mesh castShadow>
              <boxGeometry args={[1.6, 0.72, 0.72]} />
              <meshStandardMaterial color="#7C563B" roughness={0.85} />
            </mesh>
            {[-0.45, 0, 0.45].map((sx, sIdx) => (
              <group key={sIdx} position={[sx, 0.55, 0]}>
                <mesh>
                  <cylinderGeometry args={[0.04, 0.04, 0.65, 6]} />
                  <meshStandardMaterial color="#3F7D34" />
                </mesh>
                <mesh position={[0, 0.35, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.24, 0.24, 0.06, 12]} />
                  <meshStandardMaterial color="#FFE14D" emissive="#FFB703" emissiveIntensity={0.25} />
                </mesh>
                <mesh position={[0, 0.35, 0.08]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.12, 0.12, 0.05, 10]} />
                  <meshStandardMaterial color="#593520" />
                </mesh>
              </group>
            ))}
          </group>
        ))}
      </group>

      {/* Outdoor Bistro Tables with Pastel Umbrellas, Cupcakes & Steaming Cocoa */}
      {[
        [-4.2, 0, 1.4, '#38BDF8'],
        [4.2, 0, 1.4, '#FB7185'],
      ].map(([tx, ty, tz, umbCol], idx) => (
        <group key={idx} position={[tx as number, ty as number, tz as number]}>
          <mesh position={[0, 0.46, 0]} castShadow>
            <cylinderGeometry args={[0.10, 0.16, 0.92, 10]} />
            <meshStandardMaterial color="#2B303A" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.96, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.92, 0.92, 0.10, 18]} />
            <meshStandardMaterial color="#FFF8EC" roughness={0.65} />
          </mesh>
          {/* Cupcake on plate on table */}
          <mesh position={[0.35, 1.12, 0.2]}>
            <sphereGeometry args={[0.14, 10, 8]} />
            <meshStandardMaterial color="#FF7EB6" roughness={0.35} />
          </mesh>
          {/* Umbrella Pole & Canopy */}
          <mesh position={[0, 2.0, 0]} castShadow>
            <cylinderGeometry args={[0.045, 0.045, 2.1, 8]} />
            <meshStandardMaterial color="#6B4C35" />
          </mesh>
          <mesh position={[0, 3.05, 0]} castShadow>
            <coneGeometry args={[1.65, 0.58, 12]} />
            <meshStandardMaterial color={umbCol as string} roughness={0.55} />
          </mesh>
        </group>
      ))}

      {/* Overhead Warm Fairy String Lights */}
      <FairyStringLights start={[-5.5, 4.4, -2.5]} end={[5.5, 4.4, -2.5]} sag={0.65} count={13} color="#FFE599" />
      <FairyStringLights start={[-5.5, 4.1, 2.2]} end={[5.5, 4.1, 2.2]} sag={0.70} count={13} color="#FFD6A5" />

      {/* Neighboring Colorful Town Cottages & Trees */}
      <BlockyHouse position={[-11.8, 0, -4.5]} rotationY={0.45} wallColor="#C8A84B" roofColor="#2E353E" windowsLit={lit} />
      <BlockyHouse position={[11.8, 0, -4.5]} rotationY={-0.45} wallColor="#6A8EA8" roofColor="#7D3B32" windowsLit={lit} />
      <BlockyTree position={[-7.8, 0, 3.6]} variant="autumn" scale={1.15} />
      <BlockyTree position={[7.8, 0, 3.6]} variant="leafy" scale={1.15} />
      <StreetLamp position={[-6.4, 0, 5.2]} rotationY={0.2} lit={lit} />
      <StreetLamp position={[6.4, 0, 5.2]} rotationY={Math.PI - 0.2} lit={lit} />
    </group>
  );
};
