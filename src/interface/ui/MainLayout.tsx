import React from 'react';
import { ViewType } from './types.ts';
import { PersonaId } from './contracts.ts';

interface MainLayoutProps {
  children: React.ReactNode;
  activeView: ViewType;
  setActiveView: (view: ViewType) => void;
  persona: PersonaId;
}

const MainLayout: React.FC<MainLayoutProps> = ({ children, activeView, setActiveView, persona }) => {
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
          background: 'rgba(var(--bg-deep), 0.5)'
        }}>
          {/* Top Left: Logo & Mode */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div className="nexus-logo" style={{ 
              fontFamily: 'var(--font-heading)', 
              fontWeight: 800, 
              fontSize: 'clamp(16px, 2vw, 20px)', 
              background: 'var(--grad)', 
              WebkitBackgroundClip: 'text', 
              WebkitTextFillColor: 'transparent',
              letterSpacing: '2px'
            }}>NEXUS</div>
          </div>

          {/* Top Center: View Toggle Pill (HIDDEN ON MOBILE, managed via Sidebar/BottomNav) */}
          <div className="nav-spacer" style={{ display: 'flex', background: 'rgba(255,255,255,0.05)', borderRadius: '999px', padding: '4px', border: '1px solid var(--border-color)' }}>
             <button 
              onClick={() => setActiveView('VOICE')}
              style={{
                padding: '6px 16px',
                borderRadius: '999px',
                border: 'none',
                background: activeView === 'VOICE' ? 'var(--grad)' : 'transparent',
                color: activeView === 'VOICE' ? 'white' : 'var(--text-dim)',
                fontSize: '11px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'var(--transition-fast)'
              }}
            >VOICE</button>
            <button 
              onClick={() => setActiveView('CHAT')}
              style={{
                padding: '6px 16px',
                borderRadius: '999px',
                border: 'none',
                background: activeView === 'CHAT' ? 'var(--grad)' : 'transparent',
                color: activeView === 'CHAT' ? 'white' : 'var(--text-dim)',
                fontSize: '11px',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'var(--transition-fast)'
              }}
            >CHAT</button>
          </div>

          {/* Top Right: Persona Toggle Indicator */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="nav-spacer" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
              <span style={{ fontSize: '8px', color: 'var(--text-dim)', opacity: 0.6 }}>ACTIVE</span>
            </div>
            {/* Minimal Avatar */}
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
              <span style={{ fontSize: '12px' }}>{persona === 'PIXI' ? '🌸' : '⚡'}</span>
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
