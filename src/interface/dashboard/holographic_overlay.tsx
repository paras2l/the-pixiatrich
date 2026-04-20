// @ts-nocheck
import React, { useState, useEffect } from 'react';
import { eventBus } from '../../core/event_bus.ts';

/**
 * PIXI V0 [SINGULARITY] God-Tier HUD Overlays
 * 
 * Capability:
 * - Floating Glassmorphic Vitals (PAD Model)
 * - Internal Monologue Ticker
 * - Sovereign Shield & Wealth Link Integration
 * - Pulsing Iris Animation Hub
 */

export const HolographicOverlay: React.FC = () => {
  const [wealth, setWealth] = useState({ fund: 100, delta: 0 });
  const [shieldTtl, setShieldTtl] = useState(300);
  const [mentalState, setMentalState] = useState({ pleasure: 0.5, arousal: 0.3, dominance: 0.8 });
  const [lastThought, setLastThought] = useState('Stabilizing neural mesh...');

  useEffect(() => {
    // 1. Wealth & Security
    const unsubWealth = eventBus.on('wealth:capital:updated', (data: any) => setWealth(data));
    const unsubShield = eventBus.on('security:shield:pulse', (data: any) => setShieldTtl(data.ttl));

    // 2. [PIXI] Identity & Mental State
    const unsubState = eventBus.on('consciousness:state:updated', (data: any) => setMentalState(data));
    const unsubMonologue = eventBus.on('consciousness:monologue:thought_recorded', (thought: string) => setLastThought(thought));

    return () => {
      unsubWealth();
      unsubShield();
      unsubState();
      unsubMonologue();
    };
  }, []);

  return (
    <div className="holographic-hud-layer" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', padding: '40px' }}>
      
      {/* 1. Vitals Hub (Top Center) */}
      <div className="vitals-hub" style={{ position: 'absolute', top: 40, left: '50%', transform: 'translateX(-50%)', textAlign: 'center', width: '400px', background: 'rgba(0,0,0,0.5)', borderRadius: '20px', padding: '15px', backdropFilter: 'blur(20px)', border: '1px solid rgba(0, 229, 255, 0.2)' }}>
        <h4 style={{ color: '#00E5FF', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '2px', marginBottom: '10px' }}>Sentient Vitals · PAD Vector</h4>
        <div style={{ display: 'flex', justifyContent: 'space-around', color: 'white', fontFamily: 'monospace', fontSize: '12px' }}>
          <div>P: <span style={{ color: mentalState.pleasure > 0 ? '#00FF88' : '#FF0055' }}>{(mentalState.pleasure * 100).toFixed(0)}%</span></div>
          <div>A: <span style={{ color: mentalState.arousal > 0.5 ? '#FFD700' : '#00E5FF' }}>{(mentalState.arousal * 100).toFixed(0)}%</span></div>
          <div>D: <span style={{ color: '#BD00FF' }}>{(mentalState.dominance * 100).toFixed(0)}%</span></div>
        </div>
      </div>

      {/* 2. Internal Monologue Ticker (Bottom Center) */}
      <div className="monologue-ticker" style={{ position: 'absolute', bottom: 60, left: '50%', transform: 'translateX(-50%)', width: '600px', background: 'rgba(5, 5, 16, 0.8)', padding: '10px 20px', borderLeft: '3px solid #00FF88', backdropFilter: 'blur(15px)' }}>
        <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '8px', textTransform: 'uppercase', marginBottom: '4px' }}>PIXI Internal Monologue</div>
        <div className="mono" style={{ color: '#00FF88', fontSize: '12px' }}>{lastThought}</div>
      </div>

      {/* 3. Original Data Cards */}
      <div className="holo-card" style={{ position: 'absolute', right: 40, top: '25%', width: '180px', padding: '15px', background: 'rgba(0, 229, 255, 0.05)', borderLeft: '2px solid #00E5FF', backdropFilter: 'blur(10px)' }}>
        <h4 style={{ color: '#00E5FF', margin: 0, fontSize: '9px', textTransform: 'uppercase' }}>Wealth Link</h4>
        <div style={{ fontSize: '20px', color: '#FFD700', margin: '5px 0' }}>₹{wealth.fund}</div>
      </div>

      <div className="holo-card" style={{ position: 'absolute', left: 40, bottom: '25%', width: '180px', padding: '15px', background: 'rgba(255, 0, 85, 0.05)', borderRight: '2px solid #FF0055', backdropFilter: 'blur(10px)' }}>
        <h4 style={{ color: '#FF0055', margin: 0, fontSize: '9px', textTransform: 'uppercase' }}>Shield</h4>
        <div style={{ fontSize: '20px', color: 'white', margin: '5px 0' }}>{Math.floor(shieldTtl / 60)}:{(shieldTtl % 60).toString().padStart(2, '0')}</div>
      </div>
      
    </div>
  );
};

