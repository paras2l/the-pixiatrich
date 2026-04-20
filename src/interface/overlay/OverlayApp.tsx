// @ts-nocheck
import React, { useState, useEffect } from 'react';
import { WaifuEngine } from './WaifuEngine';

/**
 * PIXI - Sovereign Overlay Application
 * 
 * This is the UI that runs in the transparent window.
 * It manages the avatar's presence and animations.
 */
export const OverlayApp: React.FC = () => {
    const [persona, setPersona] = useState('PIXI');
    const [isVisible, setIsVisible] = useState(true);
    const [isOrb, setIsOrb] = useState(false);
    const [model, setModel] = useState(() => {
        const saved = localStorage.getItem('pixi_sos_model');
        return saved ? JSON.parse(saved) : {
            url: '/models/shizuku/shizuku.model.json',
            mode: '2d'
        };
    });

    const personaModels: Record<string, string> = {
        'PIXI': '/models/shizuku/shizuku.model.json',
        'PATRICK': '/models/haru/haru_greeter_t03.model3.json'
    };

    const [stature, setStature] = useState(() => {
        const saved = localStorage.getItem('pixi_sos_stature');
        return saved ? JSON.parse(saved) : { width: 450, height: 600, scale: 1.0 };
    });
    const [position, setPosition] = useState({ x: 0, y: 0 }); // For Web/Mobile dragging
    const [visuals, setVisuals] = useState(() => {
        const saved = localStorage.getItem('pixi_sos_visuals');
        return saved ? JSON.parse(saved) : { hue: 0, saturation: 1 };
    });
    const [isDancing, setIsDancing] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [isBlind, setIsBlind] = useState(false);
    const [isSeeing, setIsSeeing] = useState(false); // Brief glow on pulse
    const [arousal, setArousal] = useState(0.5); // Sentient Brain state [0-1]
    const dragRef = useRef({ startX: 0, startY: 0 });

    useEffect(() => {
        // --- SENSES: AUDIO PULSE ---
        if (window.assistant) {
            window.assistant.onAudioPeak(({ level }) => {
                if (level > 0.8) {
                    setIsDancing(true);
                    setTimeout(() => setIsDancing(false), 800);
                }
            });

            // Perception Pulse Feedback
            window.assistant.onPerceptionPulse((data) => {
                setIsSeeing(true);
                if (data.situation?.arousal !== undefined) {
                    setArousal(data.situation.arousal);
                }
                if (data.situation?.pleasure !== undefined) {
                    // Pleasure (Valence) can drive Hue or Saturation
                    const hueShift = data.situation.pleasure > 0.5 ? 0 : 200; // Blue for cold/neutral, warm for pleased
                    setVisuals(v => ({ ...v, saturation: 0.5 + data.situation.pleasure }));
                }
                setTimeout(() => setIsSeeing(false), 300);
            });

            // Perception State Tracking
            window.assistant.onPerceptionState(({ blind }) => {
                setIsBlind(blind);
            });

            window.electron?.ipcRenderer.send('audio:monitor:start');
        }

        // --- BRAIN: PERSONA SYNC ---
        const unsub = eventBus.on('persona:changed', (e: any) => {
            setPersona(e.to);
            if (personaModels[e.to]) {
                setModel({ url: personaModels[e.to], mode: '2d' });
            }
        });

        // --- BRAIN: RESIZE COMMANDS ---
        const handleResize = (preset: any) => {
            console.log(`📏 [SOS] Applying Stature Shift:`, preset);
            setStature(preset);
            localStorage.setItem('pixi_sos_stature', JSON.stringify(preset));

            // If Electron, physically resize the window
            if (window.electron) {
                window.electron.ipcRenderer.send('sos:window:resize', preset);
            }
        };
        eventBus.on('sos:overlay:resize', (preset) => {
            handleResize(preset);
            if (preset.isOrb) setIsOrb(true);
            else setIsOrb(false);
        });

        // --- BRAIN: MANIFESTATION CONTROL ---
        eventBus.on('sos:manifestation:hide', () => {
            console.log('👻 [SOS] Pixicha Fading Away...');
            setIsVisible(false);
        });
        eventBus.on('sos:manifestation:show', () => {
            console.log('✨ [SOS] Pixicha Manifesting...');
            setIsVisible(true);
        });

        // --- INTERACTION: GOD MODE (ALT+G) ---
        const handleKeys = (e: KeyboardEvent) => {
            if (e.altKey && e.key === 'g') {
                const newHue = (visuals.hue + 45) % 360;
                setVisuals(v => ({ ...v, hue: newHue }));
                localStorage.setItem('pixi_sos_visuals', JSON.stringify({ ...visuals, hue: newHue }));
            }
        };

        window.addEventListener('keydown', handleKeys);
        console.log('[SOS] Pixi/Patrick Neural Overlay Active.');

        return () => {
            window.removeEventListener('keydown', handleKeys);
            eventBus.off('sos:overlay:resize', handleResize);
            unsub();
        };
    }, [visuals]);

    // --- INTERACTION: DRAG LOGIC (WEB/MOBILE) ---
    const startDrag = (e: any) => {
        if (window.electron) return; // Desktop uses KWin/Native dragging
        setIsDragging(true);
        const touch = e.touches ? e.touches[0] : e;
        dragRef.current = { startX: touch.clientX - position.x, startY: touch.clientY - position.y };
    };

    const onDrag = (e: any) => {
        if (!isDragging) return;
        const touch = e.touches ? e.touches[0] : e;
        setPosition({
            x: touch.clientX - dragRef.current.startX,
            y: touch.clientY - dragRef.current.startY
        });
    };

    return (
        <div 
            onMouseMove={onDrag}
            onMouseUp={() => setIsDragging(false)}
            onMouseLeave={() => setIsDragging(false)}
            onTouchMove={onDrag}
            onTouchEnd={() => setIsDragging(false)}
            style={{ 
                width: '100vw', 
                height: '100vh', 
                background: 'transparent',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'flex-end',
                overflow: 'hidden',
                userSelect: 'none',
                touchAction: 'none'
            }}
        >
            {/* Vision-Glow Privacy Heartbeat */}
            <div 
                onClick={() => window.electron?.ipcRenderer.send('system:command', { command: 'PERCEPTION_TOGGLE' })}
                style={{
                    position: 'absolute',
                    top: '20px',
                    right: '20px',
                    zIndex: 100,
                    cursor: 'pointer',
                    fontSize: '24px',
                    color: isBlind ? '#ff4b4b' : (isSeeing ? '#00f3ff' : '#00a8ff'),
                    textShadow: isBlind ? '0 0 10px rgba(255, 75, 75, 0.5)' : (isSeeing ? '0 0 20px #00f3ff' : 'none'),
                    transition: 'all 0.3s ease',
                    opacity: isBlind ? 0.3 : 1,
                    animation: isBlind ? 'none' : `pulse ${1.5 - (arousal * 1.2)}s infinite alternate`
                }}
                title={isBlind ? "Senses are Blindfolded" : `${persona} is Observing (Context Arousal: ${Math.round(arousal * 100)}%)`}
            >
                <style>{`
                    @keyframes pulse {
                        from { transform: scale(0.9); opacity: 0.6; }
                        to { transform: scale(1.1); opacity: 1; }
                    }
                `}</style>
                {isBlind ? '👁️‍🗨️' : '👁️'}
            </div>

            <div 
                className="pixicha-manifest"
                style={{ 
                    width: isOrb ? '120px' : (window.electron ? '100%' : `${stature.width}px`), 
                    height: isOrb ? '120px' : (window.electron ? '100%' : `${stature.height}px`),
                    filter: `hue-rotate(${visuals.hue}deg) saturate(${visuals.saturation})`,
                    transform: isOrb ? 'scale(0.8)' : (window.electron ? 'none' : `translate(${position.x}px, ${position.y}px)`),
                    transition: isDragging ? 'none' : 'all 2s cubic-bezier(0.4, 0, 0.2, 1)',
                    opacity: isVisible ? 1 : 0,
                    pointerEvents: isVisible ? 'auto' : 'none',
                    position: isOrb ? 'fixed' : 'relative',
                    bottom: isOrb ? '20px' : '0',
                    right: isOrb ? '20px' : '0',
                    borderRadius: isOrb ? '50%' : '0',
                    boxShadow: isOrb ? `0 0 ${20 + (arousal * 30)}px rgba(0, 243, 255, ${0.3 + arousal})` : 'none',
                    border: isOrb ? '2px solid rgba(0, 243, 255, 0.2)' : 'none',
                    overflow: 'hidden'
                }}
            >
                <WaifuEngine 
                    modelUrl={model.url} 
                    mode={model.mode} 
                    action={isDancing ? 'dance' : (isOrb ? 'idle' : 'idle')}
                    scale={isOrb ? 1.2 : stature.scale} // Zoom into head/orb area
                    arousal={arousal}
                />
            </div>
            
            {/* Draggable Zone (Native for Desktop, DOM for Web/Mobile) */}
            <div 
                onMouseDown={startDrag}
                onTouchStart={startDrag}
                style={{ 
                    position: 'absolute', 
                    top: 0, 
                    left: 0, 
                    width: '100%', 
                    height: '100%', 
                    zIndex: 0,
                    WebkitAppRegion: isDragging ? 'no-drag' : 'drag',
                    cursor: isDragging ? 'grabbing' : 'grab'
                }} 
            />
        </div>
    );
};

