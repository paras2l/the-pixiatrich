// @ts-nocheck
import { eventBus } from '../../core/event_bus.ts';

/**
 * PIXI V0 [SINGULARITY] Global Synchronizer (Unified State)
 * 
 * Role:
 * - Central registry for sensory and economic telemetry.
 * - Ensures the Interface, Perception, and Action layers are in sync.
 * - Bridges the "Sensory Stream" to the "Cognitive Focus."
 */

export interface GlobalContext {
  activeWindow: string;
  userBusy: boolean;
  voiceActive: boolean;
  capitalDelta: number;
}

export class PixiGlobalSynchronizer {
  private context: GlobalContext = {
    activeWindow: 'Desktop',
    userBusy: false,
    voiceActive: false,
    capitalDelta: 0,
  };

  constructor() {
    this.setupSync();
  }

  private setupSync(): void {
    // Sync Vision Telemetry
    eventBus.on('perception:vision:focus', (data: any) => {
      this.context.activeWindow = data.windowTitle;
      this.broadcastContext();
    });

    // Sync Economy Telemetry
    eventBus.on('wealth:capital:pulse', (data: any) => {
      this.context.capitalDelta = data.noise;
      this.broadcastContext();
    });

    // Sync Voice Status
    eventBus.on('voice:activity:detected', (data: any) => {
      this.context.voiceActive = data.isActive;
      this.broadcastContext();
    });
  }

  private broadcastContext(): void {
    eventBus.emit('heartbeat:state:sync', { context: { ...this.context } });
  }

  public getContext(): GlobalContext {
    return { ...this.context };
  }
}

export const globalSynchronizer = new PixiGlobalSynchronizer();
export default globalSynchronizer;

