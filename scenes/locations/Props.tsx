import React, { useMemo } from 'react';
import * as THREE from 'three';
import { PIPELINE_CONFIG, type TimeOfDay } from '../../config/config';
import { getWorldTexture } from '../lib/worldTextures';

const signTextureCache = new Map<string, THREE.CanvasTexture>();

export function getSignTexture(
  title: string,
  subtitle: string,
  bgColor: string,
  textColor: string,
  borderColor = '#1E222B'
): THREE.CanvasTexture {
  const key = `${title}|${subtitle}|${bgColor}|${textColor}|${borderColor}`;
  const cached = signTextureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 1024, 384);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 22;
  ctx.strokeRect(14, 14, 996, 356);

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 108px Arial, sans-serif';
  ctx.fillText(title, 512, subtitle ? 150 : 196, 920);

  if (subtitle) {
    ctx.font = '700 54px Arial, sans-serif';
    ctx.fillStyle = textColor;
    ctx.globalAlpha = 0.88;
    ctx.fillText(subtitle, 512, 274, 900);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  signTextureCache.set(key, tex);
  return tex;
}

export const SceneLighting: React.FC<{
  timeOfDay: TimeOfDay;
  rimOverride?: string;
  isInterior?: boolean;
}> = ({ timeOfDay, rimOverride, isInterior = false }) => {
  const preset = PIPELINE_CONFIG.lightingPresets[timeOfDay];
  const rimCol = rimOverride ?? preset.rimColor;

  return (
    <>
      {!isInterior && <color attach="background" args={[preset.skyBottom]} />}
      {!isInterior && <fog attach="fog" args={[preset.fogColor, preset.fogNear, preset.fogFar]} />}
      <ambientLight color={preset.ambientColor} intensity={isInterior ? 0.95 : preset.ambientIntensity} />
      <hemisphereLight
        args={[preset.hemisphereSky, preset.hemisphereGround, isInterior ? 0.65 : 0.9]}
      />
      <directionalLight
        position={preset.sunPosition}
        color={preset.sunColor}
        intensity={isInterior ? 1.45 : preset.sunIntensity}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
      />
      <directionalLight
        position={[-preset.sunPosition[0] * 0.7, 10, -preset.sunPosition[2] * 0.8]}
        color={rimCol}
        intensity={preset.rimIntensity}
      />
    </>
  );
};

export const SkyBackdrop: React.FC<{ timeOfDay: TimeOfDay; includeHills?: boolean }> = ({
  timeOfDay,
  includeHills = true,
}) => {
  const preset = PIPELINE_CONFIG.lightingPresets[timeOfDay];

  const skyTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, preset.skyTop);
    grad.addColorStop(0.65, preset.skyBottom);
    grad.addColorStop(1, preset.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 512);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [preset.skyTop, preset.skyBottom]);

  return (
    <group>
      {/* Large sky dome with smooth vertical gradient matching ref-01 / ref-04 / ref-16 */}
      <mesh>
        <sphereGeometry args={[85, 24, 16]} />
        <meshBasicMaterial map={skyTexture} side={THREE.BackSide} fog={false} />
      </mesh>

      {/* Puffy flat-bottom toy clouds (matches ref-01!) */}
      {timeOfDay !== 'night' && (
        <group position={[0, 20, -34]}>
          {[
            [-18, 4, -6, 1.3],
            [-4, 8, -10, 1.1],
            [14, 5, -4, 1.4],
            [24, 10, -14, 1.0],
            [-26, 9, -12, 0.95],
          ].map(([x, y, z, s], idx) => (
            <group key={idx} position={[x, y, z]} scale={[s, s * 0.52, s]}>
              <mesh>
                <sphereGeometry args={[2.6, 12, 10]} />
                <meshStandardMaterial color={timeOfDay === 'sunset' ? '#F2D8C4' : '#EFF3F7'} roughness={0.95} fog={false} />
              </mesh>
              <mesh position={[-2.1, -0.3, 0]}>
                <sphereGeometry args={[1.9, 10, 8]} />
                <meshStandardMaterial color={timeOfDay === 'sunset' ? '#EBCBB4' : '#E7ECF2'} roughness={0.95} fog={false} />
              </mesh>
              <mesh position={[2.2, -0.25, 0]}>
                <sphereGeometry args={[2.0, 10, 8]} />
                <meshStandardMaterial color={timeOfDay === 'sunset' ? '#EBCBB4' : '#E7ECF2'} roughness={0.95} fog={false} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Stars & glowing moon for night preset */}
      {timeOfDay === 'night' && (
        <group>
          <mesh position={[-18, 28, -48]}>
            <sphereGeometry args={[3.2, 16, 16]} />
            <meshBasicMaterial color="#FFF6D6" fog={false} />
          </mesh>
          {[
            [-28, 32, -52], [-10, 38, -50], [8, 35, -52], [22, 30, -48],
            [-34, 24, -44], [30, 26, -45], [0, 40, -54], [15, 22, -46],
          ].map(([x, y, z], i) => (
            <mesh key={i} position={[x, y, z]}>
              <octahedronGeometry args={[0.35, 0]} />
              <meshBasicMaterial color="#FFFBEB" fog={false} />
            </mesh>
          ))}
        </group>
      )}

      {/* Rolling mossy green horizon hills (matches ref-01 / ref-15!) */}
      {includeHills && (
        <group>
          {[
            [-26, -4, -46, 26, 14, 18],
            [4, -5, -52, 32, 16, 20],
            [32, -4, -44, 24, 13, 18],
            [-42, -5, -18, 22, 11, 24],
            [44, -5, -14, 24, 12, 24],
          ].map(([x, y, z, sx, sy, sz], i) => (
            <mesh key={i} position={[x, y, z]} scale={[sx, sy, sz]}>
              <sphereGeometry args={[1, 18, 12]} />
              <meshStandardMaterial
                color={timeOfDay === 'night' ? '#233827' : '#4C7A3D'}
                roughness={0.92}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};

export const StreetLamp: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  lit?: boolean;
}> = ({ position, rotationY = 0, lit = false }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {/* Vertical charcoal post */}
    <mesh position={[0, 2.3, 0]} castShadow>
      <boxGeometry args={[0.18, 4.6, 0.18]} />
      <meshStandardMaterial color="#22252A" roughness={0.65} />
    </mesh>
    {/* Horizontal L-arm */}
    <mesh position={[0.52, 4.5, 0]} castShadow>
      <boxGeometry args={[1.15, 0.16, 0.16]} />
      <meshStandardMaterial color="#22252A" roughness={0.65} />
    </mesh>
    {/* Cream lamp housing (matches ref-01 & ref-15!) */}
    <mesh position={[1.05, 4.46, 0]} castShadow>
      <boxGeometry args={[0.52, 0.24, 0.42]} />
      <meshStandardMaterial color="#DED3A8" roughness={0.7} />
    </mesh>
    {/* Warm glowing bulb */}
    <mesh position={[1.05, 4.28, 0]}>
      <sphereGeometry args={[0.18, 10, 8]} />
      <meshStandardMaterial
        color="#FFF9E0"
        emissive="#FFE89E"
        emissiveIntensity={lit ? 2.2 : 0.45}
      />
    </mesh>
    {lit && <pointLight position={[1.05, 3.9, 0]} color="#FFE09A" intensity={5.5} distance={11} />}
  </group>
);

export const BlockyTree: React.FC<{
  position: [number, number, number];
  variant?: 'leafy' | 'pine' | 'autumn';
  scale?: number;
}> = ({ position, variant = 'leafy', scale = 1 }) => (
  <group position={position} scale={[scale, scale, scale]}>
    <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.26, 0.34, 2.3, 10]} />
      <meshStandardMaterial color="#7A5B43" roughness={0.88} />
    </mesh>
    {variant === 'pine' ? (
      <>
        <mesh position={[0, 2.1, 0]} castShadow>
          <coneGeometry args={[1.25, 1.8, 8]} />
          <meshStandardMaterial color="#2F6347" roughness={0.85} />
        </mesh>
        <mesh position={[0, 3.05, 0]} castShadow>
          <coneGeometry args={[0.98, 1.6, 8]} />
          <meshStandardMaterial color="#34704F" roughness={0.85} />
        </mesh>
        <mesh position={[0, 3.9, 0]} castShadow>
          <coneGeometry args={[0.66, 1.3, 8]} />
          <meshStandardMaterial color="#3B7D58" roughness={0.85} />
        </mesh>
      </>
    ) : (
      <>
        <mesh position={[0, 2.95, 0]} castShadow>
          <dodecahedronGeometry args={[1.18, 1]} />
          <meshStandardMaterial
            color={variant === 'autumn' ? '#C77838' : '#5A8F42'}
            roughness={0.84}
          />
        </mesh>
        <mesh position={[0.62, 2.6, 0.3]} castShadow>
          <dodecahedronGeometry args={[0.78, 1]} />
          <meshStandardMaterial
            color={variant === 'autumn' ? '#D68942' : '#4E8238'}
            roughness={0.84}
          />
        </mesh>
        <mesh position={[-0.58, 2.65, -0.25]} castShadow>
          <dodecahedronGeometry args={[0.82, 1]} />
          <meshStandardMaterial
            color={variant === 'autumn' ? '#B96A2E' : '#659B4A'}
            roughness={0.84}
          />
        </mesh>
      </>
    )}
  </group>
);

export const ParkBench: React.FC<{
  position: [number, number, number];
  rotationY?: number;
}> = ({ position, rotationY = 0 }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.0, 0.14, 0.68]} />
      <meshStandardMaterial color="#7C563B" roughness={0.82} />
    </mesh>
    <mesh position={[0, 0.88, -0.28]} rotation={[-0.14, 0, 0]} castShadow>
      <boxGeometry args={[2.0, 0.56, 0.12]} />
      <meshStandardMaterial color="#6F4B32" roughness={0.82} />
    </mesh>
    {[-0.76, 0.76].map((x, idx) => (
      <mesh key={idx} position={[x, 0.24, 0]} castShadow>
        <boxGeometry args={[0.16, 0.48, 0.62]} />
        <meshStandardMaterial color="#25282F" roughness={0.65} />
      </mesh>
    ))}
  </group>
);

export const BlockyHouse: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  wallColor?: string;
  roofColor?: string;
  width?: number;
  height?: number;
  depth?: number;
  windowsLit?: boolean;
}> = ({
  position,
  rotationY = 0,
  wallColor = '#9E533B',
  roofColor = '#2E353E',
  width = 5.4,
  height = 4.2,
  depth = 4.8,
  windowsLit = false,
}) => {
  const brickTex = useMemo(() => getWorldTexture('brick', wallColor, 3, 2), [wallColor]);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Stone Foundation Plinth */}
      <mesh position={[0, 0.22, 0]} receiveShadow castShadow>
        <boxGeometry args={[width + 0.16, 0.44, depth + 0.16]} />
        <meshStandardMaterial color="#7F8792" roughness={0.88} />
      </mesh>
      {/* Main textured brick house body */}
      <mesh position={[0, height / 2 + 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial map={brickTex} roughness={0.84} />
      </mesh>
      {/* Crisp white roofline fascia trim */}
      <mesh position={[0, height + 0.14, 0]} castShadow>
        <boxGeometry args={[width + 0.36, 0.18, depth + 0.36]} />
        <meshStandardMaterial color="#EDEFF3" roughness={0.68} />
      </mesh>
      {/* Pitched roof */}
      <mesh position={[0, height + 1.22, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[Math.max(width, depth) * 0.80, 2.35, 4]} />
        <meshStandardMaterial color={roofColor} roughness={0.76} />
      </mesh>
      {/* Chimney */}
      <mesh position={[width * 0.28, height + 1.5, -depth * 0.15]} castShadow>
        <boxGeometry args={[0.68, 1.65, 0.68]} />
        <meshStandardMaterial color="#7D3B32" roughness={0.86} />
      </mesh>
      {/* Front Porch Step & Door with Handle */}
      <mesh position={[0, 0.12, depth / 2 + 0.42]} receiveShadow castShadow>
        <boxGeometry args={[1.65, 0.24, 0.78]} />
        <meshStandardMaterial color="#B9C1CA" roughness={0.82} />
      </mesh>
      <mesh position={[0, 1.24, depth / 2 + 0.05]}>
        <boxGeometry args={[1.18, 2.2, 0.10]} />
        <meshStandardMaterial color="#EAECEF" roughness={0.72} />
      </mesh>
      <mesh position={[0, 1.22, depth / 2 + 0.08]}>
        <boxGeometry args={[1.00, 2.04, 0.09]} />
        <meshStandardMaterial color="#593B28" roughness={0.76} />
      </mesh>
      <mesh position={[0.32, 1.18, depth / 2 + 0.15]}>
        <sphereGeometry args={[0.06, 8, 8]} />
        <meshStandardMaterial color="#F2C94C" metalness={0.5} roughness={0.35} />
      </mesh>
      {/* Framed Mullioned Windows + Flower Boxes */}
      {[-width * 0.29, width * 0.29].map((wx, i) => (
        <group key={i} position={[wx, height * 0.58, depth / 2 + 0.06]}>
          <mesh>
            <boxGeometry args={[1.22, 1.26, 0.09]} />
            <meshStandardMaterial color="#ECEFF4" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0, 0.03]}>
            <boxGeometry args={[0.98, 1.02, 0.05]} />
            <meshStandardMaterial
              color={windowsLit ? '#FFE599' : '#7BA6C9'}
              emissive={windowsLit ? '#FFC95C' : '#000000'}
              emissiveIntensity={windowsLit ? 1.15 : 0}
              roughness={0.32}
            />
          </mesh>
          {/* Crossbar muntins */}
          <mesh position={[0, 0, 0.065]}>
            <boxGeometry args={[0.07, 1.04, 0.03]} />
            <meshStandardMaterial color="#ECEFF4" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0, 0.065]}>
            <boxGeometry args={[1.00, 0.07, 0.03]} />
            <meshStandardMaterial color="#ECEFF4" roughness={0.7} />
          </mesh>
          {/* Window sill planter */}
          <mesh position={[0, -0.68, 0.12]} castShadow>
            <boxGeometry args={[1.18, 0.18, 0.24]} />
            <meshStandardMaterial color="#7C563B" roughness={0.82} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

export const BlockyCar: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  color?: string;
}> = ({ position, rotationY = 0, color = '#2F8A4F' }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {/* Chassis */}
    <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.85, 0.76, 3.5]} />
      <meshStandardMaterial color={color} roughness={0.55} />
    </mesh>
    {/* Cabin */}
    <mesh position={[0, 1.24, -0.15]} castShadow>
      <boxGeometry args={[1.55, 0.66, 1.85]} />
      <meshStandardMaterial color={color} roughness={0.55} />
    </mesh>
    {/* Windshield & Rear glass */}
    <mesh position={[0, 1.24, 0.79]}>
      <boxGeometry args={[1.38, 0.48, 0.06]} />
      <meshStandardMaterial color="#8FB8D8" roughness={0.25} />
    </mesh>
    <mesh position={[0, 1.24, -1.09]}>
      <boxGeometry args={[1.38, 0.48, 0.06]} />
      <meshStandardMaterial color="#8FB8D8" roughness={0.25} />
    </mesh>
    {/* Taillights & Headlights */}
    {[-0.62, 0.62].map((x, idx) => (
      <React.Fragment key={idx}>
        <mesh position={[x, 0.64, -1.77]}>
          <boxGeometry args={[0.38, 0.20, 0.06]} />
          <meshStandardMaterial color="#D93829" emissive="#B82018" emissiveIntensity={0.45} />
        </mesh>
        <mesh position={[x, 0.64, 1.77]}>
          <boxGeometry args={[0.38, 0.20, 0.06]} />
          <meshStandardMaterial color="#FFF6C4" emissive="#FFE169" emissiveIntensity={0.6} />
        </mesh>
      </React.Fragment>
    ))}
    {/* Wheels */}
    {[
      [-0.92, 0.34, 1.05],
      [0.92, 0.34, 1.05],
      [-0.92, 0.34, -1.05],
      [0.92, 0.34, -1.05],
    ].map(([wx, wy, wz], idx) => (
      <mesh key={idx} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.34, 0.34, 0.28, 12]} />
        <meshStandardMaterial color="#22252A" roughness={0.85} />
      </mesh>
    ))}
  </group>
);

export const PicketFenceRow: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  count?: number;
}> = ({ position, rotationY = 0, count = 8 }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {Array.from({ length: count }).map((_, i) => (
      <mesh key={i} position={[i * 0.55 - ((count - 1) * 0.55) / 2, 0.45, 0]} castShadow>
        <boxGeometry args={[0.14, 0.90, 0.08]} />
        <meshStandardMaterial color="#D4DAE0" roughness={0.8} />
      </mesh>
    ))}
    <mesh position={[0, 0.55, -0.04]}>
      <boxGeometry args={[count * 0.55, 0.09, 0.06]} />
      <meshStandardMaterial color="#C8CFD6" roughness={0.8} />
    </mesh>
  </group>
);

export const FairyStringLights: React.FC<{
  start: [number, number, number];
  end: [number, number, number];
  sag?: number;
  count?: number;
  color?: string;
}> = ({ start, end, sag = 0.65, count = 11, color = '#FFE399' }) => (
  <group>
    {Array.from({ length: count }).map((_, i) => {
      const t = i / Math.max(1, count - 1);
      const x = start[0] + (end[0] - start[0]) * t;
      const z = start[2] + (end[2] - start[2]) * t;
      const dip = 4 * t * (1 - t) * sag;
      const y = start[1] + (end[1] - start[1]) * t - dip;
      return (
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[0.10, 8, 8]} />
          <meshStandardMaterial color="#FFFDF0" emissive={color} emissiveIntensity={2.4} />
        </mesh>
      );
    })}
  </group>
);

export const AtmosphericMotes: React.FC<{
  timeSec: number;
  kind: 'fireflies' | 'sakura' | 'sunbeams';
  count?: number;
  radius?: number;
}> = ({ timeSec, kind, count = 26, radius = 9.5 }) => (
  <group>
    {Array.from({ length: count }).map((_, i) => {
      const seed = i * 1.618;
      const baseX = Math.sin(seed * 7.1) * radius;
      const baseZ = Math.cos(seed * 5.3) * radius * 0.85;
      if (kind === 'sakura') {
        // Gently fluttering pink cherry blossom petals!
        const fall = ((timeSec * 0.28 + i * 0.17) % 1.0);
        const y = 7.2 - fall * 6.8;
        const x = baseX + Math.sin(timeSec * 1.2 + i) * 0.85;
        const z = baseZ + Math.cos(timeSec * 0.9 + i) * 0.65;
        return (
          <mesh
            key={i}
            position={[x, y, z]}
            rotation={[timeSec * 1.5 + i, timeSec * 1.1 + i, timeSec * 0.8]}
          >
            <boxGeometry args={[0.16, 0.025, 0.11]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#FFB7D5' : '#FFD6E8'} emissive="#FF94C2" emissiveIntensity={0.45} />
          </mesh>
        );
      }
      // Golden fireflies or sunlit pollen motes
      const y = 0.8 + ((Math.sin(seed * 3.7) * 0.5 + 0.5) * 4.5) + Math.sin(timeSec * 1.1 + i) * 0.45;
      const x = baseX + Math.sin(timeSec * 0.7 + i * 1.3) * 0.6;
      const z = baseZ + Math.cos(timeSec * 0.6 + i * 1.7) * 0.6;
      const pulse = 0.7 + 0.5 * Math.sin(timeSec * 2.8 + i * 2.1);
      return (
        <mesh key={i} position={[x, y, z]} scale={[pulse, pulse, pulse]}>
          <sphereGeometry args={[kind === 'fireflies' ? 0.075 : 0.06, 6, 6]} />
          <meshStandardMaterial
            color="#FFF7CC"
            emissive={kind === 'fireflies' ? '#FFE14D' : '#FFD685'}
            emissiveIntensity={kind === 'fireflies' ? 2.6 : 1.5}
          />
        </mesh>
      );
    })}
  </group>
);

export const SignBoard: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  size?: [number, number];
  title: string;
  subtitle?: string;
  bgColor?: string;
  textColor?: string;
  borderColor?: string;
  emissive?: boolean;
}> = ({
  position,
  rotation = [0, 0, 0],
  size = [3.6, 1.3],
  title,
  subtitle = '',
  bgColor = '#F5F7FA',
  textColor = '#181C24',
  borderColor = '#1E222B',
  emissive = false,
}) => {
  const tex = useMemo(
    () => getSignTexture(title, subtitle, bgColor, textColor, borderColor),
    [title, subtitle, bgColor, textColor, borderColor]
  );
  return (
    <mesh position={position} rotation={rotation} castShadow>
      <boxGeometry args={[size[0], size[1], 0.14]} />
      <meshStandardMaterial
        map={tex}
        roughness={0.55}
        emissive={emissive ? '#FFFFFF' : '#000000'}
        emissiveMap={emissive ? tex : null}
        emissiveIntensity={emissive ? 0.65 : 0}
      />
    </mesh>
  );
};
