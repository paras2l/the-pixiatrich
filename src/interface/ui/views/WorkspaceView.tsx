import { useState, useEffect, useRef } from 'react';
import { eventBus } from '../../../core/event_bus.ts';

/**
 * [PIXI V0 [SINGULARITY]] UNIFIED SOVEREIGN WORKSPACE
 * 
 * Capability:
 * - Single-page technical immersive environment.
 * - Unified "Neural Stream" for logs, code, and previews.
 * - Black-dotted radial field architecture.
 */
const WorkspaceView = () => {
  const [stream, setStream] = useState<any[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Listen for all system output to feed the unified stream
    const unsubLogs = eventBus.on('system:log', (event) => {
        addToStream({ type: 'LOG', content: event.payload.message, timestamp: Date.now() });
    });

    const unsubSandbox = eventBus.on('workspace:sandbox:update', (event) => {
        addToStream({ type: 'PREVIEW', content: event.payload.content, timestamp: Date.now() });
    });

    const unsubData = eventBus.on('system:data_matrix:pulse', (event) => {
        addToStream({ type: 'DATA', content: event.payload, timestamp: Date.now() });
    });

    return () => {
      unsubLogs();
      unsubSandbox();
      unsubData();
    };
  }, []);

  const addToStream = (item: any) => {
    setStream(prev => [...prev.slice(-99), item]);
    setTimeout(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, 100);
  };

  const handleExitMatrix = () => {
      console.log('🚪 [WORKSPACE] Exiting Matrix protocol...');
      eventBus.emit('interface:view:change', { view: 'VOICE' });
  };

  return (
    <div className="workspace-pure-void" style={{ 
      width: '100%', 
      height: '100%', 
      background: '#000000',
      backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.1) 1px, transparent 1px)',
      backgroundSize: '40px 40px',
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      color: 'white',
      fontFamily: 'var(--font-mono)',
      overflow: 'hidden'
    }}>
      
      {/* MINIMALIST EXIT - Extreme Top Left */}
      <button 
        onClick={handleExitMatrix}
        title="EXIT_VOID"
        style={{
            position: 'absolute',
            top: '30px',
            left: '30px',
            background: 'transparent',
            border: 'none',
            color: 'rgba(255,255,255,0.2)',
            fontSize: '10px',
            fontWeight: 400,
            cursor: 'pointer',
            zIndex: 1000,
            letterSpacing: '3px',
            transition: 'color 0.3s'
        }}
        onMouseEnter={(e) => (e.currentTarget.style.color = 'var(--accent-primary)')}
        onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.2)')}
      >
        [ EXIT_PRTC ]
      </button>

      {/* Cinematic Pulse Centerpiece */}
      <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '600px',
          height: '600px',
          background: 'radial-gradient(circle, rgba(var(--accent-primary), 0.03) 0%, transparent 70%)',
          pointerEvents: 'none',
          zIndex: 0
      }}></div>

      {/* Unified Neural Stream - Focused & Centered */}
      <div 
        ref={scrollRef}
        style={{ 
          flex: 1, 
          overflowY: 'auto', 
          padding: '100px 15vw',
          display: 'flex',
          flexDirection: 'column',
          gap: '40px',
          zIndex: 1
        }}
        className="custom-scrollbar"
      >
          {stream.length === 0 && (
              <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: 0.15, letterSpacing: '4px' }}>
                  <div className="pulse" style={{ width: '2px', height: '40px', background: 'var(--accent-primary)', marginBottom: '20px' }}></div>
                  <p style={{ fontSize: '12px' }}>AWAITING_NEURAL_LINK</p>
              </div>
          )}

          {stream.map((item, i) => (
              <div key={i} className="stream-packet" style={{
                  padding: '0',
                  borderRadius: '0',
                  background: 'transparent',
                  borderLeft: '1px solid rgba(var(--accent-primary-rgb), 0.3)',
                  paddingLeft: '25px',
                  animation: 'fadeIn 0.8s ease-out',
                  marginBottom: '20px'
              }}>
                  <div style={{ fontSize: '9px', color: 'var(--accent-primary)', marginBottom: '15px', opacity: 0.5, letterSpacing: '2px' }}>
                      :: {item.type} // {new Date(item.timestamp).toLocaleTimeString()}
                  </div>

                  {item.type === 'LOG' && (
                      <div style={{ fontSize: '14px', opacity: 0.9, lineHeight: '1.8', fontWeight: 300 }}>{item.content}</div>
                  )}

                  {item.type === 'PREVIEW' && (
                      <div style={{ 
                          width: '100%', 
                          height: '450px', 
                          background: '#ffffff', 
                          borderRadius: '4px', 
                          marginTop: '20px',
                          overflow: 'hidden',
                          boxShadow: '0 20px 50px rgba(0,0,0,0.5)'
                      }}>
                          <iframe 
                            title={`preview-${i}`}
                            style={{ width: '100%', height: '100%', border: 'none' }}
                            srcDoc={`<html><body style="margin:0; font-family: sans-serif;">${item.content}</body></html>`}
                          />
                      </div>
                  )}

                  {item.type === 'DATA' && (
                       <pre style={{ fontSize: '11px', color: '#00ffc3', opacity: 0.8, background: 'rgba(0,0,0,0.3)', padding: '20px', borderRadius: '8px' }}>
                           {JSON.stringify(item.content, null, 2)}
                       </pre>
                  )}
              </div>
          ))}
      </div>

    </div>
  );
};

export default WorkspaceView;
