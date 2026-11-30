import React, { useMemo } from 'react';
import * as THREE from 'three';
import type { StoryPropId } from '../../config/config';
import type { CharacterPose } from '../lib/animations';

let cachedQuizTex: THREE.CanvasTexture | null = null;
function getQuizPaperTexture(): THREE.CanvasTexture {
  if (cachedQuizTex) return cachedQuizTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#FAF8F0';
  ctx.fillRect(0, 0, 256, 320);
  ctx.strokeStyle = '#C8D0DC';
  ctx.lineWidth = 4;
  for (let y = 48; y < 295; y += 28) {
    ctx.beginPath();
    ctx.moveTo(22, y);
    ctx.lineTo(234, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#E11D48';
  ctx.font = '900 132px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('F-', 130, 145);
  ctx.strokeStyle = '#E11D48';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(130, 145, 76, 0, Math.PI * 2);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedQuizTex = tex;
  return tex;
}

/**
 * Renders handcrafted 3D story props synchronized directly to a character's
 * head, hands, pocket, or overhead space so EVERY detail mentioned in dialogue
 * (frosting on nose, floating paper lantern, rose bouquet, gray/golden toy plane,
 * red F-quiz paper, steaming cocoa mug, golden pocket watch, personal raincloud,
 * rainbow halo, umbrella) visibly appears right on screen!
 */
export const CharacterStoryProps: React.FC<{
  propsList?: StoryPropId[];
  pose: CharacterPose;
  timeSec: number;
  widthScale: number;
  heightScale: number;
}> = ({ propsList, pose, timeSec, widthScale, heightScale }) => {
  if (!propsList || propsList.length === 0) return null;

  const has = (id: StoryPropId) => propsList.includes(id);
  const quizTex = useMemo(() => (has('quiz_paper_f') ? getQuizPaperTexture() : null), [propsList]);

  // Exact matching hierarchy to Blender's torso (y=1.22), head (y=+0.43), rightArm ([+0.60, +0.34, 0])
  return (
    <group
      position={[0, pose.rootY, 0]}
      rotation={[pose.rootTiltX, pose.rootYawOffset, pose.rootTiltZ]}
      scale={[widthScale, heightScale, widthScale]}
    >
      {/* TORSO-ANCHORED GROUP */}
      <group position={[0, 1.22, 0]} rotation={[pose.torsoTiltX, pose.torsoTwistY, 0]}>
        {/* HEAD-ANCHORED PROPS (move seamlessly with head nods & turns!) */}
        <group position={[0, 0.43, 0]} rotation={[pose.headRotX, pose.headRotY, pose.headRotZ]}>
          {/* 1. PINK CUPCAKE FROSTING ON NOSE WITH RAINBOW SPRINKLES! */}
          {has('frosting_nose') && (
            <group position={[0, 0.255, 0.305]}>
              <mesh castShadow>
                <sphereGeometry args={[0.068, 16, 12]} />
                <meshStandardMaterial color="#FF7EB6" roughness={0.32} metalness={0.05} />
              </mesh>
              <mesh position={[0.025, 0.045, 0.02]} rotation={[0.4, 0.2, -0.3]}>
                <coneGeometry args={[0.036, 0.072, 12]} />
                <meshStandardMaterial color="#FF94C2" roughness={0.32} />
              </mesh>
              <mesh position={[-0.036, -0.022, 0.032]}>
                <sphereGeometry args={[0.034, 12, 10]} />
                <meshStandardMaterial color="#FF85BC" roughness={0.34} />
              </mesh>
              {/* Tiny rainbow sprinkles */}
              {[
                [0.03, 0.015, 0.058, '#FFE14D', 0.4],
                [-0.022, 0.03, 0.056, '#38BDF8', -0.6],
                [0.005, -0.028, 0.060, '#4ADE80', 0.9],
              ].map(([sx, sy, sz, col, rz], i) => (
                <mesh key={i} position={[sx as number, sy as number, sz as number]} rotation={[0, 0, rz as number]}>
                  <capsuleGeometry args={[0.008, 0.022, 4, 6]} />
                  <meshStandardMaterial color={col as string} roughness={0.4} />
                </mesh>
              ))}
            </group>
          )}
        </group>

        {/* RIGHT-HAND HELD PROPS (follow rightArm swing naturally, staying upright for readability!) */}
        <group position={[0.60, 0.34, 0]} rotation={[pose.rightArmX, 0, pose.rightArmZ]}>
          <group position={[0, -0.66, 0.14]} rotation={[-pose.rightArmX * 0.78, 0, 0]}>
            {/* 2. FROSTED PINK CUPCAKE IN HAND */}
            {has('cupcake_held') && (
              <group position={[0, 0.10, 0.12]}>
                <mesh position={[0, -0.04, 0]} castShadow>
                  <cylinderGeometry args={[0.13, 0.10, 0.14, 14]} />
                  <meshStandardMaterial color="#E6B87A" roughness={0.8} />
                </mesh>
                <mesh position={[0, 0.06, 0]} castShadow>
                  <sphereGeometry args={[0.135, 16, 12]} />
                  <meshStandardMaterial color="#FF7EB6" roughness={0.34} />
                </mesh>
                <mesh position={[0, 0.16, 0]} castShadow>
                  <sphereGeometry args={[0.08, 12, 10]} />
                  <meshStandardMaterial color="#FF9AC7" roughness={0.32} />
                </mesh>
                <mesh position={[0, 0.24, 0]}>
                  <sphereGeometry args={[0.042, 10, 8]} />
                  <meshStandardMaterial color="#E11D48" roughness={0.25} />
                </mesh>
              </group>
            )}

            {/* 3. RED F-GRADED POP QUIZ PAPER */}
            {has('quiz_paper_f') && quizTex && (
              <mesh position={[0.04, 0.12, 0.14]} rotation={[0.05, -0.18, 0.05]} castShadow>
                <boxGeometry args={[0.38, 0.46, 0.02]} />
                <meshStandardMaterial map={quizTex} roughness={0.75} />
              </mesh>
            )}

            {/* 4. BOUQUET OF VIBRANT RED & PINK ROSES */}
            {has('rose_bouquet') && (
              <group position={[0.02, 0.12, 0.12]} rotation={[0.12, 0, -0.14]}>
                <mesh position={[0, -0.08, 0]} castShadow>
                  <coneGeometry args={[0.22, 0.42, 14]} />
                  <meshStandardMaterial color="#F5E6D3" roughness={0.82} />
                </mesh>
                <mesh position={[0, -0.02, 0]}>
                  <torusGeometry args={[0.14, 0.024, 8, 16]} />
                  <meshStandardMaterial color="#E11D48" roughness={0.5} />
                </mesh>
                {[
                  [0, 0.18, 0, '#E11D48'],
                  [-0.10, 0.14, 0.07, '#FB7185'],
                  [0.10, 0.14, 0.07, '#F43F5E'],
                  [-0.08, 0.15, -0.08, '#E11D48'],
                  [0.08, 0.15, -0.08, '#FDA4AF'],
                ].map(([rx, ry, rz, col], idx) => (
                  <mesh key={idx} position={[rx as number, ry as number, rz as number]} castShadow>
                    <dodecahedronGeometry args={[0.078, 1]} />
                    <meshStandardMaterial color={col as string} roughness={0.55} />
                  </mesh>
                ))}
                {[-0.16, 0.16].map((lx, i) => (
                  <mesh key={i} position={[lx, 0.10, 0]} rotation={[0, 0, lx > 0 ? -0.5 : 0.5]}>
                    <sphereGeometry args={[0.08, 8, 6]} />
                    <meshStandardMaterial color="#2D7D46" roughness={0.7} />
                  </mesh>
                ))}
              </group>
            )}

            {/* 5. NOSTALGIC WOODEN TOY GLIDER PLANE (BRIGHT RED/GOLD OR FADED GRAY!) */}
            {(has('toy_plane_bright') || has('toy_plane_gray')) && (
              <group position={[0.04, 0.08, 0.16]} rotation={[0.18, -0.35, -0.12]}>
                {(() => {
                  const isGray = has('toy_plane_gray');
                  const bodyCol = isGray ? '#8C929A' : '#E63946';
                  const wingCol = isGray ? '#A4AAB2' : '#FFB703';
                  const emCol = isGray ? '#000000' : '#FFE169';
                  const emInt = isGray ? 0 : 0.35;
                  return (
                    <>
                      <mesh castShadow>
                        <boxGeometry args={[0.14, 0.12, 0.58]} />
                        <meshStandardMaterial color={bodyCol} emissive={emCol} emissiveIntensity={emInt} roughness={isGray ? 0.92 : 0.42} />
                      </mesh>
                      <mesh position={[0, 0.04, 0.04]} castShadow>
                        <boxGeometry args={[0.66, 0.04, 0.18]} />
                        <meshStandardMaterial color={wingCol} emissive={emCol} emissiveIntensity={emInt} roughness={isGray ? 0.92 : 0.42} />
                      </mesh>
                      <mesh position={[0, 0.06, -0.24]}>
                        <boxGeometry args={[0.26, 0.04, 0.10]} />
                        <meshStandardMaterial color={wingCol} roughness={0.55} />
                      </mesh>
                      <mesh position={[0, 0.11, -0.24]}>
                        <boxGeometry args={[0.04, 0.14, 0.12]} />
                        <meshStandardMaterial color={bodyCol} roughness={0.55} />
                      </mesh>
                      {/* Spinning wooden propeller */}
                      <mesh position={[0, 0, 0.31]} rotation={[0, 0, isGray ? 0.3 : timeSec * 12]}>
                        <boxGeometry args={[0.24, 0.04, 0.025]} />
                        <meshStandardMaterial color={isGray ? '#6C727A' : '#FFF4D6'} roughness={0.5} />
                      </mesh>
                    </>
                  );
                })()}
              </group>
            )}

            {/* 6. WARM STEAMING COCOA MUG */}
            {has('cocoa_mug') && (
              <group position={[0.02, 0.06, 0.12]} rotation={[0.2, 0, 0]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.11, 0.10, 0.20, 14]} />
                  <meshStandardMaterial color="#E76F51" roughness={0.42} />
                </mesh>
                <mesh position={[0, 0.08, 0]}>
                  <cylinderGeometry args={[0.095, 0.095, 0.04, 14]} />
                  <meshStandardMaterial color="#593520" roughness={0.35} />
                </mesh>
                <mesh position={[0.11, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <torusGeometry args={[0.055, 0.018, 8, 12]} />
                  <meshStandardMaterial color="#E76F51" roughness={0.42} />
                </mesh>
                {/* Gently rising white steam puffs */}
                {[0, 1, 2].map((i) => {
                  const p = (timeSec * 0.7 + i * 0.33) % 1;
                  return (
                    <mesh key={i} position={[Math.sin(timeSec * 2 + i) * 0.03, 0.14 + p * 0.26, 0]}>
                      <sphereGeometry args={[0.035 * (1 - p * 0.4), 8, 8]} />
                      <meshStandardMaterial color="#FFFFFF" transparent opacity={0.55 * (1 - p)} />
                    </mesh>
                  );
                })}
              </group>
            )}

            {/* 7. MAYOR'S GLEAMING GOLDEN POCKET WATCH */}
            {has('gold_watch') && (
              <group position={[0.04, 0.06, 0.14]} rotation={[0.25, -0.2, 0]}>
                <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                  <cylinderGeometry args={[0.16, 0.16, 0.055, 20]} />
                  <meshStandardMaterial color="#FFD166" emissive="#FFB703" emissiveIntensity={0.65} metalness={0.65} roughness={0.24} />
                </mesh>
                <mesh position={[0, 0, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.125, 0.125, 0.01, 18]} />
                  <meshStandardMaterial color="#FFFDF5" roughness={0.4} />
                </mesh>
                <mesh position={[0, 0.03, 0.038]}>
                  <boxGeometry args={[0.016, 0.08, 0.01]} />
                  <meshStandardMaterial color="#181C24" />
                </mesh>
                <mesh position={[0, 0.20, 0]}>
                  <torusGeometry args={[0.045, 0.012, 8, 12]} />
                  <meshStandardMaterial color="#FFD166" metalness={0.7} roughness={0.25} />
                </mesh>
              </group>
            )}

            {/* 8. RED HORSESHOE MAGNET + PAPERCLIP HOOK */}
            {has('jail_magnet_clip') && (
              <group position={[0.02, 0.04, 0.15]} rotation={[0.4, 0.2, 0]}>
                <mesh>
                  <torusGeometry args={[0.12, 0.034, 8, 16, Math.PI]} />
                  <meshStandardMaterial color="#E11D48" roughness={0.35} metalness={0.3} />
                </mesh>
                <mesh position={[-0.12, -0.05, 0]}>
                  <boxGeometry args={[0.068, 0.10, 0.068]} />
                  <meshStandardMaterial color="#CBD5E1" metalness={0.7} roughness={0.25} />
                </mesh>
                <mesh position={[0.12, -0.05, 0]}>
                  <boxGeometry args={[0.068, 0.10, 0.068]} />
                  <meshStandardMaterial color="#CBD5E1" metalness={0.7} roughness={0.25} />
                </mesh>
              </group>
            )}

            {/* 9. BRIGHT STRIPED UMBRELLA HELD OVERHEAD */}
            {has('umbrella_held') && (
              <group position={[0.0, 0.45, 0.05]}>
                {/* Handle pole */}
                <mesh position={[0, 0.55, 0]} castShadow>
                  <cylinderGeometry args={[0.03, 0.03, 1.55, 10]} />
                  <meshStandardMaterial color="#5C4033" roughness={0.6} />
                </mesh>
                {/* Umbrella Canopy */}
                <mesh position={[0, 1.28, 0]} castShadow>
                  <coneGeometry args={[0.98, 0.44, 12]} />
                  <meshStandardMaterial color="#38BDF8" roughness={0.48} />
                </mesh>
                <mesh position={[0, 1.30, 0]} rotation={[0, Math.PI / 6, 0]}>
                  <coneGeometry args={[0.99, 0.43, 6]} />
                  <meshStandardMaterial color="#FFE14D" roughness={0.48} />
                </mesh>
              </group>
            )}
          </group>
        </group>

        {/* POCKET-RISING GLOWING PAPER LANTERNS! */}
        {has('paper_lantern_rising') && (
          <group>
            {[0, 1, 2].map((i) => {
              const cycle = (timeSec * 0.42 + i * 0.34) % 1.0;
              const lx = (i === 0 ? 0.52 : i === 1 ? -0.48 : 0.34) + Math.sin(timeSec * 1.4 + i * 2) * 0.22;
              const ly = -0.15 + cycle * 2.95;
              const lz = 0.28 + Math.cos(timeSec * 1.1 + i) * 0.16;
              const sc = Math.min(1, cycle * 4.0) * (1 - Math.max(0, cycle - 0.82) * 4.5);
              return (
                <group key={i} position={[lx, ly, lz]} scale={[sc, sc, sc]}>
                  <mesh>
                    <cylinderGeometry args={[0.17, 0.13, 0.30, 14]} />
                    <meshStandardMaterial
                      color="#FFCF70"
                      emissive="#FF9E2C"
                      emissiveIntensity={1.65}
                      roughness={0.45}
                    />
                  </mesh>
                  <mesh position={[0, 0.16, 0]}>
                    <cylinderGeometry args={[0.13, 0.17, 0.04, 14]} />
                    <meshStandardMaterial color="#D95D39" roughness={0.6} />
                  </mesh>
                  <mesh position={[0, -0.16, 0]}>
                    <cylinderGeometry args={[0.13, 0.10, 0.04, 14]} />
                    <meshStandardMaterial color="#D95D39" roughness={0.6} />
                  </mesh>
                  <mesh position={[0, -0.24, 0]}>
                    <cylinderGeometry args={[0.015, 0.03, 0.12, 6]} />
                    <meshStandardMaterial color="#FFE14D" emissive="#FFB703" emissiveIntensity={0.8} />
                  </mesh>
                </group>
              );
            })}
            <pointLight position={[0.45, 0.9, 0.6]} color="#FFBA52" intensity={4.5} distance={6} />
          </group>
        )}

        {/* CLARA'S SPECTACULAR MULTI-LANTERN BURST (TWIST REVEAL!) */}
        {has('lantern_burst') && (
          <group>
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
              const cycle = (timeSec * 0.36 + i * 0.125) % 1.0;
              const ang = (i / 8) * Math.PI * 2 + timeSec * 0.35;
              const rad = 0.55 + (i % 3) * 0.42;
              const lx = Math.cos(ang) * rad;
              const ly = -0.1 + cycle * 4.2;
              const lz = Math.sin(ang) * rad * 0.7;
              const sc = Math.min(1.1, cycle * 4.5);
              return (
                <group key={i} position={[lx, ly, lz]} scale={[sc, sc, sc]}>
                  <mesh>
                    <cylinderGeometry args={[0.18, 0.14, 0.32, 12]} />
                    <meshStandardMaterial
                      color={i % 2 === 0 ? '#FFD479' : '#FFB5C8'}
                      emissive={i % 2 === 0 ? '#FF9F1C' : '#FF5D8F'}
                      emissiveIntensity={1.8}
                    />
                  </mesh>
                </group>
              );
            })}
            <pointLight position={[0, 1.4, 0.8]} color="#FFD166" intensity={7} distance={10} />
          </group>
        )}

        {/* WARM PULSING GOLDEN HEART AURA */}
        {has('golden_heart_glow') && (
          <group position={[0, 0.24, 0.42]} scale={[0.9 + Math.sin(timeSec * 3.2) * 0.08, 0.9 + Math.sin(timeSec * 3.2) * 0.08, 1]}>
            <mesh position={[-0.08, 0.04, 0]}>
              <sphereGeometry args={[0.11, 12, 10]} />
              <meshStandardMaterial color="#FF6B9D" emissive="#FF477E" emissiveIntensity={1.6} />
            </mesh>
            <mesh position={[0.08, 0.04, 0]}>
              <sphereGeometry args={[0.11, 12, 10]} />
              <meshStandardMaterial color="#FF6B9D" emissive="#FF477E" emissiveIntensity={1.6} />
            </mesh>
            <mesh position={[0, -0.08, 0]} rotation={[0, 0, Math.PI]}>
              <coneGeometry args={[0.175, 0.22, 12]} />
              <meshStandardMaterial color="#FF6B9D" emissive="#FF477E" emissiveIntensity={1.6} />
            </mesh>
          </group>
        )}

        {/* FLAKING GRAY MEMORY DUST */}
        {has('memory_dust_gray') && (
          <group>
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
              const p = (timeSec * 0.65 + i * 0.14) % 1.0;
              const ang = i * 0.9 + timeSec * 0.8;
              return (
                <mesh
                  key={i}
                  position={[
                    Math.cos(ang) * (0.45 + p * 0.55),
                    -0.2 + p * 1.4,
                    Math.sin(ang) * (0.35 + p * 0.4),
                  ]}
                  rotation={[timeSec + i, timeSec * 1.4, 0]}
                >
                  <dodecahedronGeometry args={[0.055 * (1 - p * 0.5), 0]} />
                  <meshStandardMaterial color="#9CA3AF" transparent opacity={0.75 * (1 - p)} roughness={0.95} />
                </mesh>
              );
            })}
          </group>
        )}
      </group>

      {/* OVERHEAD WEATHER PROPS: PERSONAL RAINCLOUD + FALLING RAINDROPS + RAINBOW HALO */}
      {(has('raincloud_small') || has('raincloud_storm')) && (
        <group position={[0, has('raincloud_storm') ? 3.05 : 2.95, 0.02]}>
          {(() => {
            const isStorm = has('raincloud_storm');
            const cloudCol = isStorm ? '#475569' : '#94A3B8';
            const cloudCol2 = isStorm ? '#334155' : '#CBD5E1';
            const s = isStorm ? 1.32 : 0.88;
            const flash = isStorm && Math.sin(timeSec * 9.0) > 0.92;
            return (
              <group scale={[s, s, s]}>
                <mesh position={[0, 0.14, 0]} castShadow>
                  <sphereGeometry args={[0.38, 14, 10]} />
                  <meshStandardMaterial color={cloudCol} roughness={0.9} />
                </mesh>
                <mesh position={[-0.32, 0.04, 0.04]} castShadow>
                  <sphereGeometry args={[0.28, 12, 10]} />
                  <meshStandardMaterial color={cloudCol2} roughness={0.9} />
                </mesh>
                <mesh position={[0.34, 0.05, -0.02]} castShadow>
                  <sphereGeometry args={[0.30, 12, 10]} />
                  <meshStandardMaterial color={cloudCol2} roughness={0.9} />
                </mesh>
                <mesh position={[0.04, 0.0, 0.22]}>
                  <sphereGeometry args={[0.24, 10, 8]} />
                  <meshStandardMaterial color={cloudCol} roughness={0.9} />
                </mesh>
                {/* Periodic comic golden lightning bolt inside stormcloud! */}
                {flash && (
                  <mesh position={[0.05, -0.34, 0.10]} rotation={[0, 0, -0.25]}>
                    <coneGeometry args={[0.09, 0.48, 4]} />
                    <meshStandardMaterial color="#FFF3B0" emissive="#FFE14D" emissiveIntensity={3.0} />
                  </mesh>
                )}
                {/* Animated Falling 3D Blue Raindrops */}
                {Array.from({ length: isStorm ? 12 : 7 }).map((_, idx) => {
                  const dropP = (timeSec * (isStorm ? 2.4 : 1.7) + idx * 0.17) % 1.0;
                  const rx = ((idx % 5) - 2) * 0.17;
                  const rz = (Math.floor(idx / 5) - 0.5) * 0.18;
                  return (
                    <mesh key={idx} position={[rx, -0.18 - dropP * 2.1, rz]}>
                      <capsuleGeometry args={[0.018, 0.10, 4, 6]} />
                      <meshStandardMaterial
                        color="#60A5FA"
                        emissive="#38BDF8"
                        emissiveIntensity={0.6}
                        transparent
                        opacity={0.85 * (1 - dropP * 0.4)}
                      />
                    </mesh>
                  );
                })}
              </group>
            );
          })()}
        </group>
      )}

      {/* SHIMMERING 3D RAINBOW ARC BEHIND/ABOVE CHARACTER */}
      {has('rainbow_halo') && (
        <group position={[0, 1.55, -0.35]}>
          {[
            ['#FF4D6D', 1.55],
            ['#FF9F1C', 1.44],
            ['#FFE14D', 1.33],
            ['#4ADE80', 1.22],
            ['#38BDF8', 1.11],
            ['#A855F7', 1.00],
          ].map(([col, rad], idx) => (
            <mesh key={idx}>
              <torusGeometry args={[rad as number, 0.058, 10, 32, Math.PI]} />
              <meshStandardMaterial
                color={col as string}
                emissive={col as string}
                emissiveIntensity={0.95}
                roughness={0.35}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};
