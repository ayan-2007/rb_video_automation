import React, { useMemo } from 'react';
import * as THREE from 'three';

/** Deterministic PRNG table */
const seeded = (count: number, stride: number, seed: number) => {
  const arr = new Float32Array(count * stride);
  let s = seed;
  for (let i = 0; i < arr.length; i++) {
    s = (s * 16807) % 2147483647;
    arr[i] = s / 2147483647;
  }
  return arr;
};

/** Falling streak rain (or snow when snow=true) in a box around center. */
export const Precip: React.FC<{
  timeSec: number;
  center?: [number, number, number];
  size?: [number, number, number];
  count?: number;
  speed?: number;
  snow?: boolean;
  color?: string;
  opacity?: number;
}> = ({ timeSec, center = [0, 0, 0], size = [24, 14, 24], count = 1600, speed = 14, snow = false, color = '#B8CCE8', opacity = 0.55 }) => {
  const seeds = useMemo(() => seeded(count, 4, 777), [count]);
  const positions = useMemo(() => {
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const sp = 0.7 + seeds[i * 4 + 3] * 0.6;
      p[i * 3] = center[0] + (seeds[i * 4] - 0.5) * size[0] + (snow ? Math.sin(timeSec * sp + i) * 0.3 : -timeSec * 1.5 % 1);
      p[i * 3 + 1] = center[1] + ((((seeds[i * 4 + 1] * size[1] - timeSec * speed * sp) % size[1]) + size[1]) % size[1]);
      p[i * 3 + 2] = center[2] + (seeds[i * 4 + 2] - 0.5) * size[2];
    }
    return p;
  }, [timeSec, seeds, count, center[0], center[1], center[2], size[0], size[1], size[2], speed, snow]);
  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color={color} size={snow ? 0.07 : 0.045} sizeAttenuation transparent opacity={opacity} depthWrite={false} />
    </points>
  );
};

/** Returns 0..1 lightning intensity for a list of strike times (double-flicker each). */
export const lightningAt = (timeSec: number, strikes: number[]) => {
  let v = 0;
  for (const t of strikes) {
    const d = timeSec - t;
    if (d >= 0 && d < 0.5) v = Math.max(v, d < 0.07 ? 1 : d < 0.13 ? 0.25 : d < 0.2 ? 0.85 : Math.max(0, 1 - (d - 0.2) / 0.3) * 0.5);
  }
  return v;
};

/** Animated low-poly ocean plane with rolling waves (vertex displacement on CPU). */
export const Ocean: React.FC<{ timeSec: number; color?: string; y?: number; size?: number; storm?: number; position?: [number, number, number] }> = ({
  timeSec, color = '#1C3550', y = 0, size = 160, storm = 1, position = [0, 0, 0],
}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, 90, 90);
    g.rotateX(-Math.PI / 2);
    return g;
  }, [size]);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array as Float32Array), [geo]);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = base[i * 3], z = base[i * 3 + 2];
    const h =
      Math.sin(x * 0.18 + timeSec * 1.6) * 0.45 +
      Math.sin(z * 0.23 - timeSec * 1.2) * 0.35 +
      Math.sin((x + z) * 0.41 + timeSec * 2.3) * 0.18;
    pos.setY(i, y + h * storm);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <mesh geometry={geo} position={position} receiveShadow>
      <meshStandardMaterial color={color} roughness={0.25} metalness={0.25} flatShading />
    </mesh>
  );
};

/** Sagging string of colored bulbs between two points. */
export const StringLights: React.FC<{ from: [number, number, number]; to: [number, number, number]; count?: number; sag?: number; timeSec: number; colors?: string[] }> = ({
  from, to, count = 14, sag = 0.8, timeSec, colors = ['#FFD166', '#EF476F', '#06D6A0', '#4CC9F0', '#F78C6B'],
}) => (
  <group>
    {Array.from({ length: count }).map((_, i) => {
      const t = i / (count - 1);
      const p: [number, number, number] = [
        from[0] + (to[0] - from[0]) * t,
        from[1] + (to[1] - from[1]) * t - Math.sin(t * Math.PI) * sag,
        from[2] + (to[2] - from[2]) * t,
      ];
      const c = colors[i % colors.length];
      const tw = 1.6 + 0.6 * Math.sin(timeSec * 3 + i * 1.7);
      return (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.09, 8, 6]} />
          <meshStandardMaterial color={c} emissive={c} emissiveIntensity={tw} />
        </mesh>
      );
    })}
  </group>
);

/** Sky gradient sphere (always behind everything). */
export const SkyDome: React.FC<{ top: string; bottom: string; radius?: number }> = ({ top, bottom, radius = 180 }) => {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 256;
    const g = c.getContext('2d')!;
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, top);
    grd.addColorStop(0.55, bottom);
    grd.addColorStop(1, bottom);
    g.fillStyle = grd;
    g.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [top, bottom]);
  return (
    <mesh>
      <sphereGeometry args={[radius, 24, 16]} />
      <meshBasicMaterial map={tex} side={THREE.BackSide} fog={false} depthWrite={false} />
    </mesh>
  );
};
