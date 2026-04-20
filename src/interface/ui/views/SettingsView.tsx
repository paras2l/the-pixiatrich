import React, { useState, useEffect } from 'react';
import { apiKeyManager, ApiKeySlot } from '../../../core/api_key_manager.ts';
import { PersonaId, personaEngineMock as personaEngine } from '../contracts.ts';
import { eventBus } from '../../../core/event_bus.ts';

const PROVIDER_OPTIONS: ApiKeySlot['provider'][] = ['GROQ', 'OPENROUTER', 'OPENAI', 'GEMINI', 'ANTHROPIC', 'CUSTOM'];

const SettingsView: React.FC = () => {

  // Placeholder user_id for demo; replace with real user/session id
  const user_id = 'demo-user-id-123';

  const [slots, setSlots] = useState<ApiKeySlot[]>(() => apiKeyManager.getSlots());
  const [activeTab, setActiveTab] = useState<'API' | 'IDENTITY' | 'VOICE'>('API');

  // Load API keys from Supabase on mount
  useEffect(() => {
    apiKeyManager.loadFromCloud(user_id).then(() => {
      setSlots([...apiKeyManager.getSlots()]);
    });
    const handleUpdate = (data: any) => setSlots(data.slots);
    eventBus.on('system:keys_updated', handleUpdate);
    return () => { eventBus.off('system:keys_updated', handleUpdate); };
    // eslint-disable-next-line
  }, []);


  const handleToggleActive = (id: string) => {
    apiKeyManager.updateSlot(id, { isActive: true });
    apiKeyManager.saveToCloud(user_id);
    setSlots([...apiKeyManager.getSlots()]);
  };

  const handleUpdateKey = (id: string, key: string) => {
    apiKeyManager.updateSlot(id, { key, status: key ? 'CONNECTED' : 'DISCONNECTED' });
    apiKeyManager.saveToCloud(user_id);
    setSlots([...apiKeyManager.getSlots()]);
  };

  const handleUpdateLabel = (id: string, label: string) => {
    apiKeyManager.updateSlot(id, { label });
    apiKeyManager.saveToCloud(user_id);
    setSlots([...apiKeyManager.getSlots()]);
  };


  const handleToggleCapability = (slotId: string, cap: string) => {
    const slot = slots.find(s => s.id === slotId);
    if (!slot) return;
    const current = slot.capabilities || [];
    const updated = current.includes(cap as any)
      ? current.filter(c => c !== cap)
      : [...current, cap as any];
    apiKeyManager.updateSlot(slotId, { capabilities: updated });
    apiKeyManager.saveToCloud(user_id);
    setSlots([...apiKeyManager.getSlots()]);
  };


  const handleAddSlot = async (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    
    console.log('➕ [SYSTEM] Neural Slot Expansion Initiated...');
    await apiKeyManager.addSlot('GROQ');
    
    // Immediate React state update
    setSlots([...apiKeyManager.getSlots()]);
    
    // Background cloud propagation
    apiKeyManager.saveToCloud(user_id).catch(err => {
        console.error('❌ [SYSTEM] Cloud sync failed:', err);
    });
  };

  const currentPersona = personaEngine.getCurrent();

  return (
    <div className="settings-view glass" style={{
      width: '94%',
      maxWidth: '900px',
      height: '85%',
      margin: '40px auto',
      borderRadius: '32px',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      background: 'rgba(255,255,255,0.01)',
      border: '1px solid rgba(255,255,255,0.05)'
    }}>
      {/* Settings Header */}
      <div style={{ padding: '32px 40px', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '28px', fontFamily: 'var(--font-heading)', fontWeight: 800 }}>NEXUS_LEDGER</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '5px' }}>
             <p style={{ color: 'var(--text-dim)', fontSize: '11px', margin: 0, fontFamily: 'var(--font-mono)' }}>V4.2 // CLOUD_SWARM_SYNC_ACTIVE</p>
             <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#00ff00', boxShadow: '0 0 5px #00ff00' }}></div>
          </div>
        </div>
        
        <div style={{ display: 'flex', background: 'rgba(255,255,255,0.05)', padding: '5px', borderRadius: '999px', border: '1px solid var(--border-color)' }}>
          {['API', 'IDENTITY', 'VOICE'].map((tab) => (
            <button 
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              style={{
                background: activeTab === tab ? 'var(--grad)' : 'transparent',
                border: 'none',
                color: activeTab === tab ? 'white' : 'var(--text-dim)',
                padding: '8px 20px',
                borderRadius: '999px',
                cursor: 'pointer',
                fontWeight: '700',
                fontSize: '11px',
                letterSpacing: '1px',
                transition: 'var(--transition-fast)'
              }}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Settings Body */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '40px' }}>
        
        {activeTab === 'API' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '10px' }}>
              <div>
                <h3 style={{ fontSize: '16px', margin: '0 0 8px 0' }}>Adaptive Neural Slots</h3>
                <p style={{ color: 'var(--text-dim)', fontSize: '13px', margin: 0 }}>
                  Assign capabilities to different keys. Nexus will automatically route tasks to the best provider.
                </p>
              </div>
              <button 
                onClick={handleAddSlot}
                className="thrill-hover"
                style={{
                  background: 'var(--grad)',
                  border: 'none',
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  color: 'white',
                  fontSize: '26px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 0 15px var(--glow-color)',
                  zIndex: 100,
                  transition: 'transform 0.2s',
                  pointerEvents: 'auto'
                }}>
                +
              </button>
            </div>
            
            {slots.map((slot) => (
              <div key={slot.id} className="glass" style={{ 
                display: 'flex', 
                flexDirection: 'column', 
                gap: '15px', 
                padding: '24px', 
                borderRadius: '24px',
                background: slot.isActive ? 'rgba(var(--accent-primary), 0.05)' : 'rgba(255,255,255,0.02)',
                border: slot.isActive ? '1px solid var(--accent-primary)' : '1px solid var(--border-color)',
                position: 'relative',
                transition: 'all 0.3s'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <input 
                      type="text" 
                      aria-label="Slot Label"
                      title="API Slot Label"
                      placeholder="Enter slot name..."
                      value={slot.label} 
                      onChange={(e) => handleUpdateLabel(slot.id, e.target.value)}
                      style={{ 
                        background: 'transparent', 
                        border: 'none', 
                        color: 'white', 
                        fontSize: '14px', 
                        fontWeight: 'bold',
                        width: '200px',
                        outline: 'none'
                      }} 
                    />
                    <span style={{ 
                      fontSize: '10px', 
                      background: 'rgba(255,255,255,0.05)', 
                      padding: '2px 8px', 
                      borderRadius: '4px',
                      color: 'var(--accent-primary)',
                      fontFamily: 'var(--font-mono)'
                    }}>{slot.provider}</span>
                  </div>
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '10px', color: slot.status === 'CONNECTED' ? '#00ff00' : 'var(--text-dim)', opacity: 0.6 }}>
                      {slot.status}
                    </span>
                    <button 
                      onClick={() => handleToggleActive(slot.id)}
                      style={{
                        background: slot.isActive ? 'var(--accent-primary)' : 'rgba(255,255,255,0.05)',
                        border: 'none',
                        color: 'white',
                        padding: '4px 12px',
                        borderRadius: '6px',
                        fontSize: '10px',
                        fontWeight: 'bold',
                        cursor: 'pointer'
                      }}
                    >
                      {slot.isActive ? 'PRIMARY' : 'ACTIVATE'}
                    </button>
                    {slots.length > 1 && (
                      <button 
                        onClick={() => apiKeyManager.removeSlot(slot.id)}
                        style={{ background: 'transparent', border: 'none', color: '#ff4444', cursor: 'pointer', fontSize: '12px' }}
                      >
                         ✕
                      </button>
                    )}
                  </div>
                </div>
                
                <div style={{ display: 'flex', gap: '15px' }}>
                  <input 
                    type="password"
                    value={slot.key}
                    onChange={(e) => handleUpdateKey(slot.id, e.target.value)}
                    placeholder="sk-..."
                    style={{
                      flex: 1,
                      background: 'rgba(0,0,0,0.2)',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                      padding: '12px 18px',
                      color: 'white',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '13px'
                    }}
                  />
                  <select 
                    value={slot.provider}
                    aria-label="API Provider"
                    title="API Provider"
                    onChange={(e) => apiKeyManager.updateSlot(slot.id, { provider: e.target.value as any })}
                    style={{
                      background: 'rgba(0,0,0,0.2)',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                      padding: '0 10px',
                      color: 'white',
                      fontSize: '12px'
                    }}
                  >
                    {PROVIDER_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                </div>

                {/* Capability Matrix */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '5px' }}>
                  {['GENERAL', 'REASONING', 'CODE', 'VISION', 'STT', 'TTS'].map((cap) => (
                    <button
                      key={cap}
                      onClick={() => handleToggleCapability(slot.id, cap)}
                      style={{
                        background: (slot.capabilities || []).includes(cap as any) ? 'rgba(255,255,255,0.1)' : 'transparent',
                        border: `1px solid ${(slot.capabilities || []).includes(cap as any) ? 'var(--accent-primary)' : 'rgba(255,255,255,0.1)'}`,
                        color: (slot.capabilities || []).includes(cap as any) ? 'white' : 'var(--text-dim)',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        fontSize: '9px',
                        fontWeight: '600',
                        cursor: 'pointer',
                        transition: '0.2s'
                      }}
                    >
                      {cap}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'IDENTITY' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
            <div style={{ textAlign: 'center', marginBottom: '10px' }}>
              <h3 style={{ fontSize: '20px', margin: '0 0 8px 0' }}>Cognitive Shells</h3>
              <p style={{ color: 'var(--text-dim)', fontSize: '13px' }}>Shift between active neural resonances.</p>
            </div>

            <div className="settings-persona-grid" style={{ 
              display: 'flex', 
              gap: '20px',
              flexWrap: 'wrap'
            }}>
              <PersonaCard 
                id="PIXI" 
                active={currentPersona === 'PIXI'} 
                description="Playful, iridescent energy. Optimized for creative brainstorming and warmth." 
                color="var(--PIXI-accent1)"
                onSelect={() => personaEngine.setPersona('PIXI')}
              />
              <PersonaCard 
                id="PATRICK" 
                active={currentPersona === 'PATRICK'} 
                description="Precise, tactical focus. Optimized for engineering and executive action." 
                color="var(--pat-accent1)"
                onSelect={() => personaEngine.setPersona('PATRICK')}
              />
            </div>
            
            <div className="glass" style={{ padding: '24px', borderRadius: '20px', background: 'rgba(var(--accent-primary), 0.05)', border: '1px dashed var(--accent-primary)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                <div style={{ fontSize: '24px' }}>🎙️</div>
                <div>
                  <h4 style={{ margin: '0 0 5px 0', fontSize: '14px', color: 'var(--accent-primary)' }}>Voice Trigger Enabled</h4>
                  <p style={{ fontSize: '12px', color: 'var(--text-dim)', margin: 0 }}>
                    Switch instantly by saying "Go Pixi" or "Go Patrick". No interface interaction required.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'VOICE' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
             <div>
              <h3 style={{ fontSize: '18px', margin: '0 0 8px 0' }}>Vocal Architecture</h3>
              <p style={{ color: 'var(--text-dim)', fontSize: '13px' }}>Modify the resonance patterns of the {currentPersona} entity.</p>
            </div>

            <div className="glass" style={{ padding: '30px', borderRadius: '24px', display: 'flex', flexDirection: 'column', gap: '30px', background: 'rgba(255,255,255,0.02)' }}>
              <VoiceSlider label="VOX_PITCH" min={0.5} max={2.0} step={0.05} defaultValue={1.0} />
              <VoiceSlider label="CADENCE_RATE" min={0.5} max={2.0} step={0.1} defaultValue={1.0} />
              <VoiceSlider label="OUTPUT_GAIN" min={0.0} max={1.0} step={0.1} defaultValue={1.0} />
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

const PersonaCard = ({ id, active, description, color, onSelect }: any) => (
  <div 
    className="thrill-hover"
    onClick={onSelect}
    style={{
      flex: 1,
      padding: '24px',
      background: active ? `rgba(${id === 'PIXI' ? '255,64,129' : '0,229,255'}, 0.1)` : 'rgba(255,255,255,0.03)',
      border: `2px solid ${active ? color : 'transparent'}`,
      borderRadius: '16px',
      cursor: 'pointer',
      textAlign: 'center',
      transition: 'var(--transition-fast)'
    }}
  >
    <div style={{ fontSize: '24px', fontWeight: '900', color: color, marginBottom: '10px' }}>{id}</div>
    <p style={{ fontSize: '12px', color: 'var(--text-dim)', margin: 0 }}>{description}</p>
    {active && <div style={{ marginTop: '15px', fontSize: '10px', color: color, fontWeight: 'bold' }}>ACTIVE MODULE</div>}
  </div>
);

const VoiceSlider = ({ label, min, max, step, defaultValue }: any) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
    <div style={{ display: 'flex', justifySelf: 'space-between', alignItems: 'center' }}>
      <label style={{ fontSize: '12px', fontWeight: 'bold' }}>{label}</label>
      <span style={{ fontSize: '12px', color: 'var(--accent-primary)', marginLeft: 'auto' }}>{defaultValue}</span>
    </div>
    <input type="range" aria-label={label} title={label} min={min} max={max} step={step} defaultValue={defaultValue} style={{ width: '100%', accentColor: 'var(--accent-primary)' }} />
  </div>
);

export default SettingsView;
