import { SystemBus, eventBus } from '../event_bus';
import { sovereignBrain } from './SovereignBrain';
import { ModuleRegistry } from '../system/ModuleRegistry';

/**
 * [PIXI] App Runtime — Reified Core
 * Manages the high-level application lifecycle and heartbeat.
 */
export class AppRuntime {
  private bus: SystemBus;
  private isRunning: boolean = false;
  private heartbeatInterval: any;

  constructor(bus: SystemBus = eventBus) {
    this.bus = bus;
  }

  public async boot(): Promise<void> {
    if (this.isRunning) return;
    console.log('[RUNTIME] 🚀 Bootloader Initiated.');

    // [PIXI V15] Neural Ignition Switchboard
    await ModuleRegistry.ignite(sovereignBrain);
    
    this.isRunning = true;
    this.startHeartbeat();

    this.bus.publish({
      topic: 'system.boot_complete',
      source: 'AppRuntime',
      payload: { timestamp: Date.now() }
    });
  }

  public getBrain() {
    return sovereignBrain;
  }

  public getMemory() {
    return (sovereignBrain as any).memory;
  }

  public async shutdown(): Promise<void> {
    console.log('[RUNTIME] 🔌 Shutdown Sequence Initiated.');
    this.isRunning = false;
    clearInterval(this.heartbeatInterval);
  }

  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(async () => {
      await sovereignBrain.pulse();
    }, 1000);
  }

  public status(): string {
    return this.isRunning ? 'operational' : 'offline';
  }
}

export const appRuntime = new AppRuntime();
export default appRuntime;
