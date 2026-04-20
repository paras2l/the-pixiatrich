// @ts-nocheck
import React, { useEffect, useRef } from 'react';
import * as PIXI from 'pixi.js';
import { Live2DModel } from 'pixi-live2d-display';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { VRMLoaderPlugin } from '@pixiv/three-vrm';

import { eventBus } from '../../core/event_bus.ts';

/**
 * PIXI V6.0 - Waifu Neural Rendering Engine
 */
export const WaifuEngine: React.FC<{ 
    modelUrl: string; 
    mode: '2d' | '3d'; 
    action?: string; 
    scale?: number;
    arousal?: number; // Sentient brain pulse [0-1]
}> = ({ modelUrl, mode, action, scale = 1.0, arousal = 0.5 }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const modelRef = useRef<any>(null);

    const [isLoading, setIsLoading] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);

    useEffect(() => {
        setIsLoading(true);
        setError(null);
        
        if (mode === '2d') init2D();
        else init3D();

        return () => {
            if (modelRef.current) modelRef.current.destroy?.();
        };
    }, [modelUrl, mode]);

    const init2D = async () => {
        try {
            const app = new PIXI.Application({
                view: canvasRef.current!,
                transparent: true,
                autoStart: true,
                resizeTo: window
            });

            // --- LOADING SHIM ---
            console.log(`[PIXI_RENDER] Manifesting Neural Avatar from: ${modelUrl}`);
            const model = await Live2DModel.from(modelUrl);
            
            app.stage.addChild(model);
            modelRef.current = model;
            model.interactive = true;
            setIsLoading(false);
            
            // --- HIT DETECTION ---
            model.on('pointerdown', (e) => {
                const hitAreas = model.hitTest(e.data.global.x, e.data.global.y);
                if (hitAreas.length > 0) {
                    const part = hitAreas[0];
                    eventBus.emit('sos:interaction:hit', { part });
                }
            });

            // --- NEURAL WIRING: LIP-SYNC ---
            let isSpeaking = false;
            if (typeof window !== 'undefined' && (window as any).assistant) {
                (window as any).assistant.onTTSStatus(({ active }) => {
                    isSpeaking = active;
                });
            }

            // --- ANIMATION LOOP ---
            app.ticker.add(() => {
                if (!model || !model.internalModel || !model.internalModel.coreModel) return;

                model.scale.set(scale, scale);
                
                // PIXI PULSE: Adjust breathing based on arousal
                const breathSpeed = 0.05 + (arousal * 0.1);
                const breathValue = (Math.sin(Date.now() * breathSpeed / 20) + 1) / 2;
                
                // Attempt both Cubism 2 and 4 parameter IDs
                try {
                    model.internalModel.coreModel.setParameterValueById('ParamBreath', breathValue);
                    if (isSpeaking) {
                        const mouthOpen = (Math.sin(Date.now() / 50) + 1) / 2 * 0.8;
                        model.internalModel.coreModel.setParameterValueById('ParamMouthOpenY', mouthOpen);
                    }
                } catch (e) {
                    // Silently fail for missing parameters in different versions
                }
            });

            // Procedural Blinking & Life
            model.on('modelLoaded', () => {
                console.log('[PIXI_RENDER] 2D Model Stabilized.');
                const blinkInterval = setInterval(() => {
                    if (!model || !model.internalModel || !model.internalModel.coreModel) return;
                    if (!isSpeaking) {
                      try {
                        model.internalModel.coreModel.setParameterValueById('ParamEyeLOpen', 0);
                        model.internalModel.coreModel.setParameterValueById('ParamEyeROpen', 0);
                        setTimeout(() => {
                            if (model?.internalModel?.coreModel) {
                                model.internalModel.coreModel.setParameterValueById('ParamEyeLOpen', 1);
                                model.internalModel.coreModel.setParameterValueById('ParamEyeROpen', 1);
                            }
                        }, 150);
                      } catch (e) {}
                    }
                }, 3000 - (arousal * 1000) + Math.random() * 2000);
                
                return () => clearInterval(blinkInterval);
            });
        } catch (err) {
            console.error('[PIXI_RENDER] Manifestation Failed:', err);
            setError(`Failed to manifest avatar core: ${err.message}`);
            setIsLoading(false);
        }
    };

    const init3D = async () => {
        try {
            const scene = new THREE.Scene();
            const camera = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.1, 1000);
            camera.position.set(0, 1.4, 0.7);

            const renderer = new THREE.WebGLRenderer({ canvas: canvasRef.current!, alpha: true, antialias: true });
            renderer.setSize(window.innerWidth, window.innerHeight);

            const loader = new GLTFLoader();
            loader.register((parser) => new VRMLoaderPlugin(parser));

            loader.load(modelUrl, (gltf) => {
                const vrm = gltf.userData.vrm;
                scene.add(vrm.scene);
                modelRef.current = vrm;
                console.log('[PIXI_RENDER] 3D VRM Model Manifested.');
                setIsLoading(false);
            }, undefined, (e) => {
                setError(`Failed to load 3D core: ${e.message}`);
                setIsLoading(false);
            });

            const animate = () => {
                requestAnimationFrame(animate);
                renderer.render(scene, camera);
            };
            animate();
        } catch (err) {
            setError(err.message);
            setIsLoading(false);
        }
    };

    return (
        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            {isLoading && (
                <div style={{ 
                    position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
                    color: '#00f3ff', fontFamily: 'Space Mono, monospace', fontSize: '12px'
                }}>
                    MANIFESTING...
                </div>
            )}
            {error && (
                <div style={{ 
                    position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
                    color: '#ff4b4b', fontFamily: 'Space Mono, monospace', fontSize: '10px', textAlign: 'center'
                }}>
                    CORE SYSTEM FAILURE<br/>{error}
                </div>
            )}
            <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} />
        </div>
    );
};

