import * as THREE from 'three';
import type { ExpressionName, OutfitPattern } from '../../config/config';

const faceTextureCache = new Map<string, THREE.CanvasTexture>();
const outfitTextureCache = new Map<string, THREE.CanvasTexture>();

function makeCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/**
 * Generates a crisp, high-contrast cartoon face texture matching the
 * reference style guide (bold oval eyes with specular catchlights + clear
 * expressive mouth shapes). Cached by key for fast multi-frame rendering.
 */
export function getFaceTexture(
  skinColor: string,
  expression: ExpressionName,
  isBlinking = false,
  isDarkVisor = false
): THREE.CanvasTexture {
  const key = `${skinColor}|${expression}|${isBlinking ? 1 : 0}|${isDarkVisor ? 1 : 0}`;
  const existing = faceTextureCache.get(key);
  if (existing) return existing;

  const canvas = makeCanvas(512, 512);
  const ctx = canvas.getContext('2d')!;

  // Base skin fill
  ctx.fillStyle = skinColor;
  ctx.fillRect(0, 0, 512, 512);

  if (isDarkVisor) {
    // Mysterious glowing golden eyes for The Architect
    ctx.fillStyle = '#151822';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#FFE169';
    ctx.shadowColor = '#FFE169';
    ctx.shadowBlur = 24;
    if (isBlinking) {
      ctx.fillRect(135, 224, 92, 14);
      ctx.fillRect(285, 224, 92, 14);
    } else {
      ctx.beginPath();
      ctx.moveTo(135, 210);
      ctx.lineTo(226, 228);
      ctx.lineTo(212, 256);
      ctx.lineTo(140, 244);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(377, 210);
      ctx.lineTo(286, 228);
      ctx.lineTo(300, 256);
      ctx.lineTo(372, 244);
      ctx.closePath();
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    faceTextureCache.set(key, tex);
    return tex;
  }

  // Subtle rosy cheeks on smile / neutral
  if (expression === 'smile' || expression === 'neutral') {
    ctx.fillStyle = 'rgba(224, 118, 108, 0.22)';
    ctx.beginPath();
    ctx.ellipse(122, 276, 30, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(390, 276, 30, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eyes
  ctx.strokeStyle = '#16181E';
  ctx.fillStyle = '#16181E';
  ctx.lineCap = 'round';

  if (isBlinking) {
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(150, 220);
    ctx.lineTo(214, 220);
    ctx.moveTo(298, 220);
    ctx.lineTo(362, 220);
    ctx.stroke();
  } else if (expression === 'smile') {
    // Happy curved squint eyes (matches ref-01 crowd smiles!)
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(182, 232, 34, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(330, 232, 34, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  } else {
    const eyeH = expression === 'shock' || expression === 'scared' ? 44 : 38;
    const eyeW = expression === 'shock' ? 30 : 26;
    ctx.beginPath();
    ctx.ellipse(182, 214, eyeW, eyeH, 0, 0, Math.PI * 2);
    ctx.ellipse(330, 214, eyeW, eyeH, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp white specular catchlights (matches ref-10!)
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(172, 198, 10, 0, Math.PI * 2);
    ctx.arc(320, 198, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eyebrows
  ctx.strokeStyle = '#2B1F17';
  ctx.lineWidth = 14;
  if (expression === 'angry') {
    ctx.beginPath();
    ctx.moveTo(138, 152);
    ctx.lineTo(222, 178);
    ctx.moveTo(374, 152);
    ctx.lineTo(290, 178);
    ctx.stroke();
  } else if (expression === 'shock' || expression === 'scared') {
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(182, 168, 36, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(330, 168, 36, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }

  // Mouths
  ctx.fillStyle = '#16181E';
  ctx.strokeStyle = '#16181E';
  switch (expression) {
    case 'neutral': {
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(256, 286, 54, Math.PI * 0.16, Math.PI * 0.84);
      ctx.stroke();
      break;
    }
    case 'smile': {
      ctx.beginPath();
      ctx.arc(256, 300, 62, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#D94B4B';
      ctx.beginPath();
      ctx.ellipse(256, 344, 34, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'talk': {
      ctx.beginPath();
      ctx.roundRect(204, 294, 104, 68, 32);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(222, 298, 68, 14);
      ctx.fillStyle = '#D94B4B';
      ctx.beginPath();
      ctx.ellipse(256, 344, 30, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'shock': {
      // Big surprised O-mouth (matches ref-10!)
      ctx.beginPath();
      ctx.ellipse(256, 336, 40, 50, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#D94B4B';
      ctx.beginPath();
      ctx.ellipse(256, 358, 22, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'scared': {
      ctx.beginPath();
      ctx.roundRect(190, 306, 132, 54, 22);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(204, 312, 104, 14);
      ctx.fillRect(204, 342, 104, 12);
      break;
    }
    case 'angry': {
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.arc(256, 366, 56, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      break;
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  faceTextureCache.set(key, tex);
  return tex;
}

/**
 * Generates stylized front torso fabric textures so every cast member's outfit
 * reads cleanly at both close-up and wide overview distances.
 */
export function getOutfitTexture(
  pattern: OutfitPattern,
  shirtColor: string,
  accentColor: string,
  pantsColor: string
): THREE.CanvasTexture {
  const key = `${pattern}|${shirtColor}|${accentColor}|${pantsColor}`;
  const existing = outfitTextureCache.get(key);
  if (existing) return existing;

  const canvas = makeCanvas(512, 512);
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = shirtColor;
  ctx.fillRect(0, 0, 512, 512);

  switch (pattern) {
    case 'varsity': {
      // Cream center tee stripe + varsity snap buttons + chest emblem
      ctx.fillStyle = accentColor;
      ctx.fillRect(206, 0, 100, 512);
      ctx.fillStyle = shirtColor;
      ctx.fillRect(0, 446, 512, 66);
      ctx.fillStyle = accentColor;
      ctx.fillRect(0, 466, 512, 18);
      // Chest diamond badge (100% original!)
      ctx.fillStyle = '#FFE14D';
      ctx.beginPath();
      ctx.moveTo(118, 120);
      ctx.lineTo(156, 158);
      ctx.lineTo(118, 196);
      ctx.lineTo(80, 158);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'apron': {
      ctx.fillStyle = accentColor;
      ctx.fillRect(108, 120, 296, 392);
      ctx.fillRect(140, 0, 32, 130);
      ctx.fillRect(340, 0, 32, 130);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(160, 290, 192, 110);
      break;
    }
    case 'striped': {
      ctx.fillStyle = accentColor;
      for (let y = 40; y < 512; y += 92) {
        ctx.fillRect(0, y, 512, 42);
      }
      break;
    }
    case 'suit': {
      // Crisp white shirt V + crimson tie + gold pocket square
      ctx.fillStyle = '#F5F7FA';
      ctx.beginPath();
      ctx.moveTo(175, 0);
      ctx.lineTo(337, 0);
      ctx.lineTo(256, 220);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = accentColor;
      ctx.fillRect(240, 42, 32, 155);
      ctx.fillStyle = '#FFE14D';
      ctx.fillRect(334, 150, 58, 22);
      break;
    }
    case 'uniform': {
      // Police shirt pockets, tie, and golden shield badge
      ctx.fillStyle = '#1C2536';
      ctx.fillRect(238, 0, 36, 280);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(70, 160, 110, 100);
      ctx.fillRect(332, 160, 110, 100);
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(125, 115);
      ctx.lineTo(165, 132);
      ctx.lineTo(155, 180);
      ctx.lineTo(125, 196);
      ctx.lineTo(95, 180);
      ctx.lineTo(85, 132);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1E2128';
      ctx.fillRect(0, 430, 512, 56);
      ctx.fillStyle = accentColor;
      ctx.fillRect(220, 434, 72, 48);
      break;
    }
    case 'cardigan': {
      ctx.fillStyle = accentColor;
      ctx.fillRect(190, 0, 132, 512);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      for (let y = 90; y <= 390; y += 95) {
        ctx.beginPath();
        ctx.arc(170, y, 12, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'hoodie': {
      // Hoodie drawstrings + kangaroo pocket + accent chevron
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(0, 210);
      ctx.lineTo(256, 290);
      ctx.lineTo(512, 210);
      ctx.lineTo(512, 270);
      ctx.lineTo(256, 350);
      ctx.lineTo(0, 270);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(204, 18, 16, 150);
      ctx.fillRect(292, 18, 16, 150);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.beginPath();
      ctx.roundRect(116, 360, 280, 118, 22);
      ctx.fill();
      break;
    }
    case 'chef': {
      // Double-breasted buttons + red neckerchief
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(145, 0);
      ctx.lineTo(367, 0);
      ctx.lineTo(256, 128);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2B2F38';
      for (let y = 165; y <= 385; y += 72) {
        ctx.beginPath();
        ctx.arc(185, y, 13, 0, Math.PI * 2);
        ctx.arc(327, y, 13, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'overalls': {
      ctx.fillStyle = pantsColor;
      ctx.fillRect(92, 185, 328, 327);
      ctx.fillRect(118, 0, 56, 200);
      ctx.fillRect(338, 0, 56, 200);
      ctx.fillStyle = '#E0B422';
      ctx.beginPath();
      ctx.arc(146, 210, 16, 0, Math.PI * 2);
      ctx.arc(366, 210, 16, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'cloak': {
      // Glowing golden clockwork lines down obsidian cloak
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 14;
      ctx.strokeRect(44, 24, 424, 464);
      ctx.beginPath();
      ctx.arc(256, 210, 74, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(256, 210);
      ctx.lineTo(256, 152);
      ctx.moveTo(256, 210);
      ctx.lineTo(302, 232);
      ctx.stroke();
      break;
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  outfitTextureCache.set(key, tex);
  return tex;
}
