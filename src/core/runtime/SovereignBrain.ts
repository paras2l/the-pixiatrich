import { SystemBus, eventBus } from '../event_bus';
import { MemorySystem, memorySystem } from '../memory/MemorySystem';
import { IdentityCore, identityCore } from '../identity/IdentityCore';
import { ghostBridge } from '../system/GhostBridge';
import { moduleRegistry } from '../system/ModuleRegistry';

/**
 * [PIXI V15] Sovereign Brain — Master Ignition Core
 * 
 * Capability:
 * - Orchestrates the absolute startup of all reified OS layers.
 * - Manages the Universal Heartbeat (100ms cycle).
 * - Bridges the ModuleRegistry to the UI Runtime.
 */
export class SovereignBrain {
  private bus: SystemBus;
  private memory: MemorySystem;
  private identity: IdentityCore;
  private lastPulse: number = Date.now();
  private pulseInterval: any = null;

  constructor(memory: MemorySystem = memorySystem, bus: SystemBus = eventBus, identity: IdentityCore = identityCore) {
    this.memory = memory;
    this.bus = bus;
    this.identity = identity;
    console.log('🧠 [PIXI:BRAIN] Sovereign Brain Reified.');
  }

  /**
   * System-Wide Ignition.
   * Grounding and starting all neural pathways.
   */
  public async ignite(): Promise<void> {
    console.log('⚡ [PIXI:IGNITION] Stimulating Neural Ignition...');
    
    // 1. Ignite the Module Switchboard
    await moduleRegistry.ignite(this);

    // 2. Start the Universal Heartbeat (100ms)
    if (!this.pulseInterval) {
      this.pulseInterval = setInterval(() => this.pulse(), 100);
    }

    this.bus.publish({
      topic: 'sys.ignited',
      source: 'SovereignBrain',
      payload: { status: 'SINGULARITY_READY' }
    });
  }

  public async pulse(): Promise<void> {
    const now = Date.now();
    const delta = now - this.lastPulse;
    this.lastPulse = now;

    // Pulse the Universal Mesh
    await ghostBridge.pulse();

    this.bus.publish({
      topic: 'brain.pulse',
      source: 'SovereignBrain',
      payload: { delta, timestamp: now }
    });
  }

  public async smartProcess(context: any): Promise<any> {
    console.log('[BRAIN] ⚡ Smart Processing Context:', context);
    return { status: 'success', confidence: 0.95 };
  }

  public async think(input: string): Promise<string> {
    console.log(`[BRAIN] 💭 Thinking: ${input}`);
    return "Cognitive alignment complete.";
  }

  public diagnostics(): Record<string, any> {
    return {
      status: 'active',
      lastPulse: this.lastPulse,
      memoryIntegrity: 1.0,
      identity: this.identity.manager.getSummary()
    };
  }
}

export const sovereignBrain = new SovereignBrain();
export default sovereignBrain;
