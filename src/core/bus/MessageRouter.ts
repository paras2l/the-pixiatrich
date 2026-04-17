import { BusMessage, ProtocolManager } from './ProtocolManager';
import { ModuleRegistry } from './ModuleRegistry';

export type BusHandler = (message: BusMessage) => Promise<any> | any;

/**
 * [PIXI] Message Router
 * 
 * Orchestrates pattern-based message delivery and enforces domain-specific
 * payload contracts (Task, Agent, Memory, Event).
 */
export class MessageRouter {
  private handlers: Map<string, Set<BusHandler>> = new Map();
  private patternHandlers: { pattern: RegExp; handler: BusHandler }[] = [];

  constructor(
    private protocolManager: ProtocolManager,
    private moduleRegistry: ModuleRegistry
  ) {}

  public subscribe(topic: string, handler: BusHandler): () => void {
    if (topic.includes('*') || topic.includes('?')) {
      const regexStr = topic
        .replace(/\./g, '\\.')
        .replace(/\*/g, '.*')
        .replace(/\?/g, '.');
      this.patternHandlers.push({ pattern: new RegExp(`^${regexStr}$`), handler });
    } else {
      if (!this.handlers.has(topic)) {
        this.handlers.set(topic, new Set());
      }
      this.handlers.get(topic)!.add(handler);
    }

    return () => this.unsubscribe(topic, handler);
  }

  public unsubscribe(topic: string, handler: BusHandler): void {
    if (topic.includes('*') || topic.includes('?')) {
      const regexStr = topic
        .replace(/\./g, '\\.')
        .replace(/\*/g, '.*')
        .replace(/\?/g, '.');
      const patternStr = `^${regexStr}$`;
      this.patternHandlers = this.patternHandlers.filter(
        ph => ph.pattern.source !== patternStr || ph.handler !== handler
      );
    } else {
      const handlers = this.handlers.get(topic);
      if (handlers) {
        handlers.delete(handler);
        if (handlers.size === 0) {
          this.handlers.delete(topic);
        }
      }
    }
  }

  public async route(message: BusMessage): Promise<number> {
    const targets = this.resolveTargets(message);
    let deliveryCount = 0;

    for (const handler of targets) {
      try {
        // Enforce basic contract validation logic here if needed
        await handler(message);
        deliveryCount++;
      } catch (error) {
        console.error(`[MessageRouter] Delivery failed for topic ${message.topic}:`, error);
      }
    }

    return deliveryCount;
  }

  private resolveTargets(message: BusMessage): Set<BusHandler> {
    const executors = new Set<BusHandler>();

    // 1. Direct Topic Matching
    const exactHandlers = this.handlers.get(message.topic);
    if (exactHandlers) {
      for (const h of exactHandlers) executors.add(h);
    }

    // 2. Pattern Matching (Wildcards)
    for (const { pattern, handler } of this.patternHandlers) {
      if (pattern.test(message.topic)) {
        executors.add(handler);
      }
    }

    // 3. Fallback (General) if no one handled it yet? 
    // In Python it doesn't do a global fallback for routing unless registered.

    return executors;
  }

  /**
   * Validates message payload against specialized domain schemas.
   * Mirroring legacy 'DomainContract' logic.
   */
  public validateContract(message: BusMessage): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    const topic = message.topic.toLowerCase();

    if (topic.startsWith('task.')) {
      if (!message.payload.taskId && !message.payload.id) errors.push('Missing task ID');
      if (!message.payload.description && !message.payload.objective) errors.push('Missing task description');
    } else if (topic.startsWith('agent.')) {
      if (!message.payload.agentId) errors.push('Missing agent identifier');
    } else if (topic.startsWith('memory.')) {
      if (!message.payload.key && !message.payload.query) errors.push('Missing memory key or query');
    }

    return { valid: errors.length === 0, errors };
  }
}
