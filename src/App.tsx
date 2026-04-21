import React, { useState, useEffect } from 'react';
import MainLayout from './interface/ui/MainLayout.tsx';
import VoiceView from './interface/ui/views/VoiceView.tsx';
import ChatView from './interface/ui/views/ChatView.tsx';
import SettingsView from './interface/ui/views/SettingsView.tsx';
import WorkspaceView from './interface/ui/views/WorkspaceView.tsx';
import { OverlayApp } from './interface/overlay/OverlayApp.tsx';
import { eventBus as SystemBus } from './core/event_bus';
import { personaEngine, PersonaId } from './core/identity/PersonaEngine';
import { sovereignBrain } from './core/runtime/SovereignBrain';
import { updater } from './core/code_push_updater';
// import { GlobalAudioListener } from './interface/ui/components/GlobalAudioListener.tsx';
const GlobalAudioListener: React.FC = () => null;

import { ViewType } from './interface/ui/types.ts';

const App: React.FC = () => {
  const [activeView, setActiveView] = useState<ViewType>('VOICE');
  const [persona, setPersona] = useState<PersonaId>(personaEngine.getCurrent());
  const [isOverlay, setIsOverlay] = useState(false);
  const [showUpdate, setShowUpdate] = useState(false);

  // Broadcast View State Changes for Smart-Muting
  useEffect(() => {
    SystemBus.emit('system:view:changed', { view: activeView });
  }, [activeView]);

  useEffect(() => {
    updater.showUpdateButton();
    const unsub = SystemBus.subscribe('update:available', () => setShowUpdate(true));
    return () => unsub();
  }, []);

  // --- ABSOLUTE FINAL IGNITION ---
  useEffect(() => {
    console.log('⚡ [PIXI:APP] System Ignition Triggered...');
    sovereignBrain.ignite().catch(err => {
      console.error('❌ [PIXI:IGNITION] Master Ignition Failure:', err);
    });
  }, []);

  useEffect(() => {
    // Check if this window is the overlay
    if (window.location.pathname.includes('overlay')) {
      setIsOverlay(true);
    }
  }, []);

  useEffect(() => {
    // Listen for persona changes from the engine
    const unsub = SystemBus.subscribe('persona:changed', (message) => {
      if (message.payload && message.payload.to) {
        setPersona(message.payload.to);
      }
    });

    return () => unsub();
  }, []);

  // Update root attribute for CSS variable switching
  useEffect(() => {
    document.documentElement.setAttribute('data-persona', persona);
  }, [persona]);

  if (isOverlay) {
    return <OverlayApp />;
  }

  // Pure Full-Screen Bypass for Workspace (Data Matrix Override)
  if (activeView === 'WORKSPACE') {
    return (
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, background: '#000' }}>
            <WorkspaceView />
            {/* Quick exit button for matrix mode */}
            <button 
               onClick={() => setActiveView('VOICE')}
               style={{ position: 'absolute', top: 20, right: 20, zIndex: 100000, background: 'rgba(255,0,0,0.3)', border: '1px solid red', color: 'white', padding: '10px 20px', cursor: 'pointer', fontFamily: 'monospace' }}
            >
                EXIT_MATRIX
            </button>
        </div>
    );
  }

  const renderView = () => {
    switch (activeView as any) {
      case 'VOICE': return <VoiceView />;
      case 'CHAT': return <ChatView />;
      case 'SETTINGS': return <SettingsView />;
      case 'WORKSPACE': return <WorkspaceView />;
      default: return <VoiceView />;
    }
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      <GlobalAudioListener />
      {/* Nexus Ambience Orbs */}
      <div className="bg-orb" style={{ width: '400px', height: '400px', top: '-80px', left: '-80px', background: 'var(--accent-primary)', opacity: 0.07, animationDuration: '20s' }} />
      <div className="bg-orb" style={{ width: '300px', height: '300px', bottom: '0', right: '-60px', background: 'var(--accent-secondary)', opacity: 0.06, animationDuration: '14s', animationDelay: '-7s' }} />
      <div className="bg-orb" style={{ width: '200px', height: '200px', top: '50%', left: '50%', background: 'var(--accent-primary)', opacity: 0.05, animationDuration: '24s', animationDelay: '-12s' }} />

      <MainLayout 
        activeView={activeView} 
        setActiveView={setActiveView}
        persona={persona}
      >
        {renderView()}
      </MainLayout>
    </div>
  );
};

export default App;

