// @ts-nocheck
import { eventBus } from '../core/event_bus.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Emotional State (Workspace Symphony)
 * 
 * Capability:
 * - System Frustration Monitor: Tracks task failure rates to sense cognitive "Stuckness."
 * - Emotional Self-Healer: Automatically triggers diagnostic mode if frustration peaks.
 */
export class PixiEmotionalState {
  private frustrationLevel: number = 0; // 0-100
  private failureStreak: number = 0;

  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    // 1. Listen for mission failures
    eventBus.on('brain:mission:failed', () => {
      this.increaseFrustration(25);
    });

    // 2. Listen for mission successes
    eventBus.on('brain:mission:completed', () => {
      this.decreaseFrustration(50);
    });
  }

  public increaseFrustration(amount: number): void {
    this.frustrationLevel = Math.min(100, this.frustrationLevel + amount);
    this.failureStreak++;

    console.log(`🧠 [WORKSPACE:EMOTION] Frustration rising: ${this.frustrationLevel}% (Streak: ${this.failureStreak})`);

    if (this.frustrationLevel >= 75) {
      this.triggerSelfHealing();
    }
  }

  public decreaseFrustration(amount: number): void {
    this.frustrationLevel = Math.max(0, this.frustrationLevel - amount);
    this.failureStreak = 0;
    console.log(`🧠 [WORKSPACE:EMOTION] Success! Frustration cooled to: ${this.frustrationLevel}%`);
  }

  private triggerSelfHealing(): void {
    console.warn(`🧠 [WORKSPACE:EMOTION] Critical Frustration level. Triggering Autonomous Diagnostic Mode.`);
    
    eventBus.emit('brain:request:internal', {
      id: `heal_${Date.now()}`,
      prompt: `System is hitting a logical wall (Frustration: ${this.frustrationLevel}%). Perform deep diagnostic and re-index workspace knowledge.`
    });
  }
}

export const emotionalState = new PixiEmotionalState();
export default emotionalState;

