// @ts-nocheck
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { gsap } from 'gsap';
import { eventBus } from '../../core/event_bus.ts';

/**
 * PIXI V2 God-Tier System Visualizer (The Neural Flux Orb)
 * 
 * Synthesized from:
 * - aguscruiz/voiceorb (Elite Audio Reactivity)
 * - 21st.dev (Magic UI Visual Density)
 * - N.E.K.O (Local-first, high-perf WebGL)
 */

export class SystemVisualizer {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer;
  private clock: THREE.Clock;
  
  // Layered Objects
  private core: THREE.Mesh;
  private shell: THREE.Mesh;
  
  // Uniforms for Shader Control
  private coreUniforms = {
    uTime: { value: 0.0 },
    uIntensity: { value: 0.15 },
    uColor: { value: new THREE.Color(0xffffff) }, // Pure Core
    uGlowColor: { value: new THREE.Color(0x00ffff) }, // Cyan Glow
    uHandshake: { value: 0.0 }, // 0.0 to 1.0 (V5 Gold Pulse)
    uVibeOffset: { value: 0.0 }  // Shift based on emotion
  };

  private shellUniforms = {
    uTime: { value: 0.0 },
    uIntensity: { value: 0.05 },
    uColor: { value: new THREE.Color(0x00ffff) }
  };

  constructor(container: HTMLElement) {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 1000);
    this.camera.position.z = 4;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ReinhardToneMapping;
    container.appendChild(this.renderer.domElement);

    this.setupPostProcessing(container);
    this.createLayers();
    
    this.clock = new THREE.Clock();
    this.setupListeners();
    this.animate();
  }

  private setupPostProcessing(container: HTMLElement): void {
    const renderScene = new RenderPass(this.scene, this.camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(container.clientWidth, container.clientHeight),
      1.8, 0.5, 0.8
    );
    
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(renderScene);
    this.composer.addPass(bloomPass);
  }

  private createLayers(): void {
    // 1. The Core (The Soul)
    const coreGeom = new THREE.IcosahedronGeometry(1.2, 80); // High density for smooth noise
    const coreMat = new THREE.ShaderMaterial({
      uniforms: this.coreUniforms,
      vertexShader: this.getCoreVertexShader(),
      fragmentShader: this.getCoreFragmentShader(),
      transparent: true,
      blending: THREE.AdditiveBlending
    });
    this.core = new THREE.Mesh(coreGeom, coreMat);
    this.scene.add(this.core);

    // 2. The Neural Shell (The Mind)
    const shellGeom = new THREE.IcosahedronGeometry(1.5, 20); // Lower density for geometric spikes
    const shellMat = new THREE.MeshBasicMaterial({
      color: 0x00ffff,
      wireframe: true,
      transparent: true,
      opacity: 0.1,
      blending: THREE.AdditiveBlending
    });
    this.shell = new THREE.Mesh(shellGeom, shellMat);
    this.scene.add(this.shell);
  }

  private setupListeners(): void {
    // V5 NEURAL HANDSHAKE (The Gold Pulse)
    eventBus.on('system:handshake:v5', () => {
      console.log('[VISUAL] V5 Neural Handshake Initialized.');
      gsap.to(this.coreUniforms.uHandshake, { 
        value: 1.0, duration: 1.5, ease: "expo.out" 
      });
      gsap.to(this.coreUniforms.uIntensity, { 
        value: 1.5, duration: 0.5, yoyo: true, repeat: 1 
      });
      // Shift to White-Gold aura
      gsap.to(this.coreUniforms.uGlowColor.value, { 
        r: 1.0, g: 0.84, b: 0.0, duration: 2.0 
      });
    });

    // EMOTIONAL WEAVING (Color & Flux Shift)
    eventBus.on('brain:emotion:changed', (state: any) => {
      // Frustration = Cyan-Green jaggedness
      // Joy = Pure White-Gold smoothness
      // Caution = Amber-Red depth
      let targetColor = new THREE.Color(0x00ffff);
      if (state.frustration > 0.5) targetColor = new THREE.Color(0x00ffcc);
      if (state.joy > 0.5) targetColor = new THREE.Color(0xffd700);
      if (state.caution > 0.5) targetColor = new THREE.Color(0xff8c00);

      gsap.to(this.coreUniforms.uGlowColor.value, { 
        r: targetColor.r, g: targetColor.g, b: targetColor.b, duration: 1.0 
      });
      
      this.coreUniforms.uVibeOffset.value = state.curiosity * 2.0;
    });

    // Heartbeat Pulse
    eventBus.on('system:heartbeat:tick', () => {
      gsap.to(this.coreUniforms.uIntensity, { 
        value: 0.6 + (this.coreUniforms.uVibeOffset.value * 0.1), 
        duration: 0.1, yoyo: true, repeat: 1, ease: "power2.out" 
      });
    });

    // Voice Reactivity
    eventBus.on('perception:voice:processing', (data) => {
      const power = Math.min(2.0, (data.audioLength || 1) * 0.2);
      gsap.to(this.coreUniforms.uIntensity, { value: power, duration: 0.05 });
    });
  }

  private animate(): void {
    requestAnimationFrame(() => this.animate());
    const delta = this.clock.getElapsedTime();

    this.coreUniforms.uTime.value = delta;
    this.shellUniforms.uTime.value = delta;

    this.core.rotation.y += 0.002;
    this.shell.rotation.y -= 0.003;

    this.composer.render();
  }

  private getCoreVertexShader(): string {
    return `
      varying vec2 vUv;
      varying float vNoise;
      uniform float uTime;
      uniform float uIntensity;
      uniform float uVibeOffset;

      // GLSL snoise implementation (collapsed for brevity)
      vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
      vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
      vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
      vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

      float snoise(vec3 v) {
        const vec2  C = vec2(1.0/6.0, 1.0/3.0) ;
        const vec4  D = vec4(0.0, 0.5, 1.0, 2.0);
        vec3 i  = floor(v + dot(v, C.yyy) );
        vec3 x0 =   v - i + dot(i, C.xxx) ;
        vec3 g = step(x0.yzx, x0.xyz);
        vec3 l = 1.0 - g;
        vec3 i1 = min( g.xyz, l.zxy );
        vec3 i2 = max( g.xyz, l.zxy );
        vec3 x1 = x0 - i1 + C.xxx;
        vec3 x2 = x0 - i2 + C.yyy;
        vec3 x3 = x0 - D.yyy;
        i = mod289(i);
        vec4 p = permute( permute( permute(
                  i.z + vec4(0.0, i1.z, i2.z, 1.0 ))
                + i.y + vec4(0.0, i1.y, i2.y, 1.0 ))
                + i.x + vec4(0.0, i1.x, i2.x, 1.0 ));
        float n_ = 0.142857142857;
        vec3  ns = n_ * D.wyz - D.xzx;
        vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
        vec4 x_ = floor(j * ns.z);
        vec4 y_ = floor(j - 7.0 * x_ );
        vec4 x = x_ *ns.x + ns.yyyy;
        vec4 y = y_ *ns.x + ns.yyyy;
        vec4 h = 1.0 - abs(x) - abs(y);
        vec4 b0 = vec4( x.xy, y.xy );
        vec4 b1 = vec4( x.zw, y.zw );
        vec4 s0 = floor(b0)*2.0 + 1.0;
        vec4 s1 = floor(b1)*2.0 + 1.0;
        vec4 sh = -step(h, vec4(0.0));
        vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy ;
        vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww ;
        vec3 p0 = vec3(a0.xy,h.x);
        vec3 p1 = vec3(a0.zw,h.y);
        vec3 p2 = vec3(a1.xy,h.z);
        vec3 p3 = vec3(a1.zw,h.w);
        vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
        p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
        vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
        m = m * m;
        return 42.0 * dot( m*m, vec4( dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3) ) );
      }

      void main() {
        vUv = uv;
        vNoise = snoise(position * (1.5 + uVibeOffset) + uTime * 0.5) * uIntensity;
        vec3 newPosition = position + normal * vNoise;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
      }
    `;
  }

  private getCoreFragmentShader(): string {
    return `
      varying vec2 vUv;
      varying float vNoise;
      uniform vec3 uColor;
      uniform vec3 uGlowColor;
      uniform float uHandshake;

      void main() {
        vec3 gold = vec3(1.0, 0.84, 0.0);
        vec3 baseColor = mix(uColor, uGlowColor, vNoise + 0.3);
        // Weave in the Gold Handshake aura
        vec3 finalColor = mix(baseColor, gold, uHandshake * vNoise);
        gl_FragColor = vec4(finalColor * (vNoise + 0.8), 0.7 + vNoise);
      }
    `;
  }
}

export default SystemVisualizer;

