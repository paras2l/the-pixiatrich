import { ProtocolManager, BusMessage, MessageType } from './bus/ProtocolManager';
import { ModuleRegistry, BusModule } from './bus/ModuleRegistry';
import { MessageRouter, BusHandler } from './bus/MessageRouter';

/**
 * [PIXI] System Bus
 * 
 * The hardened communication backbone of the Cognitive OS.
 * Overhauls the legacy event emitter with protocol enforcement,
 * capability-based routing, and autonomous module discovery.
 */
export class SystemBus {
  private protocolManager: ProtocolManager;
  private moduleRegistry: ModuleRegistry;
  private messageRouter: MessageRouter;
  private history: BusMessage[] = [];
  private readonly MAX_HISTORY = 1000;

  constructor() {
    this.protocolManager = new ProtocolManager();
    this.moduleRegistry = new ModuleRegistry();
    this.messageRouter = new MessageRouter(this.protocolManager, this.moduleRegistry);
  }

  /**
   * [BRIDGE] Legacy Emission Support
   * Maintains compatibility with the old eventBus.emit(type, source, payload, priority)
   */
  public emit(type: string, ...args: any[]): Promise<number> {
    let source = 'anonymous';
    let payload = {};
    let priority = 50;

    if (args.length === 1) {
      payload = args[0];
    } else if (args.length >= 2) {
      source = typeof args[0] === 'string' ? args[0] : 'anonymous';
      payload = args[1];
      priority = typeof args[2] === 'number' ? args[2] : (args[2] === 'critical' ? 100 : 50);
    }

    return this.publish({
      topic: type,
      source,
      payload,
      priority,
      messageType: 'event'
    });
  }

  /**
   * [PIXI] Sovereign Signal Dispatch
   * Publishes a normalized message to the bus.
   */
  public async publish(message: Partial<BusMessage>): Promise<number> {
    const normalized = this.protocolManager.normalizeMessage(message);
    
    // 1. Contract Validation
    const contract = this.messageRouter.validateContract(normalized);
    if (!contract.valid) {
      console.warn(`[SystemBus] Protocol violation on topic ${normalized.topic}:`, contract.errors);
    }

    // 2. History Tracking
    this.history.push(normalized);
    if (this.history.length > this.MAX_HISTORY) this.history.shift();

    // 3. Routing
    return await this.messageRouter.route(normalized);
  }

  /**
   * [BRIDGE] High-Fidelity Event Dispatch
   * Satisfies the SystemBus interface required by core components.
   * Supports both positional arguments and object-style legacy calls.
   */
  public publishEvent(topicOrEvent: string | any, payload: any = {}, source: string = 'system', target?: string, priority: number = 50): Promise<number> {
    let topic: string;
    let finalPayload = payload;
    let finalSource = source;
    let finalTarget = target;
    let finalPriority = priority;

    if (topicOrEvent && typeof topicOrEvent === 'object') {
      topic = topicOrEvent.topic || topicOrEvent.type || topicOrEvent.event_type || 'unknown_event';
      finalPayload = topicOrEvent.payload || {};
      finalSource = topicOrEvent.source || source;
      finalTarget = topicOrEvent.target || target;
      finalPriority = topicOrEvent.priority || priority;
    } else {
      topic = topicOrEvent;
    }

    return this.publish({
      topic,
      source: finalSource,
      target: finalTarget,
      payload: finalPayload,
      priority: finalPriority,
      messageType: 'event'
    });
  }

  /**
   * [PIXI] Request/Response Signal
   * Sends a message and waits for a response (or timeout).
   */
  public async send(message: Partial<BusMessage>, timeoutMs = 5000): Promise<BusMessage | null> {
    const normalized = this.protocolManager.normalizeMessage({
      ...message,
      messageType: 'command'
    });

    return new Promise((resolve) => {
      const correlationId = normalized.messageId;
      const timer = setTimeout(() => {
        resolve(null);
      }, timeoutMs);

      const replyHandler = (msg: BusMessage) => {
        if (msg.correlationId === correlationId) {
          clearTimeout(timer);
          resolve(msg);
        }
      };

      // Implementation detail: we'd need a temp subscription or a specialized query router
      // For now, using the message router's existing delivery
      this.subscribe(`response.${normalized.topic}`, replyHandler);
      this.publish(normalized);
    });
  }

  /**
   * Universal Subscription Protocol
   */
  public on(pattern: string, handler: BusHandler): () => void {
    return this.messageRouter.subscribe(pattern, handler);
  }

  public subscribe(pattern: string, handler: BusHandler): () => void {
    return this.on(pattern, handler);
  }

  public off(pattern: string, handler: BusHandler): void {
    this.messageRouter.unsubscribe(pattern, handler);
  }

  public unsubscribe(pattern: string, handler: BusHandler): void {
    this.off(pattern, handler);
  }

  /**
   * Subsystem Registration
   */
  public registerSubsystem(config: Partial<BusModule>): void {
    const module: BusModule = {
      id: config.id || `mod-${Math.random().toString(36).substring(7)}`,
      name: config.name || config.id || 'unknown',
      aliases: config.aliases || [],
      capabilities: config.capabilities || [],
      status: 'active',
      metadata: config.metadata || {},
      joinedAt: new Date().toISOString()
    };
    this.moduleRegistry.registerModule(module);
    console.log(`📡 [BUS] Subsystem Active: ${module.id} [${module.capabilities.join(', ')}]`);
    
    this.emit('sys.bus.module_registered', 'system_bus', { id: module.id });
  }

  // Compatibility method for legacy registerModule
  public registerModule(config: any): void {
    this.registerSubsystem(config);
  }

  public getHistory(): BusMessage[] {
    return this.history;
  }

  /**
   * [PIXI] Engine Statistics
   * Provides health and throughput metrics for the bus.
   */
  public getStats(): any {
    return {
      historyCount: this.history.length,
      modulesCount: this.moduleRegistry.getAllInternalModules().length,
      status: 'active',
      uptime: typeof process !== 'undefined' && process.uptime ? process.uptime() : (typeof performance !== 'undefined' ? performance.now() / 1000 : 0)
    };
  }
}

// Alias for parity tests
export class BusCore extends SystemBus {}

// --- LAZY INITIALIZATION ---
let _eventBus: SystemBus | null = null;
const getEventBus = (): SystemBus => {
    if (!_eventBus) _eventBus = new SystemBus();
    return _eventBus;
};

/**
 * [PIXI] System Bus Proxy
 * Resolves the instance lazily to break circular dependencies.
 */
export const eventBus = new Proxy({} as SystemBus, {
    get: (_, prop) => {
        const bus = getEventBus();
        const val = (bus as any)[prop];
        return typeof val === 'function' ? val.bind(bus) : val;
    }
});

export const bus = eventBus;
export default eventBus;
