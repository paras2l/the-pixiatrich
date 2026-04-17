// @ts-nocheck
import { eventBus } from '../../core/event_bus.ts';

/**
 * PIXI V5 PAD Core (The Emotional Engine)
 * 
 * Role:
 * - Implements the 8-Vector Personality Model (Pleasure, Arousal, Dominance).
 * - Maintains a persistent affective state.
 * - Affects Lexicon warmth and Tick frequency.
 */

export interface PADState {
  p: number; // Pleasure (Positive <-> Negative)
  a: number; // Arousal (Calm <-> Excitement)
  d: number; // Dominance (Submission <-> Influence)
}

export class PixiPADCore {
  private state: PADState = { p: 0.5, a: 0.3, d: 0.8 }; // Default: Calm & Dominant

  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    // PAD state shifts based on system events
    eventBus.on('wealth:capital:pulse', (data: any) => {
      this.shiftState(0.01, 0.05, 0); // Capital gain increases arousal
    });

    eventBus.on('action:tool:completed', () => {
      this.shiftState(0.05, -0.05, 0.02); // Success increases Pleasure & Dominance
    });
  }

  public shiftState(dp: number, da: number, dd: number): void {
    this.state.p = Math.min(Math.max(this.state.p + dp, 0), 1);
    this.state.a = Math.min(Math.max(this.state.a + da, 0), 1);
    this.state.d = Math.min(Math.max(this.state.d + dd, 0), 1);
    
    eventBus.emit('personality:state:updated', { state: { ...this.state } });
  }

  public getState(): PADState {
    return { ...this.state };
  }
}

export const padCore = new PixiPADCore();
export default padCore;

