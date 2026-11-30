import React from 'react';
import { blockTex, concreteTex, signTex } from './textureKit';

/**
 * MIDNIGHT STATION — an empty underground platform after midnight.
 * Platform: x -18..18, top y=0, z 0..5.2 (edge at z=0). Track bed y=-1.2 at z -4.6..0.
 * Train cars run along X at z≈-1.7, floor level with the platform (y=0); platform-side wall at z=-0.2.
 * A car's doors sit at local x = ±3.5 (1.6 wide, 2.5 tall). Interior is warm, station is cold.
 */

export const CAR_LEN = 16;
export const TRAIN_Z = -1.7;
export const DOOR_X = [-3.5, 3.5];

const Car: React.FC<{ x: number; door: number; lit: number }> = ({ x, door, lit }) => {
  const body = '#1D4E5A', stripe = '#C2412E', trim = '#B9C2C4';
  const segs: Array<[number, number]> = [[-8, -4.3], [-2.7, 2.7], [4.3, 8]]; // wall sections between doors (local x)
  return (
    <group position={[x, 0, TRAIN_Z]}>
      {/* floor + undercarriage */}
      <mesh position={[0, -0.55, 0]}><boxGeometry args={[CAR_LEN, 1.1, 3.0]} /><meshStandardMaterial color="#1A1C20" roughness={0.9} /></mesh>
      <mesh position={[0, 0.01, 0]}><boxGeometry args={[CAR_LEN - 0.2, 0.02, 2.8]} /><meshStandardMaterial color="#5B4A3A" roughness={0.8} /></mesh>
      {/* back wall + roof + end caps */}
      <mesh position={[0, 1.45, -1.45]}><boxGeometry args={[CAR_LEN, 2.9, 0.1]} /><meshStandardMaterial color="#D9CDB4" roughness={0.8} /></mesh>
      <mesh position={[0, 2.95, 0]}><boxGeometry args={[CAR_LEN, 0.12, 3.0]} /><meshStandardMaterial color={body} roughness={0.6} /></mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (CAR_LEN / 2), 1.45, 0]}><boxGeometry args={[0.1, 2.9, 3.0]} /><meshStandardMaterial color={body} /></mesh>
      ))}
      {/* platform-side wall: low band, top band, window pillars, glass */}
      {segs.map(([a, b], i) => (
        <group key={i}>
          <mesh position={[(a + b) / 2, 0.45, 1.45]}><boxGeometry args={[b - a, 0.9, 0.1]} /><meshStandardMaterial color={body} roughness={0.55} /></mesh>
          <mesh position={[(a + b) / 2, 0.82, 1.51]}><boxGeometry args={[b - a, 0.14, 0.02]} /><meshStandardMaterial color={stripe} /></mesh>
          <mesh position={[(a + b) / 2, 1.7, 1.46]}><planeGeometry args={[b - a, 1.6]} /><meshStandardMaterial color="#FFE2B0" transparent opacity={0.12} roughness={0.05} metalness={0.4} /></mesh>
          {[a, b].map((px, k) => (
            <mesh key={k} position={[px, 1.45, 1.45]}><boxGeometry args={[0.16, 2.9, 0.12]} /><meshStandardMaterial color={trim} metalness={0.5} roughness={0.4} /></mesh>
          ))}
          {Array.from({ length: Math.max(0, Math.floor((b - a) / 1.8) - 1) }, (_, k) => (
            <mesh key={'p' + k} position={[a + ((k + 1) * (b - a)) / Math.floor((b - a) / 1.8), 1.7, 1.45]}><boxGeometry args={[0.1, 1.6, 0.1]} /><meshStandardMaterial color={trim} metalness={0.5} roughness={0.4} /></mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, 2.7, 1.45]}><boxGeometry args={[CAR_LEN, 0.5, 0.1]} /><meshStandardMaterial color={body} roughness={0.55} /></mesh>
      {/* sliding doors */}
      {DOOR_X.map((dx) =>
        [-1, 1].map((s) => (
          <mesh key={`${dx}${s}`} position={[dx + s * (0.4 + door * 0.78), 1.25, 1.52]}>
            <boxGeometry args={[0.8, 2.5, 0.06]} />
            <meshStandardMaterial color={trim} metalness={0.45} roughness={0.35} />
          </mesh>
        ))
      )}
      {DOOR_X.map((dx) =>
        [-1, 1].map((s) => (
          <mesh key={`w${dx}${s}`} position={[dx + s * (0.4 + door * 0.78), 1.65, 1.56]}>
            <planeGeometry args={[0.5, 0.9]} />
            <meshStandardMaterial color="#FFDDA8" emissive="#FFB866" emissiveIntensity={0.5 * lit} />
          </mesh>
        ))
      )}
      {/* seats along the back wall + grab poles */}
      {[-6, -1.2, 5.6].map((sx) => (
        <group key={sx}>
          <mesh position={[sx, 0.42, -1.1]}><boxGeometry args={[3.2, 0.12, 0.6]} /><meshStandardMaterial color="#9E2F2A" roughness={0.7} /></mesh>
          <mesh position={[sx, 0.85, -1.36]}><boxGeometry args={[3.2, 0.8, 0.1]} /><meshStandardMaterial color="#9E2F2A" roughness={0.7} /></mesh>
        </group>
      ))}
      {[-5, -2, 2, 5].map((px) => (
        <mesh key={px} position={[px, 1.45, 0.2]}><cylinderGeometry args={[0.035, 0.035, 2.9, 8]} /><meshStandardMaterial color="#D8D8D8" metalness={0.8} roughness={0.25} /></mesh>
      ))}
      {/* warm ceiling strip + light */}
      <mesh position={[0, 2.86, 0]}><boxGeometry args={[CAR_LEN - 1, 0.06, 0.5]} /><meshStandardMaterial color="#FFE6B8" emissive="#FFC680" emissiveIntensity={1.6 * lit} /></mesh>
      {[-5, 0, 5].map((lx) => <pointLight key={lx} position={[lx, 2.4, 0]} color="#FFB870" intensity={7 * lit} distance={7} decay={1.6} />)}
      {/* exterior stripe + headlight end */}
      <mesh position={[0, 0.82, -1.51]}><boxGeometry args={[CAR_LEN, 0.14, 0.02]} /><meshStandardMaterial color={stripe} /></mesh>
    </group>
  );
};

export const MidnightStation: React.FC<{
  timeSec: number;
  /** station light level 0..1.3 (flicker driven by the scene) */
  lights?: number;
  /** x of the first car's centre (second car trails at +CAR_LEN+0.4) */
  trainX?: number;
  /** 0 closed .. 1 open */
  door?: number;
  trainLit?: number;
}> = ({ timeSec, lights = 1, trainX = -60, door = 0, trainLit = 1 }) => {
  const wall = blockTex('#CFE0D6', [10, 3]);
  const floor = concreteTex('#6E7377', [12, 3]);
  const tubes = [-14, -9, -4, 1, 6, 11, 16];
  return (
    <>
      <color attach="background" args={['#05070A']} />
      <fog attach="fog" args={['#0A1418', 14, 46]} />
      <ambientLight color="#4E6B78" intensity={0.5} />
      <hemisphereLight args={['#7FA6B0', '#1A1E22', 0.42]} />

      {/* platform */}
      <mesh position={[0, -0.6, 2.6]} receiveShadow><boxGeometry args={[36, 1.2, 5.2]} /><meshStandardMaterial map={floor} roughness={0.85} /></mesh>
      <mesh position={[0, 0.006, 0.18]}><boxGeometry args={[36, 0.012, 0.3]} /><meshStandardMaterial color="#E8C531" roughness={0.6} /></mesh>
      {/* track bed + rails */}
      <mesh position={[0, -1.25, -2.3]}><boxGeometry args={[60, 0.1, 4.6]} /><meshStandardMaterial color="#2A2622" roughness={1} /></mesh>
      {[-1.2, -2.3].map((z) => (
        <mesh key={z} position={[0, -1.12, z]}><boxGeometry args={[60, 0.08, 0.08]} /><meshStandardMaterial color="#8A8E92" metalness={0.8} roughness={0.3} /></mesh>
      ))}
      {Array.from({ length: 40 }, (_, i) => (
        <mesh key={i} position={[-30 + i * 1.5, -1.17, -1.75]}><boxGeometry args={[0.25, 0.06, 2.0]} /><meshStandardMaterial color="#3D2E22" /></mesh>
      ))}
      {/* far tunnel wall + back wall + ceiling */}
      <mesh position={[0, 1.4, -4.6]}><boxGeometry args={[60, 5.4, 0.2]} /><meshStandardMaterial color="#1E2628" roughness={1} /></mesh>
      <mesh position={[0, 2.0, 5.25]}><boxGeometry args={[36, 4.4, 0.1]} /><meshStandardMaterial map={wall} roughness={0.6} /></mesh>
      <mesh position={[0, 0.5, 5.18]}><boxGeometry args={[36, 1.0, 0.04]} /><meshStandardMaterial color="#2F6B5A" roughness={0.6} /></mesh>
      <mesh position={[0, 4.2, 0.4]}><boxGeometry args={[60, 0.15, 10]} /><meshStandardMaterial color="#20282A" roughness={1} /></mesh>
      {/* tunnel mouths (black) at both ends */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 18.05, 2, 2.6]}><boxGeometry args={[0.1, 4.4, 5.2]} /><meshStandardMaterial color="#2A3436" /></mesh>
      ))}
      {/* station signs */}
      {[-8, 8].map((x) => (
        <mesh key={x} position={[x, 2.6, 5.19]}><planeGeometry args={[4.2, 1.05]} /><meshStandardMaterial map={signTex('WILLOW ST', '#1F3E8C', '#FFFFFF')} roughness={0.5} /></mesh>
      ))}
      {/* hanging clock: 12:01 */}
      <group position={[2.4, 3.35, 2.4]}>
        <mesh position={[0, 0.55, 0]}><cylinderGeometry args={[0.02, 0.02, 1.1, 6]} /><meshStandardMaterial color="#333" /></mesh>
        <mesh><boxGeometry args={[1.5, 0.48, 0.18]} /><meshStandardMaterial color="#111" /></mesh>
        <mesh position={[0, 0, 0.095]}><planeGeometry args={[1.38, 0.36]} /><meshStandardMaterial map={signTex('12:01', '#120404', '#FF3B2E')} emissive="#FF3B2E" emissiveIntensity={0.35} /></mesh>
        <mesh position={[0, 0, -0.095]} rotation={[0, Math.PI, 0]}><planeGeometry args={[1.38, 0.36]} /><meshStandardMaterial map={signTex('12:01', '#120404', '#FF3B2E')} emissive="#FF3B2E" emissiveIntensity={0.35} /></mesh>
      </group>
      {/* pillars + benches + bin */}
      {[-11, -5, 6, 12].map((x) => (
        <mesh key={x} position={[x, 2.0, 3.0]} castShadow><boxGeometry args={[0.6, 4.4, 0.6]} /><meshStandardMaterial color="#C7D6CE" roughness={0.6} /></mesh>
      ))}
      {[-8, 9].map((x) => (
        <group key={x} position={[x, 0, 4.4]}>
          <mesh position={[0, 0.48, 0]}><boxGeometry args={[2.4, 0.1, 0.6]} /><meshStandardMaterial color="#6B4A32" /></mesh>
          <mesh position={[0, 0.85, 0.28]}><boxGeometry args={[2.4, 0.6, 0.08]} /><meshStandardMaterial color="#6B4A32" /></mesh>
          {[-1, 1].map((s) => <mesh key={s} position={[s * 1.0, 0.24, 0]}><boxGeometry args={[0.08, 0.48, 0.5]} /><meshStandardMaterial color="#222" /></mesh>)}
        </group>
      ))}
      {/* fluorescent tubes */}
      {tubes.map((x, i) => {
        const dead = i === 2 ? (Math.sin(timeSec * 23) > 0.6 ? 1 : 0.15) : 1;
        const k = lights * dead;
        return (
          <group key={x}>
            <mesh position={[x, 4.05, 1.6]}><boxGeometry args={[2.4, 0.08, 0.16]} /><meshStandardMaterial color="#E8FFF4" emissive="#CFFFEA" emissiveIntensity={2.2 * k} /></mesh>
            <mesh position={[x, 4.05, 3.8]}><boxGeometry args={[2.4, 0.08, 0.16]} /><meshStandardMaterial color="#E8FFF4" emissive="#CFFFEA" emissiveIntensity={2.2 * k} /></mesh>
            {i % 2 === 1 && <pointLight position={[x, 3.6, 2.6]} color="#C8F2E2" intensity={9 * k} distance={11} decay={1.6} />}
          </group>
        );
      })}
      <Car x={trainX} door={door} lit={trainLit} />
      <Car x={trainX + CAR_LEN + 0.4} door={door} lit={trainLit} />
      {/* headlight glow on the leading end */}
      <pointLight position={[trainX - CAR_LEN / 2 - 0.6, 1.2, TRAIN_Z]} color="#FFF4D6" intensity={10} distance={14} decay={1.5} />
      <mesh position={[trainX - CAR_LEN / 2 - 0.06, 1.0, TRAIN_Z]} rotation={[0, -Math.PI / 2, 0]}>
        <circleGeometry args={[0.22, 16]} />
        <meshStandardMaterial color="#FFF8E0" emissive="#FFF2C8" emissiveIntensity={3} />
      </mesh>
    </>
  );
};
