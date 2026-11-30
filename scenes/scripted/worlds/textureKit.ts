import * as THREE from 'three';

/** Procedural, deterministic canvas textures (brick / concrete / grass / signs) — Roblox-showcase style surface detail. */
const cache = new Map<string, THREE.Texture>();
let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const shade = (hex: string, f: number) => {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0, f);
  return '#' + c.getHexString();
};

const make = (key: string, w: number, h: number, repeat: [number, number], draw: (g: CanvasRenderingContext2D) => void) => {
  const k = `${key}|${repeat.join('x')}`;
  const hit = cache.get(k);
  if (hit) return hit;
  seed = 1234 + key.length * 97;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d')!;
  draw(g);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  cache.set(k, t);
  return t;
};

const speckle = (g: CanvasRenderingContext2D, w: number, h: number, n: number, amp: number) => {
  for (let i = 0; i < n; i++) {
    const v = (rnd() - 0.5) * amp;
    g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
    g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
  }
};

/** Running-bond brick: 8 rows × 4 bricks per tile. */
export const brickTex = (base: string, mortar: string, repeat: [number, number]) =>
  make(`brick${base}${mortar}`, 512, 512, repeat, (g) => {
    g.fillStyle = mortar; g.fillRect(0, 0, 512, 512);
    const rows = 8, cols = 4, bh = 512 / rows, bw = 512 / cols, m = 6;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 ? bw / 2 : 0;
      for (let c = -1; c <= cols; c++) {
        g.fillStyle = shade(base, (rnd() - 0.5) * 0.09);
        g.fillRect(c * bw + off + m / 2, r * bh + m / 2, bw - m, bh - m);
      }
    }
    speckle(g, 512, 512, 9000, 0.12);
  });

/** Cinder / concrete blocks (large, light). */
export const blockTex = (base: string, repeat: [number, number]) =>
  make(`block${base}`, 512, 512, repeat, (g) => {
    g.fillStyle = shade(base, -0.12); g.fillRect(0, 0, 512, 512);
    const rows = 4, cols = 2, bh = 128, bw = 256, m = 5;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 ? bw / 2 : 0;
      for (let c = -1; c <= cols; c++) {
        g.fillStyle = shade(base, (rnd() - 0.5) * 0.05);
        g.fillRect(c * bw + off + m / 2, r * bh + m / 2, bw - m, bh - m);
      }
    }
    speckle(g, 512, 512, 12000, 0.1);
  });

/** Concrete slabs with expansion joints + stains. */
export const concreteTex = (base: string, repeat: [number, number]) =>
  make(`conc${base}`, 512, 512, repeat, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 14; i++) {
      const x = rnd() * 512, y = rnd() * 512, r = 30 + rnd() * 90;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(0,0,0,${0.04 + rnd() * 0.05})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    speckle(g, 512, 512, 16000, 0.14);
    g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, 1.5); g.lineTo(512, 1.5); g.moveTo(1.5, 0); g.lineTo(1.5, 512); g.stroke();
  });

/** Grass with blade speckles. */
export const grassTex = (base: string, repeat: [number, number]) =>
  make(`grass${base}`, 512, 512, repeat, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 14000; i++) {
      g.fillStyle = shade(base, (rnd() - 0.45) * 0.16);
      g.fillRect(rnd() * 512, rnd() * 512, 1.5, 3 + rnd() * 3);
    }
  });

/** Painted sign with bold text. */
export const signTex = (text: string, bg: string, fg: string) =>
  make(`sign${text}${bg}${fg}`, 1024, 256, [1, 1], (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, 1024, 256);
    g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(14, 14, 996, 228);
    g.fillStyle = fg; g.font = 'bold 150px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 512, 136);
  });
