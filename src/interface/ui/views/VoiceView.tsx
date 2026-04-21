// @ts-nocheck
import React, { useState, useEffect, useRef } from 'react';
import SpaceSphere from '../SpaceSphere.tsx';
import RoboticHud from '../RoboticHud.tsx';
import { eventBus } from '../../../core/event_bus.ts';
// import { capabilityMatrix } from '../../../core/capabilities/CapabilityMatrix';
const capabilityMatrix: any = (globalThis as any).capabilityMatrix || { api: true, voice: true, mode: 'online' };

/**
 * PIXI V0 [SINGULARITY] Voice View — THE SOVEREIGN EAR
 *
 * FULLY WIRED MIC → BRAIN PIPELINE:
 * Browser SpeechRecognition (Whisper-quality in Chrome) → interim results → brain:think
 * No wake word needed in VoiceView — PIXI listens ALWAYS.
 * Voice commands → brain → action + spoken response.
 */

const VoiceView: React.FC = () => {
  const [status, setStatus] = useState('Listening...');
  const [transcript, setTranscript] = useState('');
  const [subtext, setSubtext] = useState('Speak naturally. PIXI is always listening.');
  const [isProcessing, setIsProcessing] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const recognitionRef = useRef<any>(null);
  const restartTimerRef = useRef<any>(null);

  // ──────────────────────────────────────────────────────────────────────────
  // CORE: Start the always-on speech recognition → brain pipeline
  // ──────────────────────────────────────────────────────────────────────────
  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSubtext('⚠️ Browser does not support Speech Recognition. Use Chrome/Edge.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;       // Keep listening always — never stop
    recognition.interimResults = true;   // Show words as they form
    recognition.lang = 'en-US';
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setMicActive(true);
      setStatus('Listening...');
      setSubtext('Speak naturally. PIXI is always listening.');
      console.log('🎤 [VOICEVIEW] Sovereign Ear ACTIVE — continuous mode.');
    };

    recognition.onresult = (event: any) => {
      let interimText = '';
      let finalText = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalText += result[0].transcript;
        } else {
          interimText += result[0].transcript;
        }
      }

      // Show interim text live (so user sees PIXI is listening)
      if (interimText) {
        setTranscript(interimText);
      }

      // Only fire brain on FINAL confirmed text
      if (finalText.trim()) {
        const text = finalText.trim();
        setTranscript(text);
        setStatus('Processing...');
        setIsProcessing(true);

        console.log(`🎤 [VOICEVIEW] → BRAIN: "${text}"`);

        // DIRECT WIRE: Spoken words go straight to brain (same as chat)
        eventBus.emit('chat:request:outbound', { text, history: [], source: 'VOICE' });
      }
    };

      if (event.error === 'no-speech') return; // Normal — just waiting
      if (event.error === 'aborted' || event.error === 'network') {
          console.warn(`🎤 [VOICEVIEW] Transient sensory noise [${event.error}]. Stabilizing...`);
          return; 
      }
      console.warn(`🎤 [VOICEVIEW] Recognition error: ${event.error}`);

    recognition.onend = () => {
      // AUTO-RESTART: If stopped (timeout, pause), restart immediately
      // This makes it truly 24/7 — never stops listening
      if (recognitionRef.current === recognition) {
        restartTimerRef.current = setTimeout(() => {
          try {
            if (recognitionRef.current) {
                recognition.start();
                console.log('🎤 [VOICEVIEW] Sensory ears recalibrated.');
            }
          } catch (e) {}
        }, 1200);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch (e) {
      console.error('🎤 [VOICEVIEW] Failed to start recognition:', e);
    }
  };

  const stopListening = () => {
    if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
    if (recognitionRef.current) {
      const r = recognitionRef.current;
      recognitionRef.current = null; // Prevent auto-restart
      r.stop();
    }
    setMicActive(false);
    setStatus('Paused.');
  };

  // ──────────────────────────────────────────────────────────────────────────
  // MOUNT: Auto-start mic + boot greeting from PIXI
  // ──────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    // Start the sovereign ear immediately on mount
    startListening();

    // Boot greeting — PIXI speaks to you when she comes online
    setTimeout(() => {
      eventBus.emit('brain:process', {
        text: "[SYSTEM]: PIXI just booted. Warmly greet Paras (be spontaneous, mention time of day or a random smart thought). Keep it under 2 sentences.",
        mode: 'proactive'
      });
    }, 1500);

    return () => {
      stopListening();
    };
  }, []);

  // ──────────────────────────────────────────────────────────────────────────
  // BRAIN RESPONSE LISTENERS
  // ──────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    const unsubThink = eventBus.on('brain:inference:thinking', (msg: any) => {
      setStatus('Thinking...');
      setIsProcessing(true);
    });

    const unsubComplete = eventBus.on('brain:inference:complete', (msg: any) => {
      const text = msg.payload?.text || msg.text || '';
      if (text) {
        setStatus('Responding.');
        setSubtext(text.substring(0, 120));
        setIsProcessing(false);

        // Speak the response (no key needed — WebSpeech fallback)
        eventBus.emit('interface:voice:output', { text, persona: 'female' });

        setTimeout(() => {
          setStatus('Listening...');
          setSubtext('Speak naturally. PIXI is always listening.');
          setTranscript('');
        }, 4000);
      }
    });

    return () => {
      unsubThink();
      unsubComplete();
    };
  }, []);

  return (
    <div className="voice-view" style={{
      width: '100%',
      height: '100%',
      position: 'relative',
      background: 'radial-gradient(circle at center, var(--bg-deep) 0%, #000 100%)'
    }}>

      {/* Capability warning banner */}
      {(!capabilityMatrix.api || !capabilityMatrix.voice || capabilityMatrix.mode !== 'online') && (
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, zIndex: 100,
          background: 'linear-gradient(90deg, #ff5f6d 0%, #ffc371 100%)',
          color: '#222', padding: '10px 0', textAlign: 'center', fontWeight: 700, fontSize: '15px', letterSpacing: '1px',
        }}>
          {capabilityMatrix.mode === 'offline' && '⚠️ Running in local mode. Some advanced features are unavailable. '}
          {!capabilityMatrix.api && 'API not connected. '}
          {!capabilityMatrix.voice && 'Voice output disabled. '}
        </div>
      )}

      {/* 3D Visualizer */}
      <div style={{
        position: 'absolute', inset: 0, zIndex: 1,
        filter: isProcessing ? 'hue-rotate(90deg) saturate(2)' : 'none',
        transition: 'all 1s'
      }}>
        <SpaceSphere />
      </div>

      {/* HUD Overlay */}
      <div style={{
        position: 'absolute', inset: 0, zIndex: 10,
        pointerEvents: 'none', padding: '100px 40px',
        display: 'flex', flexDirection: 'column', gap: '8px'
      }}>
        <span style={{
          fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)',
          fontSize: '11px', letterSpacing: '2px', opacity: 0.7
        }}>
          {micActive ? '● MIC_LIVE' : '○ MIC_PAUSED'} | {isProcessing ? 'COGNITIVE_LOAD_HIGH' : 'NEURAL_CALIBRATION_OK'}
        </span>

        <h1 style={{ fontSize: '52px', margin: 0, fontWeight: 800, color: 'white', letterSpacing: '-1px' }}>
          {status}
        </h1>

        {/* Live transcript */}
        {transcript && (
          <p style={{
            fontSize: '18px', color: 'var(--accent-primary)', marginTop: '8px',
            fontFamily: 'var(--font-mono)', opacity: 0.9
          }}>
            "{transcript}"
          </p>
        )}

        <p style={{ fontSize: '14px', color: 'var(--text-dim)', maxWidth: '500px', lineHeight: '1.6', marginTop: '4px' }}>
          {subtext}
        </p>
      </div>

      <RoboticHud />

      {/* Mic toggle button (manual override) */}
      <div style={{
        position: 'absolute', bottom: '40px', left: '50%', transform: 'translateX(-50%)',
        zIndex: 20, pointerEvents: 'auto'
      }}>
        <button
          onClick={micActive ? stopListening : startListening}
          style={{
            width: '64px', height: '64px', borderRadius: '50%',
            background: micActive ? 'var(--grad)' : 'rgba(255,255,255,0.1)',
            border: `2px solid ${micActive ? 'var(--accent-primary)' : 'rgba(255,255,255,0.2)'}`,
            color: 'white', fontSize: '24px', cursor: 'pointer',
            boxShadow: micActive ? '0 0 30px var(--glow-color)' : 'none',
            transition: 'all 0.3s'
          }}
        >
          {micActive ? '🎤' : '🔇'}
        </button>
      </div>
    </div>
  );
};

export default VoiceView;
