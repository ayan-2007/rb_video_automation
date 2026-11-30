import React from 'react';
import * as THREE from 'three';

function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}

function easeOutCubic(t: number): number {
  const u = clamp01(t);
  return 1 - Math.pow(1 - u, 3);
}

/**
 * STORY 1 KIT: CellGrowVFX + Ivy Variant + Swinging Lockless Door + CellDissolveVFX
 * - 12 vertical bars (width 0.14, height 3.2, color #FFE08A, emissive 0.8) in radius 1.6 ring
 * - Staggered 0.06s rise from y=-3.2 to y=0 (1.2s total), then top torus ring (radius 1.6) drops onto y=3.2
 * - Optional ivyVariant: blocky green vines + 10 tiny pink flowers + small wooden stool inside
 * - Optional dissolveAgeSec >= 0: splits into 45 gold particles (+ pink petals if ivy) drifting up 1.5s & fading
 */
export const CellGrowVFX: React.FC<{
  position: [number, number, number];
  /** Seconds since cell-grow started (>= 2.0 means fully built) */
  growAgeSec?: number;
  /** Seconds since cell-dissolve started (< 0 or undefined means intact) */
  dissolveAgeSec?: number;
  ivyVariant?: boolean;
  /** Swings front door panel open (radians, 0..1.4) */
  doorOpenAngle?: number;
  /** 0..1 invisible promise barrier shimmer in doorway */
  barrierFlash?: number;
  timeSec: number;
}> = ({
  position,
  growAgeSec = 5.0,
  dissolveAgeSec = -1,
  ivyVariant = false,
  doorOpenAngle = 0,
  barrierFlash = 0,
  timeSec,
}) => {
  const radius = 1.6;
  const barH = 3.2;
  const isDissolving = dissolveAgeSec >= 0;

  if (isDissolving) {
    const p = clamp01(dissolveAgeSec / 1.55);
    if (p >= 1) return null;
    const opacity = (1 - p) * 0.95;
    return (
      <group position={position}>
        {/* 45 glowing gold particles drifting gently upward */}
        {Array.from({ length: 45 }).map((_, i) => {
          const ang = (i / 45) * Math.PI * 2 + (i % 5) * 0.23;
          const r = radius + Math.sin(i * 3.1 + p * 4) * 0.28 + p * 0.35;
          const baseY = ((i * 0.37) % barH);
          const y = baseY + p * (2.6 + (i % 4) * 0.45);
          const sz = (0.09 + (i % 3) * 0.03) * (1 - p * 0.55);
          return (
            <mesh
              key={i}
              position={[Math.cos(ang) * r, y, Math.sin(ang) * r]}
              rotation={[timeSec * 2 + i, timeSec * 1.5, i]}
            >
              <octahedronGeometry args={[sz, 0]} />
              <meshStandardMaterial
                color="#FFE08A"
                emissive="#FFD166"
                emissiveIntensity={1.6}
                transparent
                opacity={opacity}
              />
            </mesh>
          );
        })}
        {/* Floating pink ivy petals when Grandma's ancient cell dissolves! */}
        {ivyVariant &&
          Array.from({ length: 18 }).map((_, i) => {
            const ang = (i / 18) * Math.PI * 2 + p * 1.2;
            const r = radius + 0.12 + Math.sin(p * 6 + i) * 0.3;
            const y = 0.5 + ((i * 0.41) % 2.4) + p * 2.9;
            return (
              <mesh
                key={`petal_${i}`}
                position={[Math.cos(ang) * r, y, Math.sin(ang) * r]}
                rotation={[timeSec * 2.5 + i, timeSec * 1.8, i * 0.7]}
              >
                <boxGeometry args={[0.14, 0.03, 0.11]} />
                <meshStandardMaterial
                  color={i % 2 === 0 ? '#FF8EC6' : '#FFB8DC'}
                  emissive="#FF7AC6"
                  emissiveIntensity={0.7}
                  transparent
                  opacity={opacity}
                />
              </mesh>
            );
          })}
        {/* Keep stool on ground if ivyVariant */}
        {ivyVariant && (
          <group position={[0, 0, 0]}>
            <mesh position={[0, 0.44, 0]} castShadow>
              <cylinderGeometry args={[0.38, 0.38, 0.10, 14]} />
              <meshStandardMaterial color="#7C563B" roughness={0.85} />
            </mesh>
            {[-0.22, 0.22].map((lx, li) =>
              [-0.22, 0.22].map((lz, lzi) => (
                <mesh key={`${li}_${lzi}`} position={[lx, 0.22, lz]} castShadow>
                  <boxGeometry args={[0.08, 0.44, 0.08]} />
                  <meshStandardMaterial color="#5E402B" roughness={0.88} />
                </mesh>
              ))
            )}
          </group>
        )}
      </group>
    );
  }

  // Torus ring drops onto tops once bars rise (t=0.78..1.20)
  const ringT = easeOutCubic((growAgeSec - 0.78) / 0.42);
  const ringY = barH + (1 - ringT) * 2.4;

  // Bars 0..11; bars 2 & 3 form the front (+Z) lockless swinging door when doorOpenAngle > 0
  const doorHingeAngle = (2 / 12) * Math.PI * 2; // front-ish hinge
  const hingeX = Math.sin(doorHingeAngle) * radius;
  const hingeZ = Math.cos(doorHingeAngle) * radius;

  return (
    <group position={position}>
      {/* Ground magical glowing ring base */}
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius - 0.16, radius + 0.16, 36]} />
        <meshStandardMaterial
          color="#FFE08A"
          emissive="#FFD166"
          emissiveIntensity={0.85}
          transparent
          opacity={clamp01(growAgeSec / 0.35) * 0.8}
        />
      </mesh>

      {/* 12 Vertical Glowing Bars */}
      {Array.from({ length: 12 }).map((_, i) => {
        const ang = (i / 12) * Math.PI * 2;
        const barProg = easeOutCubic((growAgeSec - i * 0.06) / 0.48);
        if (barProg <= 0.001) return null;
        const baseY = -barH + barProg * barH; // -3.2 -> 0
        const bx = Math.sin(ang) * radius;
        const bz = Math.cos(ang) * radius;

        // Bars 0 & 1 (facing +Z toward camera) swing as the lockless door!
        const isDoorBar = i === 0 || i === 1;
        if (isDoorBar && Math.abs(doorOpenAngle) > 0.005) {
          return null;
        }

        return (
          <group key={i} position={[bx, baseY, bz]}>
            <mesh position={[0, barH / 2, 0]} castShadow>
              <boxGeometry args={[0.14, barH, 0.14]} />
              <meshStandardMaterial
                color={ivyVariant ? '#D4B970' : '#FFE08A'}
                emissive="#FFD166"
                emissiveIntensity={ivyVariant ? 0.32 : 0.82}
                metalness={0.35}
                roughness={0.28}
              />
            </mesh>
            {/* Blocky green vines & tiny pink flowers on old ivy cell */}
            {ivyVariant && i % 2 === 0 && (
              <group>
                {[0.55, 1.25, 1.95, 2.55].map((vy, vi) => (
                  <mesh
                    key={vi}
                    position={[Math.sin(vi * 1.9 + i) * 0.10, vy, Math.cos(vi * 1.9 + i) * 0.10]}
                    rotation={[0.2, vi * 0.8, 0.3]}
                  >
                    <boxGeometry args={[0.18, 0.24, 0.18]} />
                    <meshStandardMaterial color={vi % 2 === 0 ? '#3E7A38' : '#4E8F46'} roughness={0.85} />
                  </mesh>
                ))}
                {/* Tiny pink flowers (at least 10 around the cell!) */}
                {[0.85, 2.2].map((fy, fi) => (
                  <mesh
                    key={`fl_${fi}`}
                    position={[Math.sin(i + fi * 2) * 0.15, fy + (i % 3) * 0.15, Math.cos(i + fi * 2) * 0.15]}
                  >
                    <boxGeometry args={[0.11, 0.11, 0.11]} />
                    <meshStandardMaterial
                      color={fi === 0 ? '#FF8EC6' : '#FFB3D9'}
                      emissive="#FF7AC6"
                      emissiveIntensity={0.45}
                    />
                  </mesh>
                ))}
              </group>
            )}
          </group>
        );
      })}

      {/* Swinging Lockless Door Panel (bars 0 & 1 pivoted from bar 2) */}
      {Math.abs(doorOpenAngle) > 0.005 && (
        <group position={[hingeX, 0, hingeZ]} rotation={[0, doorOpenAngle, 0]}>
          {[0, 1].map((i) => {
            const ang = (i / 12) * Math.PI * 2;
            const lx = Math.sin(ang) * radius - hingeX;
            const lz = Math.cos(ang) * radius - hingeZ;
            return (
              <mesh key={i} position={[lx, barH / 2, lz]} castShadow>
                <boxGeometry args={[0.14, barH, 0.14]} />
                <meshStandardMaterial
                  color="#FFE08A"
                  emissive="#FFD166"
                  emissiveIntensity={0.85}
                  metalness={0.35}
                  roughness={0.28}
                />
              </mesh>
            );
          })}
          {/* Cross rail showing it's a door with NO lock */}
          <mesh position={[-0.65, 1.5, 0.18]} rotation={[0, 0.3, 0]}>
            <boxGeometry args={[1.35, 0.11, 0.11]} />
            <meshStandardMaterial color="#FFE08A" emissive="#FFD166" emissiveIntensity={0.85} />
          </mesh>
        </group>
      )}

      {/* Invisible Promise Barrier Ripple in open doorway */}
      {barrierFlash > 0.02 && (
        <mesh position={[0.25, 1.5, radius]}>
          <planeGeometry args={[1.55, 2.9]} />
          <meshStandardMaterial
            color="#FFE08A"
            emissive="#FFD93D"
            emissiveIntensity={1.6}
            transparent
            opacity={barrierFlash * (0.28 + 0.12 * Math.sin(timeSec * 22))}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Top Torus Ring dropping onto bar tops */}
      {ringT > 0.01 && (
        <mesh position={[0, ringY, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[radius, 0.095, 10, 36]} />
          <meshStandardMaterial
            color={ivyVariant ? '#D4B970' : '#FFE08A'}
            emissive="#FFD166"
            emissiveIntensity={ivyVariant ? 0.35 : 0.9}
            metalness={0.4}
            roughness={0.25}
          />
        </mesh>
      )}

      {/* Small Wooden Stool inside Ivy Cell */}
      {ivyVariant && (
        <group position={[0, 0, 0]}>
          <mesh position={[0, 0.44, 0]} castShadow>
            <cylinderGeometry args={[0.38, 0.38, 0.10, 14]} />
            <meshStandardMaterial color="#7C563B" roughness={0.85} />
          </mesh>
          {[-0.22, 0.22].map((lx, li) =>
            [-0.22, 0.22].map((lz, lzi) => (
              <mesh key={`${li}_${lzi}`} position={[lx, 0.22, lz]} castShadow>
                <boxGeometry args={[0.08, 0.44, 0.08]} />
                <meshStandardMaterial color="#5E402B" roughness={0.88} />
              </mesh>
            ))
          )}
        </group>
      )}
    </group>
  );
};

/**
 * STORY 1 KIT: Birthday Cake with 6 flickering candles (rise +0.5 & glow warm gold on "I'm keeping it"!)
 */
export const BirthdayCake3D: React.FC<{
  position: [number, number, number];
  litCount: number; // 0..6
  flameBoost?: number; // 0..1 -> rises +0.5 units & glows bright gold
  blownOut?: boolean;
  timeSec: number;
}> = ({ position, litCount, flameBoost = 0, blownOut = false, timeSec }) => {
  const activeFlames = blownOut ? 0 : litCount;
  return (
    <group position={position}>
      {/* Ceramic Plate */}
      <mesh position={[0, 0.04, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.56, 0.50, 0.08, 24]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.32} />
      </mesh>
      {/* Sponge Cake Base */}
      <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.44, 0.45, 0.38, 24]} />
        <meshStandardMaterial color="#F7D7A8" roughness={0.72} />
      </mesh>
      {/* Cream Frosting Top + Drip Rim */}
      <mesh position={[0, 0.45, 0]} castShadow>
        <cylinderGeometry args={[0.46, 0.46, 0.10, 24]} />
        <meshStandardMaterial color="#FFF7EC" roughness={0.42} />
      </mesh>
      <mesh position={[0, 0.49, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.41, 0.055, 8, 24]} />
        <meshStandardMaterial color="#FF8EC6" roughness={0.45} />
      </mesh>

      {/* 6 Candles in a Circle */}
      {Array.from({ length: 6 }).map((_, i) => {
        const ang = (i / 6) * Math.PI * 2;
        const cx = Math.cos(ang) * 0.26;
        const cz = Math.sin(ang) * 0.26;
        const isLit = i < activeFlames;
        const flick = 0.88 + 0.18 * Math.sin(timeSec * 19 + i * 2.1);
        const flameLift = flameBoost * 0.50;
        const flameScale = (1 + flameBoost * 1.15) * flick;

        return (
          <group key={i} position={[cx, 0.50, cz]}>
            <mesh position={[0, 0.13, 0]} castShadow>
              <cylinderGeometry args={[0.028, 0.030, 0.26, 10]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#60A5FA' : '#F472B6'} roughness={0.45} />
            </mesh>
            {isLit && (
              <group position={[0, 0.30 + flameLift, 0]} scale={[flameScale, flameScale * 1.35, flameScale]}>
                <mesh>
                  <octahedronGeometry args={[0.068, 1]} />
                  <meshStandardMaterial
                    color="#FFF9C4"
                    emissive={flameBoost > 0.2 ? '#FFD93D' : '#FF9F1C'}
                    emissiveIntensity={2.2 + flameBoost * 2.0}
                  />
                </mesh>
              </group>
            )}
            {/* Gentle smoke wisps when blown out */}
            {blownOut && (
              <mesh position={[Math.sin(timeSec * 4 + i) * 0.04, 0.36 + ((timeSec * 0.6 + i * 0.2) % 0.45), 0]}>
                <sphereGeometry args={[0.04, 8, 8]} />
                <meshStandardMaterial color="#CBD5E1" transparent opacity={0.45} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Warm Candlelight Point Light illuminating faces! */}
      {activeFlames > 0 && (
        <pointLight
          position={[0, 0.95 + flameBoost * 0.4, 0]}
          color="#FFD166"
          intensity={1.5 + activeFlames * 0.9 + flameBoost * 5.5}
          distance={12}
        />
      )}
    </group>
  );
};

/**
 * STORY 1 KIT: Hero Close-Up Pocket Watch (XCU in S3) ticking past the sunset mark!
 */
export const PocketWatchXCU3D: React.FC<{
  position: [number, number, number];
  /** 0 = just before sunset mark, 0.5 = hits mark, 1.0 = ticks past mark */
  handProgress: number;
  alarmFlash: boolean;
}> = ({ position, handProgress, alarmFlash }) => {
  // Sunset mark at 12 o'clock (angle 0); hand sweeps from +0.55 rad to -0.35 rad
  const handAngle = 0.55 - handProgress * 0.90;
  return (
    <group position={position}>
      {/* Brushed Gold Body */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.72, 0.72, 0.18, 32]} />
        <meshStandardMaterial color="#F5C242" emissive="#D97706" emissiveIntensity={0.25} metalness={0.75} roughness={0.22} />
      </mesh>
      {/* Top Crown Loop */}
      <mesh position={[0, 0.84, 0]}>
        <torusGeometry args={[0.16, 0.04, 10, 20]} />
        <meshStandardMaterial color="#F5C242" metalness={0.8} roughness={0.22} />
      </mesh>
      {/* Cream Dial */}
      <mesh position={[0, 0, 0.095]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.60, 0.60, 0.02, 32]} />
        <meshStandardMaterial color="#FFFDF5" roughness={0.35} />
      </mesh>
      {/* Sunset Danger Wedge (Orange/Red Arc at top!) */}
      <mesh position={[0, 0.46, 0.112]}>
        <boxGeometry args={[0.20, 0.14, 0.015]} />
        <meshStandardMaterial
          color={alarmFlash ? '#FF3B30' : '#FF7A00'}
          emissive={alarmFlash ? '#FF3B30' : '#FF7A00'}
          emissiveIntensity={alarmFlash ? 2.4 : 0.9}
        />
      </mesh>
      {/* Hour Tick Marks */}
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.sin(a) * 0.49, Math.cos(a) * 0.49, 0.112]} rotation={[0, 0, -a]}>
            <boxGeometry args={[0.032, 0.09, 0.01]} />
            <meshStandardMaterial color={i === 0 ? '#E11D48' : '#1E293B'} />
          </mesh>
        );
      })}
      {/* Sweeping Hand */}
      <group position={[0, 0, 0.122]} rotation={[0, 0, handAngle]}>
        <mesh position={[0, 0.22, 0]}>
          <boxGeometry args={[0.042, 0.46, 0.016]} />
          <meshStandardMaterial color="#E11D48" emissive="#E11D48" emissiveIntensity={alarmFlash ? 1.5 : 0.2} />
        </mesh>
      </group>
      {/* Center Pin */}
      <mesh position={[0, 0, 0.135]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.055, 0.055, 0.03, 14]} />
        <meshStandardMaterial color="#181C24" />
      </mesh>
    </group>
  );
};

/**
 * STORY 1 KIT: Bus Stop Sign Prop
 */
export const BusStopSign3D: React.FC<{ position: [number, number, number]; rotationY?: number }> = ({
  position,
  rotationY = 0,
}) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[0, 1.55, 0]} castShadow>
      <cylinderGeometry args={[0.06, 0.06, 3.1, 10]} />
      <meshStandardMaterial color="#475569" metalness={0.5} roughness={0.45} />
    </mesh>
    <mesh position={[0, 2.82, 0.04]} castShadow>
      <boxGeometry args={[0.72, 0.92, 0.08]} />
      <meshStandardMaterial color="#1D4ED8" roughness={0.4} />
    </mesh>
    <mesh position={[0, 2.94, 0.09]}>
      <boxGeometry args={[0.52, 0.38, 0.03]} />
      <meshStandardMaterial color="#FFD93D" />
    </mesh>
    <mesh position={[0, 2.55, 0.09]}>
      <boxGeometry args={[0.54, 0.16, 0.03]} />
      <meshStandardMaterial color="#FFFFFF" />
    </mesh>
  </group>
);

/**
 * STORY 2 KIT: Tall 3-Layer Cake + Suspended Flour Puffs!
 */
export const TieredCake3D: React.FC<{
  position: [number, number, number];
  tiltZ?: number;
  showFlourPuffs?: boolean;
}> = ({ position, tiltZ = 0, showFlourPuffs = false }) => (
  <group position={position} rotation={[0, 0, tiltZ]}>
    <mesh position={[0, 0.04, 0]} castShadow>
      <cylinderGeometry args={[0.58, 0.54, 0.08, 22]} />
      <meshStandardMaterial color="#F1F5F9" roughness={0.35} />
    </mesh>
    {/* Layer 1 */}
    <mesh position={[0, 0.26, 0]} castShadow>
      <cylinderGeometry args={[0.48, 0.50, 0.36, 22]} />
      <meshStandardMaterial color="#FFF3E0" roughness={0.5} />
    </mesh>
    <mesh position={[0, 0.44, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.47, 0.055, 8, 22]} />
      <meshStandardMaterial color="#FF7AC6" roughness={0.4} />
    </mesh>
    {/* Layer 2 */}
    <mesh position={[0, 0.62, 0]} castShadow>
      <cylinderGeometry args={[0.36, 0.38, 0.34, 22]} />
      <meshStandardMaterial color="#FFD6E8" roughness={0.5} />
    </mesh>
    {/* Layer 3 */}
    <mesh position={[0, 0.94, 0]} castShadow>
      <cylinderGeometry args={[0.25, 0.27, 0.30, 20]} />
      <meshStandardMaterial color="#FFF8EC" roughness={0.45} />
    </mesh>
    {/* Cherry on top */}
    <mesh position={[0, 1.15, 0]}>
      <sphereGeometry args={[0.08, 12, 10]} />
      <meshStandardMaterial color="#E11D48" roughness={0.25} />
    </mesh>
    {/* Frozen mid-air flour puffs! */}
    {showFlourPuffs &&
      [
        [-0.75, 0.65, 0.25, 0.22],
        [0.82, 0.85, 0.15, 0.18],
        [-0.45, 1.25, -0.2, 0.16],
        [0.62, 0.22, 0.38, 0.20],
        [-0.95, 0.15, -0.15, 0.15],
        [0.25, 1.42, 0.22, 0.13],
      ].map(([fx, fy, fz, fr], i) => (
        <mesh key={i} position={[fx, fy, fz]}>
          <dodecahedronGeometry args={[fr, 1]} />
          <meshStandardMaterial color="#FFFFFF" transparent opacity={0.82} roughness={0.95} />
        </mesh>
      ))}
  </group>
);

/**
 * STORY 2 KIT: 30 Warm Golden Dust Motes floating in frozen golden-hour air
 */
export const GoldenDustMotes3D: React.FC<{ frozen?: boolean; timeSec: number }> = ({
  frozen = true,
  timeSec,
}) => (
  <group>
    {Array.from({ length: 30 }).map((_, i) => {
      const a = i * 2.399;
      const r = 1.2 + (i % 7) * 0.72;
      const t = frozen ? 0 : timeSec * 0.45;
      const x = Math.cos(a) * r + Math.sin(t + i) * 0.18;
      const y = 0.6 + ((i * 0.37) % 3.6) + Math.cos(t * 0.8 + i) * 0.12;
      const z = Math.sin(a) * r;
      return (
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[0.055 + (i % 3) * 0.02, 8, 8]} />
          <meshStandardMaterial color="#FFF7CC" emissive="#FFD93D" emissiveIntensity={2.0} />
        </mesh>
      );
    })}
  </group>
);

/**
 * STORY 3 KIT: Float Cloud Puffs at feet + High-Altitude Clouds around Kid at y=8
 */
export const FloatCloudPuffs3D: React.FC<{
  position: [number, number, number];
  highAltitude?: boolean;
  timeSec: number;
}> = ({ position, highAltitude = false, timeSec }) => (
  <group position={position}>
    {[0, 1, 2, 3, 4].map((i) => {
      const a = (i / 5) * Math.PI * 2 + timeSec * 1.4;
      const r = 0.42 + Math.sin(timeSec * 3 + i) * 0.1;
      const y = -0.18 - ((timeSec * 0.7 + i * 0.2) % 0.65);
      return (
        <mesh key={i} position={[Math.cos(a) * r, y, Math.sin(a) * r]}>
          <dodecahedronGeometry args={[0.16, 1]} />
          <meshStandardMaterial color="#FFFFFF" transparent opacity={0.75} roughness={0.95} />
        </mesh>
      );
    })}
    {highAltitude &&
      [
        [-1.8, 0.3, -0.8, 1.0],
        [1.9, -0.4, -0.5, 0.85],
        [0.2, -1.0, -1.6, 1.1],
      ].map(([cx, cy, cz, cs], ci) => (
        <group key={`alt_${ci}`} position={[cx + Math.sin(timeSec * 0.6 + ci) * 0.25, cy, cz]} scale={[cs, cs * 0.55, cs]}>
          <mesh>
            <sphereGeometry args={[0.9, 12, 10]} />
            <meshStandardMaterial color="#F8FAFC" transparent opacity={0.86} roughness={0.95} />
          </mesh>
          <mesh position={[-0.7, -0.15, 0]}>
            <sphereGeometry args={[0.65, 10, 8]} />
            <meshStandardMaterial color="#F1F5F9" transparent opacity={0.82} roughness={0.95} />
          </mesh>
          <mesh position={[0.7, -0.15, 0]}>
            <sphereGeometry args={[0.65, 10, 8]} />
            <meshStandardMaterial color="#F1F5F9" transparent opacity={0.82} roughness={0.95} />
          </mesh>
        </group>
      ))}
  </group>
);

/**
 * STORY 3 KIT: Cracked Ground Crater Ring (radius 1.0) that heals & fills with green grass!
 */
export const CrackedCrater3D: React.FC<{
  position: [number, number, number];
  /** 0 = deep dark cracked crater, 1 = healed lush green grass */
  healProgress: number;
}> = ({ position, healProgress }) => {
  const h = clamp01(healProgress);
  return (
    <group position={position}>
      {/* Crater Rim */}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.55, 1.08, 20]} />
        <meshStandardMaterial
          color={h > 0.5 ? '#5A8F42' : '#57534E'}
          roughness={0.92}
          transparent
          opacity={1 - h * 0.75}
        />
      </mesh>
      {/* Dark Center Depression */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.62, 18]} />
        <meshStandardMaterial color={h > 0.6 ? '#4C7A3D' : '#292524'} roughness={0.95} />
      </mesh>
      {/* Radial Crack Lines */}
      {h < 0.85 &&
        Array.from({ length: 8 }).map((_, i) => {
          const a = (i / 8) * Math.PI * 2 + 0.2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.78, 0.04, Math.sin(a) * 0.78]} rotation={[0, -a, 0]}>
              <boxGeometry args={[0.68 * (1 - h), 0.03, 0.06]} />
              <meshStandardMaterial color="#1C1917" />
            </mesh>
          );
        })}
      {/* Healing Grass Sprouts */}
      {h > 0.15 &&
        Array.from({ length: 12 }).map((_, i) => {
          const a = (i / 12) * Math.PI * 2;
          const r = 0.25 + (i % 3) * 0.26;
          return (
            <mesh key={`g_${i}`} position={[Math.cos(a) * r, 0.12 * h, Math.sin(a) * r]}>
              <coneGeometry args={[0.08, 0.28 * h, 4]} />
              <meshStandardMaterial color="#65A30D" emissive="#4ADE80" emissiveIntensity={0.25 * (1 - h)} />
            </mesh>
          );
        })}
    </group>
  );
};

/**
 * STORY 3 KIT: Empty "Harold's Chair" beside Grandma's bench (glows warmly in S6!)
 */
export const HaroldsChair3D: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  glowPulse?: number; // 0..1
}> = ({ position, rotationY = 0, glowPulse = 0 }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {/* Seat */}
    <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.92, 0.12, 0.82]} />
      <meshStandardMaterial
        color="#8B5E3C"
        emissive="#FFE169"
        emissiveIntensity={glowPulse * 1.1}
        roughness={0.8}
      />
    </mesh>
    {/* Backrest */}
    <mesh position={[0, 0.96, -0.35]} castShadow>
      <boxGeometry args={[0.92, 0.88, 0.12]} />
      <meshStandardMaterial
        color="#7C5234"
        emissive="#FFE169"
        emissiveIntensity={glowPulse * 1.1}
        roughness={0.8}
      />
    </mesh>
    {/* Armrests */}
    {[-0.44, 0.44].map((ax, i) => (
      <mesh key={i} position={[ax, 0.68, 0]} castShadow>
        <boxGeometry args={[0.10, 0.10, 0.78]} />
        <meshStandardMaterial color="#7C5234" emissive="#FFE169" emissiveIntensity={glowPulse * 0.9} />
      </mesh>
    ))}
    {/* 4 Legs */}
    {[-0.38, 0.38].map((lx, i) =>
      [-0.32, 0.32].map((lz, j) => (
        <mesh key={`${i}_${j}`} position={[lx, 0.24, lz]} castShadow>
          <boxGeometry args={[0.10, 0.48, 0.10]} />
          <meshStandardMaterial color="#5E3D26" />
        </mesh>
      ))
    )}
    {/* Warm Brass Plaque */}
    <mesh position={[0, 1.05, -0.28]}>
      <boxGeometry args={[0.42, 0.12, 0.03]} />
      <meshStandardMaterial color="#FFD166" emissive="#FFE169" emissiveIntensity={0.4 + glowPulse * 2.0} metalness={0.6} />
    </mesh>
    {glowPulse > 0.05 && <pointLight position={[0, 1.2, 0.2]} color="#FFE169" intensity={glowPulse * 5.0} distance={7} />}
  </group>
);

/**
 * STORY 3 KIT: 150 Pastel Flower-Petal Field + 100 Swirling Rising Petals
 */
export const FlowerPetalField3D: React.FC<{
  center: [number, number, number];
  spreadProgress: number; // 0..1
  swirlProgress: number; // 0..1
  timeSec: number;
}> = ({ center, spreadProgress, swirlProgress, timeSec }) => {
  const colors = ['#FFB7D5', '#FDE68A', '#DDD6FE', '#FBCFE8', '#FED7AA', '#BBF7D0'];
  const sp = clamp01(spreadProgress);
  const sw = clamp01(swirlProgress);
  return (
    <group position={center}>
      {/* 150 Floor Petals */}
      {sp > 0.01 &&
        Array.from({ length: 150 }).map((_, i) => {
          const a = i * 2.39996;
          const r = Math.sqrt(i / 150) * 8.5 * sp;
          return (
            <mesh
              key={`f_${i}`}
              position={[Math.cos(a) * r, 0.035 + (i % 3) * 0.008, Math.sin(a) * r]}
              rotation={[-Math.PI / 2, 0, i * 0.7]}
            >
              <boxGeometry args={[0.24, 0.16, 0.025]} />
              <meshStandardMaterial color={colors[i % colors.length]} roughness={0.65} />
            </mesh>
          );
        })}
      {/* 100 Rising Swirling Petals */}
      {sw > 0.01 &&
        Array.from({ length: 100 }).map((_, i) => {
          const a = (i / 100) * Math.PI * 2 * 3 + timeSec * (0.9 + (i % 3) * 0.25);
          const r = 1.0 + (i % 10) * 0.35;
          const y = 0.15 + ((sw * 3.8 + (i % 12) * 0.32) % 4.2);
          return (
            <mesh
              key={`s_${i}`}
              position={[Math.cos(a) * r, y, Math.sin(a) * r]}
              rotation={[timeSec * 2 + i, timeSec * 1.4 + i, i]}
            >
              <boxGeometry args={[0.18, 0.03, 0.12]} />
              <meshStandardMaterial
                color={colors[i % colors.length]}
                emissive={colors[i % colors.length]}
                emissiveIntensity={0.35}
              />
            </mesh>
          );
        })}
    </group>
  );
};

/**
 * STORY 3 KIT: Slow-motion glowing blue teardrops that drift slightly UP then curl downward!
 */
export const SlowMoTears3D: React.FC<{
  origin: [number, number, number];
  progress: number; // 0..1 slow motion progress
}> = ({ origin, progress }) => {
  const p = clamp01(progress);
  if (p <= 0.01) return null;
  return (
    <group position={origin}>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const localP = clamp01((p * 1.4 - i * 0.12));
        if (localP <= 0.01) return null;
        // Parabolic curve: drifts UP first (+0.45) then curls gently down!
        const y = localP * 1.15 - localP * localP * 1.65;
        const x = (i % 2 === 0 ? -1 : 1) * (0.22 + localP * 0.38 + (i % 3) * 0.08);
        const z = 0.28 + localP * 0.18;
        return (
          <mesh key={i} position={[x, y, z]} scale={[1, 1.45, 1]}>
            <sphereGeometry args={[0.065, 10, 8]} />
            <meshStandardMaterial
              color="#7DD3FC"
              emissive="#38BDF8"
              emissiveIntensity={1.6}
              transparent
              opacity={0.9 * (1 - localP * 0.35)}
            />
          </mesh>
        );
      })}
    </group>
  );
};

/**
 * STORY 4 KIT: Deflated Balloon tied to park bench
 */
export const DeflatedBalloon3D: React.FC<{ position: [number, number, number]; timeSec: number }> = ({
  position,
  timeSec,
}) => (
  <group position={position}>
    {/* Thin string drooping down */}
    <mesh position={[0.06, -0.18, 0.08]} rotation={[0.3, 0, -0.25]}>
      <cylinderGeometry args={[0.01, 0.01, 0.55, 6]} />
      <meshStandardMaterial color="#E2E8F0" />
    </mesh>
    {/* Wrinkled half-deflated red balloon hanging sadly */}
    <group position={[0.14, -0.45, 0.14]} rotation={[0.25, Math.sin(timeSec * 1.6) * 0.15, 0.35]}>
      <mesh scale={[0.85, 1.15, 0.55]} castShadow>
        <dodecahedronGeometry args={[0.22, 1]} />
        <meshStandardMaterial color="#DC2626" roughness={0.62} />
      </mesh>
    </group>
  </group>
);

/**
 * STORY 4 KIT: Independent Living Shadow Silhouette + Sticky Peel Tether + Flapping Shadow-Puppet Bird + Return Glow Ring
 */
export const IndependentShadow3D: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  mode: 'peel' | 'walk' | 'sit_comfort' | 'puppet_bird' | 'nod' | 'shake_no' | 'smile_stand' | 'slide_return';
  /** Sticky elastic stretch from Milo's heels when mode === 'peel' (0..1) */
  peelStretch?: number;
  /** Golden click ring expansion when returning to feet (0..1) */
  clickRing?: number;
  /** Optional glowing soft smile eyes */
  smiling?: boolean;
  timeSec: number;
}> = ({
  position,
  rotationY = 0,
  mode,
  peelStretch = 0,
  clickRing = 0,
  smiling = false,
  timeSec,
}) => {
  const walkSwing = mode === 'walk' ? Math.sin(timeSec * 12) * 0.28 : 0;
  const nodOff = mode === 'nod' ? Math.sin(timeSec * 11) * 0.12 : 0;
  const shakeOff = mode === 'shake_no' ? Math.sin(timeSec * 15) * 0.14 : 0;
  const birdFlap = Math.sin(timeSec * 14) * 0.55;

  return (
    <group position={[position[0], 0.032, position[2]]} rotation={[0, rotationY, 0]}>
      {/* Sticky rubbery tether while peeling off Milo's heels */}
      {mode === 'peel' && peelStretch > 0.02 && (
        <mesh position={[0, 0.002, -0.6 * peelStretch]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.38 * (1 - peelStretch * 0.55), 1.35 * peelStretch]} />
          <meshBasicMaterial color="#07090F" transparent opacity={0.85 * (1 - peelStretch * 0.3)} depthWrite={false} />
        </mesh>
      )}

      {/* Flat Dark Silhouette Body (85% opacity, headphone silhouette outline!) */}
      <group rotation={[-Math.PI / 2, 0, 0]}>
        {/* Torso */}
        <mesh position={[0, 0, 0]}>
          <planeGeometry args={[0.84, 1.04]} />
          <meshBasicMaterial color="#07090F" transparent opacity={0.86} depthWrite={false} />
        </mesh>
        {/* Head + subtle headphone earcups silhouette */}
        <group position={[shakeOff, 0.78 + nodOff, 0.003]}>
          <mesh>
            <circleGeometry args={[0.34, 18]} />
            <meshBasicMaterial color="#07090F" transparent opacity={0.88} depthWrite={false} />
          </mesh>
          <mesh position={[-0.33, -0.18, 0]}>
            <circleGeometry args={[0.11, 10]} />
            <meshBasicMaterial color="#07090F" transparent opacity={0.88} depthWrite={false} />
          </mesh>
          <mesh position={[0.33, -0.18, 0]}>
            <circleGeometry args={[0.11, 10]} />
            <meshBasicMaterial color="#07090F" transparent opacity={0.88} depthWrite={false} />
          </mesh>
          {/* Warm soft eyes/smile when comforting or smiling */}
          {(smiling || mode === 'smile_stand' || mode === 'nod' || mode === 'shake_no') && (
            <>
              <mesh position={[-0.11, 0.05, 0.004]}>
                <circleGeometry args={[0.045, 10]} />
                <meshBasicMaterial color="#FFF3C4" />
              </mesh>
              <mesh position={[0.11, 0.05, 0.004]}>
                <circleGeometry args={[0.045, 10]} />
                <meshBasicMaterial color="#FFF3C4" />
              </mesh>
            </>
          )}
        </group>

        {/* Left & Right Arms (comfort arm extends toward Kid!) */}
        <mesh
          position={[mode === 'sit_comfort' ? -0.68 : -0.54, mode === 'sit_comfort' ? 0.25 : 0.12, 0.001]}
          rotation={[0, 0, mode === 'sit_comfort' ? 0.55 : 0.12]}
        >
          <planeGeometry args={[0.28, mode === 'sit_comfort' ? 0.95 : 0.76]} />
          <meshBasicMaterial color="#07090F" transparent opacity={0.85} depthWrite={false} />
        </mesh>
        <mesh position={[0.54, 0.12, 0.001]} rotation={[0, 0, -0.12]}>
          <planeGeometry args={[0.28, 0.76]} />
          <meshBasicMaterial color="#07090F" transparent opacity={0.85} depthWrite={false} />
        </mesh>

        {/* Legs */}
        <mesh position={[-0.22, -0.78 + walkSwing, 0.001]}>
          <planeGeometry args={[0.28, 0.64]} />
          <meshBasicMaterial color="#07090F" transparent opacity={0.85} depthWrite={false} />
        </mesh>
        <mesh position={[0.22, -0.78 - walkSwing, 0.001]}>
          <planeGeometry args={[0.28, 0.64]} />
          <meshBasicMaterial color="#07090F" transparent opacity={0.85} depthWrite={false} />
        </mesh>
      </group>

      {/* Flapping Shadow-Puppet Bird on the ground (Ep4 S4!) */}
      {mode === 'puppet_bird' && (
        <group position={[-0.85, 0.008, 1.15]} rotation={[-Math.PI / 2, 0, 0.2]}>
          {/* Bird Body */}
          <mesh>
            <circleGeometry args={[0.24, 14]} />
            <meshBasicMaterial color="#06080E" transparent opacity={0.9} depthWrite={false} />
          </mesh>
          {/* Beak */}
          <mesh position={[0.28, 0.04, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <coneGeometry args={[0.09, 0.22, 3]} />
            <meshBasicMaterial color="#06080E" transparent opacity={0.9} depthWrite={false} />
          </mesh>
          {/* Flapping Wings */}
          <mesh position={[-0.08, 0.28 + birdFlap * 0.18, 0.002]} rotation={[0, 0, 0.35 + birdFlap]}>
            <planeGeometry args={[0.56, 0.28]} />
            <meshBasicMaterial color="#06080E" transparent opacity={0.9} depthWrite={false} />
          </mesh>
          <mesh position={[-0.08, -0.28 - birdFlap * 0.18, 0.002]} rotation={[0, 0, -0.35 - birdFlap]}>
            <planeGeometry args={[0.56, 0.28]} />
            <meshBasicMaterial color="#06080E" transparent opacity={0.9} depthWrite={false} />
          </mesh>
        </group>
      )}

      {/* Warm Golden Click Glow Ring on Shadow Return! */}
      {clickRing > 0.01 && clickRing < 1 && (
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.45 + clickRing * 1.15, 0.62 + clickRing * 1.25, 32]} />
          <meshStandardMaterial
            color="#FFE169"
            emissive="#FFD93D"
            emissiveIntensity={2.0}
            transparent
            opacity={(1 - clickRing) * 0.95}
          />
        </mesh>
      )}
    </group>
  );
};

/**
 * STORY 4 KIT: Viewer's Shadow creeping from the bottom of the frame toward the bench (Ep4 S7!)
 */
export const ViewerShadow3D: React.FC<{
  /** 0 = off-frame near camera, 1 = reaches right up to the bench! */
  reachProgress: number;
  startZ: number;
  targetZ: number;
}> = ({ reachProgress, startZ, targetZ }) => {
  const p = clamp01(reachProgress);
  if (p <= 0.01) return null;
  const zTip = startZ + (targetZ - startZ) * p;
  const len = Math.max(0.5, Math.abs(startZ - zTip));
  const midZ = (startZ + zTip) * 0.5;
  return (
    <group position={[0, 0.036, 0]}>
      {/* Shoulders / Torso stretching forward */}
      <mesh position={[0, 0, midZ + len * 0.15]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.55, len * 0.85]} />
        <meshBasicMaterial color="#05070C" transparent opacity={0.84} depthWrite={false} />
      </mesh>
      {/* Head silhouette reaching toward the bench */}
      <mesh position={[0, 0.002, zTip]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.56, 20]} />
        <meshBasicMaterial color="#05070C" transparent opacity={0.86} depthWrite={false} />
      </mesh>
    </group>
  );
};
