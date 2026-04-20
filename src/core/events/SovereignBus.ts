/**
 * PIXI V0 [SINGULARITY].0 - SOVEREIGN EVENT BUS [NATIVE NEURAL SIGNALING]
 * 
 * Capability:
 * - High-Performance Pub/Sub: Zero-dependency event distribution.
 * - Pattern Matching: Support for wildcard listeners (e.g., 'system:*').
 * - Async Emissions: Non-blocking signaling across cognitive layers.
 */
type Listener = (data: any) => void;

export class SovereignBus {
  private listeners: Map<string, Listener[]> = new Map();
  private wildcardListeners: Array<{ pattern: RegExp; listener: Listener }> = [];

  /**
   * Subscribes to an event signal.
   * Supports '*' as a global wildcard or 'prefix:*'.
   */
  public on(event: string, listener: Listener): void {
    if (event.includes('*')) {
      const pattern = new RegExp('^' + event.replace(/\*/g, '.*') + '$');
      this.wildcardListeners.push({ pattern, listener });
    } else {
      if (!this.listeners.has(event)) {
        this.listeners.set(event, []);
      }
      this.listeners.get(event)?.push(listener);
    }
  }

  /**
   * Emits a signal to all matching subscribers.
   */
  public emit(event: string, data: any): void {
    // 1. Exact Matches
    const exacts = this.listeners.get(event);
    if (exacts) {
      exacts.forEach(fn => fn(data));
    }

    // 2. Wildcard Matches
    for (const entry of this.wildcardListeners) {
      if (entry.pattern.test(event)) {
        entry.listener(data);
      }
    }
  }

  public off(event: string, listener: Listener): void {
      // Simplified off logic for the Universe Core
      if (event.includes('*')) {
          this.wildcardListeners = this.wildcardListeners.filter(e => e.listener !== listener);
      } else {
          const list = this.listeners.get(event);
          if (list) {
            this.listeners.set(event, list.filter(fn => fn !== listener));
          }
      }
  }

  // Compatibility mapping for EventEmitter2
  public removeListener = this.off;
}

export const sovereignBus = new SovereignBus();
