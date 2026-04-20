// @ts-nocheck
import React, { useState, useEffect } from 'react';
import { eventBus } from '../../core/event_bus.ts';

/**
 * PIXI V0 [SINGULARITY] Pilot Proxy (The Cyber-Ghost Avatar)
 * 
 * Visual Indicator for Path E2:
 * - Watching: Gold Iris
 * - Active Pilot: Cyan Aura
 */

export const PilotProxy: React.FC = () => {
  const [status, setStatus] = useState<'idle' | 'watching' | 'active'>('idle');
  const [pulse, setPulse] = useState(false);
  const [ghostMode, setGhostMode] = useState<'cyan' | 'gold' | 'shimmer'>('cyan');

  useEffect(() => {
    // Listen for AI Pulse / State changes
    const unsub = eventBus.on('ui:ghost:state', (state: any) => {
      setGhostMode(state.mode);
      if (state.pulse) {
        // Trigger shimmering bloom effect
      }
    });

    const unsubStatus = eventBus.on('pilot:status:changed', (data: any) => {
      if (data.status === 'engaging') setStatus('active');
      else if (data.status === 'disengaged') setStatus('idle');
    });

    const unsubVision = eventBus.on('vision:hub:captured', () => {
      if (status !== 'active') setStatus('watching');
      setPulse(true);
      setTimeout(() => setPulse(false), 200);
    });

    return () => {
      unsubStatus();
      unsubVision();
    };
  }, [status]);

  const getAuraColor = () => {
    if (status === 'active') return 'rgba(0, 255, 255, 0.4)'; // Cyan
    if (status === 'watching') return 'rgba(255, 215, 0, 0.4)'; // Gold
    return 'rgba(255, 255, 255, 0.1)'; // Idle
  };

  return (
    <div className={`pilot-proxy-container ${status}`} 
         style={{
           position: 'fixed',
           bottom: '20px',
           right: '20px',
           width: '80px',
           height: '80px',
           borderRadius: '50%',
           background: getAuraColor(),
           boxShadow: pulse ? `0 0 20px ${getAuraColor()}` : 'none',
           transition: 'all 0.3s ease-in-out',
           display: 'flex',
           alignItems: 'center',
           justifyContent: 'center',
           zIndex: 9999,
           pointerEvents: 'none'
         }}>
      <div className="ghost-core" style={{
        width: '40px',
        height: '40px',
        background: '#fff',
        borderRadius: '50% 50% 10% 10%',
        opacity: status === 'active' ? 1 : 0.6,
        boxShadow: '0 0 10px rgba(0,0,0,0.5)'
      }}>
        <div className="ghost-eyes" style={{
          display: 'flex',
          justifyContent: 'space-around',
          marginTop: '10px'
        }}>
          <div className="eye" style={{ width: '6px', height: '6px', background: status === 'active' ? '#0ff' : '#000', borderRadius: '50%' }}></div>
          <div className="eye" style={{ width: '6px', height: '6px', background: status === 'active' ? '#0ff' : '#000', borderRadius: '50%' }}></div>
        </div>
      </div>
    </div>
  );
};

