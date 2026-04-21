import React, { useState, useEffect } from 'react';
import { apiKeyManager, ApiKeySlot } from '../../../core/api_key_manager.ts';
import { PersonaId, personaEngineMock as personaEngine } from '../contracts.ts';
import { eventBus } from '../../../core/event_bus.ts';

const PROVIDER_OPTIONS: ApiKeySlot['provider'][] = ['GROQ', 'OPENROUTER', 'OPENAI', 'GEMINI', 'ANTHROPIC', 'CUSTOM'];

const SettingsView: React.FC = () => {

  // Consistency with ApiKeyManager default
  const user_id = 'sovereign_v7_default';

  const [slots, setSlots] = useState<ApiKeySlot[]>(() => apiKeyManager.getSlots());
  const [activeTab, setActiveTab] = useState<'API' | 'IDENTITY' | 'VOICE'>('API');
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState<string | null>(null);
  const [cloudStatus, setCloudStatus] = useState<'IDLE' | 'SYNCING' | 'ONLINE' | 'OFFLINE'>('IDLE');

  // Sync state with ApiKeyManager
  const syncSlots = () => {
    setSlots([...apiKeyManager.getSlots()]);
  };

  // Load API keys from Supabase on mount
  useEffect(() => {
    console.log('📡 [SYSTEM] Initializing Cloud Sync...');
    setCloudStatus('SYNCING');
    apiKeyManager.loadFromCloud(user_id)
      .then(() => {
        setCloudStatus('ONLINE');
        syncSlots();
      })
      .catch((err) => {
        console.error('❌ [SYSTEM] Sync component caught error:', err);
        setCloudStatus('OFFLINE');
      });
    
    const handleUpdate = () => syncSlots();
    eventBus.on('system:keys_updated', handleUpdate);
    return () => { eventBus.off('system:keys_updated', handleUpdate); };
    // eslint-disable-next-line
  }, []);

  const handleToggleActive = async (id: string, currentlyActive: boolean) => {
    apiKeyManager.updateSlot(id, { isActive: !currentlyActive });
    setCloudStatus('SYNCING');
    await apiKeyManager.saveToCloud(user_id);
    setCloudStatus('ONLINE');
    syncSlots();
  };

  const handleUpdateSlot = (id: string, updates: Partial<ApiKeySlot>) => {
    apiKeyManager.updateSlot(id, updates);
    syncSlots();
  };

  const handleConnect = async (slotId: string) => {
    setIsConnecting(slotId);
    try {
      const success = await apiKeyManager.testConnection(slotId);
      if (success) {
        console.log(`✅ [SYSTEM] Connection established for slot ${slotId}`);
        setCloudStatus('SYNCING');
        await apiKeyManager.saveToCloud(user_id);
        setCloudStatus('ONLINE');
        setEditingSlotId(null);
      } else {
        console.warn(`❌ [SYSTEM] Connection failed for slot ${slotId}`);
      }
    } finally {
      setIsConnecting(null);
      syncSlots();
    }
  };

  const handleDeleteSlot = async (id: string) => {
    if (confirm('Are you sure you want to delete this API slot? This will remove it from the cloud.')) {
      setCloudStatus('SYNCING');
      await apiKeyManager.removeSlot(id, user_id);
      setCloudStatus('ONLINE');
      syncSlots();
    }
  };

  const handleAddSlot = async (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    
    console.log('➕ [SYSTEM] Neural Slot Expansion Initiated...');
    const newId = apiKeyManager.addSlot('OPENROUTER');
    setEditingSlotId(newId);
    syncSlots();
    
    // Background cloud sync for the new empty slot
    setCloudStatus('SYNCING');
    await apiKeyManager.saveToCloud(user_id);
    setCloudStatus('ONLINE');
  };

  const handleToggleCapability = async (slotId: string, cap: string) => {
    const slot = slots.find(s => s.id === slotId);
    if (!slot) return;
    const current = slot.capabilities || [];
    const updated = current.includes(cap as any)
      ? current.filter(c => c !== cap)
      : [...current, cap as any];
    
    apiKeyManager.updateSlot(slotId, { capabilities: updated });
    await apiKeyManager.saveToCloud(user_id);
    syncSlots();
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
      border: '1px solid rgba(255,255,255,0.05)',
      position: 'relative' // Ensure relative for absolute positioned children if any
    }}>
      {/* Settings Header */}
      <div style={{ padding: '32px 40px', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '24px', fontFamily: 'var(--font-heading)', fontWeight: 800 }}>NEXUS_LEDGER</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '5px' }}>
             <p style={{ color: 'var(--text-dim)', fontSize: '10px', margin: 0, fontFamily: 'var(--font-mono)' }}>V4.2 // CLOUD_SWARM_SYNC_ACTIVE</p>
             <div style={{ 
               width: '8px', 
               height: '8px', 
               borderRadius: '50%', 
               background: cloudStatus === 'ONLINE' ? '#00ff00' : cloudStatus === 'OFFLINE' ? '#ff4444' : '#ffff00', 
               boxShadow: cloudStatus === 'ONLINE' ? '0 0 8px #00ff00' : 'none',
               transition: '0.3s'
             }}></div>
             <span style={{ fontSize: '9px', color: cloudStatus === 'ONLINE' ? '#00ff00' : cloudStatus === 'OFFLINE' ? '#ff4444' : '#ffff00', fontWeight: 'bold' }}>
               {cloudStatus}
             </span>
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
      <div style={{ flex: 1, overflowY: 'auto', padding: '32px 40px' }}>
        
        {activeTab === 'API' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
              <div style={{ flex: 1 }}>
                <h3 style={{ fontSize: '18px', margin: '0 0 8px 0', color: 'white' }}>Adaptive Neural Slots</h3>
                <p style={{ color: 'var(--text-dim)', fontSize: '13px', margin: 0, maxWidth: '500px' }}>
                  Assign capabilities to different keys. Nexus will automatically route tasks to the best provider and sync changes across all your devices.
                </p>
              </div>
              <button 
                onClick={handleAddSlot}
                className="thrill-hover"
                style={{
                  background: 'var(--grad)',
                  border: 'none',
                  minWidth: '44px',
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  color: 'white',
                  fontSize: '24px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 0 15px var(--glow-color)',
                  transition: 'transform 0.2s',
                  position: 'relative'
                }}>
                +
              </button>
            </div>
            
            {slots.map((slot) => {
              const isEditing = editingSlotId === slot.id;
              const connecting = isConnecting === slot.id;

              return (
                <div key={slot.id} className="glass" style={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '12px', 
                  padding: '20px', 
                  borderRadius: '20px',
                  background: slot.isActive ? 'rgba(var(--accent-primary), 0.04)' : 'rgba(255,255,255,0.01)',
                  border: slot.isActive ? '1px solid var(--accent-primary)' : '1px solid rgba(255,255,255,0.05)',
                  transition: 'all 0.3s'
                }}>
                  {/* Slot Header */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                      {isEditing ? (
                        <input 
                          type="text" 
                          placeholder="Label (e.g. My OpenRouter)"
                          value={slot.label} 
                          onChange={(e) => handleUpdateSlot(slot.id, { label: e.target.value })}
                          style={{ 
                            background: 'rgba(0,0,0,0.2)', 
                            border: '1px solid rgba(255,255,255,0.1)', 
                            color: 'white', 
                            fontSize: '14px', 
                            fontWeight: '600',
                            padding: '6px 12px',
                            borderRadius: '8px',
                            width: '240px',
                            outline: 'none'
                          }} 
                        />
                      ) : (
                        <span style={{ fontSize: '15px', fontWeight: 'bold', color: 'white' }}>{slot.label || 'Unnamed Slot'}</span>
                      )}
                      
                      <span style={{ 
                        fontSize: '9px', 
                        background: 'rgba(255,255,255,0.05)', 
                        padding: '3px 8px', 
                        borderRadius: '4px',
                        color: 'var(--accent-primary)',
                        fontFamily: 'var(--font-mono)',
                        border: '1px solid rgba(255,255,255,0.05)'
                      }}>{slot.provider}</span>
                    </div>
                    
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginRight: '10px' }}>
                        <div style={{ 
                          width: '8px', 
                          height: '8px', 
                          borderRadius: '50%', 
                          background: slot.status === 'CONNECTED' ? '#00ff00' : '#ff4444',
                          boxShadow: slot.status === 'CONNECTED' ? '0 0 5px #00ff00' : 'none'
                        }}></div>
                        <span style={{ fontSize: '10px', color: 'var(--text-dim)', letterSpacing: '0.5px' }}>
                          {connecting ? 'VERIFYING...' : slot.status}
                        </span>
                      </div>

                      <button 
                        onClick={() => handleToggleActive(slot.id, slot.isActive)}
                        style={{
                          background: slot.isActive ? 'var(--grad)' : 'rgba(255,255,255,0.05)',
                          border: 'none',
                          color: 'white',
                          padding: '6px 14px',
                          borderRadius: '8px',
                          fontSize: '10px',
                          fontWeight: '800',
                          cursor: 'pointer',
                          transition: '0.2s'
                        }}
                      >
                        {slot.isActive ? 'PRIMARY' : 'ACTIVATE'}
                      </button>

                      <button 
                        onClick={() => setEditingSlotId(isEditing ? null : slot.id)}
                        title="Edit Slot"
                        style={{ background: 'transparent', border: 'none', cursor: 'pointer', opacity: 0.6 }}>
                        ✏️
                      </button>

                      <button 
                        onClick={() => handleDeleteSlot(slot.id)}
                        title="Delete Slot"
                        style={{ background: 'transparent', border: 'none', cursor: 'pointer', opacity: 0.6 }}>
                        🗑️
                      </button>
                    </div>
                  </div>
                  
                  {/* Edit Section */}
                  {(isEditing || !slot.key) && (
                    <div style={{ display: 'flex', gap: '12px', marginTop: '8px', animation: 'fadeIn 0.3s' }}>
                      <select 
                        aria-label="Select API Provider"
                        title="Select API Provider"
                        value={slot.provider}
                        onChange={(e) => handleUpdateSlot(slot.id, { provider: e.target.value as any })}
                        style={{
                          background: 'rgba(0,0,0,0.3)',
                          border: '1px solid rgba(255,255,255,0.1)',
                          borderRadius: '10px',
                          padding: '10px',
                          color: 'white',
                          fontSize: '12px',
                          outline: 'none'
                        }}
                      >
                        {PROVIDER_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                      </select>

                      <input 
                        type="password"
                        value={slot.key}
                        onChange={(e) => handleUpdateSlot(slot.id, { key: e.target.value })}
                        placeholder="Neural Access Key (sk-...)"
                        style={{
                          flex: 1,
                          background: 'rgba(0,0,0,0.3)',
                          border: '1px solid rgba(255,255,255,0.1)',
                          borderRadius: '10px',
                          padding: '10px 15px',
                          color: 'white',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '12px',
                          outline: 'none'
                        }}
                      />

                      <button 
                        onClick={() => handleConnect(slot.id)}
                        disabled={connecting || !slot.key}
                        style={{
                          background: connecting ? 'rgba(255,255,255,0.1)' : 'white',
                          color: 'black',
                          border: 'none',
                          borderRadius: '10px',
                          padding: '0 20px',
                          fontSize: '11px',
                          fontWeight: '800',
                          cursor: connecting ? 'not-allowed' : 'pointer',
                          transition: '0.2s',
                          opacity: slot.key ? 1 : 0.5
                        }}
                      >
                        {connecting ? 'CONNECTING...' : 'CONNECT'}
                      </button>
                    </div>
                  )}

                  {/* Capability Matrix */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
                    {['GENERAL', 'REASONING', 'CODE', 'VISION', 'STT', 'TTS'].map((cap) => {
                      const isActive = (slot.capabilities || []).includes(cap as any);
                      return (
                        <button
                          key={cap}
                          onClick={() => handleToggleCapability(slot.id, cap)}
                          style={{
                            background: isActive ? 'rgba(var(--accent-primary), 0.15)' : 'transparent',
                            border: `1px solid ${isActive ? 'var(--accent-primary)' : 'rgba(255,255,255,0.1)'}`,
                            color: isActive ? 'white' : 'var(--text-dim)',
                            padding: '4px 10px',
                            borderRadius: '6px',
                            fontSize: '9px',
                            fontWeight: '700',
                            cursor: 'pointer',
                            transition: '0.2s'
                          }}
                        >
                          {cap}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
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
