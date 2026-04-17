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

    useEffect(() => {
        if (mode === '2d') init2D();
        else init3D();

        return () => {
            if (modelRef.current) modelRef.current.destroy?.();
        };
    }, [modelUrl, mode]);

    const init2D = async () => {
        const app = new PIXI.Application({
            view: canvasRef.current!,
            transparent: true,
            autoStart: true,
            resizeTo: window
        });

        const model = await Live2DModel.from(modelUrl);
        app.stage.addChild(model);
        modelRef.current = model;
        
        model.interactive = true;
        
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
            model.scale.set(scale, scale);
            
            // PIXI PULSE: Adjust breathing based on arousal
            const breathSpeed = 0.05 + (arousal * 0.1);
            const breathValue = (Math.sin(Date.now() * breathSpeed / 20) + 1) / 2;
            model.internalModel.coreModel.setParameterValueById('ParamBreath', breathValue);

            if (isSpeaking) {
                const mouthOpen = (Math.sin(Date.now() / 50) + 1) / 2 * 0.8;
                model.internalModel.coreModel.setParameterValueById('ParamMouthOpenY', mouthOpen);
            }
        });

        // Procedural Blinking & Life
        model.on('modelLoaded', () => {
            console.log('[PIXI_RENDER] 2D Model Manifested.');
            setInterval(() => {
                if (!isSpeaking) {
                  model.internalModel.coreModel.setParameterValueById('ParamEyeLOpen', 0);
                  model.internalModel.coreModel.setParameterValueById('ParamEyeROpen', 0);
                  setTimeout(() => {
                      model.internalModel.coreModel.setParameterValueById('ParamEyeLOpen', 1);
                      model.internalModel.coreModel.setParameterValueById('ParamEyeROpen', 1);
                  }, 150);
                }
            }, 3000 - (arousal * 1000) + Math.random() * 2000);
        });
    };

    const init3D = async () => {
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
        });

        const animate = () => {
            requestAnimationFrame(animate);
            renderer.render(scene, camera);
        };
        animate();
    };

    return <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} />;
};

