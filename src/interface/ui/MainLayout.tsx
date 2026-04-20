import React from 'react';
import { ViewType } from './types.ts';
import { PersonaId } from './contracts.ts';
import { eventBus as SystemBus } from '../../core/event_bus';

interface MainLayoutProps {
  children: React.ReactNode;
  activeView: ViewType;
  setActiveView: (view: ViewType) => void;
  persona: PersonaId;
}

const MainLayout: React.FC<MainLayoutProps> = ({ children, activeView, setActiveView, persona }) => {
  const [ghostCount, setGhostCount] = React.useState(0);
  const [isBlind, setIsBlind] = React.useState(false);

  React.useEffect(() => {
    // Listen for Blind Mode
    const unsubBlind = SystemBus.subscribe('system:privacy:blind', (msg) => {
      setIsBlind(!!msg.payload.active);
    });

    // Listen for Auditor Discoveries
    const unsubAudit = SystemBus.subscribe('sys.discovery', (msg) => {
      setGhostCount(msg.payload.ghostCount || 0);
    });

    return () => {
      unsubBlind();
      unsubAudit();
    };
  }, []);
  return (
    <div className="layout-container" style={{ display: 'flex', width: '100vw', height: '100vh', position: 'relative' }}>
      
      {/* Sidebar - LEFT (Desktop) / BOTTOM (Mobile) */}
      <nav className="glass main-sidebar" style={{
        alignItems: 'center',
        padding: '24px 0',
        gap: '24px',
        borderRight: '1px solid var(--border-color)',
        background: 'rgba(255, 255, 255, 0.02)'
      }}>
        <div 
          className="nav-item thrill-hover" 
          onClick={() => setActiveView('WORKSPACE')}
          style={{ cursor: 'pointer', opacity: activeView === 'WORKSPACE' ? 1 : 0.4 }}
          title="God-View Workspace"
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" strokeWidth="2" style={{ filter: `drop-shadow(0 0 8px var(--glow-color))` }}>
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
          </svg>
        </div>
        
        <div 
          className="nav-item thrill-hover" 
          onClick={() => setActiveView('VOICE')}
          style={{ cursor: 'pointer', opacity: activeView === 'VOICE' ? 1 : 0.4 }}
          title="Nexus Voice"
        >
           <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" strokeWidth="2" style={{ filter: `drop-shadow(0 0 8px var(--glow-color))` }}>
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
            <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
            <line x1="12" y1="19" x2="12" y2="23"></line>
            <line x1="8" y1="23" x2="16" y2="23"></line>
          </svg>
        </div>

        <div 
          className="nav-item thrill-hover" 
          onClick={() => setActiveView('CHAT')}
          style={{ cursor: 'pointer', opacity: activeView === 'CHAT' ? 1 : 0.4 }}
          title="Neural Chat"
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" strokeWidth="2" style={{ filter: `drop-shadow(0 0 8px var(--glow-color))` }}>
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
          </svg>
        </div>
        
        <div className="nav-spacer" style={{ flex: 1 }} />
        
        <div 
          className="nav-item thrill-hover" 
          onClick={() => setActiveView('SETTINGS')}
          style={{ cursor: 'pointer', opacity: activeView === 'SETTINGS' ? 1 : 0.4 }}
          title="System Settings"
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" strokeWidth="2" style={{ filter: `drop-shadow(0 0 8px var(--glow-color))` }}>
            <circle cx="12" cy="12" r="3"></circle>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
          </svg>
        </div>
      </nav>

      {/* Main Content Area */}
      <main style={{ flex: 1, position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        
        {/* NEXUS TOP BAR */}
        <header className="glass main-topbar" style={{
          zIndex: 110,
          background: 'rgba(var(--bg-deep), 0.5)',
          padding: '0 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          height: '60px',
          borderBottom: '1px solid var(--border-color)'
        }}>
          {/* Top Left: Logo & Auditor Status */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="nexus-logo" style={{ 
              fontFamily: 'var(--font-heading)', 
              fontWeight: 800, 
              fontSize: '20px', 
              background: 'var(--grad)', 
              WebkitBackgroundClip: 'text', 
              WebkitTextFillColor: 'transparent',
              letterSpacing: '2px'
            }}>NEXUS</div>
            {ghostCount > 0 && (
              <span style={{ 
                fontSize: '10px', 
                background: 'rgba(255, 64, 129, 0.2)', 
                color: '#ff4081', 
                padding: '2px 8px', 
                borderRadius: '4px',
                border: '1px solid rgba(255, 64, 129, 0.3)',
                animation: 'pulse 2s infinite'
              }}>
                👻 {ghostCount} GHOSTS
              </span>
            )}
          </div>

          {/* Top Center: Blind Mode Indicator */}
          {isBlind && (
            <div className="blind-alert" style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '8px', 
              background: 'rgba(255,255,255,0.05)', 
              padding: '6px 16px', 
              borderRadius: '999px',
              border: '1px solid rgba(255,255,255,0.1)'
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ff4081" strokeWidth="2">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                <line x1="1" y1="1" x2="23" y2="23"></line>
              </svg>
              <span style={{ fontSize: '10px', color: '#ff4081', fontWeight: 600, letterSpacing: '1px' }}>BLIND MODE ACTIVE</span>
            </div>
          )}

          {/* Top Right: Persona */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
              <span style={{ fontSize: '8px', color: 'var(--text-dim)', opacity: 0.6 }}>IDENTITY</span>
              <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--accent-primary)' }}>{persona}</span>
            </div>
            <div style={{ 
              width: '32px', 
              height: '32px', 
              borderRadius: '50%', 
              background: 'var(--grad)', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              boxShadow: '0 0 10px var(--glow-color)'
            }}>
              <span style={{ fontSize: '14px' }}>{persona === 'PIXI' ? '🌸' : '⚡'}</span>
            </div>
          </div>
        </header>

        {/* Dynamic Content View */}
        <div style={{ flex: 1, width: '100%', height: 'calc(100% - var(--topbar-height))', position: 'relative' }}>
          {children}
        </div>
      </main>
    </div>
  );
};

export default MainLayout;
