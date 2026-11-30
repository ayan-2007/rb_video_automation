import React, { useMemo } from 'react';
import type { TimeOfDay } from '../../config/config';
import { getWorldTexture } from '../lib/worldTextures';
import type { LocationSceneProps } from './TownLocationsA';
import {
  AtmosphericMotes,
  BlockyCar,
  BlockyTree,
  FairyStringLights,
  ParkBench,
  PicketFenceRow,
  SceneLighting,
  SignBoard,
  SkyBackdrop,
  StreetLamp,
} from './Props';

/**
 * 5. WHISPERING PINE PARK — Lush lawn, shimmering duck pond with wooden bridge,
 * benches, picket fence border, leafy/autumn/pine trees, and stepping stones.
 */
export const ParkLocation: React.FC<LocationSceneProps> = ({
  timeOfDay,
  timeSec,
  rimOverride,
}) => {
  const lit = timeOfDay !== 'day';
  const grassTex = useMemo(() => getWorldTexture('grass', '#4A7A3A', 18, 18), []);
  return (
    <group>
      <SceneLighting timeOfDay={timeOfDay} rimOverride={rimOverride} />
      <SkyBackdrop timeOfDay={timeOfDay} />

      {/* Lush Park Grass */}
      <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[110, 110]} />
        <meshStandardMaterial map={grassTex} roughness={0.92} />
      </mesh>

      {/* Shimmering Duck Pond */}
      <group position={[0.4, 0.02, -3.5]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[4.4, 28]} />
          <meshStandardMaterial color="#3E82B8" roughness={0.18} metalness={0.18} />
        </mesh>
        {/* Stone Rim Rocks */}
        {Array.from({ length: 14 }).map((_, i) => {
          const ang = (i / 14) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[Math.cos(ang) * 4.35, 0.16, Math.sin(ang) * 4.35]}
              scale={[1.2, 0.65, 1.0]}
              castShadow
            >
              <dodecahedronGeometry args={[0.48, 0]} />
              <meshStandardMaterial color="#8E969E" roughness={0.9} />
            </mesh>
          );
        })}
        {/* Floating Lily Pads & Toy Yellow Duck */}
        {[
          [-1.6, 0.04, 1.1],
          [1.8, 0.04, -0.8],
          [0.6, 0.04, 1.8],
        ].map(([x, y, z], i) => (
          <mesh key={i} position={[x, y, z]} rotation={[-Math.PI / 2, 0, i]}>
            <circleGeometry args={[0.46, 12]} />
            <meshStandardMaterial color="#5DA348" roughness={0.8} />
          </mesh>
        ))}
        <group position={[Math.sin(timeSec * 0.9) * 1.1, 0.22, Math.cos(timeSec * 0.9) * 0.8]}>
          <mesh castShadow>
            <boxGeometry args={[0.45, 0.28, 0.62]} />
            <meshStandardMaterial color="#FFE14D" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.24, 0.22]}>
            <boxGeometry args={[0.30, 0.26, 0.30]} />
            <meshStandardMaterial color="#FFE14D" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.20, 0.42]}>
            <boxGeometry args={[0.16, 0.10, 0.16]} />
            <meshStandardMaterial color="#F97316" roughness={0.6} />
          </mesh>
        </group>
      </group>

      {/* Curved Stone Footpath */}
      {[-4.5, -2.5, -0.5, 1.5, 3.5, 5.5].map((z, idx) => (
        <mesh key={idx} position={[-4.2 + Math.sin(idx * 0.5) * 0.7, 0.02, z]} receiveShadow>
          <boxGeometry args={[2.2, 0.06, 1.4]} />
          <meshStandardMaterial color="#9EA5AC" roughness={0.88} />
        </mesh>
      ))}

      {/* Park Benches */}
      <ParkBench position={[-4.6, 0, 1.8]} rotationY={Math.PI * 0.35} />
      <ParkBench position={[5.6, 0, 1.2]} rotationY={-Math.PI * 0.42} />

      {/* Trees */}
      <BlockyTree position={[-7.2, 0, -4.5]} variant="leafy" scale={1.25} />
      <BlockyTree position={[-5.2, 0, -8.5]} variant="pine" scale={1.35} />
      <BlockyTree position={[6.5, 0, -6.5]} variant="autumn" scale={1.2} />
      <BlockyTree position={[8.2, 0, -1.5]} variant="leafy" scale={1.15} />
      <BlockyTree position={[-8.4, 0, 4.5]} variant="pine" scale={1.1} />
      <BlockyTree position={[7.4, 0, 5.4]} variant="pine" scale={1.15} />

      {/* White Picket Fence Perimeter */}
      <PicketFenceRow position={[-5.5, 0, 8.2]} count={12} />
      <PicketFenceRow position={[5.5, 0, 8.2]} count={12} />

      <StreetLamp position={[-6.6, 0, 6.2]} rotationY={0.2} lit={lit} />
      <StreetLamp position={[7.4, 0, 6.4]} rotationY={Math.PI - 0.2} lit={lit} />
      <AtmosphericMotes timeSec={timeSec} kind={lit ? 'fireflies' : 'sunbeams'} count={22} radius={9.0} />
      {lit && <FairyStringLights start={[-6.4, 4.3, 6.0]} end={[7.2, 4.3, 6.2]} sag={0.8} count={13} color="#FFE599" />}
    </group>
  );
};

/**
 * 6. SPOOKY ALLEY & ABANDONED BUILDING — Inspired directly by ref-07!
 * Narrow cobbled brick alley ending at the boarded-up red-brick abandoned Jail
 * with tilted red CLOSED sign, barred windows, flickering lamp, and crates.
 */
export const SpookyAlleyLocation: React.FC<LocationSceneProps> = ({
  timeOfDay,
  timeSec,
  rimOverride,
}) => {
  const flicker = Math.sin(timeSec * 23) * Math.sin(timeSec * 11) > -0.65;
  const lit = timeOfDay !== 'day' || flicker;

  return (
    <group>
      <SceneLighting timeOfDay={timeOfDay} rimOverride={rimOverride ?? '#48E5C2'} />
      <SkyBackdrop timeOfDay={timeOfDay} includeHills={false} />

      {/* Damp Alley Asphalt / Cobble Floor */}
      <mesh position={[0, -0.04, 0]} receiveShadow>
        <boxGeometry args={[18, 0.08, 36]} />
        <meshStandardMaterial color="#343840" roughness={0.88} />
      </mesh>

      {/* Left & Right Alley Brick Walls */}
      <mesh position={[-5.6, 3.6, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.4, 7.2, 26]} />
        <meshStandardMaterial color="#7B4B3E" roughness={0.9} />
      </mesh>
      <mesh position={[5.6, 3.6, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.4, 7.2, 26]} />
        <meshStandardMaterial color="#6D5A52" roughness={0.9} />
      </mesh>

      {/* ABANDONED BRICK BUILDING / BOARDED JAIL (matches ref-07!) */}
      <group position={[0, 0, -7.8]}>
        <mesh position={[0, 3.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[9.8, 6.2, 5.4]} />
          <meshStandardMaterial color="#966959" roughness={0.92} />
        </mesh>
        {/* Concrete Roof Parapet */}
        <mesh position={[0, 6.3, 0]}>
          <boxGeometry args={[10.1, 0.42, 5.7]} />
          <meshStandardMaterial color="#8A9199" roughness={0.85} />
        </mesh>
        {/* JAIL Sign */}
        <SignBoard
          position={[0, 4.6, 2.76]}
          size={[4.8, 1.3]}
          title="OLD JAIL"
          subtitle=""
          bgColor="#D2D7DC"
          textColor="#181C24"
          borderColor="#4B525C"
        />
        {/* Metal Door */}
        <mesh position={[0, 1.5, 2.74]}>
          <boxGeometry args={[1.95, 3.0, 0.14]} />
          <meshStandardMaterial color="#5D636B" roughness={0.7} />
        </mesh>
        {/* Wooden X-Boards across Door */}
        <mesh position={[0, 1.55, 2.86]} rotation={[0, 0, 0.65]} castShadow>
          <boxGeometry args={[2.9, 0.34, 0.12]} />
          <meshStandardMaterial color="#9C8B68" roughness={0.9} />
        </mesh>
        <mesh position={[0, 1.55, 2.88]} rotation={[0, 0, -0.65]} castShadow>
          <boxGeometry args={[2.9, 0.34, 0.12]} />
          <meshStandardMaterial color="#8F7D5B" roughness={0.9} />
        </mesh>
        {/* Tilted Red CLOSED Sign (matches ref-07!) */}
        <SignBoard
          position={[1.7, 2.45, 2.95]}
          rotation={[0, 0, -0.14]}
          size={[2.1, 0.78]}
          title="CLOSED"
          bgColor="#C84B37"
          textColor="#F5F7FA"
          borderColor="#7A261B"
        />
        {/* Barred Windows Left & Right */}
        {[-3.1, 3.1].map((wx, idx) => (
          <group key={idx} position={[wx, 3.1, 2.74]}>
            <mesh>
              <boxGeometry args={[1.65, 1.4, 0.10]} />
              <meshStandardMaterial color="#252930" />
            </mesh>
            {[-0.55, -0.18, 0.18, 0.55].map((bx) => (
              <mesh key={bx} position={[bx, 0, 0.07]}>
                <boxGeometry args={[0.10, 1.4, 0.08]} />
                <meshStandardMaterial color="#8F97A1" roughness={0.5} metalness={0.4} />
              </mesh>
            ))}
          </group>
        ))}
        {/* Spiky Green Weeds along Foundation */}
        {[-3.8, -2.5, -1.4, 1.4, 2.6, 3.9].map((wx, i) => (
          <mesh key={i} position={[wx, 0.25, 2.85]}>
            <coneGeometry args={[0.14, 0.52, 4]} />
            <meshStandardMaterial color="#58813D" roughness={0.9} />
          </mesh>
        ))}
      </group>

      {/* Alley Props: Wooden Crates, Metal Dumpster, Wanted Poster */}
      <mesh position={[-3.8, 0.55, -2.4]} castShadow>
        <boxGeometry args={[1.1, 1.1, 1.1]} />
        <meshStandardMaterial color="#8B6847" roughness={0.88} />
      </mesh>
      <mesh position={[-3.5, 1.5, -2.5]} rotation={[0, 0.3, 0]} castShadow>
        <boxGeometry args={[0.85, 0.85, 0.85]} />
        <meshStandardMaterial color="#7D5C3E" roughness={0.88} />
      </mesh>
      <mesh position={[3.7, 0.72, -1.2]} castShadow>
        <boxGeometry args={[1.5, 1.44, 2.4]} />
        <meshStandardMaterial color="#355C4B" roughness={0.75} />
      </mesh>
      <SignBoard
        position={[-4.86, 2.3, 1.5]}
        rotation={[0, Math.PI / 2, 0]}
        size={[1.8, 1.25]}
        title="WANTED"
        subtitle="RULE BREAKER ?"
        bgColor="#E2E5E8"
        textColor="#181C24"
        borderColor="#9E3B2B"
      />

      <StreetLamp position={[-4.2, 0, 3.0]} rotationY={0} lit={lit} />
      <StreetLamp position={[4.2, 0, -3.2]} rotationY={Math.PI} lit={timeOfDay !== 'day'} />
    </group>
  );
};

/**
 * 7. TOWN ENTRANCE SIGN & ROAD — Straight highway cutting through rolling hills
 * beneath the iconic arched "WELCOME TO BRAMBLEBROOK" sign.
 */
export const TownEntranceLocation: React.FC<LocationSceneProps> = ({
  timeOfDay,
  rimOverride,
}) => {
  const lit = timeOfDay !== 'day';
  const grassTex = useMemo(() => getWorldTexture('grass', '#4C7A3D', 18, 18), []);
  const asphaltTex = useMemo(() => getWorldTexture('asphalt', '#383C42', 3, 20), []);
  return (
    <group>
      <SceneLighting timeOfDay={timeOfDay} rimOverride={rimOverride} />
      <SkyBackdrop timeOfDay={timeOfDay} />

      {/* Rolling Countryside Grass */}
      <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[130, 130]} />
        <meshStandardMaterial map={grassTex} roughness={0.92} />
      </mesh>

      {/* Straight Entrance Highway */}
      <mesh position={[0, 0.0, 0]} receiveShadow>
        <boxGeometry args={[7.4, 0.05, 70]} />
        <meshStandardMaterial map={asphaltTex} roughness={0.9} />
      </mesh>
      {Array.from({ length: 16 }).map((_, i) => (
        <mesh key={i} position={[0, 0.04, 22 - i * 3.6]}>
          <boxGeometry args={[0.24, 0.02, 1.7]} />
          <meshStandardMaterial color="#E0B422" />
        </mesh>
      ))}

      {/* ICONIC WELCOME ARCHWAY SIGN */}
      <group position={[0, 0, -4.5]}>
        {/* Left & Right Timber/Stone Pillars */}
        {[-4.5, 4.5].map((x, idx) => (
          <group key={idx} position={[x, 0, 0]}>
            <mesh position={[0, 0.6, 0]} castShadow>
              <boxGeometry args={[1.1, 1.2, 1.1]} />
              <meshStandardMaterial color="#8F97A1" roughness={0.86} />
            </mesh>
            <mesh position={[0, 3.2, 0]} castShadow>
              <boxGeometry args={[0.56, 4.4, 0.56]} />
              <meshStandardMaterial color="#6D4C34" roughness={0.84} />
            </mesh>
          </group>
        ))}
        {/* Top Beam */}
        <mesh position={[0, 5.2, 0]} castShadow>
          <boxGeometry args={[10.2, 0.45, 0.65]} />
          <meshStandardMaterial color="#5B3E2A" roughness={0.84} />
        </mesh>
        {/* Main Banner Sign */}
        <SignBoard
          position={[0, 4.65, 0.36]}
          size={[7.8, 1.85]}
          title="BRAMBLEBROOK"
          subtitle="WELCOME — OBEY EVERY RULE"
          bgColor="#1A2233"
          textColor="#FFE14D"
          borderColor="#FFE14D"
          emissive={lit}
        />
      </group>

      {/* Roadside Warning Sign */}
      <group position={[4.8, 0, 3.6]} rotation={[0, -0.3, 0]}>
        <mesh position={[0, 1.2, 0]} castShadow>
          <boxGeometry args={[0.14, 2.4, 0.14]} />
          <meshStandardMaterial color="#383C42" />
        </mesh>
        <SignBoard
          position={[0, 2.3, 0.08]}
          size={[2.2, 1.2]}
          title="WARNING"
          subtitle="TOWN RULES ACTIVE"
          bgColor="#FFE14D"
          textColor="#181C24"
          borderColor="#181C24"
        />
      </group>

      {/* Roadside Trees, Fences, Streetlamps, & Parked Arrival Car */}
      <PicketFenceRow position={[-6.8, 0, 3.0]} rotationY={Math.PI / 2} count={14} />
      <PicketFenceRow position={[6.8, 0, 3.0]} rotationY={Math.PI / 2} count={14} />
      <BlockyTree position={[-8.8, 0, -2.5]} variant="pine" scale={1.3} />
      <BlockyTree position={[8.8, 0, -2.5]} variant="leafy" scale={1.25} />
      <BlockyTree position={[-10.2, 0, -10.5]} variant="autumn" scale={1.3} />
      <BlockyTree position={[10.2, 0, -10.5]} variant="pine" scale={1.35} />
      <StreetLamp position={[-4.5, 0, 5.5]} rotationY={0} lit={lit} />
      <StreetLamp position={[4.5, 0, -10.5]} rotationY={Math.PI} lit={lit} />
      <BlockyCar position={[-2.1, 0, 7.2]} rotationY={0} color="#5D9CEC" />
    </group>
  );
};

/**
 * 8. SECRET RULE CONTROL ROOM — Subterranean chamber beneath the Clock Tower
 * for twist reveals: rotating golden clockwork core, 3 illuminated rule screens,
 * lever console, and glowing energy conduits.
 */
export const ControlRoomLocation: React.FC<LocationSceneProps> = ({
  timeOfDay,
  timeSec,
  rimOverride,
}) => {
  const accent = timeOfDay === 'day' ? '#FFE169' : timeOfDay === 'sunset' ? '#FF9F1C' : '#54E8D8';
  return (
    <group>
      <SceneLighting timeOfDay={timeOfDay} rimOverride={rimOverride ?? accent} isInterior />
      <color attach="background" args={['#111524']} />
      <fog attach="fog" args={['#111524', 12, 34]} />

      {/* Dark Metal Catwalk Floor */}
      <mesh position={[0, -0.05, 0]} receiveShadow>
        <boxGeometry args={[20, 0.1, 20]} />
        <meshStandardMaterial color="#1D2233" roughness={0.6} metalness={0.35} />
      </mesh>
      {/* Glowing Golden Energy Conduits on Floor */}
      {[-2.4, 0, 2.4].map((x) => (
        <mesh key={x} position={[x, 0.02, -1]}>
          <boxGeometry args={[0.18, 0.03, 14]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.6} />
        </mesh>
      ))}

      {/* Chamber Walls & Pillars */}
      <mesh position={[0, 4.5, -8.2]}>
        <boxGeometry args={[20, 9, 0.4]} />
        <meshStandardMaterial color="#181D2E" roughness={0.7} />
      </mesh>
      {[-6.5, -3.2, 3.2, 6.5].map((x, idx) => (
        <mesh key={idx} position={[x, 4.5, -6.5]} castShadow>
          <boxGeometry args={[0.9, 9.0, 0.9]} />
          <meshStandardMaterial color="#252C42" roughness={0.55} metalness={0.4} />
        </mesh>
      ))}

      {/* GIANT ROTATING GOLDEN CLOCKWORK RULE CORE (inspired by ref-03 glow!) */}
      <group position={[0, 3.6, -6.6]}>
        <mesh rotation={[0, 0, timeSec * 0.55]}>
          <torusGeometry args={[2.45, 0.18, 10, 32]} />
          <meshStandardMaterial color="#FFE169" emissive="#FFB703" emissiveIntensity={1.3} metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh rotation={[0, 0, -timeSec * 0.85]}>
          <torusGeometry args={[1.68, 0.14, 10, 24]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.4} />
        </mesh>
        <mesh rotation={[timeSec * 0.6, timeSec * 0.9, 0]}>
          <octahedronGeometry args={[0.85, 0]} />
          <meshStandardMaterial color="#FFF4B8" emissive="#FFE14D" emissiveIntensity={2.0} />
        </mesh>
        <pointLight position={[0, 0, 2.0]} color="#FFE169" intensity={12} distance={16} />
      </group>

      {/* 3 ILLUMINATED RULE MONITORS */}
      <SignBoard
        position={[-4.8, 3.0, -4.4]}
        rotation={[0, 0.42, 0]}
        size={[3.2, 1.8]}
        title="RULE #1"
        subtitle="ACTIVE: TRUE"
        bgColor="#121826"
        textColor="#5CE1E6"
        borderColor="#5CE1E6"
        emissive
      />
      <SignBoard
        position={[4.8, 3.0, -4.4]}
        rotation={[0, -0.42, 0]}
        size={[3.2, 1.8]}
        title="RULE ENGINE"
        subtitle="BRAMBLEBROOK OS"
        bgColor="#121826"
        textColor="#FF4D6D"
        borderColor="#FF4D6D"
        emissive
      />
      <SignBoard
        position={[0, 6.5, -7.6]}
        size={[5.8, 1.15]}
        title="CONTROL ROOM"
        subtitle="AUTHORIZED ARCHITECT ONLY"
        bgColor="#121826"
        textColor="#FFE14D"
        borderColor="#FFE14D"
        emissive
      />

      {/* CENTRAL RULE LEVER CONSOLE */}
      <group position={[0, 0, -2.8]}>
        <mesh position={[0, 0.72, 0]} castShadow>
          <boxGeometry args={[4.2, 1.44, 1.35]} />
          <meshStandardMaterial color="#273046" roughness={0.5} metalness={0.45} />
        </mesh>
        {/* Glowing Colored Rule Levers */}
        {[
          [-1.3, '#FF4757'],
          [-0.45, '#FFE14D'],
          [0.45, '#5CE1E6'],
          [1.3, '#A855F7'],
        ].map(([x, col], idx) => (
          <group key={idx} position={[x as number, 1.45, 0]}>
            <mesh rotation={[idx % 2 === 0 ? 0.35 : -0.35, 0, 0]}>
              <cylinderGeometry args={[0.05, 0.05, 0.65, 8]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.7} />
            </mesh>
            <mesh position={[0, 0.34, idx % 2 === 0 ? 0.12 : -0.12]}>
              <sphereGeometry args={[0.14, 10, 8]} />
              <meshStandardMaterial color={col as string} emissive={col as string} emissiveIntensity={1.4} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};
