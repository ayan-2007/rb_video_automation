import * as THREE from 'three';

const worldTexCache = new Map<string, THREE.CanvasTexture>();

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Rich procedural canvas textures so buildings, roads, grass, floors, and wood
 * look tactile and storybook-polished instead of flat solid untextured boxes.
 */
export function getWorldTexture(
  kind: 'grass' | 'asphalt' | 'brick' | 'wood' | 'stone' | 'tile',
  baseHex: string,
  repeatX = 4,
  repeatY = 4
): THREE.CanvasTexture {
  const key = `${kind}|${baseHex}|${repeatX}|${repeatY}`;
  const existing = worldTexCache.get(key);
  if (existing) return existing;

  const [c, ctx] = createCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Deterministic pseudo-random helper
  let s = 1337;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  if (kind === 'grass') {
    for (let i = 0; i < 900; i++) {
      const x = rnd() * 256;
      const y = rnd() * 256;
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(18,45,14,0.12)';
      ctx.fillRect(x, y, 4 + rnd() * 8, 4 + rnd() * 8);
    }
  } else if (kind === 'asphalt') {
    for (let i = 0; i < 1600; i++) {
      const x = rnd() * 256;
      const y = rnd() * 256;
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(x, y, 2, 2);
    }
  } else if (kind === 'brick') {
    const bw = 64;
    const bh = 32;
    ctx.strokeStyle = 'rgba(28, 22, 20, 0.34)';
    ctx.lineWidth = 4;
    for (let row = 0; row < 8; row++) {
      const offset = (row % 2) * (bw / 2);
      for (let col = -1; col < 5; col++) {
        const x = col * bw + offset;
        const y = row * bh;
        ctx.fillStyle =
          rnd() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
        ctx.strokeRect(x, y, bw, bh);
      }
    }
  } else if (kind === 'wood') {
    for (let row = 0; row < 8; row++) {
      const y = row * 32;
      ctx.fillStyle = row % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(0, y, 256, 30);
      ctx.fillStyle = 'rgba(40,24,10,0.22)';
      ctx.fillRect(0, y + 30, 256, 2);
    }
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = 'rgba(60,35,15,0.08)';
      ctx.fillRect(rnd() * 256, rnd() * 256, 36 + rnd() * 48, 2);
    }
  } else if (kind === 'stone') {
    ctx.strokeStyle = 'rgba(35,40,48,0.22)';
    ctx.lineWidth = 4;
    for (let r = 0; r < 4; r++) {
      const off = (r % 2) * 32;
      for (let col = -1; col < 5; col++) {
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
        ctx.fillRect(col * 64 + off + 3, r * 64 + 3, 58, 58);
        ctx.strokeRect(col * 64 + off, r * 64, 64, 64);
      }
    }
  } else if (kind === 'tile') {
    for (let r = 0; r < 4; r++) {
      for (let col = 0; col < 4; col++) {
        ctx.fillStyle =
          (r + col) % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)';
        ctx.fillRect(col * 64, r * 64, 64, 64);
      }
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.08)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
  }

  const tex = finalizeTexture(c, repeatX, repeatY);
  worldTexCache.set(key, tex);
  return tex;
}
