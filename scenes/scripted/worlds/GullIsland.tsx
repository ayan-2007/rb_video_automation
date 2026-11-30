import React from 'react';
import * as THREE from 'three';
import { BlockyHouse } from '../../locations/Props';
import { lightningAt, Ocean, Precip, SkyDome } from './weatherKit';

/**
 * GULL ISLAND — Ep9 world. Island top y=0 (radius ~13). Lighthouse at TOWER=(0,0,-3), gallery floor y=GALLERY.
 * Exterior spiral stair (STEPS steps, 3 turns, radius STAIR_R). Cottage interior set at ROOM=(40,0,0).
 * Pier along +Z from (-2,0,9) to (-2,0,19). Boat position is driven by the scene (boatPos/boatYaw).
 */
export const TOWER: [number, number, number] = [0, 0, -3];
export const GALLERY = 13.2;
export const STAIR_R = 3.55;
export const GAL_R = 3.0;
const towerR = (y: number) => 2.0 - (y / 13.2) * 0.5;
export const STEPS = 120;
export const ROOM: [number, number, number] = [40, 0, 0];

export const stairPoint = (k: number): { pos: [number, number, number]; yaw: number } => {
  const a = (k / STEPS) * Math.PI * 2 * 3;
  const y = (k / STEPS) * GALLERY;
  return { pos: [TOWER[0] + Math.cos(a) * STAIR_R, y, TOWER[2] + Math.sin(a) * STAIR_R], yaw: -a };
};

/** Ocean height at (x,z,t) — matches weatherKit Ocean (storm=s). */
export const seaY = (x: number, z: number, t: number, s: number, base: number) =>
  base + s * (Math.sin(x * 0.18 + t * 1.6) * 0.45 + Math.sin(z * 0.23 - t * 1.2) * 0.35 + Math.sin((x + z) * 0.41 + t * 2.3) * 0.18);

const lerpC = (a: string, b: string, t: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

export const SEA = -1.6;
export const Boat: React.FC<{ pos: [number, number, number]; yaw: number; roll: number; lightOn?: boolean; children?: React.ReactNode }> = ({ pos, yaw, roll, lightOn = true, children }) => (
  <group position={pos} rotation={[roll * 0.6, yaw, roll]}>
    <mesh position={[0, 0.35, 0]} castShadow>
      <boxGeometry args={[2.2, 0.8, 5]} />
      <meshStandardMaterial color="#B23A2E" roughness={0.7} />
    </mesh>
    <mesh position={[0, 0.78, 0]}>
      <boxGeometry args={[2.0, 0.1, 4.8]} />
      <meshStandardMaterial color="#8C6A45" />
    </mesh>
    <mesh position={[0, 0.35, 2.7]} rotation={[0, Math.PI / 4, 0]}>
      <boxGeometry args={[1.55, 0.8, 1.55]} />
      <meshStandardMaterial color="#B23A2E" roughness={0.7} />
    </mesh>
    <mesh position={[0, 1.55, -0.9]} castShadow>
      <boxGeometry args={[1.6, 1.5, 1.6]} />
      <meshStandardMaterial color="#EDE6D6" />
    </mesh>
    <mesh position={[0, 1.7, -0.08]}>
      <planeGeometry args={[1.2, 0.6]} />
      <meshStandardMaterial color="#FFD38A" emissive="#FFB347" emissiveIntensity={lightOn ? 1.2 : 0.2} />
    </mesh>
    <mesh position={[0, 3.2, 0.6]}>
      <cylinderGeometry args={[0.06, 0.06, 3.4, 6]} />
      <meshStandardMaterial color="#5A4632" />
    </mesh>
    <mesh position={[0, 4.9, 0.6]}>
      <sphereGeometry args={[0.12, 8, 8]} />
      <meshStandardMaterial color="#FFF1C2" emissive="#FFE08A" emissiveIntensity={lightOn ? 3 : 0} />
    </mesh>
    {lightOn && <pointLight position={[0, 2.2, 0]} color="#FFC27A" intensity={3} distance={7} />}
    {children}
  </group>
);

export const GullIsland: React.FC<{
  timeSec: number;
  lampOn?: boolean;
  /** 0..1 lamp ignition flicker/boost */
  lampBoost?: number;
  strikes?: number[];
  dawn?: number;
  storm?: number;
  boatPos?: [number, number, number];
  boatYaw?: number;
  crank?: number;
  showRoom?: boolean;
  rainCenter?: [number, number, number];
  boatKids?: React.ReactNode;
  bolt?: boolean;
  boat2?: [number, number, number];
}> = ({ timeSec, lampOn = true, lampBoost = 0, strikes = [], dawn = 0, storm = 1, boatPos = [-24, 0, -34], boatYaw = 0.6, crank = 0, showRoom = false, rainCenter = [0, 0, 0], boatKids, bolt = false, boat2 }) => {
  const lit = lightningAt(timeSec, strikes);
  const sky = lerpC('#0A0F1C', '#F0B48C', dawn);
  const beamA = timeSec * 1.4;
  const lampI = lampOn ? 1 + lampBoost : 0;
  const boatRoll = Math.sin(timeSec * 1.7) * 0.12 * storm;
  const bY = seaY(boatPos[0], boatPos[2], timeSec, storm * 1.3, SEA);

  return (
    <group>
      <color attach="background" args={[sky]} />
      <fog attach="fog" args={[lerpC('#1E2A48', '#E8B898', dawn), 14, 90 + dawn * 60]} />
      <SkyDome top={lerpC('#04060C', '#7C8FC8', dawn)} bottom={sky} />
      <ambientLight color={lerpC('#4A5C94', '#FFD9BE', dawn)} intensity={0.58 + dawn * 0.3 + lit * 1.6} />
      <hemisphereLight args={[lerpC('#6E84C4', '#FFE3C8', dawn), '#3A3E4A', 0.55 + dawn * 0.15]} />
      <directionalLight
        position={dawn > 0 ? [-30, 10, 30] : [10, 30, 10]}
        color={lit > 0.1 ? '#E6EEFF' : lerpC('#B4C2EC', '#FFB27A', dawn)}
        intensity={1.4 + dawn * 0.8 + lit * 4}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
      />

      <Ocean timeSec={timeSec} y={SEA} storm={storm * 1.3} color={lerpC('#162A40', '#4B7EA6', dawn)} size={220} />

      {/* island */}
      <mesh position={[0, -2.2, 0]} receiveShadow>
        <cylinderGeometry args={[13, 15, 4.4, 14]} />
        <meshStandardMaterial color="#4B4A44" flatShading />
      </mesh>
      <mesh position={[0, 0.0, 0]} receiveShadow>
        <cylinderGeometry args={[12.6, 12.8, 0.15, 14]} />
        <meshStandardMaterial color={lerpC('#2F3F2A', '#5C7A3E', dawn)} roughness={1} />
      </mesh>
      {Array.from({ length: 16 }).map((_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 13.2, -0.9, Math.sin(a) * 13.2]} rotation={[i, i * 1.7, 0]} castShadow>
            <dodecahedronGeometry args={[1.3 + (i % 3) * 0.4, 0]} />
            <meshStandardMaterial color="#55534C" flatShading />
          </mesh>
        );
      })}

      {/* lighthouse */}
      <group position={TOWER}>
        {Array.from({ length: 6 }).map((_, i) => {
          const h = GALLERY / 6, y0 = i * h, r0 = 2.0 - (i / 6) * 0.5, r1 = 2.0 - ((i + 1) / 6) * 0.5;
          return (
            <mesh key={i} position={[0, y0 + h / 2, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[r1, r0, h, 24]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#EDEDED' : '#C8102E'} roughness={0.7} />
            </mesh>
          );
        })}
        <mesh position={[0, 0.9, 2.0]}>
          <boxGeometry args={[0.9, 1.8, 0.2]} />
          <meshStandardMaterial color="#3A2A1E" />
        </mesh>
        {/* gallery */}
        <mesh position={[0, GALLERY - 0.1, 0]} receiveShadow>
          <cylinderGeometry args={[GAL_R, GAL_R, 0.2, 32]} />
          <meshStandardMaterial color="#2A2D34" />
        </mesh>
        <mesh position={[0, GALLERY + 0.55, 0]}>
          <cylinderGeometry args={[GAL_R - 0.05, GAL_R - 0.05, 0.06, 32, 1, true, Math.PI / 2 + 0.4, Math.PI * 2 - 0.8]} />
          <meshStandardMaterial color="#1C1E24" side={THREE.DoubleSide} />
        </mesh>
        {Array.from({ length: 24 }).map((_, i) => {
          const a = (i / 24) * Math.PI * 2;
          if (a < 0.4 || a > Math.PI * 2 - 0.4) return null;
          return (
            <mesh key={`rl${i}`} position={[Math.cos(a) * (GAL_R - 0.05), GALLERY + 0.28, Math.sin(a) * (GAL_R - 0.05)]}>
              <boxGeometry args={[0.05, 0.56, 0.05]} />
              <meshStandardMaterial color="#1C1E24" />
            </mesh>
          );
        })}
        {/* lamp room */}
        <mesh position={[0, GALLERY + 0.9, 0]}>
          <cylinderGeometry args={[1.3, 1.3, 1.6, 20, 1, true]} />
          <meshStandardMaterial color="#BFD9FF" transparent opacity={0.35} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, GALLERY + 0.9, 0]}>
          <sphereGeometry args={[0.45, 16, 16]} />
          <meshStandardMaterial color="#FFF4D6" emissive="#FFE29A" emissiveIntensity={lampI * 4} />
        </mesh>
        <mesh position={[0, GALLERY + 2.0, 0]} castShadow>
          <coneGeometry args={[1.6, 1.2, 20]} />
          <meshStandardMaterial color="#1C1E24" />
        </mesh>
        {lampOn && (
          <>
            <pointLight position={[0, GALLERY + 0.9, 0]} color="#FFE7B0" intensity={20 * lampI} distance={30} decay={1.3} />
            {[0, Math.PI].map((off) => (
              <mesh key={off} position={[Math.cos(beamA + off) * 22, GALLERY + 0.9, Math.sin(beamA + off) * 22]} rotation={[0, Math.PI - (beamA + off), Math.PI / 2]}>
                <cylinderGeometry args={[3.2, 0.35, 44, 20, 1, true]} />
                <meshBasicMaterial color="#FFF2C8" transparent opacity={0.1 * lampI * (1 - dawn * 0.7)} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
              </mesh>
            ))}
          </>
        )}
        {/* crank generator on the gallery */}
        <group position={[0, GALLERY, 2.2]}>
          <mesh position={[0, 0.45, 0]}>
            <boxGeometry args={[0.7, 0.9, 0.5]} />
            <meshStandardMaterial color="#4E5A3A" metalness={0.4} />
          </mesh>
          <group position={[0.42, 0.6, 0]} rotation={[crank * Math.PI * 10, 0, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <torusGeometry args={[0.28, 0.035, 8, 20]} />
              <meshStandardMaterial color="#9AA0A8" metalness={0.8} />
            </mesh>
            <mesh position={[0.06, 0.28, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.03, 0.03, 0.22, 8]} />
              <meshStandardMaterial color="#3A2A1E" />
            </mesh>
          </group>
        </group>
      </group>

      {/* exterior spiral stair */}
      {Array.from({ length: STEPS }).map((_, k) => {
        const { pos, yaw } = stairPoint(k);
        const rIn = towerR(pos[1]) - 0.1, rOut = STAIR_R + 0.55;
        return (
          <group key={`st${k}`} position={pos} rotation={[0, yaw, 0]}>
            <mesh position={[(rIn + rOut) / 2 - STAIR_R, -0.06, 0]} castShadow receiveShadow>
              <boxGeometry args={[rOut - rIn, 0.1, 0.5]} />
              <meshStandardMaterial color="#3F434C" metalness={0.3} />
            </mesh>
            {k % 3 === 0 && (
              <mesh position={[0.5, 0.45, 0]}>
                <boxGeometry args={[0.04, 0.9, 0.04]} />
                <meshStandardMaterial color="#1C1E24" />
              </mesh>
            )}
          </group>
        );
      })}

      {/* cottage + pier */}
      <BlockyHouse position={[7, 0, 3]} rotationY={-0.6} wallColor="#E9E2D0" roofColor="#3D4A5C" windowsLit width={4.2} />
      <mesh position={[-2, -0.075, 14]} receiveShadow castShadow>
        <boxGeometry args={[1.8, 0.15, 10]} />
        <meshStandardMaterial color="#6B5038" />
      </mesh>
      {Array.from({ length: 6 }).map((_, i) => (
        <mesh key={`pl${i}`} position={[i % 2 ? -1.1 : -2.9, -1.0, 9.5 + Math.floor(i / 2) * 4]}>
          <cylinderGeometry args={[0.12, 0.12, 1.8, 8]} />
          <meshStandardMaterial color="#4A3826" />
        </mesh>
      ))}

      <Boat pos={[boatPos[0], bY + boatPos[1], boatPos[2]]} yaw={boatYaw} roll={boatRoll}>{boatKids}</Boat>
      {boat2 && <Boat pos={[boat2[0], seaY(boat2[0], boat2[2], timeSec, storm * 1.3, SEA), boat2[2]]} yaw={2.2} roll={Math.sin(timeSec * 1.3 + 1) * 0.1} lightOn={Math.sin(timeSec * 5) > -0.3} />}
      {bolt && lit > 0.3 && (
        <group>
          {[[0, 60, -3], [3, 48, -5], [-1.5, 36, -2], [2, 26, -4], [-0.5, 19, -3], [0, GALLERY + 2.4, -3]].map((p, i, arr) => {
            if (i === 0) return null;
            const a = new THREE.Vector3(...(arr[i - 1] as [number, number, number])), b = new THREE.Vector3(...(p as [number, number, number]));
            const mid = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b);
            const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
            return (
              <mesh key={`bo${i}`} position={mid} quaternion={q}>
                <cylinderGeometry args={[0.09, 0.09, len, 5]} />
                <meshBasicMaterial color="#F2F6FF" fog={false} />
              </mesh>
            );
          })}
        </group>
      )}

      {/* cottage interior set */}
      {showRoom && (
        <group position={ROOM}>
          <mesh position={[0, -0.05, 0]} receiveShadow>
            <boxGeometry args={[6, 0.1, 6]} />
            <meshStandardMaterial color="#5A4130" />
          </mesh>
          <mesh position={[0, 1.6, -2.5]}>
            <boxGeometry args={[6, 3.2, 0.2]} />
            <meshStandardMaterial color="#8C7B66" />
          </mesh>
          <mesh position={[-2.6, 1.6, 0]}>
            <boxGeometry args={[0.2, 3.2, 6]} />
            <meshStandardMaterial color="#7E6E5A" />
          </mesh>
          <mesh position={[0.8, 1.9, -2.38]}>
            <planeGeometry args={[1.4, 1.1]} />
            <meshBasicMaterial color={lit > 0.1 ? '#DDE6FF' : '#16203A'} />
          </mesh>
          <mesh position={[0.8, 1.9, -2.37]}>
            <boxGeometry args={[0.06, 1.1, 0.04]} />
            <meshStandardMaterial color="#3A2A1E" />
          </mesh>
          {/* table + radio */}
          <mesh position={[0.2, 0.75, -1.4]} castShadow receiveShadow>
            <boxGeometry args={[1.6, 0.1, 0.9]} />
            <meshStandardMaterial color="#6B4A2E" />
          </mesh>
          {[[-0.6, -1.0], [1.0, -1.0], [-0.6, -1.8], [1.0, -1.8]].map(([x, z], i) => (
            <mesh key={i} position={[x, 0.36, z]}>
              <boxGeometry args={[0.08, 0.72, 0.08]} />
              <meshStandardMaterial color="#4A3220" />
            </mesh>
          ))}
          <group position={[0.4, 1.0, -1.55]}>
            <mesh castShadow>
              <boxGeometry args={[0.6, 0.38, 0.32]} />
              <meshStandardMaterial color="#3B3F2E" />
            </mesh>
            <mesh position={[0.1, 0.02, 0.17]}>
              <circleGeometry args={[0.09, 16]} />
              <meshStandardMaterial color="#FFB347" emissive="#FF9A2A" emissiveIntensity={1.4 + Math.sin(timeSec * 9) * 0.4} />
            </mesh>
            <mesh position={[-0.2, 0.45, 0]} rotation={[0, 0, 0.3]}>
              <cylinderGeometry args={[0.012, 0.012, 0.6, 4]} />
              <meshStandardMaterial color="#AAA" />
            </mesh>
          </group>
          <mesh position={[-0.4, 0.95, -1.3]}>
            <cylinderGeometry args={[0.1, 0.12, 0.3, 10]} />
            <meshStandardMaterial color="#FFE2A8" emissive="#FFB347" emissiveIntensity={1.4} />
          </mesh>
          <pointLight position={[-0.4, 1.4, -1.0]} color="#FFB867" intensity={3.5} distance={7} decay={1.5} />
          <pointLight position={[0.8, 1.9, -1.8]} color="#DDE6FF" intensity={lit * 12} distance={6} />
        </group>
      )}

      {storm > 0.1 && <Precip timeSec={timeSec} center={rainCenter} size={[34, 22, 34]} count={Math.floor(2200 * storm)} speed={18} color="#AFC3E2" />}
    </group>
  );
};
