import React, { useMemo } from 'react';
import * as THREE from 'three';
import { SkyDome } from './weatherKit';

/**
 * SKY OBBY — Ep8 world. Path runs toward -Z, all platform tops at y=0 except the trophy plateau (y=0.6).
 * A: z 6   B: z 2.5   C: z -1   D: z -4.5 (crumbles)   E (trophy plateau): z -9.5, trophy at (0, 0.6, -10.6).
 * Spawn island far below at (7, -16, 16).
 */
export const PLAT = { A: 6, B: 2.5, C: -1, D: -4.5, E: -9.5 };
export const E_TOP = 0.6;
export const TROPHY: [number, number, number] = [0, E_TOP, -10.6];

const Platform: React.FC<{ z: number; color: string; y?: number; len?: number; w?: number; shake?: number; drop?: number }> = ({
  z, color, y = 0, len = 2.7, w = 3.2, shake = 0, drop = 0,
}) => (
  <group position={[Math.sin(shake * 60) * 0.05 * (shake > 0 ? 1 : 0), y - drop, z]} rotation={[drop * 0.25, 0, drop * 0.15]}>
    <mesh position={[0, -0.3, 0]} castShadow receiveShadow>
      <boxGeometry args={[w, 0.6, len]} />
      <meshStandardMaterial color={color} roughness={0.45} />
    </mesh>
    <mesh position={[0, 0.005, 0]} receiveShadow>
      <boxGeometry args={[w * 0.92, 0.02, len * 0.9]} />
      <meshStandardMaterial color={new THREE.Color(color).lerp(new THREE.Color('#FFFFFF'), 0.35)} roughness={0.5} />
    </mesh>
    {/* studs */}
    {Array.from({ length: 6 }).map((_, i) => (
      <mesh key={i} position={[(i % 3 - 1) * w * 0.3, 0.04, (Math.floor(i / 3) - 0.5) * len * 0.45]}>
        <cylinderGeometry args={[0.12, 0.12, 0.06, 12]} />
        <meshStandardMaterial color={color} roughness={0.4} />
      </mesh>
    ))}
  </group>
);

const Cloud: React.FC<{ p: [number, number, number]; s: number; seed: number; t: number }> = ({ p, s, seed, t }) => (
  <group position={[p[0] + Math.sin(t * 0.05 + seed) * 1.5, p[1], p[2]]} scale={s}>
    {[[0, 0, 0, 1.4], [1.3, -0.2, 0.3, 1.1], [-1.3, -0.2, -0.2, 1.0], [0.4, 0.5, -0.4, 0.9], [-0.6, 0.35, 0.5, 0.8]].map(([x, y, z, r], i) => (
      <mesh key={i} position={[x, y, z]}>
        <sphereGeometry args={[r, 14, 10]} />
        <meshStandardMaterial color="#FFFFFF" roughness={1} />
      </mesh>
    ))}
  </group>
);

export const SkyObby: React.FC<{
  timeSec: number;
  /** 0..1 shake, then drop distance for platform D */
  cShake?: number;
  cDrop?: number;
  trophyGlow?: number;
  /** 0..1 golden burst particles */
  burst?: number;
  barAngle?: number;
}> = ({ timeSec, cShake = 0, cDrop = 0, trophyGlow = 0, burst = 0, barAngle }) => {
  const clouds = useMemo(() => {
    const arr: Array<[number, number, number, number]> = [];
    let s = 99;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 26; i++) arr.push([(r() - 0.5) * 70, -7 - r() * 6, (r() - 0.5) * 70, 1.4 + r() * 2.2]);
    for (let i = 0; i < 8; i++) arr.push([(r() - 0.5) * 80, 4 + r() * 10, -30 - r() * 40, 1.6 + r() * 2]);
    return arr;
  }, []);
  const spin = barAngle ?? timeSec * 2.2;
  return (
    <group>
      <color attach="background" args={['#6FB8FF']} />
      <fog attach="fog" args={['#8EC6FF', 22, 85]} />
      <SkyDome top="#1F6FE0" bottom="#A9D6FF" />
      <ambientLight intensity={0.42} color="#CFE4FF" />
      <hemisphereLight args={['#9CCBFF', '#F3E6D0', 0.45]} />
      <directionalLight
        position={[14, 15, 10]}
        intensity={2.6}
        color="#FFE6BF"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
      />
      {/* sun */}
      <mesh position={[40, 45, -90]}>
        <sphereGeometry args={[6, 24, 24]} />
        <meshBasicMaterial color="#FFF3C4" fog={false} />
      </mesh>

      <Platform z={PLAT.A} color="#4361EE" />
      <Platform z={PLAT.B} color="#7209B7" />
      <Platform z={PLAT.C} color="#F72585" />
      {cDrop < 30 && <Platform z={PLAT.D} color="#4CC9F0" shake={cShake} drop={cDrop} />}
      {/* trophy plateau with steps */}
      <Platform z={PLAT.E} color="#FFB703" y={E_TOP} len={4} w={4.2} />
      {[0.2, 0.4].map((y, i) => (
        <mesh key={i} position={[0, y - 0.1, PLAT.E + 2.2 - i * 0.35]} castShadow receiveShadow>
          <boxGeometry args={[2.4, 0.2, 0.4]} />
          <meshStandardMaterial color="#FB8500" />
        </mesh>
      ))}

      {/* spinning kill bar over B */}
      <group position={[0, 0.55, PLAT.B]} rotation={[0, spin, 0]}>
        <mesh>
          <boxGeometry args={[3.0, 0.18, 0.18]} />
          <meshStandardMaterial color="#FF1E3C" emissive="#FF1E3C" emissiveIntensity={1.2} />
        </mesh>
      </group>
      <mesh position={[0, 0.3, PLAT.B]}>
        <cylinderGeometry args={[0.15, 0.15, 0.6, 12]} />
        <meshStandardMaterial color="#333" />
      </mesh>
      {/* kill bricks along the edges */}
      {[[-1.4, PLAT.D + 1], [1.4, PLAT.D - 1], [-1.4, PLAT.A - 1], [1.4, PLAT.C + 0.8]].map(([x, z], i) => (
        <mesh key={`kb${i}`} position={[x, 0.15, z]}>
          <boxGeometry args={[0.4, 0.3, 0.4]} />
          <meshStandardMaterial color="#FF2A2A" emissive="#FF2A2A" emissiveIntensity={0.9} />
        </mesh>
      ))}
      {/* laser gate across the C -> D gap */}
      {[-1.7, 1.7].map((x) => (
        <mesh key={`lp${x}`} position={[x, 0.1, (PLAT.C + PLAT.D) / 2]}>
          <boxGeometry args={[0.18, 1.0, 0.18]} />
          <meshStandardMaterial color="#2B2D42" />
        </mesh>
      ))}
      <mesh position={[0, 0.45, (PLAT.C + PLAT.D) / 2]}>
        <boxGeometry args={[3.4, 0.07, 0.07]} />
        <meshStandardMaterial color="#FF1E3C" emissive="#FF1E3C" emissiveIntensity={2.2} />
      </mesh>
      {/* checkpoint pad on A */}
      <mesh position={[0, 0.03, PLAT.A + 0.7]}>
        <cylinderGeometry args={[0.6, 0.6, 0.04, 24]} />
        <meshStandardMaterial color="#80FFDB" emissive="#80FFDB" emissiveIntensity={0.6} />
      </mesh>

      {/* TROPHY on pedestal */}
      <group position={TROPHY}>
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[0.9, 0.9, 0.9]} />
          <meshStandardMaterial color="#2B2D42" />
        </mesh>
        <group position={[0, 0.9, 0]} rotation={[0, timeSec * 0.8, 0]}>
          <mesh position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.18, 0.25, 0.3, 16]} />
            <meshStandardMaterial color="#FFC300" metalness={0.9} roughness={0.2} emissive="#FFB000" emissiveIntensity={0.3 + trophyGlow * 0.7} />
          </mesh>
          <mesh position={[0, 0.65, 0]}>
            <cylinderGeometry args={[0.38, 0.1, 0.7, 20]} />
            <meshStandardMaterial color="#FFD43B" metalness={0.9} roughness={0.15} emissive="#FFB000" emissiveIntensity={0.3 + trophyGlow * 0.7} />
          </mesh>
          {[-1, 1].map((sx) => (
            <mesh key={sx} position={[sx * 0.42, 0.7, 0]} rotation={[0, 0, Math.PI / 2]}>
              <torusGeometry args={[0.14, 0.04, 8, 16]} />
              <meshStandardMaterial color="#FFD43B" metalness={0.9} roughness={0.2} />
            </mesh>
          ))}
        </group>
        <pointLight position={[0, 2.8, -0.8]} color="#FFD27A" intensity={2 + trophyGlow * 5} distance={8 + trophyGlow * 6} />
        {trophyGlow > 0.05 && (
          <mesh position={[0, 30, 0]}>
            <cylinderGeometry args={[0.6 + trophyGlow, 0.6 + trophyGlow, 60, 24, 1, true]} />
            <meshBasicMaterial color="#FFE08A" transparent opacity={0.14 * trophyGlow} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>
      {burst > 0.01 &&
        Array.from({ length: 70 }).map((_, i) => {
          const a = i * 2.39996, e = ((i * 37) % 70) / 70;
          const r = burst * (2 + (i % 5) * 0.8);
          const c = ['#FFD43B', '#FF6B9A', '#4CC9F0', '#80FFDB', '#FFFFFF'][i % 5];
          return (
            <mesh key={`bu${i}`} position={[TROPHY[0] + Math.cos(a) * r * Math.cos(e), TROPHY[1] + 1.5 + Math.sin(e * Math.PI) * r * 0.8 - burst * burst * 1.2, TROPHY[2] + Math.sin(a) * r * Math.cos(e)]}>
              <boxGeometry args={[0.12, 0.12, 0.12]} />
              <meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.1 * (1 - burst * 0.6)} />
            </mesh>
          );
        })}

      {/* distant obby islands for scale */}
      {[[-14, -2, -20, '#06D6A0'], [16, 3, -26, '#EF476F'], [-20, 5, -40, '#FFD166'], [12, -4, 14, '#118AB2'], [-12, 1, 10, '#8338EC']].map(([x, y, z, c], i) => (
        <group key={`isl${i}`} position={[x as number, y as number, z as number]}>
          <mesh>
            <boxGeometry args={[4, 0.6, 4]} />
            <meshStandardMaterial color={c as string} />
          </mesh>
          <mesh position={[0, 1.2, 0]} rotation={[0, timeSec * (0.5 + i * 0.2), 0]}>
            <boxGeometry args={[2.8, 0.2, 0.2]} />
            <meshStandardMaterial color="#FF1E3C" emissive="#FF1E3C" emissiveIntensity={0.8} />
          </mesh>
        </group>
      ))}
      {/* spawn island far below (loop ending) */}
      <group position={[7, -16, 16]}>
        <mesh>
          <boxGeometry args={[4, 0.6, 4]} />
          <meshStandardMaterial color="#5E60CE" />
        </mesh>
        <mesh position={[0, 0.32, 0]}>
          <cylinderGeometry args={[0.8, 0.8, 0.04, 24]} />
          <meshStandardMaterial color="#80FFDB" emissive="#80FFDB" emissiveIntensity={0.8} />
        </mesh>
      </group>

      {clouds.map(([x, y, z, s], i) => (
        <Cloud key={`cl${i}`} p={[x, y, z]} s={s} seed={i} t={timeSec} />
      ))}
    </group>
  );
};
