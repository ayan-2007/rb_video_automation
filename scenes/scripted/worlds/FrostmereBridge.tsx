import React, { useMemo } from 'react';
import * as THREE from 'three';
import { BlockyHouse, BlockyTree } from '../../locations/Props';

/**
 * FROSTMERE BRIDGE — bespoke world for Ep6 "Don't Turn Around".
 * A snowbound stone bridge (deck runs along Z, y=0, x in [-1.5, 1.5], z in [-11, 7]) over a frozen river,
 * lantern posts that can die one by one, moonlit fog, falling snow, glowing cottages on both banks,
 * and "follower" footprints that appear in the snow with no one making them.
 */

export interface FrostmereProps {
  timeSec: number;
  /** Lanterns with z < this value are OUT (darkness creeping toward camera). -99 = all lit */
  lanternsOutBelowZ?: number;
  /** Lanterns with z > this value are OUT too (used for the final whisper). 99 = none */
  lanternsOutAboveZ?: number;
  /** 0..1 snowfall density */
  snow?: number;
  /** 0 = deep moonlit night, 1 = pale pink dawn */
  dawn?: number;
  /** Footprints approaching from fromZ toward toZ; progress 0..1 */
  prints?: { fromZ: number; toZ: number; progress: number; x?: number };
  /** Extra warm glow lift on the lanterns (relight moment) */
  lanternBoost?: number;
}

const LANTERN_Z = [-10, -7.5, -5, -2.5, 0, 2.5, 5];
const lerpC = (a: string, b: string, t: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

const Lantern: React.FC<{ position: [number, number, number]; lit: boolean; boost: number; flickerSeed: number; timeSec: number }> = ({
  position,
  lit,
  boost,
  flickerSeed,
  timeSec,
}) => {
  const flick = lit ? 0.85 + 0.15 * Math.sin(timeSec * (7 + flickerSeed) + flickerSeed * 3) : 0;
  const glow = flick * (1 + boost * 0.8);
  return (
    <group position={position}>
      <mesh position={[0, 0.85, 0]} castShadow>
        <boxGeometry args={[0.12, 1.7, 0.12]} />
        <meshStandardMaterial color="#1E2430" roughness={0.6} metalness={0.4} />
      </mesh>
      <mesh position={[0, 1.86, 0]}>
        <boxGeometry args={[0.34, 0.4, 0.34]} />
        <meshStandardMaterial
          color={lit ? '#FFC46B' : '#2A2F3A'}
          emissive={lit ? '#FFB347' : '#000000'}
          emissiveIntensity={lit ? 2.4 * glow : 0}
          roughness={0.4}
        />
      </mesh>
      <mesh position={[0, 2.1, 0]}>
        <coneGeometry args={[0.28, 0.2, 4]} />
        <meshStandardMaterial color="#EEF3FA" roughness={1} />
      </mesh>
      {lit && <pointLight position={[0, 1.85, 0]} color="#FFB45E" intensity={3.2 * glow} distance={5.5} decay={1.6} />}
    </group>
  );
};

const SnowFall: React.FC<{ timeSec: number; density: number }> = ({ timeSec, density }) => {
  const COUNT = 1400;
  const seeds = useMemo(() => {
    const arr = new Float32Array(COUNT * 4);
    let s = 1337;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < COUNT; i++) {
      arr[i * 4] = (rnd() - 0.5) * 22;
      arr[i * 4 + 1] = rnd() * 12;
      arr[i * 4 + 2] = -16 + rnd() * 26;
      arr[i * 4 + 3] = 0.5 + rnd() * 0.8;
    }
    return arr;
  }, []);
  const active = Math.floor(COUNT * Math.max(0, Math.min(1, density)));
  const positions = useMemo(() => {
    const p = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i++) {
      const sp = seeds[i * 4 + 3];
      const y = (((seeds[i * 4 + 1] - timeSec * 0.9 * sp) % 12) + 12) % 12;
      p[i * 3] = seeds[i * 4] + Math.sin(timeSec * 0.8 * sp + i) * 0.35;
      p[i * 3 + 1] = i < active ? y : -50;
      p[i * 3 + 2] = seeds[i * 4 + 2] + Math.cos(timeSec * 0.6 * sp + i * 0.5) * 0.25;
    }
    return p;
  }, [timeSec, seeds, active]);
  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#FFFFFF" size={0.07} sizeAttenuation transparent opacity={0.9} depthWrite={false} />
    </points>
  );
};

export const FrostmereBridge: React.FC<FrostmereProps> = ({
  timeSec,
  lanternsOutBelowZ = -99,
  lanternsOutAboveZ = 99,
  snow = 1,
  dawn = 0,
  prints,
  lanternBoost = 0,
}) => {
  const sky = lerpC('#0B1226', '#C9A7C7', dawn);
  const fog = lerpC('#1A2645', '#E7C6CF', dawn);
  const moonLight = lerpC('#9FB8FF', '#FFD9B8', dawn);

  const haloTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    const grd = g.createRadialGradient(64, 64, 6, 64, 64, 64);
    grd.addColorStop(0, 'rgba(220,230,255,0.9)');
    grd.addColorStop(0.35, 'rgba(160,185,255,0.25)');
    grd.addColorStop(1, 'rgba(120,150,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);

  const printMeshes: React.ReactNode[] = [];
  if (prints && prints.progress > 0) {
    const steps = Math.max(1, Math.round(Math.abs(prints.toZ - prints.fromZ) / 0.42));
    const shown = Math.floor(steps * Math.min(1, prints.progress));
    for (let i = 0; i <= shown; i++) {
      const z = prints.fromZ + ((prints.toZ - prints.fromZ) * i) / steps;
      const x = (prints.x ?? 0) + (i % 2 === 0 ? -0.16 : 0.16);
      printMeshes.push(
        <mesh key={i} position={[x, 0.025, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.11, 12]} />
          <meshStandardMaterial color="#8C9DB8" roughness={1} transparent opacity={0.85} depthWrite={false} />
        </mesh>
      );
    }
  }

  return (
    <group>
      <color attach="background" args={[sky]} />
      <fog attach="fog" args={[fog, 7, 34 + dawn * 20]} />
      <ambientLight color={lerpC('#3A4A7A', '#F2D6D6', dawn)} intensity={0.42 + dawn * 0.4} />
      <hemisphereLight args={[lerpC('#5B6FA8', '#FFE3D0', dawn), '#E8EEF8', 0.38 + dawn * 0.3]} />
      <directionalLight
        position={[-10, 16, -14]}
        color={moonLight}
        intensity={1.05 + dawn * 0.6}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-bias={-0.0004}
      />

      {/* Moon + halo far behind the bridge */}
      <mesh position={[-9, 15, -48]}>
        <sphereGeometry args={[2.6, 32, 32]} />
        <meshBasicMaterial color={lerpC('#F4F7FF', '#FFE9DA', dawn)} fog={false} />
      </mesh>
      <mesh position={[-9, 15, -48.5]}>
        <planeGeometry args={[18, 18]} />
        <meshBasicMaterial map={haloTex} transparent depthWrite={false} fog={false} opacity={1 - dawn * 0.7} />
      </mesh>

      {/* Banks (snow) */}
      <mesh position={[0, -0.05, 18]} receiveShadow>
        <boxGeometry args={[80, 0.1, 22]} />
        <meshStandardMaterial color="#DCE6F5" roughness={1} />
      </mesh>
      <mesh position={[0, -0.05, -32]} receiveShadow>
        <boxGeometry args={[80, 0.1, 42]} />
        <meshStandardMaterial color="#D6E0F0" roughness={1} />
      </mesh>
      {/* Frozen river */}
      <mesh position={[0, -2.4, -2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[80, 18]} />
        <meshStandardMaterial color="#5E7FAE" roughness={0.12} metalness={0.35} />
      </mesh>
      {Array.from({ length: 18 }).map((_, i) => (
        <mesh key={`crack${i}`} position={[-14 + i * 1.7, -2.38, -2 + Math.sin(i * 2.1) * 6]} rotation={[-Math.PI / 2, 0, i * 0.7]}>
          <planeGeometry args={[1.6, 0.03]} />
          <meshBasicMaterial color="#B9D4F2" transparent opacity={0.6} />
        </mesh>
      ))}
      {/* River embankment walls */}
      <mesh position={[0, -1.2, 7.1]}>
        <boxGeometry args={[80, 2.4, 0.4]} />
        <meshStandardMaterial color="#4A5160" roughness={0.9} />
      </mesh>
      <mesh position={[0, -1.2, -11.1]}>
        <boxGeometry args={[80, 2.4, 0.4]} />
        <meshStandardMaterial color="#4A5160" roughness={0.9} />
      </mesh>

      {/* Bridge deck + snow + parapets */}
      <mesh position={[0, -0.2, -2]} castShadow receiveShadow>
        <boxGeometry args={[3.4, 0.4, 18.4]} />
        <meshStandardMaterial color="#5B6272" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.01, -2]} receiveShadow>
        <boxGeometry args={[3.0, 0.02, 18.4]} />
        <meshStandardMaterial color="#E6EDF8" roughness={1} />
      </mesh>
      {/* Stone seams + trodden snow clumps on the deck (gives the eye motion reference) */}
      {Array.from({ length: 22 }).map((_, i) => (
        <mesh key={`seam${i}`} position={[0, 0.024, -11 + i * 0.85]}>
          <boxGeometry args={[3.0, 0.006, 0.05]} />
          <meshStandardMaterial color="#9AA8BE" roughness={1} />
        </mesh>
      ))}
      {Array.from({ length: 34 }).map((_, i) => (
        <mesh key={`clump${i}`} position={[((i * 37) % 26) / 10 - 1.3, 0.03, -11 + ((i * 53) % 180) / 10]} scale={[1, 0.35, 1]}>
          <sphereGeometry args={[0.09 + ((i * 7) % 5) * 0.02, 8, 6]} />
          <meshStandardMaterial color="#FFFFFF" roughness={1} />
        </mesh>
      ))}
      {Array.from({ length: 16 }).map((_, i) =>
        [-1.42, 1.42].map((x) => (
          <mesh key={`drift${i}${x}`} position={[x, 0.06, -10.5 + i * 1.15]} scale={[1, 0.45, 1.6]}>
            <sphereGeometry args={[0.22, 10, 8]} />
            <meshStandardMaterial color="#F4F8FD" roughness={1} />
          </mesh>
        ))
      )}
      {[-1.6, 1.6].map((x) => (
        <group key={`par${x}`}>
          <mesh position={[x, 0.35, -2]} castShadow receiveShadow>
            <boxGeometry args={[0.24, 0.7, 18.4]} />
            <meshStandardMaterial color="#666E80" roughness={0.9} />
          </mesh>
          <mesh position={[x, 0.73, -2]}>
            <boxGeometry args={[0.3, 0.08, 18.4]} />
            <meshStandardMaterial color="#F2F6FC" roughness={1} />
          </mesh>
        </group>
      ))}
      {/* Stone arches under the deck */}
      {[-8, -2, 4].map((z) => (
        <mesh key={`arch${z}`} position={[0, -2.75, z]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[1.9, 0.32, 8, 20, Math.PI]} />
          <meshStandardMaterial color="#535A6A" roughness={0.9} />
        </mesh>
      ))}

      {/* Lanterns, alternating sides */}
      {LANTERN_Z.map((z, i) => {
        const lit = z >= lanternsOutBelowZ && z <= lanternsOutAboveZ;
        return (
          <Lantern
            key={`lan${z}`}
            position={[i % 2 === 0 ? -1.6 : 1.6, 0.7, z]}
            lit={lit}
            boost={lanternBoost}
            flickerSeed={i}
            timeSec={timeSec}
          />
        );
      })}

      {/* Cottages with warm windows and snowy roofs */}
      <BlockyHouse position={[-9, 0, -17]} rotationY={0.3} wallColor="#5D4A6E" roofColor="#EEF3FA" windowsLit width={4.6} />
      <BlockyHouse position={[-3.5, 0, -22]} rotationY={0.05} wallColor="#46607A" roofColor="#EEF3FA" windowsLit width={5} />
      <BlockyHouse position={[4.5, 0, -19]} rotationY={-0.25} wallColor="#7A4A4A" roofColor="#EEF3FA" windowsLit width={4.4} />
      <BlockyHouse position={[10, 0, -24]} rotationY={-0.4} wallColor="#4F5A70" roofColor="#EEF3FA" windowsLit width={5.2} />
      <BlockyHouse position={[-8, 0, 15]} rotationY={Math.PI - 0.2} wallColor="#5A4E6A" roofColor="#EEF3FA" windowsLit width={4.6} />
      <BlockyHouse position={[8, 0, 14]} rotationY={Math.PI + 0.25} wallColor="#3F5468" roofColor="#EEF3FA" windowsLit width={4.8} />
      {[
        [-5.5, -13.5, 1.1], [6.5, -13.8, 1.25], [-12, -20, 1.4], [13, -18, 1.3], [-4.5, 9.5, 1.0], [5, 10, 1.15], [-13, 11, 1.4], [13.5, 9.5, 1.3],
      ].map(([x, z, s], i) => (
        <group key={`pine${i}`}>
          <BlockyTree position={[x, 0, z]} variant="pine" scale={s} />
          <mesh position={[x, 2.9 * s, z]}>
            <coneGeometry args={[0.75 * s, 0.6 * s, 8]} />
            <meshStandardMaterial color="#F2F6FC" roughness={1} />
          </mesh>
        </group>
      ))}

      {printMeshes}
      <SnowFall timeSec={timeSec} density={snow} />
    </group>
  );
};
