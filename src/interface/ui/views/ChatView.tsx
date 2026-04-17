import React, { useState, useEffect, useRef } from 'react';
import { eventBus } from '../../../core/event_bus.ts';
import { PersonaId, personaEngineMock as personaEngine } from '../contracts.ts';

interface Message {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  persona: PersonaId;
  timestamp: number;
}

const ChatView: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const persona = personaEngine.getCurrent();

  useEffect(() => {
    // 1. Listen for Thinking state
    const unsubThinking = eventBus.on('brain:inference:thinking', (message) => {
      if (message.payload.source === 'CHAT') setIsTyping(true);
    });

    // 2. Listen for Completion
    const unsubComplete = eventBus.on('brain:inference:complete', (message) => {
      if (message.payload.source !== 'CHAT') return;
      
      const newMsg: Message = {
        id: crypto.randomUUID(),
        content: message.payload.text || '...',
        role: 'assistant',
        persona: personaEngine.getCurrent(),
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, newMsg]);
      setIsTyping(false);
    });

    // 3. Listen for Errors
    const unsubError = eventBus.on('brain:inference:error', (message) => {
      if (message.payload.source !== 'CHAT') return;
      setIsTyping(false);
      alert(`Connection Error: ${message.payload.message}`);
    });

    // 4. Capture internal user requests (e.g. from system prompts)
    const unsubInternal = eventBus.on('brain:request:internal', (message) => {
      setMessages(prev => {
        if (prev.find(m => m.content === message.payload.goal)) return prev;
        return [...prev, {
          id: crypto.randomUUID(),
          content: message.payload.goal,
          role: 'user',
          persona: personaEngine.getCurrent(),
          timestamp: Date.now()
        }];
      });
      setIsTyping(true);
    });

    return () => {
      unsubThinking();
      unsubComplete();
      unsubError();
      unsubInternal();
    };
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const handleSend = () => {
    if (!input.trim() || isTyping) return;
    const text = input;
    
    // Add user message to UI immediately
    const userMsg: Message = {
      id: crypto.randomUUID(),
      content: text,
      role: 'user',
      persona: personaEngine.getCurrent(),
      timestamp: Date.now()
    };
    
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    // Prepare history for NeuralGateway (excluding last msg for simplicity or including it)
    const history = messages.map(m => ({
      role: m.role,
      content: m.content
    }));

    eventBus.emit('chat:request:outbound', { text, history });
  };

  return (
    <div className="chat-view" style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      height: '100%', 
      width: '100%',
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '80px 40px 20px 40px',
      boxSizing: 'border-box'
    }}>
      
      {/* Message List */}
      <div 
        ref={scrollRef} 
        style={{ 
          flex: 1, 
          overflowY: 'auto', 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '20px',
          paddingRight: '10px',
          paddingBottom: '20px',
          scrollbarWidth: 'none'
        }}
        className="no-scrollbar"
      >
        {messages.map((msg) => (
          <div 
            key={msg.id} 
            className={`message-bubble ${msg.role} ${msg.persona}`}
            style={{
              alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '80%',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              animation: 'slideIn 0.3s ease-out'
            }}
          >
            <span style={{ 
              fontSize: '10px', 
              color: 'var(--text-dim)', 
              opacity: 0.6, 
              marginLeft: msg.role === 'assistant' ? '12px' : '0',
              marginRight: msg.role === 'user' ? '12px' : '0',
              textAlign: msg.role === 'user' ? 'right' : 'left',
              fontFamily: 'var(--font-mono)'
            }}>
              {msg.role === 'user' ? 'IDENTITY_01' : `NEURAL_${msg.persona}`}
            </span>
            <div className="glass" style={{
              padding: '16px 20px',
              borderRadius: '20px',
              borderBottomRightRadius: msg.role === 'user' ? '4px' : '20px',
              borderBottomLeftRadius: msg.role === 'assistant' ? '4px' : '20px',
              background: msg.role === 'user' ? 'var(--grad)' : 'rgba(255,255,255,0.03)',
              color: msg.role === 'user' ? 'white' : 'var(--text-main)',
              fontSize: '14px',
              lineHeight: '1.6',
              boxShadow: msg.role === 'user' ? '0 8px 32px var(--glow-color)' : 'none',
              border: msg.role === 'assistant' ? '1px solid var(--border-color)' : 'none'
            }}>
              {msg.content}
            </div>
          </div>
        ))}
        {isTyping && (
          <div style={{ alignSelf: 'flex-start', color: 'var(--accent-primary)', fontSize: '11px', fontFamily: 'var(--font-mono)', paddingLeft: '12px' }} className="pulse-text">
            [NEXUS_CORE_SYNTHESIZING...]
          </div>
        )}
      </div>

      {/* Input Dock */}
      <div className="input-dock" style={{ 
        padding: '30px', 
        borderTop: '1px solid var(--border-color)',
        background: 'rgba(255,255,255,0.01)'
      }}>
        <div className="glass input-bar" style={{
          display: 'flex',
          alignItems: 'center',
          padding: '8px 8px 8px 24px',
          borderRadius: '999px',
          gap: '15px',
          background: 'rgba(0,0,0,0.2)'
        }}>
          <input 
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Relay a thought to Nexus..."
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'var(--text-main)',
              fontFamily: 'var(--font-body)',
              fontSize: '15px'
            }}
          />
          <button 
            className="thrill-hover"
            onClick={handleSend}
            aria-label="Send Message"
            title="Send Message"
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '50%',
              background: 'var(--grad)',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 15px var(--glow-color)'
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
              <line x1="22" y1="2" x2="11" y2="13"></line>
              <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
            </svg>
          </button>
        </div>
      </div>

      <style>{`
        @keyframes slideIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </div>
  );
};

export default ChatView;
