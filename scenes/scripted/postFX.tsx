import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useCurrentFrame } from 'remotion';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/** Filmic finish (display space): vignette + fine animated grain + gentle highlight roll-off. */
const FinishShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 0.32 }, uGrain: { value: 0.03 }, uSat: { value: 1.28 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime; uniform float uVig; uniform float uGrain; uniform float uSat; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + uTime*7.13) * 43758.5453); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b));
      float vib = uSat + (1.0 - (mx - mn)) * 0.18;
      c.rgb = mix(vec3(l), c.rgb, vib);
      c.rgb = mix(c.rgb, c.rgb * c.rgb * (3.0 - 2.0 * c.rgb), 0.18);
      vec2 d = (vUv - 0.5) * vec2(0.85, 1.0);
      float v = smoothstep(0.85, 0.25, length(d));
      c.rgb *= mix(1.0 - uVig, 1.0, v);
      c.rgb += (h(vUv * 1000.0) - 0.5) * uGrain;
      gl_FragColor = vec4(clamp(c.rgb, 0.0, 1.0), c.a);
    }`,
};

/** Pro render finish: soft env reflections, GTAO contact shadows, bloom, vignette+grain. Takes over rendering. */
export const PostFX: React.FC<{ bloom?: number; ao?: boolean; env?: number; focus?: number }> = ({ bloom = 0.15, ao = true, env = 0.2, focus = 4 }) => {
  const { gl, scene, camera, size } = useThree();
  const frame = useCurrentFrame();

  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const tex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = tex;
    scene.environmentIntensity = env;
    return () => { scene.environment = null; tex.dispose(); pm.dispose(); };
  }, [gl, scene, env]);

  const { composer, finish, bokeh } = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(size.width, size.height, { type: THREE.HalfFloatType, samples: 4 });
    const c = new EffectComposer(gl, rt);
    c.setPixelRatio(1);
    c.setSize(size.width, size.height);
    c.addPass(new RenderPass(scene, camera));
    if (ao) {
      const g = new GTAOPass(scene, camera, size.width, size.height);
      g.blendIntensity = 0.6;
      g.updateGtaoMaterial({ radius: 0.5, distanceExponent: 1.5, thickness: 1.0, scale: 1.0, samples: 12 });
      g.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
      c.addPass(g);
    }
    const b = new BokehPass(scene, camera, { focus: 4, aperture: 0.00035, maxblur: 0.007 });
    c.addPass(new UnrealBloomPass(new THREE.Vector2(size.width / 2, size.height / 2), bloom, 0.4, 1.25));
    c.addPass(new OutputPass());
    const f = new ShaderPass(FinishShader);
    return { composer: c, finish: f, bokeh: b };
  }, [gl, scene, camera, size.width, size.height, ao, bloom]);

  useEffect(() => () => composer.dispose(), [composer]);

  useFrame(() => {
    finish.uniforms.uTime.value = frame * 0.37;
    (bokeh.uniforms as any).focus.value = focus;
    composer.render();
  }, 1);
  return null;
};
