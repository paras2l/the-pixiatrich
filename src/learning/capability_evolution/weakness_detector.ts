// @ts-nocheck
import { eventBus } from '../../core/event_bus.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Weakness Detector (Capability Evolution)
 * 
 * Capability:
 * - Patterned Error Recognition: Detects repeating failures in specific agent/tool pairs.
 * - Knowledge Gap Identification: Identifies areas where research is systematically failing.
 */
export class PixiWeaknessDetector {
  private failureMatrix: Map<string, number> = new Map();

  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    // Listen for tool/agent failures
    eventBus.on('execution:step:failed', (data) => {
      this.recordFailure(data.agentId, data.toolId, data.error);
    });
  }

  /**
   * Records a logic failure and identifies if it's a systemic weakness.
   */
  public recordFailure(agentId: string, toolId: string, error: string): void {
    const key = `${agentId}:${toolId}`;
    const failures = this.failureMatrix.get(key) || 0;
    const newCount = failures + 1;
    this.failureMatrix.set(key, newCount);

    console.log(`🧠 [LEARNING:WEAKNESS] Logged weakness in ${key}. Total: ${newCount}`);

    // If a pattern is detected (e.g., 3 failures), trigger a learning goal
    if (newCount >= 3) {
      console.warn(`🧠 [LEARNING:WEAKNESS] Systemic weakness detected in ${key}. Triggering Evolution.`);
      eventBus.emit('learning:weakness:detected', { 
        agentId, 
        toolId, 
        error, 
        frequency: newCount 
      });
      
      // Reset after detection to prevent spam
      this.failureMatrix.set(key, 0);
    }
  }

  public getWeaknesses(): any[] {
    return Array.from(this.failureMatrix.entries()).map(([key, count]) => ({ key, count }));
  }
}

export const weaknessDetector = new PixiWeaknessDetector();
export default weaknessDetector;

