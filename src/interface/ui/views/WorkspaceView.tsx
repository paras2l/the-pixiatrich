import { useState, useEffect } from 'react';
import { eventBus } from '../../../core/event_bus.ts';
import { GodViewHub } from '../../dashboard/god_view_hub.tsx';

type WorkspaceMode = 'HUB' | 'SANDBOX' | 'LOGS';

const WorkspaceView = () => {
  const [mode, setMode] = useState<WorkspaceMode>('HUB');
  const [sandboxContent, setSandboxContent] = useState<string>('<h1>Ready for Nexus Output</h1><p>Relay a component generation request to the agent.</p>');
  const [logs, setLogs] = useState<string[]>(['[SYSTEM] Core initialized...', '[SYSTEM] Neural pathways stable.']);

  useEffect(() => {
    const unsubSandbox = eventBus.on('workspace:sandbox:update', (event) => {
      if (event.payload?.content) {
        setSandboxContent(event.payload.content);
        setMode('SANDBOX');
      }
    });

    const unsubLogs = eventBus.on('system:log', (event) => {
      setLogs(prev => [...prev.slice(-49), `[${new Date().toLocaleTimeString()}] ${event.payload.message}`]);
    });

    return () => {
      unsubSandbox();
      unsubLogs();
    };
  }, []);

  return (
    <div className="workspace-container" style={{ 
      width: '100%', 
      height: '100%', 
      display: 'flex',
      flexDirection: 'column',
      gap: '24px',
      boxSizing: 'border-box'
    }}>
      
      {/* Dynamic Header with Mode Toggles */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 800 }}>WORKSPACE</h1>
          <p style={{ margin: '4px 0 0 0', color: 'var(--text-dim)', fontSize: '11px', letterSpacing: '2px' }}>MODE: {mode}_PROTOCOL</p>
        </div>

        <div className="glass" style={{ display: 'flex', padding: '4px', borderRadius: '12px' }}>
          {(['HUB', 'SANDBOX', 'LOGS'] as WorkspaceMode[]).map(m => (
            <button
              key={m}
              onClick={() => setMode(m)}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                border: 'none',
                background: mode === m ? 'var(--grad)' : 'transparent',
                color: mode === m ? 'white' : 'var(--text-dim)',
                fontSize: '10px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'var(--transition-fast)'
              }}
            >{m}</button>
          ))}
        </div>
      </div>

      <div style={{ flex: 1, position: 'relative', display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {/* Main Stage */}
        <div className="glass neon-border-glow" style={{ 
          flex: 1, 
          borderRadius: '24px', 
          overflow: 'hidden',
          background: 'rgba(0,0,0,0.4)',
          position: 'relative'
        }}>
          {mode === 'HUB' && <GodViewHub />}
          
          {mode === 'SANDBOX' && (
            <iframe 
              title="Nexus Visual Sandbox"
              style={{ width: '100%', height: '100%', border: 'none', background: 'white' }}
              srcDoc={`
                <html>
                  <head>
                    <style>
                      body { font-family: sans-serif; padding: 20px; margin: 0; }
                    </style>
                  </head>
                  <body>${sandboxContent}</body>
                </html>
              `}
            />
          )}

          {mode === 'LOGS' && (
            <div style={{ padding: '24px', fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--accent-primary)', overflowY: 'auto', height: '100%' }}>
              {logs.map((log, i) => <div key={i} style={{ marginBottom: '8px' }}>{log}</div>)}
            </div>
          )}
        </div>

        {/* Telemetry Floating Panel - Adaptive Behavior via index.css */}
        <div className="glass workspace-panel" style={{ 
            padding: '20px', 
            borderRadius: '20px',
            width: '280px',
            background: 'rgba(var(--bg-panel), 0.8)',
            border: '1px solid var(--border-color)',
            display: 'flex',
            flexDirection: 'column',
            gap: '15px'
          }}>
            <h3 style={{ margin: 0, fontSize: '11px', color: 'var(--accent-primary)', letterSpacing: '2px' }}>SYSTEM_INSIGHT</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px' }}>
                <span style={{ color: 'var(--text-dim)' }}>LATENCY</span>
                <span className="pulse-text" style={{ color: 'var(--accent-secondary)' }}>12ms</span>
              </div>
              <div style={{ height: '2px', background: 'rgba(255,255,255,0.05)', borderRadius: '1px' }}>
                <div style={{ width: '70%', height: '100%', background: 'var(--grad)' }} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px' }}>
                <span style={{ color: 'var(--text-dim)' }}>NEURAL_LOAD</span>
                <span className="pulse-text" style={{ color: '#00ffc3' }}>4.2%</span>
              </div>
              <div style={{ height: '2px', background: 'rgba(255,255,255,0.05)', borderRadius: '1px' }}>
                <div style={{ width: '15%', height: '100%', background: '#00ffc3' }} />
              </div>
            </div>

            <div style={{ marginTop: '5px', padding: '10px', background: 'rgba(255,255,255,0.02)', borderRadius: '10px', fontSize: '10px', lineHeight: '1.5', color: 'var(--text-dim)' }}>
              CORE_OS is running in high-fidelity mode. Dotted visualizer is synchronized with audio inputs.
            </div>
          </div>
      </div>
    </div>
  );
};

export default WorkspaceView;
