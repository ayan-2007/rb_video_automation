import type { AnimationName } from '../../config/config';

export interface CharacterPose {
  rootY: number;
  rootTiltX: number;
  rootTiltZ: number;
  rootYawOffset: number;
  torsoTwistY: number;
  torsoTiltX: number;
  headRotX: number;
  headRotY: number;
  headRotZ: number;
  leftArmX: number;
  leftArmZ: number;
  rightArmX: number;
  rightArmZ: number;
  leftLegX: number;
  leftLegZ: number;
  rightLegX: number;
  rightLegZ: number;
  isBlinking: boolean;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Smoothly blends two character poses using cubic smoothstep so pose transitions
 * (e.g. walk -> shock, talk_gesture -> jump) are fluid and never snap abruptly.
 */
export function blendPoses(a: CharacterPose, b: CharacterPose, alpha: number): CharacterPose {
  const t = Math.max(0, Math.min(1, alpha));
  const s = t * t * (3 - 2 * t);
  return {
    rootY: lerp(a.rootY, b.rootY, s),
    rootTiltX: lerp(a.rootTiltX, b.rootTiltX, s),
    rootTiltZ: lerp(a.rootTiltZ, b.rootTiltZ, s),
    rootYawOffset: lerp(a.rootYawOffset, b.rootYawOffset, s),
    torsoTwistY: lerp(a.torsoTwistY, b.torsoTwistY, s),
    torsoTiltX: lerp(a.torsoTiltX, b.torsoTiltX, s),
    headRotX: lerp(a.headRotX, b.headRotX, s),
    headRotY: lerp(a.headRotY, b.headRotY, s),
    headRotZ: lerp(a.headRotZ, b.headRotZ, s),
    leftArmX: lerp(a.leftArmX, b.leftArmX, s),
    leftArmZ: lerp(a.leftArmZ, b.leftArmZ, s),
    rightArmX: lerp(a.rightArmX, b.rightArmX, s),
    rightArmZ: lerp(a.rightArmZ, b.rightArmZ, s),
    leftLegX: lerp(a.leftLegX, b.leftLegX, s),
    leftLegZ: lerp(a.leftLegZ, b.leftLegZ, s),
    rightLegX: lerp(a.rightLegX, b.rightLegX, s),
    rightLegZ: lerp(a.rightLegZ, b.rightLegZ, s),
    isBlinking: s < 0.5 ? a.isBlinking : b.isBlinking,
  };
}

/**
 * Calm, weighted, studio-stable character animation library.
 * - Eliminates all high-frequency shivering/jitter while speaking!
 * - Uses deliberate, slow-weighted breathing, gentle nods, and expressive
 *   alternating storyteller hand gestures driven by a low-pass smoothed envelope.
 */
export function computeCharacterPose(
  animation: AnimationName,
  timeSec: number,
  seedOffset = 0,
  isTalking = false,
  smoothBodyEnergy = 0
): CharacterPose {
  const t = timeSec + seedOffset * 1.37;
  const blinkCycle = (t + seedOffset * 0.7) % 3.4;
  const naturalBlink = blinkCycle > 3.26;

  // Calm, grounded breathing & subtle weight shift (zero trembling)
  const breath = Math.sin(t * 1.6) * 0.016;
  const sway = Math.sin(t * 0.95) * 0.020;

  const pose: CharacterPose = {
    rootY: Math.abs(Math.sin(t * 1.6)) * 0.008,
    rootTiltX: 0,
    rootTiltZ: sway * 0.45,
    rootYawOffset: Math.sin(t * 0.65) * 0.025,
    torsoTwistY: Math.sin(t * 0.8) * 0.032,
    torsoTiltX: breath,
    headRotX: Math.sin(t * 1.1) * 0.022,
    headRotY: Math.sin(t * 0.6) * 0.055,
    headRotZ: Math.sin(t * 0.85) * 0.022,
    leftArmX: 0.04 + Math.sin(t * 1.4) * 0.04,
    leftArmZ: 0.13 + Math.sin(t * 1.2) * 0.02,
    rightArmX: 0.04 - Math.sin(t * 1.4) * 0.04,
    rightArmZ: -0.13 - Math.sin(t * 1.2) * 0.02,
    leftLegX: 0.02,
    leftLegZ: 0.02,
    rightLegX: -0.02,
    rightLegZ: -0.02,
    isBlinking: naturalBlink,
  };

  switch (animation) {
    case 'idle': {
      pose.rootY = Math.sin(t * 1.7) * 0.010;
      pose.headRotY = Math.sin(t * 0.75) * 0.08;
      break;
    }

    case 'blink': {
      const phase = (t * 2.2) % 1.0;
      pose.isBlinking = phase < 0.20;
      pose.headRotZ = Math.sin(t * 1.6) * 0.045;
      break;
    }

    case 'head_turn': {
      pose.headRotY = Math.sin(t * 1.4) * 0.52;
      pose.torsoTwistY = Math.sin(t * 1.4) * 0.14;
      break;
    }

    case 'walk': {
      const w = t * 5.2;
      const swing = Math.sin(w);
      const lift = Math.abs(Math.sin(w));
      pose.rootY = lift * 0.068;
      pose.rootTiltZ = Math.cos(w) * 0.032;
      pose.torsoTwistY = swing * 0.095;
      pose.torsoTiltX = 0.05;
      pose.leftLegX = swing * 0.50;
      pose.rightLegX = -swing * 0.50;
      pose.leftArmX = -swing * 0.40;
      pose.rightArmX = swing * 0.40;
      pose.leftArmZ = 0.14;
      pose.rightArmZ = -0.14;
      pose.headRotY = Math.sin(w * 0.5) * 0.04;
      pose.headRotZ = -Math.cos(w) * 0.025;
      break;
    }

    case 'run': {
      const r = t * 9.8;
      const swing = Math.sin(r);
      pose.rootY = Math.abs(swing) * 0.13;
      pose.rootTiltZ = Math.cos(r) * 0.045;
      pose.torsoTiltX = 0.22;
      pose.torsoTwistY = swing * 0.16;
      pose.leftLegX = swing * 0.84;
      pose.rightLegX = -swing * 0.84;
      pose.leftArmX = -swing * 0.78 - 0.22;
      pose.rightArmX = swing * 0.78 - 0.22;
      pose.leftArmZ = 0.22;
      pose.rightArmZ = -0.22;
      pose.headRotX = -0.10;
      break;
    }

    case 'jump': {
      const j = Math.abs(Math.sin(t * 3.6));
      pose.rootY = j * 0.42; // controlled celebratory hop so beanie stays framed!
      pose.torsoTiltX = -0.06 + (1 - j) * 0.08;
      pose.leftArmX = -1.95 * j - 0.22;
      pose.rightArmX = -1.95 * j - 0.22;
      pose.leftArmZ = 0.34 + j * 0.24;
      pose.rightArmZ = -0.34 - j * 0.24;
      pose.leftLegX = -0.32 * j;
      pose.rightLegX = 0.24 * j;
      pose.headRotX = -0.10 * j;
      break;
    }

    case 'fall': {
      const swayFall = Math.sin(t * 4.5);
      pose.rootY = 0.28 + Math.sin(t * 2.2) * 0.10;
      pose.rootTiltX = 0.18 + Math.sin(t * 2.6) * 0.06;
      pose.rootTiltZ = Math.cos(t * 2.8) * 0.09;
      pose.leftArmX = -2.1 + swayFall * 0.22;
      pose.rightArmX = -2.1 - swayFall * 0.22;
      pose.leftArmZ = 0.52;
      pose.rightArmZ = -0.52;
      pose.leftLegX = swayFall * 0.36;
      pose.rightLegX = -swayFall * 0.36;
      pose.headRotX = -0.14;
      break;
    }

    case 'sit': {
      pose.rootY = -0.34;
      pose.torsoTiltX = 0.06;
      pose.leftLegX = -1.42;
      pose.rightLegX = -1.42;
      pose.leftLegZ = 0.08;
      pose.rightLegZ = -0.08;
      pose.leftArmX = -0.74 + Math.sin(t * 1.6) * 0.04;
      pose.rightArmX = -0.74 - Math.sin(t * 1.6) * 0.04;
      pose.leftArmZ = 0.16;
      pose.rightArmZ = -0.16;
      pose.headRotY = Math.sin(t * 0.9) * 0.12;
      break;
    }

    case 'wave': {
      const wave = Math.sin(t * 5.2);
      pose.rootY = Math.abs(Math.sin(t * 1.8)) * 0.020;
      pose.rightArmX = -2.35;
      pose.rightArmZ = -0.30 + wave * 0.26;
      pose.leftArmX = 0.08;
      pose.leftArmZ = 0.16;
      pose.headRotZ = wave * 0.045;
      break;
    }

    case 'point': {
      // Assertive scolding/pointing pose — held steady with deliberate emphasis!
      pose.torsoTwistY = -0.18;
      pose.torsoTiltX = 0.06;
      pose.rightArmX = -1.48 + Math.sin(t * 2.8) * 0.045;
      pose.rightArmZ = -0.10;
      pose.leftArmX = 0.22;
      pose.leftArmZ = 0.22;
      pose.headRotY = 0.10;
      pose.headRotX = 0.03 + Math.sin(t * 2.4) * 0.025;
      break;
    }

    case 'laugh': {
      const ch = Math.sin(t * 5.4);
      pose.rootY = Math.abs(ch) * 0.04;
      pose.torsoTiltX = -0.12 + ch * 0.05;
      pose.headRotX = -0.12 + ch * 0.06;
      pose.leftArmX = -0.58 + ch * 0.10;
      pose.rightArmX = -0.58 - ch * 0.10;
      pose.leftArmZ = 0.36;
      pose.rightArmZ = -0.36;
      break;
    }

    case 'shock': {
      // Composed dramatic startled recoil — ZERO high-frequency shivering!
      const gasp = Math.sin(t * 2.8) * 0.025;
      pose.rootY = 0.05 + Math.abs(Math.sin(t * 2.2)) * 0.02;
      pose.torsoTiltX = -0.12;
      pose.headRotX = -0.08;
      pose.headRotZ = gasp;
      pose.leftArmX = -1.55 + gasp;
      pose.rightArmX = -1.55 - gasp;
      pose.leftArmZ = 0.44;
      pose.rightArmZ = -0.44;
      pose.leftLegX = -0.10;
      pose.rightLegX = 0.10;
      pose.isBlinking = false;
      break;
    }

    case 'cower': {
      // Calm defensive hunch — slow nervous look left/right, NO jitter!
      pose.rootY = -0.14;
      pose.torsoTiltX = 0.28;
      pose.headRotX = 0.16;
      pose.headRotY = Math.sin(t * 1.8) * 0.18;
      pose.leftArmX = -1.55;
      pose.rightArmX = -1.55;
      pose.leftArmZ = -0.22;
      pose.rightArmZ = 0.22;
      pose.leftLegX = -0.22;
      pose.rightLegX = -0.22;
      break;
    }

    case 'sneak': {
      const s = t * 3.4;
      const step = Math.sin(s);
      pose.rootY = -0.08 + Math.abs(step) * 0.035;
      pose.torsoTiltX = 0.28;
      pose.leftLegX = step * 0.42;
      pose.rightLegX = -step * 0.42;
      pose.leftArmX = -0.58 + step * 0.18;
      pose.rightArmX = -0.58 - step * 0.18;
      pose.leftArmZ = 0.26;
      pose.rightArmZ = -0.26;
      pose.headRotY = Math.sin(t * 1.6) * 0.34;
      break;
    }

    case 'dance': {
      const d = t * 5.0;
      pose.rootY = Math.abs(Math.sin(d)) * 0.10;
      pose.rootYawOffset = Math.sin(d * 0.5) * 0.20;
      pose.rootTiltZ = Math.sin(d * 0.5) * 0.08;
      pose.leftArmX = -1.35 + Math.sin(d) * 0.52;
      pose.rightArmX = -1.35 - Math.sin(d) * 0.52;
      pose.leftArmZ = 0.42 + Math.cos(d) * 0.16;
      pose.rightArmZ = -0.42 - Math.cos(d) * 0.16;
      pose.leftLegX = Math.sin(d) * 0.32;
      pose.rightLegX = -Math.sin(d) * 0.32;
      pose.headRotZ = Math.sin(d) * 0.09;
      break;
    }

    case 'talk_gesture': {
      // Poised, charismatic host-on-camera posture with smooth weighted gestures!
      const g = t * 2.1;
      const e = Math.max(0.20, Math.min(0.85, smoothBodyEnergy));
      const sideSwitch = Math.sin(t * 0.85); // smooth alternating lead hand
      pose.rootY = Math.abs(Math.sin(t * 1.4)) * 0.014;
      pose.torsoTwistY = sideSwitch * 0.10;
      pose.torsoTiltX = 0.03 + e * 0.035;
      pose.rightArmX = -0.78 - Math.max(0, sideSwitch) * 0.36 * e + Math.sin(g) * 0.08 * e;
      pose.leftArmX = -0.68 - Math.max(0, -sideSwitch) * 0.36 * e + Math.cos(g * 0.9) * 0.08 * e;
      pose.rightArmZ = -0.22 - e * 0.10;
      pose.leftArmZ = 0.22 + e * 0.10;
      pose.headRotX = -0.02 + Math.sin(g * 1.2) * 0.038 * e;
      pose.headRotY = sideSwitch * 0.08;
      pose.headRotZ = Math.cos(g * 0.8) * 0.032 * e;
      break;
    }
  }

  // Subtle, steady head & gesture emphasis while speaking — NEVER shivers!
  if (isTalking) {
    const e = Math.max(0.15, Math.min(0.85, smoothBodyEnergy));
    pose.headRotX += Math.sin(t * 2.6) * 0.028 * e;
    pose.headRotZ += Math.cos(t * 1.7) * 0.020 * e;
    if (animation === 'walk') {
      // Host walking & narrating calmly to camera: steady raised right hand
      pose.rightArmX = -0.88 - e * 0.20 + Math.sin(t * 2.4) * 0.10;
      pose.rightArmZ = -0.24 - e * 0.08;
      pose.headRotY *= 0.25;
    }
  }

  return pose;
}
