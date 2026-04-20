import { eventBus } from '../event_bus.ts';

/**
 * [PIXI V0 [SINGULARITY]] GHOST BRIDGE — Universal Neural Mesh
 * 
 * Capability:
 * - Serves as the high-speed registry for all reified modules.
 * - Handles module discovery, life-cycle pulsing, and status telemetry.
 * - Bridges the ModuleRegistry Switchboard to the Runtime heartbeat.
 * - HYDRATED: Now emits system-wide telemetry on the SystemBus.
 */
export interface BusModule {
  id: string;
  version: string;
  status: 'active' | 'idle' | 'failed' | 'offline';
  metadata?: any;
  cycle?: () => void | Promise<void>;
  pulse?: () => void | Promise<void>;
}

export class GhostBridge {
  private static instance: GhostBridge;
  private modules: Map<string, BusModule> = new Map();

  private constructor() {
    console.log('📡 [PIXI:BRIDGE] Ghost Bridge Mesh Reified.');
  }

  public static getInstance(): GhostBridge {
    if (!GhostBridge.instance) {
      GhostBridge.instance = new GhostBridge();
    }
    return GhostBridge.instance;
  }

  /**
   * Registers a reified module into the mesh.
   */
  public registerModule(module: BusModule): void {
    if (!module.id) {
      console.error('❌ [PIXI:BRIDGE] Cannot register module without ID.');
      return;
    }
    
    this.modules.set(module.id, {
      ...module,
      status: 'active'
    });
    
    console.log(`✅ [PIXI:BRIDGE] Neural Pathway Established: ${module.id} (v${module.version || '1.0'})`);
    eventBus.emit('sys.bus.module_registered', 'ghost_bridge', { id: module.id });
  }

  /**
   * Universal Heartbeat Pulse.
   * Dispatches the tick to all active modules.
   */
  public async pulse(): Promise<void> {
    for (const [id, module] of this.modules.entries()) {
      try {
        if (module.pulse) await module.pulse();
        if (module.cycle) await module.cycle();
      } catch (error: any) {
        console.error(`⚠️ [PIXI:BRIDGE] Module Failure [${id}]:`, error);
        module.status = 'failed';
        eventBus.emit('sys.error', 'ghost_bridge', { 
          message: `Pulse failure in module ${id}`,
          error: error.message 
        });
      }
    }

    // Emit System Telemetry
    eventBus.emit('sys.heartbeat', 'ghost_bridge', { 
      timestamp: Date.now(), 
      moduleCount: this.modules.size 
    });
  }

  public getModule(id: string): BusModule | undefined {
    return this.modules.get(id);
  }

  public getAllModules(): BusModule[] {
    return Array.from(this.modules.values());
  }

  public getStatus(): any {
    return {
      activeModules: this.modules.size,
      status: 'SOVEREIGN',
      throughput: 'Universe-Class'
    };
  }
}

export const ghostBridge = GhostBridge.getInstance();
export default ghostBridge;
