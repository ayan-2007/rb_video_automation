import React from 'react';
import * as THREE from 'three';
import { Ocean, Precip, SkyDome } from './weatherKit';
import { blockTex, brickTex, concreteTex, grassTex, signTex } from './textureKit';

/**
 * BLACKROCK PRISON — Ep7 world.
 * Cell interior centred at CELL=(30,0,0) (bars on z=+2 face, vent low on x=27.8 wall, barred window on back wall).
 * Yard around origin: cell-block facade at z=-5, crates at (0.6,0,2.6), searchlight tower at (8,0,-2),
 * outer wall front face at z=9.6 (rope at x=0.5), cliff + sea beyond the wall (z 18..26).
 */
export const CELL: [number, number, number] = [30, 0, 0];

const lerpC = (a: string, b: string, t: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

export const Blackrock: React.FC<{
  timeSec: number;
  area: 'cell' | 'yard' | 'cliff';
  /** searchlight ground target x (sweeps across the yard at z≈2.5) */
  beamX?: number;
  beamOn?: boolean;
  alarm?: boolean;
  rope?: boolean;
  ventOpen?: number;
  dawn?: number;
  rain?: number;
}> = ({ timeSec, area, beamX = -10, beamOn = true, alarm = false, rope = false, ventOpen = 0, dawn = 0, rain = 1 }) => {
  const red = alarm ? 0.5 + 0.5 * Math.sin(timeSec * 12) : 0;
  const sky = lerpC('#1E2C55', '#E3A27A', dawn);
  const fogC = lerpC('#2A3A66', '#D9A889', dawn);
  const beamTarget: [number, number, number] = [beamX, 0, 2.6];
  const towerTop: [number, number, number] = [8, 9.2, -2];
  const bdx = beamTarget[0] - towerTop[0], bdy = beamTarget[1] - towerTop[1], bdz = beamTarget[2] - towerTop[2];
  const blen = Math.hypot(bdx, bdy, bdz);
  const beamQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(bdx, bdy, bdz).normalize());

  return (
    <group>
      <color attach="background" args={[sky]} />
      <fog attach="fog" args={[fogC, area === 'cell' ? 8 : 9, area === 'cliff' ? 70 : 42]} />
      <SkyDome top={lerpC('#0E1838', '#6E7FB8', dawn)} bottom={sky} />
      {dawn < 0.5 && (
        <mesh position={[-30, 42, -70]}>
          <sphereGeometry args={[3.2, 24, 24]} />
          <meshBasicMaterial color="#EEF2FF" fog={false} />
        </mesh>
      )}
      <ambientLight color={lerpC('#4A5C94', '#FFD8BE', dawn)} intensity={0.5 + dawn * 0.4} />
      <hemisphereLight args={[lerpC('#6E84C4', '#FFE2C8', dawn), '#4A4E5A', 0.5 + dawn * 0.3]} />
      <directionalLight
        position={dawn > 0 ? [-20, 8, 40] : [-14, 22, 9]}
        color={lerpC('#D2DDFF', '#FFB27A', dawn)}
        intensity={1.5 + dawn * 0.7}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
      />
      {alarm && <ambientLight color="#FF2020" intensity={0.55 * red} />}

      {/* ---------- CELL ---------- */}
      <group position={CELL}>
        <mesh position={[0, -0.05, 0]} receiveShadow>
          <boxGeometry args={[4.6, 0.1, 4.2]} />
          <meshStandardMaterial map={concreteTex('#6A6F7A', [2, 2])} roughness={0.9} />
        </mesh>
        {/* back wall with barred window */}
        <mesh position={[0, 1.6, -2.1]} receiveShadow>
          <boxGeometry args={[4.6, 3.2, 0.2]} />
          <meshStandardMaterial map={blockTex('#7C8798', [2.3, 1.6])} roughness={0.92} />
        </mesh>
        <mesh position={[0.9, 2.3, -1.99]}>
          <planeGeometry args={[0.9, 0.6]} />
          <meshBasicMaterial color={beamOn ? '#1C2540' : '#C9D8FF'} />
        </mesh>
        {[-0.25, 0, 0.25].map((x) => (
          <mesh key={x} position={[0.9 + x, 2.3, -1.97]}>
            <boxGeometry args={[0.05, 0.62, 0.05]} />
            <meshStandardMaterial color="#20232A" metalness={0.6} roughness={0.4} />
          </mesh>
        ))}
        {/* moonlight shaft through the window */}
        <mesh position={[0.6, 1.25, -1.0]} rotation={[0.75, 0, 0.1]}>
          <boxGeometry args={[0.85, 0.02, 2.4]} />
          <meshBasicMaterial color="#9DB4FF" transparent opacity={beamOn ? 0.05 : 0.16} depthWrite={false} />
        </mesh>
        {/* side walls + ceiling */}
        {[-2.3, 2.3].map((x) => (
          <mesh key={x} position={[x, 1.6, 0]} receiveShadow>
            <boxGeometry args={[0.2, 3.2, 4.2]} />
            <meshStandardMaterial map={blockTex('#778293', [2.1, 1.6])} roughness={0.92} />
          </mesh>
        ))}
        <mesh position={[0, 3.25, 0]}>
          <boxGeometry args={[4.6, 0.1, 4.2]} />
          <meshStandardMaterial color="#3E4048" />
        </mesh>
        {/* front bars */}
        {Array.from({ length: 13 }).map((_, i) => (
          <mesh key={i} position={[-2.1 + i * 0.35, 1.6, 2.05]} castShadow>
            <cylinderGeometry args={[0.04, 0.04, 3.2, 8]} />
            <meshStandardMaterial color="#2A2D34" metalness={0.75} roughness={0.35} />
          </mesh>
        ))}
        <mesh position={[0, 1.1, 2.05]}>
          <boxGeometry args={[4.4, 0.08, 0.08]} />
          <meshStandardMaterial color="#2A2D34" metalness={0.75} roughness={0.35} />
        </mesh>
        {/* bunk (left) */}
        <mesh position={[-1.5, 0.4, -0.9]} castShadow receiveShadow>
          <boxGeometry args={[1.3, 0.12, 2.2]} />
          <meshStandardMaterial color="#5A3E2B" />
        </mesh>
        <mesh position={[-1.5, 0.5, -0.9]}>
          <boxGeometry args={[1.2, 0.1, 2.1]} />
          <meshStandardMaterial color="#8A9099" roughness={1} />
        </mesh>
        {/* vent grate on left wall (slides off) */}
        <mesh position={[-2.18, 0.55, 1.0]}>
          <boxGeometry args={[0.05, 0.7, 0.9]} />
          <meshStandardMaterial color="#0A0B0E" />
        </mesh>
        <group position={[-2.15 + ventOpen * 0.6, 0.55 - ventOpen * 0.5, 1.0 + ventOpen * 0.3]} rotation={[0, 0, ventOpen * 1.2]}>
          {Array.from({ length: 5 }).map((_, i) => (
            <mesh key={i} position={[0, -0.28 + i * 0.14, 0]}>
              <boxGeometry args={[0.04, 0.05, 0.9]} />
              <meshStandardMaterial color="#7C828C" metalness={0.6} roughness={0.4} />
            </mesh>
          ))}
        </group>
        {/* dim caged bulb */}
        <mesh position={[0.8, 3.05, 0.6]}>
          <sphereGeometry args={[0.1, 8, 8]} />
          <meshStandardMaterial color="#FFE2A8" emissive="#FFC266" emissiveIntensity={alarm ? 0.4 : 1.6} />
        </mesh>
        <pointLight position={[0.8, 2.9, 0.6]} color={alarm ? '#FF3030' : '#FFC27A'} intensity={alarm ? 10 * red : 12} distance={9} decay={1.6} />
        <pointLight position={[0.9, 2.2, -1.6]} color="#8FA6FF" intensity={beamOn ? 1.2 : 8} distance={6} />
      </group>

      {/* ---------- YARD ---------- */}
      <mesh position={[0, -0.02, 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[70, 34]} />
        <meshStandardMaterial map={concreteTex('#5C6170', [17, 8.5])} roughness={0.85} metalness={0.05} />
      </mesh>
      {/* puddles */}
      {[[-3, 4], [2.5, 6.5], [-6, 1], [5, 1.5], [0, -2.5]].map(([x, z], i) => (
        <mesh key={`pud${i}`} position={[x, 0.005, z]} rotation={[-Math.PI / 2, 0, i]}>
          <circleGeometry args={[0.9 + (i % 2) * 0.5, 18]} />
          <meshStandardMaterial color="#5A6A8A" roughness={0.08} metalness={0.5} transparent opacity={0.55} />
        </mesh>
      ))}
      {/* cell block facade */}
      <mesh position={[0, 4.5, -8]} castShadow receiveShadow>
        <boxGeometry args={[34, 9, 6]} />
        <meshStandardMaterial map={brickTex('#7A4436', '#8F877E', [8.5, 2.25])} roughness={0.9} />
      </mesh>
      <mesh position={[0, 8.1, -4.96]}>
        <planeGeometry args={[7, 1.75]} />
        <meshStandardMaterial map={signTex('BLACKROCK', '#E9E6DE', '#1E2230')} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.25, -4.9]} receiveShadow>
        <boxGeometry args={[34, 0.5, 0.3]} />
        <meshStandardMaterial color="#6D7078" roughness={0.9} />
      </mesh>
      {Array.from({ length: 24 }).map((_, i) => {
        const x = -14 + (i % 12) * 2.5, y = i < 12 ? 3 : 6.2;
        const lit = (i * 7) % 5 !== 0;
        return (
          <mesh key={`win${i}`} position={[x, y, -4.98]}>
            <planeGeometry args={[0.9, 0.7]} />
            <meshStandardMaterial color={lit ? '#FFD38A' : '#141821'} emissive={lit ? '#FFB347' : '#000'} emissiveIntensity={lit ? 0.9 : 0} />
          </mesh>
        );
      })}
      {/* vent exit low on facade */}
      <mesh position={[-3, 0.45, -4.97]}>
        <planeGeometry args={[0.9, 0.7]} />
        <meshBasicMaterial color="#050608" />
      </mesh>
      {/* floodlights on facade */}
      {[-10, 10].map((x) => (
        <group key={`fl${x}`}>
          <mesh position={[x, 7.8, -4.8]}>
            <boxGeometry args={[0.6, 0.35, 0.3]} />
            <meshStandardMaterial color="#DDE6FF" emissive="#DDE6FF" emissiveIntensity={2} />
          </mesh>
          <pointLight position={[x, 7.5, -4]} color="#FFD7A0" intensity={140} distance={32} decay={1.6} />
        </group>
      ))}
      {/* crates to hide behind */}
      {[[0.3, 0.55, 2.6, 1.1], [1.4, 0.45, 2.9, 0.9], [0.7, 1.4, 2.7, 0.8]].map(([x, y, z, s], i) => (
        <mesh key={`cr${i}`} position={[x, y, z]} castShadow receiveShadow>
          <boxGeometry args={[s, s, s]} />
          <meshStandardMaterial color={i === 2 ? '#B07A48' : '#9C6A3E'} roughness={0.85} />
        </mesh>
      ))}
      {/* searchlight tower */}
      <mesh position={[8, 4.5, -2]} castShadow>
        <boxGeometry args={[1.2, 9, 1.2]} />
        <meshStandardMaterial color="#3A3E47" />
      </mesh>
      <mesh position={[8, 9.3, -2]}>
        <boxGeometry args={[2.4, 0.9, 2.4]} />
        <meshStandardMaterial color="#2A2D34" />
      </mesh>
      {beamOn && (
        <>
          <mesh position={[(towerTop[0] + beamTarget[0]) / 2, (towerTop[1] + beamTarget[1]) / 2, (towerTop[2] + beamTarget[2]) / 2]} quaternion={beamQuat}>
            <cylinderGeometry args={[0.25, 1.9, blen, 24, 1, true]} />
            <meshBasicMaterial color="#EAF1FF" transparent opacity={0.13} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
          </mesh>
          <mesh position={[beamTarget[0], 0.02, beamTarget[2]]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[2.0, 28]} />
            <meshBasicMaterial color="#F2F6FF" transparent opacity={0.45} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
          <pointLight position={[beamTarget[0], 2.5, beamTarget[2]]} color="#EAF1FF" intensity={60} distance={9} decay={1.6} />
        </>
      )}
      {/* outer wall + barbed wire */}
      <mesh position={[0, 2.25, 10]} castShadow receiveShadow>
        <boxGeometry args={[60, 4.5, 0.8]} />
        <meshStandardMaterial map={blockTex('#747B88', [20, 1.5])} roughness={0.92} />
      </mesh>
      {Array.from({ length: 30 }).map((_, i) => Math.abs(-29 + i * 2 - 0.5) < 1.6 ? null : (
        <mesh key={`bw${i}`} position={[-29 + i * 2, 4.75, 10]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.32, 0.025, 6, 16]} />
          <meshStandardMaterial color="#8A8F99" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      {[-6, 6].map((x) => (
        <group key={`al${x}`} position={[x, 4.75, 9.5]}>
          <mesh>
            <cylinderGeometry args={[0.18, 0.2, 0.3, 12]} />
            <meshStandardMaterial color={alarm ? '#FF2A2A' : '#5A1A1A'} emissive="#FF2020" emissiveIntensity={alarm ? 3 * red : 0} />
          </mesh>
          {alarm && <pointLight color="#FF2020" intensity={10 * red} distance={12} decay={1.4} />}
        </group>
      ))}
      {rope && (
        <mesh position={[0.5, 2.3, 9.5]}>
          <cylinderGeometry args={[0.035, 0.035, 4.6, 6]} />
          <meshStandardMaterial color="#C8A46A" roughness={1} />
        </mesh>
      )}

      {/* ---------- CLIFF beyond the wall ---------- */}
      <mesh position={[0, -0.05, 18]} receiveShadow>
        <boxGeometry args={[60, 0.1, 15]} />
        <meshStandardMaterial map={grassTex('#5E7F3E', [20, 5])} color={lerpC('#9AA6C8', '#FFFFFF', dawn)} roughness={1} />
      </mesh>
      {[[-4, 22, 1.2], [3, 21, 0.9], [6, 24, 1.5], [-7, 24.5, 1.1]].map(([x, z, s], i) => (
        <mesh key={`rk${i}`} position={[x, 0.3 * s, z]} rotation={[i, i * 2, 0]} castShadow>
          <dodecahedronGeometry args={[0.7 * s, 0]} />
          <meshStandardMaterial color="#4A4740" flatShading />
        </mesh>
      ))}
      <mesh position={[0, -3.5, 26]}>
        <boxGeometry args={[60, 7, 1]} />
        <meshStandardMaterial color="#3B3833" flatShading />
      </mesh>
      {area === 'cliff' && <Ocean timeSec={timeSec} y={-6} color={lerpC('#13263B', '#3E6F94', dawn)} storm={0.8} position={[0, 0, 80]} />}

      {rain > 0 && area !== 'cell' && (
        <Precip timeSec={timeSec} center={area === 'cliff' ? [0, 0, 20] : [0, 0, 3]} size={[26, 14, 22]} count={Math.floor(1800 * rain)} speed={16} />
      )}
    </group>
  );
};
