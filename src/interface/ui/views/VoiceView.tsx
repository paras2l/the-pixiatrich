import React from 'react';
import SpaceSphere from '../SpaceSphere.tsx';
import RoboticHud from '../RoboticHud.tsx';
import { eventBus } from '../../../core/event_bus.ts';

/**
 * PIXI V5 Voice View
 * 
 * Role:
 * - Central auditory interface.
 * - Displays the primary 3D visualizer.
 */

const VoiceView: React.FC = () => {
  const [status, setStatus] = React.useState('Listening.');
  const [subtext, setSubtext] = React.useState('Nexus is synchronizing with your vocal resonance. Speak clearly to engage.');
  const [isProcessing, setIsProcessing] = React.useState(false);

  React.useEffect(() => {
    const unsubThinking = eventBus.on('brain:inference:thinking', (message) => {
      if (message.payload.source === 'VOICE') {
        setStatus('Synthesizing...');
        setSubtext('Neural patterns are being distilled into cognitive response.');
        setIsProcessing(true);
      }
    });

    const unsubComplete = eventBus.on('brain:inference:complete', (message) => {
      if (message.payload.source !== 'VOICE') return;
      setStatus('Responding.');
      setSubtext(message.payload.text);
      setIsProcessing(false);
      
      // Auto-reset after some time
      setTimeout(() => {
        setStatus('Listening.');
        setSubtext('Ready for next auditory input.');
      }, 5000);
    });

    return () => {
      unsubThinking();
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
      
      {/* 3D Visualizer - Central Soul */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 1, filter: isProcessing ? 'hue-rotate(90deg) saturate(2)' : 'none', transition: 'all 1s' }}>
        <SpaceSphere />
      </div>

      {/* HUD Overlay - Technical Data */}
      <div className="voice-view-overlay" style={{ position: 'absolute', inset: 0, zIndex: 10, pointerEvents: 'none', padding: '100px 40px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
          <span style={{ 
            fontFamily: 'var(--font-mono)', 
            color: 'var(--accent-primary)', 
            fontSize: '11px', 
            letterSpacing: '2px',
            opacity: 0.7
          }}>{isProcessing ? 'COGNITIVE_LOAD_HIGH' : 'NEURAL_CALIBRATION_OK'}</span>
          <h1 className="voice-title" style={{ 
            fontSize: '52px', 
            margin: 0, 
            fontWeight: 800, 
            color: 'white',
            letterSpacing: '-1px'
          }}>{status}</h1>
          <p className="hud-hide-mobile" style={{ 
            fontSize: '14px', 
            color: 'var(--text-dim)', 
            maxWidth: '400px',
            lineHeight: '1.6',
            marginTop: '10px'
          }}>
            {subtext}
          </p>
        </div>
      </div>
      
      <RoboticHud />

      {/* Interactive Controls Overlay */}
      <div className="voice-controls" style={{ 
        position: 'absolute', 
        bottom: '80px', 
        left: '50%', 
        transform: 'translateX(-50%)',
        zIndex: 20,
        display: 'flex',
        gap: '20px'
      }}>
        <button 
          className="glass thrill-hover" 
          aria-label="Sound Settings"
          title="Sound Settings"
          style={{
            width: '60px',
            height: '60px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            border: '1px solid var(--border-color)',
            background: 'rgba(255, 255, 255, 0.05)'
          }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" strokeWidth="2">
            <path d="M11 5L6 9H2v6h4l5 4V5z"></path>
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
          </svg>
        </button>
        
        <button 
          className="glass thrill-hover" 
          aria-label="Toggle Microphone"
          title="Toggle Microphone"
          style={{
          width: '80px',
          height: '80px',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          border: '2px solid var(--accent-primary)',
          background: 'rgba(var(--accent-primary), 0.1)',
          boxShadow: '0 0 20px var(--glow-color)'
        }}>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="var(--accent-primary)">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
            <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
            <line x1="12" y1="19" x2="12" y2="23"></line>
            <line x1="8" y1="23" x2="16" y2="23"></line>
          </svg>
        </button>

        <button 
          className="glass thrill-hover" 
          aria-label="Security Settings"
          title="Security Settings"
          style={{
          width: '60px',
          height: '60px',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          border: '1px solid var(--border-color)',
          background: 'rgba(255, 255, 255, 0.05)'
        }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" strokeWidth="2">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
        </button>
      </div>
    </div>
  );
};

export default VoiceView;

