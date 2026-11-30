import React from 'react';
import * as THREE from 'three';
import { concreteTex, signTex } from './textureKit';

/**
 * PIKE'S CARNIVAL MIRROR MAZE — Ep10 world.
 * Facade plane z=0 (faces +Z), door opening x -0.8..0.8 (h 2.6), funhouse mirror opening x -3.3..-1.9 (y 0.3..2.7).
 * Corridor (real): x -HW..HW, z -0.3..-CORR_LEN, ceiling 3.2. Mirror walls at x=±HW.
 * Mirror trick: the "reflected" corridors are real geometry at x ±(HW..3*HW) behind thin glass; the scene places
 * reflected characters there with reflL / reflR, so reflections can disobey. Camera must stay at |x| < HW-0.2 inside.
 * Entrance mirror reflects across z=0 (character behind the glass at z<0 looks out through it).
 */
export const HW = 1.2;
export const CORR_LEN = 14;
export const ENT_MIRROR_X = -2.6;
export const reflL = (p: [number, number, number], yaw: number) => ({ pos: [-2 * HW - p[0], p[1], p[2]] as [number, number, number], yaw: -yaw });
export const reflR = (p: [number, number, number], yaw: number) => ({ pos: [2 * HW - p[0], p[1], p[2]] as [number, number, number], yaw: -yaw });

const texCache = new Map<string, THREE.Texture>();
const canvasTex = (key: string, w: number, h: number, rep: [number, number], draw: (g: CanvasRenderingContext2D) => void) => {
  const hit = texCache.get(key);
  if (hit) return hit;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep[0], rep[1]);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  texCache.set(key, t);
  return t;
};
const checkerTex = () => canvasTex('checker', 256, 256, [4.5, 8.75], (g) => {
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    g.fillStyle = (i + j) % 2 ? '#2A2140' : '#8E82AE';
    g.fillRect(i * 64, j * 64, 64, 64);
  }
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); }
});
const stripeTex = (a: string, b: string) => canvasTex(`stripe${a}${b}`, 256, 32, [1, 1], (g) => {
  for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect((i * 256) / 12, 0, 256 / 12 + 1, 32); }
});
const panelTex = () => canvasTex('panel', 256, 256, [5, 2.5], (g) => {
  g.fillStyle = '#4B2B6E'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#56337D'; g.fillRect(8, 8, 240, 240);
  g.strokeStyle = '#2E1A45'; g.lineWidth = 6; g.strokeRect(8, 8, 240, 240);
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
});

const Box: React.FC<{ p: [number, number, number]; s: [number, number, number]; c?: string; map?: THREE.Texture; e?: string; ei?: number; r?: number }> = ({ p, s, c = '#FFFFFF', map, e, ei = 0, r = 0.8 }) => (
  <mesh position={p} castShadow receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} map={map} emissive={e ?? '#000000'} emissiveIntensity={ei} roughness={r} />
  </mesh>
);
const Bulb: React.FC<{ p: [number, number, number]; c: string; i?: number; r?: number }> = ({ p, c, i = 2.4, r = 0.06 }) => (
  <mesh position={p}>
    <sphereGeometry args={[r, 8, 8]} />
    <meshStandardMaterial color={c} emissive={c} emissiveIntensity={i} />
  </mesh>
);

const BULB_COLS = ['#FFD27A', '#FF7AB8', '#7AF0E0'];
const Strand: React.FC<{ a: [number, number, number]; b: [number, number, number]; sag: number; n: number }> = ({ a, b, sag, n }) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      const u = (i + 0.5) / n;
      return <Bulb key={i} p={[a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * sag, a[2] + (b[2] - a[2]) * u]} c={BULB_COLS[i % 3]} />;
    })}
  </>
);

const Tent: React.FC<{ p: [number, number, number]; r: number }> = ({ p, r }) => (
  <group position={p}>
    <mesh position={[0, 1.2, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[r, r, 2.4, 24, 1, true]} />
      <meshStandardMaterial map={stripeTex('#B8303A', '#EADFC4')} side={THREE.DoubleSide} roughness={0.85} />
    </mesh>
    <mesh position={[0, 3.3, 0]} castShadow>
      <coneGeometry args={[r * 1.1, 1.8, 24, 1, true]} />
      <meshStandardMaterial map={stripeTex('#B8303A', '#EADFC4')} side={THREE.DoubleSide} roughness={0.85} />
    </mesh>
    <Bulb p={[0, 4.25, 0]} c="#FFD27A" r={0.12} />
  </group>
);

const Stall: React.FC<{ p: [number, number, number]; rot: number }> = ({ p, rot }) => (
  <group position={p} rotation={[0, rot, 0]}>
    <Box p={[0, 1.2, 0]} s={[3, 2.4, 2]} c="#2F5E6E" />
    <Box p={[0, 1.0, 1.02]} s={[2.4, 0.9, 0.06]} c="#FFC97A" e="#FFB04A" ei={1.1} />
    <mesh position={[0, 2.55, 1.35]} rotation={[0.45, 0, 0]} castShadow>
      <boxGeometry args={[3.2, 0.08, 1.0]} />
      <meshStandardMaterial map={stripeTex('#C83A4A', '#F2E6CC')} />
    </mesh>
  </group>
);

const FerrisWheel: React.FC<{ t: number }> = ({ t }) => {
  const R = 7, n = 12, a0 = t * 0.12;
  return (
    <group position={[-8, 9.5, -26]}>
      <group rotation={[0, 0, a0]}>
        <mesh><torusGeometry args={[R, 0.16, 8, 48]} /><meshStandardMaterial color="#D9C9A0" emissive="#6A4A20" emissiveIntensity={0.3} /></mesh>
        {Array.from({ length: n }, (_, i) => {
          const a = (i / n) * Math.PI * 2;
          return (
            <group key={i}>
              <mesh position={[Math.cos(a) * R / 2, Math.sin(a) * R / 2, 0]} rotation={[0, 0, a]}>
                <boxGeometry args={[R, 0.08, 0.08]} /><meshStandardMaterial color="#B8A880" />
              </mesh>
              <Bulb p={[Math.cos(a) * R, Math.sin(a) * R, 0.2]} c={BULB_COLS[i % 3]} r={0.18} i={3} />
            </group>
          );
        })}
      </group>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + a0;
        return <Box key={i} p={[Math.cos(a) * R, Math.sin(a) * R - 0.7, 0]} s={[0.9, 0.8, 0.9]} c={i % 2 ? '#C8404A' : '#3A8AA0'} />;
      })}
      <mesh position={[-2.2, -5, 0]} rotation={[0, 0, -0.32]}><boxGeometry args={[0.3, 10.5, 0.3]} /><meshStandardMaterial color="#8A7C60" /></mesh>
      <mesh position={[2.2, -5, 0]} rotation={[0, 0, 0.32]}><boxGeometry args={[0.3, 10.5, 0.3]} /><meshStandardMaterial color="#8A7C60" /></mesh>
    </group>
  );
};

/** One corridor slice (floor strips, neon, frames) centred on x=cx; mirrored copies reuse it. */
const CorridorDressing: React.FC<{ cx: number; flipNeon: boolean; lights: number }> = ({ cx, flipNeon, lights }) => {
  const purple = '#B048FF', teal = '#22E0D0';
  const L = flipNeon ? teal : purple, R = flipNeon ? purple : teal;
  const zc = -0.3 - CORR_LEN / 2;
  return (
    <>
      <mesh position={[cx - 1.0, 3.12, zc]}><boxGeometry args={[0.07, 0.05, CORR_LEN]} /><meshStandardMaterial color={L} emissive={L} emissiveIntensity={2.6 * lights} /></mesh>
      <mesh position={[cx + 1.0, 3.12, zc]}><boxGeometry args={[0.07, 0.05, CORR_LEN]} /><meshStandardMaterial color={R} emissive={R} emissiveIntensity={2.6 * lights} /></mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <React.Fragment key={i}>
          <Box p={[cx - HW + 0.03, 1.6, -0.3 - i * 1.75]} s={[0.06, 3.2, 0.07]} c="#1A1426" r={0.4} />
          <Box p={[cx + HW - 0.03, 1.6, -0.3 - i * 1.75]} s={[0.06, 3.2, 0.07]} c="#1A1426" r={0.4} />
        </React.Fragment>
      ))}
    </>
  );
};

export const MirrorMaze: React.FC<{ timeSec: number; lights?: number }> = ({ timeSec: t, lights = 1 }) => {
  const zc = -0.3 - CORR_LEN / 2;
  const glass = (
    <meshBasicMaterial color="#C4D2F2" transparent opacity={0.1} depthWrite={false} side={THREE.DoubleSide} />
  );
  const facade = panelTex();
  return (
    <>
      <color attach="background" args={['#140F2A']} />
      <fog attach="fog" args={['#241A3E', 12, 48]} />
      <ambientLight color="#5A4C8C" intensity={0.42} />
      <hemisphereLight args={['#6E5FB0', '#2E2440', 0.38]} />
      <directionalLight color="#C8C0FF" intensity={1.1} position={[-10, 18, 14]} castShadow
        shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} />
      <mesh position={[18, 26, -42]}><sphereGeometry args={[2.2, 24, 24]} /><meshBasicMaterial color="#EDE8FF" /></mesh>

      {/* midway ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 10]} receiveShadow>
        <planeGeometry args={[90, 70]} />
        <meshStandardMaterial map={concreteTex('#3A3450', [18, 14])} roughness={0.9} />
      </mesh>

      {/* facade with door + funhouse-mirror openings */}
      <Box p={[-4.15, 2.5, -0.15]} s={[1.7, 5, 0.3]} map={facade} />
      <Box p={[-1.35, 2.5, -0.15]} s={[1.1, 5, 0.3]} map={facade} />
      <Box p={[2.9, 2.5, -0.15]} s={[4.2, 5, 0.3]} map={facade} />
      <Box p={[-2.6, 3.85, -0.15]} s={[1.4, 2.3, 0.3]} map={facade} />
      <Box p={[-2.6, 0.15, -0.15]} s={[1.4, 0.3, 0.3]} map={facade} />
      <Box p={[0, 3.8, -0.15]} s={[1.6, 2.4, 0.3]} map={facade} />
      <Box p={[0, 5.08, -0.1]} s={[10.3, 0.16, 0.45]} c="#C9A13A" r={0.4} />
      <Box p={[0, 0.06, 0.02]} s={[10.2, 0.12, 0.1]} c="#2A1840" />
      {/* door frame */}
      <Box p={[-0.86, 1.3, 0.04]} s={[0.12, 2.7, 0.12]} c="#C9A13A" r={0.4} />
      <Box p={[0.86, 1.3, 0.04]} s={[0.12, 2.7, 0.12]} c="#C9A13A" r={0.4} />
      <Box p={[0, 2.66, 0.04]} s={[1.84, 0.12, 0.12]} c="#C9A13A" r={0.4} />
      {/* funhouse mirror: gold frame + glass (reflection world behind it) */}
      <Box p={[-3.36, 1.5, 0.05]} s={[0.12, 2.6, 0.12]} c="#D8B04A" r={0.35} />
      <Box p={[-1.84, 1.5, 0.05]} s={[0.12, 2.6, 0.12]} c="#D8B04A" r={0.35} />
      <Box p={[-2.6, 2.76, 0.05]} s={[1.64, 0.14, 0.12]} c="#D8B04A" r={0.35} />
      <Box p={[-2.6, 0.26, 0.05]} s={[1.64, 0.12, 0.12]} c="#D8B04A" r={0.35} />
      <mesh position={[-2.6, 1.5, -0.02]}><planeGeometry args={[1.4, 2.4]} />{glass}</mesh>
      {[[-2.95, 1.9, 0.35], [-2.35, 1.2, 0.18]].map(([x, y, w], i) => (
        <mesh key={i} position={[x, y, -0.01]} rotation={[0, 0, 0.6]}><planeGeometry args={[w, 1.6]} />
          <meshBasicMaterial color="#FFFFFF" transparent opacity={0.07} depthWrite={false} /></mesh>
      ))}
      <pointLight color="#C9A0FF" intensity={4} distance={4} decay={2} position={[-2.6, 2.4, -1.0]} />
      {/* sign + bulbs */}
      <mesh position={[0, 3.95, 0.03]}><planeGeometry args={[4.4, 1.1]} /><meshStandardMaterial map={signTex('MIRROR MAZE', '#1A0F2A', '#FFD27A')} emissive="#FFD27A" emissiveIntensity={0.25} emissiveMap={signTex('MIRROR MAZE', '#1A0F2A', '#FFD27A')} /></mesh>
      {Array.from({ length: 22 }, (_, i) => {
        const u = i / 22, per = 2 * (4.6 + 1.3);
        let d = u * per, x = 0, y = 0;
        if (d < 4.6) { x = -2.3 + d; y = 4.6; } else if ((d -= 4.6) < 1.3) { x = 2.3; y = 4.6 - d; } else if ((d -= 1.3) < 4.6) { x = 2.3 - d; y = 3.3; } else { d -= 4.6; x = -2.3; y = 3.3 + d; }
        const on = Math.sin(t * 6 + i * 0.9) > -0.3;
        return <Bulb key={i} p={[x, y, 0.08]} c="#FFD27A" i={on ? 2.8 : 0.4} r={0.07} />;
      })}
      <pointLight color="#FFC27A" intensity={22} distance={10} decay={2} position={[0, 4.2, 1.6]} />

      {/* lamp posts + string lights */}
      {[-4.2, 4.2].map((x) => (
        <group key={x}>
          <mesh position={[x, 1.8, 4.5]} castShadow><cylinderGeometry args={[0.08, 0.1, 3.6, 8]} /><meshStandardMaterial color="#2A2436" /></mesh>
          <Bulb p={[x, 3.68, 4.5]} c="#FFD08A" r={0.2} i={3} />
          <pointLight color="#FFB25E" intensity={26} distance={11} decay={2} position={[x, 3.5, 4.5]} />
        </group>
      ))}
      <Strand a={[-4.8, 4.9, 0.15]} b={[-4.2, 3.7, 4.5]} sag={0.3} n={8} />
      <Strand a={[4.8, 4.9, 0.15]} b={[4.2, 3.7, 4.5]} sag={0.3} n={8} />
      <Strand a={[-4.2, 3.7, 4.5]} b={[4.2, 3.7, 4.5]} sag={0.7} n={16} />

      <Tent p={[-9.5, 0, 3]} r={2.2} />
      <Tent p={[9.5, 0, 1]} r={2.0} />
      <Stall p={[-6.5, 0, 11]} rot={2.4} />
      <Stall p={[6.5, 0, 12]} rot={-2.5} />
      <FerrisWheel t={t} />

      {/* building shell behind the facade */}
      <Box p={[-4.9, 2.5, -7.45]} s={[0.2, 5, 14.3]} c="#3A2256" />
      <Box p={[4.9, 2.5, -7.45]} s={[0.2, 5, 14.3]} c="#3A2256" />
      <Box p={[0, 2.5, -14.7]} s={[10, 5, 0.2]} c="#3A2256" />
      <Box p={[0, 5.0, -7.45]} s={[10, 0.2, 14.5]} c="#2C1A44" />

      {/* ===== interior (inside the shell; shell is hollowed by drawing interior surfaces inside it) ===== */}
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, zc]} receiveShadow>
          <planeGeometry args={[7.24, CORR_LEN]} />
          <meshStandardMaterial map={checkerTex()} roughness={0.35} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 3.2, zc]}>
          <planeGeometry args={[7.24, CORR_LEN]} />
          <meshStandardMaterial color="#120E1E" roughness={0.9} />
        </mesh>
        {/* far "mirror" walls closing the reflected corridors */}
        {[-3.62, 3.62].map((x) => (
          <mesh key={x} position={[x, 1.6, zc]} rotation={[0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
            <planeGeometry args={[CORR_LEN, 3.2]} />
            <meshStandardMaterial color="#1A1530" roughness={0.25} metalness={0.3} />
          </mesh>
        ))}
        {/* end wall with EXIT */}
        <mesh position={[0, 1.6, -CORR_LEN - 0.29]}><planeGeometry args={[7.24, 3.2]} /><meshStandardMaterial color="#1A1530" /></mesh>
        <mesh position={[0, 2.6, -CORR_LEN - 0.27]}><planeGeometry args={[0.9, 0.32]} /><meshStandardMaterial color="#FF3A3A" emissive="#FF2A2A" emissiveIntensity={2} /></mesh>
        <CorridorDressing cx={0} flipNeon={false} lights={lights} />
        <CorridorDressing cx={2 * HW} flipNeon lights={lights} />
        <CorridorDressing cx={-2 * HW} flipNeon lights={lights} />
        {/* mirror glass (both sides) */}
        {[-HW, HW].map((x) => (
          <mesh key={x} position={[x, 1.6, zc]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[CORR_LEN, 3.2]} />
            {glass}
          </mesh>
        ))}
        {[-2, -5.5, -9, -12.5].map((z) => (
          <React.Fragment key={z}>
            <pointLight color="#C9A0FF" intensity={7 * lights} distance={7} decay={2} position={[0, 2.8, z]} />
            <pointLight color="#C9A0FF" intensity={5 * lights} distance={6} decay={2} position={[-2 * HW, 2.6, z]} />
            <pointLight color="#B8F0FF" intensity={5 * lights} distance={6} decay={2} position={[2 * HW, 2.6, z]} />
          </React.Fragment>
        ))}
        <pointLight color="#5FE8DA" intensity={3 * lights} distance={6} decay={2} position={[0.6, 2.6, -4]} />
      </group>
    </>
  );
};
