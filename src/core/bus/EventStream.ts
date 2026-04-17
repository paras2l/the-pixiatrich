import { v4 as uuidv4 } from 'uuid';
import { MemorySystem } from '../memory/MemorySystem';

/**
 * One system event emitted by the bus.
 */
export interface BusEvent {
  eventId: string;
  eventType: string;
  source: string;
  payload: Record<string, any>;
  severity: string;
  topic: string;
  correlationId?: string;
  tags: string[];
  metadata: Record<string, any>;
  timestamp: string;
}

export interface EventSubscription {
  subscriptionId: string;
  pattern: string;
  callback: (event: BusEvent) => any;
  source?: string;
  active: boolean;
  metadata: Record<string, any>;
}

/**
 * Synchronous publish/subscribe event stream.
 */
export class EventStream {
  private events: BusEvent[] = [];
  private subscriptions: Map<string, EventSubscription> = new Map();
  private readonly MAX_EVENTS = 2000;

  constructor(private memory?: MemorySystem) {}

  public publish(params: {
    eventType: string;
    source: string;
    payload: Record<string, any>;
    severity?: string;
    topic?: string;
    correlationId?: string;
    tags?: string[];
    metadata?: Record<string, any>;
  }): BusEvent {
    const event: BusEvent = {
      eventId: `evt-${uuidv4().substring(0, 12)}`,
      eventType: params.eventType,
      source: params.source,
      payload: { ...params.payload },
      severity: params.severity || 'info',
      topic: params.topic || params.eventType,
      correlationId: params.correlationId,
      tags: params.tags ? params.tags.map(String) : [],
      metadata: { ...(params.metadata || {}) },
      timestamp: new Date().toISOString()
    };

    this.events.push(event);
    if (this.events.length > this.MAX_EVENTS) {
      this.events.shift();
    }

    this.notify(event);
    this.persist(event);
    return event;
  }

  public subscribe(pattern: string, callback: (event: BusEvent) => any, params?: { source?: string, metadata?: Record<string, any> }): EventSubscription {
    const sub: EventSubscription = {
      subscriptionId: `sub-${uuidv4().substring(0, 12)}`,
      pattern: pattern.trim().toLowerCase() || '*',
      callback,
      source: params?.source || '',
      active: true,
      metadata: { ...(params?.metadata || {}) }
    };

    this.subscriptions.set(sub.subscriptionId, sub);
    return sub;
  }

  public unsubscribe(subscriptionId: string): boolean {
    return this.subscriptions.delete(subscriptionId);
  }

  public recent(limit: number = 50): BusEvent[] {
    if (limit <= 0) return [];
    return this.events.slice(-limit);
  }

  public byType(eventType: string, limit: number = 50): BusEvent[] {
    return this.recent(limit * 4)
      .filter(e => e.eventType === eventType)
      .slice(-limit);
  }

  public byTopic(topic: string, limit: number = 50): BusEvent[] {
    const target = topic.trim().toLowerCase();
    if (!target) return [];
    return this.recent(limit * 4)
      .filter(e => this.matches(target, e.topic.toLowerCase()))
      .slice(-limit);
  }

  public diagnostics(): Record<string, any> {
    return {
      event_count: this.events.length,
      subscription_count: this.subscriptions.size,
      recent_events: this.recent(25).map(e => ({
        event_id: e.eventId,
        event_type: e.eventType,
        source: e.source,
        topic: e.topic,
        severity: e.severity,
        timestamp: e.timestamp
      }))
    };
  }

  private notify(event: BusEvent): void {
    const subs = Array.from(this.subscriptions.values());
    for (const sub of subs) {
      if (!sub.active) continue;
      
      const patternMatch = this.matches(sub.pattern, event.eventType) || this.matches(sub.pattern, event.topic.toLowerCase());
      if (patternMatch) {
        try {
          // Wrap in a try-catch to prevent a single handler error from breaking the stream
          sub.callback(event);
        } catch (err) {
          console.error(`[BUS] Error in subscriber ${sub.subscriptionId}:`, err);
        }
      }
    }
  }

  private persist(event: BusEvent): void {
    if (!this.memory) return;
    const payload = {
      type: 'system_bus_event',
      event_id: event.eventId,
      event_type: event.eventType,
      source: event.source,
      topic: event.topic,
      severity: event.severity,
      payload: event.payload,
      metadata: event.metadata,
      timestamp: event.timestamp
    };

    this.memory.rememberShortTerm('system_bus:last_event', payload, ['system_bus', 'event']);
    
    if (['warning', 'error', 'critical'].includes(event.severity)) {
      this.memory.rememberLongTerm(`system_bus:event:${event.eventId}`, payload, ['system_bus', 'event', event.severity]);
    }
  }

  private matches(pattern: string, value: string): boolean {
    if (pattern === '*' || pattern === 'all') return true;
    if (pattern === value) return true;
    return value.startsWith(pattern + '.') || pattern.startsWith(value + '.');
  }
}

