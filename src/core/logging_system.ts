// @ts-nocheck
import { eventBus } from './event_bus.ts';
import { toolRouter } from '../action/tool_router.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Logging System (The Chronicler)
 * 
 * Capability:
 * - Semantic Debugger: Records the "Inference Path" (event sequence) for every mission.
 * - Forensic Black Box: Persists critical events to disk to survive system failures.
 */
export class PixiLoggingSystem {
  private blackBoxBuffer: any[] = [];
  private currentInferencePath: Map<string, any[]> = new Map();

  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    // 1. Universal Observer: Record everything for the Black Box
    eventBus.on('*', (event) => {
      this.recordForForensics(event);
      this.traceInference(event);
    });
  }

  /**
   * Tracks the causal chain of events for a specific mission/goal.
   */
  private traceInference(event: any): void {
    const missionId = event.payload?.missionId || event.payload?.taskId || 'global';
    const path = this.currentInferencePath.get(missionId) || [];
    
    path.push({
      t: event.timestamp,
      type: event.type,
      source: event.source,
      intent: event.payload?.goal || event.payload?.action || 'pulse'
    });

    this.currentInferencePath.set(missionId, path);
  }

  /**
   * Forensic Black Box: Stores critical data in a fail-safe buffer.
   */
  private async recordForForensics(event: any): Promise<void> {
    if (event.priority === 'critical' || this.blackBoxBuffer.length > 50) {
      this.blackBoxBuffer.push(event);
      
      // Flush to disk simulated via toolRouter (absolute convergence)
      if (this.blackBoxBuffer.length >= 20) {
        await this.flushToDisk();
      }
    }
  }

  private async flushToDisk(): Promise<void> {
    console.log(`💾 [CORE:LOGS] Flushing Forensic Black Box to disk...`);
    
    try {
      await toolRouter.route('os', 'write_forensics', { 
        data: this.blackBoxBuffer,
        path: './forensics.json'
      });
      this.blackBoxBuffer = [];
    } catch (err) {
      console.error(`💾 [CORE:LOGS] Black Box flush failed:`, err);
    }
  }

  public getInferencePath(missionId: string): any[] {
    return this.currentInferencePath.get(missionId) || [];
  }
}

export const loggingSystem = new PixiLoggingSystem();
export default loggingSystem;

