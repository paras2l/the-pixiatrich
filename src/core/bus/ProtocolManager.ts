import { v4 as uuidv4 } from 'uuid';

export type MessageType = 'command' | 'event' | 'query' | 'response' | 'notification';

export interface BusProtocol {
  name: string;
  version: string;
  description: string;
  domains: string[];
  allowedTypes: MessageType[];
}

export interface BusMessage {
  messageId: string;
  source: string;
  topic: string;
  messageType: MessageType;
  payload: Record<string, any>;
  target?: string;
  correlationId?: string;
  replyTo?: string;
  priority: number;
  headers: Record<string, any>;
  metadata: Record<string, any>;
  tags: string[];
  createdAt: string;
}

export type BusHandler = (message: BusMessage) => void | Promise<void>;

/**
 * [PIXI] Protocol Manager
 * 
 * Validates, normalizes, and catalogs System Bus communication protocols.
 */
export class ProtocolManager {
  private protocols: Map<string, BusProtocol> = new Map();
  private topicMap: Map<string, string> = new Map();

  constructor() {
    this.registerDefaults();
  }

  public registerProtocol(protocol: BusProtocol): void {
    this.protocols.set(protocol.name, protocol);
    for (const domain of protocol.domains) {
      this.topicMap.set(domain.toLowerCase().trim(), protocol.name);
    }
  }

  public resolveProtocolForTopic(topic: string): BusProtocol {
    const head = topic.split('.')[0].toLowerCase().trim();
    const name = this.topicMap.get(head);
    return (name && this.protocols.get(name)) || this.protocols.get('general')!;
  }

  public normalizeMessage(input: Partial<BusMessage>): BusMessage {
    return {
      messageId: input.messageId || `msg-${uuidv4().substring(0, 12)}`,
      source: input.source || 'unknown',
      topic: input.topic || 'general',
      messageType: (input.messageType as MessageType) || 'event',
      payload: input.payload || {},
      target: input.target,
      correlationId: input.correlationId,
      replyTo: input.replyTo,
      priority: input.priority ?? 50,
      headers: input.headers || {},
      metadata: input.metadata || {},
      tags: input.tags || [],
      createdAt: input.createdAt || new Date().toISOString()
    };
  }

  private registerDefaults(): void {
    const defaultProtocols: BusProtocol[] = [
      { name: 'general', version: '1.0', description: 'Fallback protocol', domains: ['general', 'bus'], allowedTypes: ['event', 'command', 'notification'] },
      { name: 'brain', version: '1.0', description: 'Cognitive loop', domains: ['brain', 'cognitive'], allowedTypes: ['event', 'command', 'query', 'response'] },
      { name: 'agent', version: '1.0', description: 'Multi-agent coordination', domains: ['agent', 'multi_agent'], allowedTypes: ['command', 'event', 'response'] },
      { name: 'memory', version: '1.0', description: 'Knowledge & Persistence', domains: ['memory', 'knowledge'], allowedTypes: ['query', 'response', 'event'] },
      { name: 'action', version: '1.0', description: 'Execution & Side-effects', domains: ['action', 'execution'], allowedTypes: ['command', 'event'] },
      { name: 'self_improvement', version: '1.0', description: 'Learning & Evolution', domains: ['self_improvement', 'learning', 'tool_learning'], allowedTypes: ['event', 'command'] }
    ];

    for (const p of defaultProtocols) {
      this.registerProtocol(p);
    }
  }
}
