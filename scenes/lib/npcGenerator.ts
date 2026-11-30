import type {
  AccessoryType,
  CharacterConfig,
  HairStyle,
  OutfitPattern,
} from '../../config/config';
import { createSeededRng, pickOne } from './random';

const SKIN_TONES = ['#E7CCB0', '#DFC3A5', '#D4B494', '#C49571', '#A67C5B', '#8B6248'] as const;
const SHIRT_COLORS = [
  '#D96B6B',
  '#5D9CEC',
  '#8CC152',
  '#F6BB42',
  '#AC92EC',
  '#4FC1E9',
  '#E9573F',
  '#EC87C0',
  '#48CFAD',
  '#E6A96B',
] as const;
const ACCENT_COLORS = ['#F6E7CB', '#FFFFFF', '#FFE14D', '#2F528F', '#383C42', '#8ED1B7'] as const;
const PANTS_COLORS = ['#37475A', '#4A5568', '#5B4B3A', '#2D3748', '#4F5D75', '#6B5B45'] as const;
const SHOE_COLORS = ['#22252A', '#4A3525', '#C93B32', '#E2E8F0', '#2C3E50'] as const;
const HAIR_COLORS = ['#3D2B1F', '#7C452B', '#C9964C', '#1F1D24', '#8C4A32', '#B8C0CC'] as const;
const HAIR_STYLES: readonly HairStyle[] = ['beanie', 'cap', 'backward_cap', 'spiky', 'bob', 'bun'];
const OUTFIT_PATTERNS: readonly OutfitPattern[] = ['varsity', 'striped', 'overalls', 'cardigan', 'hoodie'];
const ACCESSORIES: readonly AccessoryType[] = ['none', 'none', 'glasses', 'backpack', 'mustache', 'headphones'];
const CAPTION_COLORS = ['#FDE047', '#67E8F9', '#FCA5A5', '#86EFAC', '#FDBA74', '#C4B5FD'] as const;

/**
 * Deterministic seeded random NPC generator for background townspeople extras.
 */
export function generateRandomNpc(seed: number, idOverride?: string): CharacterConfig {
  const rng = createSeededRng(seed);
  const id = idOverride ?? `npc_${seed}`;
  const heightScale = Number((0.86 + rng() * 0.20).toFixed(2));
  const widthScale = Number((0.92 + rng() * 0.16).toFixed(2));

  return {
    id,
    displayName: `Townsfolk #${(seed % 99) + 1}`,
    role: 'resident',
    personality: 'Everyday Bramblebrook townsfolk quietly obeying the town rules.',
    voice: {
      edgeVoice: rng() > 0.5 ? 'en-US-EricNeural' : 'en-US-JennyNeural',
      sapiVoice: rng() > 0.5 ? 'Microsoft David Desktop' : 'Microsoft Zira Desktop',
      speed: Number((1.13 + rng() * 0.06).toFixed(2)),
      pitchSemitones: Number((1.0 + rng() * 1.8).toFixed(1)),
    },
    captionColor: pickOne(rng, CAPTION_COLORS),
    faces: ['neutral', 'talk', 'shock', 'smile', 'scared', 'angry'],
    appearance: {
      skinColor: pickOne(rng, SKIN_TONES),
      shirtColor: pickOne(rng, SHIRT_COLORS),
      accentColor: pickOne(rng, ACCENT_COLORS),
      pantsColor: pickOne(rng, PANTS_COLORS),
      shoeColor: pickOne(rng, SHOE_COLORS),
      outfitPattern: pickOne(rng, OUTFIT_PATTERNS),
      hairStyle: pickOne(rng, HAIR_STYLES),
      hairColor: pickOne(rng, HAIR_COLORS),
      accessory: pickOne(rng, ACCESSORIES),
      heightScale,
      widthScale,
    },
  };
}
