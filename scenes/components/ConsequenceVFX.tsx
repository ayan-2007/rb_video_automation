import React from 'react';
import type { ConsequenceVFXType } from '../../config/config';

export interface ConsequenceVFXProps {
  type: ConsequenceVFXType;
  position?: [number, number, number];
  timeSec: number;
  intensity?: number; // 0..1
  color?: string;
}

/**
 * Reusable Consequence VFX Overlay Library covering all 12 required effects:
 *   shrink, grow, float, freeze, glitch, color_shift, duplicate, vanish,
 *   shadow_run_away, turn_into_object, speed_up, slow_motion.
 *
 * Attach at the same world position as any character or prop.
 */
export const ConsequenceVFX: React.FC<ConsequenceVFXProps> = ({
  type,
  position = [0, 0, 0],
  timeSec,
  intensity = 1,
  color,
}) => {
  if (type === 'none' || intensity <= 0.01) return null;
  const p = Math.max(0, Math.min(1, intensity));

  return (
    <group position={position}>
      {type === 'shrink' && (
        <group>
          {/* Descending concentric shrink rings + downward chevrons */}
          {[0, 1, 2].map((i) => {
            const cycle = (timeSec * 1.4 + i * 0.33) % 1;
            const y = 2.0 * (1 - cycle);
            const r = 0.95 - cycle * 0.55;
            return (
              <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[r, 0.045, 8, 24]} />
                <meshStandardMaterial
                  color={color ?? '#FF5C8A'}
                  emissive={color ?? '#FF5C8A'}
                  emissiveIntensity={1.4}
                  transparent
                  opacity={(1 - cycle) * 0.9 * p}
                />
              </mesh>
            );
          })}
          {/* Ground scale ruler ring */}
          <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.72, 0.94, 24]} />
            <meshBasicMaterial color="#FFE14D" transparent opacity={0.75 * p} />
          </mesh>
        </group>
      )}

      {type === 'grow' && (
        <group>
          {/* Expanding shockwave rings + rising golden power pillars */}
          {[0, 1, 2].map((i) => {
            const cycle = (timeSec * 1.2 + i * 0.33) % 1;
            const y = cycle * 3.1;
            const r = 0.5 + cycle * 1.25;
            return (
              <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[r, 0.06, 8, 28]} />
                <meshStandardMaterial
                  color={color ?? '#FFE14D'}
                  emissive={color ?? '#FF9F1C'}
                  emissiveIntensity={1.6}
                  transparent
                  opacity={(1 - cycle) * 0.92 * p}
                />
              </mesh>
            );
          })}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const ang = (i / 6) * Math.PI * 2 + timeSec * 1.1;
            return (
              <mesh key={i} position={[Math.cos(ang) * 1.1, 1.3, Math.sin(ang) * 1.1]}>
                <boxGeometry args={[0.10, 2.4 * p, 0.10]} />
                <meshStandardMaterial
                  color="#FFE169"
                  emissive="#FF9F1C"
                  emissiveIntensity={1.4}
                  transparent
                  opacity={0.72}
                />
              </mesh>
            );
          })}
        </group>
      )}

      {type === 'float' && (
        <group>
          {/* Rising cyan/gold anti-gravity spirals & floating sparkles */}
          {[0, 1, 2].map((i) => {
            const cycle = (timeSec * 0.9 + i * 0.33) % 1;
            return (
              <mesh key={i} position={[0, 0.15 + cycle * 2.2, 0]} rotation={[Math.PI / 2, 0, timeSec * 2 + i]}>
                <torusGeometry args={[0.68 + Math.sin(cycle * Math.PI) * 0.25, 0.04, 8, 24]} />
                <meshStandardMaterial
                  color={color ?? '#6CE5FF'}
                  emissive="#6CE5FF"
                  emissiveIntensity={1.5}
                  transparent
                  opacity={(1 - Math.abs(cycle - 0.5) * 1.8) * p}
                />
              </mesh>
            );
          })}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const ang = (i / 8) * Math.PI * 2 + timeSec * 1.6;
            const y = ((timeSec * 1.1 + i * 0.35) % 2.6) + 0.1;
            return (
              <mesh key={i} position={[Math.cos(ang) * 0.82, y, Math.sin(ang) * 0.82]} rotation={[timeSec, timeSec * 1.3, 0]}>
                <octahedronGeometry args={[0.10, 0]} />
                <meshStandardMaterial color="#FFE169" emissive="#FFE169" emissiveIntensity={1.6} />
              </mesh>
            );
          })}
        </group>
      )}

      {type === 'freeze' && (
        <group>
          {/* Translucent faceted ice crystal prison + jagged frost spikes */}
          <mesh position={[0, 1.08, 0]} castShadow>
            <boxGeometry args={[1.48 * p, 2.28 * p, 1.16 * p]} />
            <meshStandardMaterial
              color="#A5F3FC"
              emissive="#38BDF8"
              emissiveIntensity={0.45}
              roughness={0.12}
              metalness={0.2}
              transparent
              opacity={0.44 * p}
            />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const ang = (i / 6) * Math.PI * 2;
            return (
              <mesh
                key={i}
                position={[Math.cos(ang) * 0.74, 0.28, Math.sin(ang) * 0.62]}
                rotation={[Math.sin(ang) * 0.35, ang, -Math.cos(ang) * 0.35]}
              >
                <coneGeometry args={[0.18, 0.72 * p, 5]} />
                <meshStandardMaterial
                  color="#E0F7FF"
                  emissive="#67E8F9"
                  emissiveIntensity={0.75}
                  roughness={0.15}
                  transparent
                  opacity={0.82}
                />
              </mesh>
            );
          })}
        </group>
      )}

      {type === 'glitch' && (
        <group>
          {/* Floating neon RGB voxel shards & scanline bars */}
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
            const step = Math.floor(timeSec * 12) + i * 7;
            const gx = Math.sin(step * 1.7) * 0.95;
            const gy = 0.25 + ((Math.cos(step * 2.3) + 1) * 0.5) * 1.95;
            const gz = Math.cos(step * 1.3) * 0.55;
            const col = i % 3 === 0 ? '#00F5D4' : i % 3 === 1 ? '#FF2E93' : '#FFE14D';
            return (
              <mesh key={i} position={[gx, gy, gz]}>
                <boxGeometry args={[0.28, 0.08, 0.08]} />
                <meshStandardMaterial color={col} emissive={col} emissiveIntensity={1.9} />
              </mesh>
            );
          })}
        </group>
      )}

      {type === 'color_shift' && (
        <group>
          {/* Swirling chromatic halo rings */}
          {['#FF4D6D', '#FFE14D', '#2EC4B6', '#A855F7'].map((col, i) => (
            <mesh
              key={i}
              position={[0, 0.55 + i * 0.42, 0]}
              rotation={[Math.PI / 2 + Math.sin(timeSec * 3 + i) * 0.3, timeSec * 2 + i, 0]}
            >
              <torusGeometry args={[0.78 + i * 0.08, 0.045, 8, 28]} />
              <meshStandardMaterial color={col} emissive={col} emissiveIntensity={1.5} transparent opacity={0.85 * p} />
            </mesh>
          ))}
        </group>
      )}

      {type === 'duplicate' && (
        <group>
          {/* Ground teleport pads under the clone pair */}
          {[-1.08 * p, 0, 1.08 * p].map((x, idx) => (
            <mesh key={idx} position={[x, 0.04, idx === 1 ? 0 : -0.32 * p]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.42, 0.62, 20]} />
              <meshBasicMaterial color={idx === 0 ? '#5CE1E6' : idx === 2 ? '#FFE14D' : '#FFFFFF'} transparent opacity={0.85} />
            </mesh>
          ))}
        </group>
      )}

      {type === 'vanish' && (
        <group>
          {/* Rising billowing smoke & sparkle dissolve cloud */}
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
            const ang = (i / 9) * Math.PI * 2 + timeSec * 1.4;
            const radius = 0.25 + (i % 3) * 0.26;
            const y = 0.35 + (i / 9) * 1.7 + Math.sin(timeSec * 3 + i) * 0.14;
            return (
              <mesh key={i} position={[Math.cos(ang) * radius, y, Math.sin(ang) * radius]}>
                <dodecahedronGeometry args={[0.28 + (i % 2) * 0.10, 0]} />
                <meshStandardMaterial
                  color={i % 2 === 0 ? '#E2E8F0' : '#C4B5FD'}
                  emissive="#A78BFA"
                  emissiveIntensity={0.4}
                  transparent
                  opacity={0.72 * p}
                />
              </mesh>
            );
          })}
        </group>
      )}

      {type === 'shadow_run_away' && (
        <group>
          {/* Detached flat dark blocky shadow sprinting away across the floor! */}
          <group position={[1.15 * p + Math.sin(timeSec * 4) * 0.15, 0.03, 0.45 * p]} rotation={[0, -0.5, 0]}>
            {/* Flat shadow torso */}
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.78, 0.92]} />
              <meshBasicMaterial color="#0C0E14" transparent opacity={0.86} />
            </mesh>
            {/* Flat shadow head */}
            <mesh position={[0, 0.002, -0.68]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.30, 14]} />
              <meshBasicMaterial color="#0C0E14" transparent opacity={0.88} />
            </mesh>
            {/* Animated running shadow legs */}
            <mesh position={[-0.22, 0.002, 0.56 + Math.sin(timeSec * 14) * 0.22]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.26, 0.56]} />
              <meshBasicMaterial color="#0C0E14" transparent opacity={0.84} />
            </mesh>
            <mesh position={[0.22, 0.002, 0.56 - Math.sin(timeSec * 14) * 0.22]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.26, 0.56]} />
              <meshBasicMaterial color="#0C0E14" transparent opacity={0.84} />
            </mesh>
            {/* Glowing startled eyes on the runaway shadow */}
            <mesh position={[-0.10, 0.01, -0.72]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.05, 8]} />
              <meshBasicMaterial color="#FFE14D" />
            </mesh>
            <mesh position={[0.10, 0.01, -0.72]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.05, 8]} />
              <meshBasicMaterial color="#FFE14D" />
            </mesh>
          </group>
          {/* Dashed outline showing empty spot where shadow used to be */}
          <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.48, 0.58, 18]} />
            <meshBasicMaterial color="#FFE14D" transparent opacity={0.8} />
          </mesh>
        </group>
      )}

      {type === 'turn_into_object' && (
        <group>
          {/* Cartoon transformation poof clouds & golden stars */}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const ang = (i / 8) * Math.PI * 2 + timeSec * 0.9;
            const r = 0.85 + Math.sin(timeSec * 4 + i) * 0.14;
            return (
              <mesh key={i} position={[Math.cos(ang) * r, 0.72 + (i % 3) * 0.35, Math.sin(ang) * r]}>
                <sphereGeometry args={[0.24, 10, 8]} />
                <meshStandardMaterial color="#FFFFFF" emissive="#FFE169" emissiveIntensity={0.35} transparent opacity={0.78} />
              </mesh>
            );
          })}
        </group>
      )}

      {type === 'speed_up' && (
        <group>
          {/* Horizontal golden lightning/speed streaks */}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const y = 0.3 + i * 0.34;
            const x = (i % 2 === 0 ? -1 : 1) * (0.68 + (i % 3) * 0.14);
            const z = -0.35 - ((timeSec * 4 + i * 0.3) % 1.1);
            return (
              <mesh key={i} position={[x, y, z]}>
                <boxGeometry args={[0.07, 0.07, 1.15]} />
                <meshStandardMaterial color="#FFE14D" emissive="#FF9F1C" emissiveIntensity={1.8} />
              </mesh>
            );
          })}
        </group>
      )}

      {type === 'slow_motion' && (
        <group>
          {/* Violet time-dilation dome & giant rotating clock ring */}
          <mesh position={[0, 1.05, 0]}>
            <sphereGeometry args={[1.32 * p, 20, 16]} />
            <meshStandardMaterial
              color="#A78BFA"
              emissive="#7C3AED"
              emissiveIntensity={0.5}
              transparent
              opacity={0.22 * p}
              wireframe
            />
          </mesh>
          <mesh position={[0, 1.05, -0.2]} rotation={[0, 0, -timeSec * 0.4]}>
            <torusGeometry args={[1.18, 0.05, 8, 32]} />
            <meshStandardMaterial color="#C4B5FD" emissive="#8B5CF6" emissiveIntensity={1.4} />
          </mesh>
          {/* Clock hands */}
          <mesh position={[0, 1.32, -0.18]} rotation={[0, 0, -timeSec * 0.35]}>
            <boxGeometry args={[0.07, 0.65, 0.05]} />
            <meshStandardMaterial color="#FFE169" emissive="#FFE169" emissiveIntensity={1.4} />
          </mesh>
        </group>
      )}
    </group>
  );
};
