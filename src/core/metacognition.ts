// @ts-nocheck
import { eventBus } from './event_bus.ts';
import { globalWorkspace } from '../workspace/global_workspace.ts';

/**
 * PIXI V2 Metacognition (Self-Awareness Layer)
 * 
 * Synthesized from:
 * - Microsoft PIXI (Step-by-step validation)
 * - OpenClaw (Internal Health Monitoring)
 * 
 * Purpose: This module monitors PIXI's internal state to detect if 
 * the system is stuck, looping, or losing its "Conscious Focus".
 */

export interface MetacognitiveReport {
  isStuck: boolean;
  attentionScore: number;
  healthScore: number;
  recommendation?: 'throttle_up' | 'throttle_down' | 'clear_goals';
}

class PixiMetacognition {
  /**
   * Run a "Self-Reflection" pass on the current internal state.
   */
  public reflect(): MetacognitiveReport {
    const state = globalWorkspace.getState();
    const history = eventBus.getHistory(100);
    
    // 1. [PIXI] Entropy Analysis (Semantic Loop Prevention)
    const isLooping = this.detectSemanticLoop(history);
    
    // 2. Detect Goal Stagnation
    const isStuck = isLooping || this.detectStuckState(history);
    
    // 3. Assess Attention Quality
    const attentionScore = state.attention_focus ? 1.0 : (state.arousal > 0.5 ? 0.3 : 0.0);
    
    // 4. Assess Health
    const healthScore = state.health.connectivity === 'online' ? 1.0 : 0.5;

    const report: MetacognitiveReport = {
      isStuck,
      attentionScore,
      healthScore
    };

    // 5. Generate Recommendation
    if (isLooping) {
      console.error('[METACOGNITION] Infinite Semantic Loop detected! Suggesting EMERGENCY RESET.');
      report.recommendation = 'clear_goals';
      
      // [PIXI] Trigger Autonomous Self-Healing
      eventBus.emit('brain:metacognition:failure_loop', 'core:metacognition', { 
        source: 'semantic_loop', 
        error: 'High entropy repetition detected' 
      });
    } else if (isStuck) {
      report.recommendation = 'clear_goals';
      
      eventBus.emit('brain:metacognition:failure_loop', 'core:metacognition', { 
        source: 'stuck_state', 
        error: 'Terminal error density reached' 
      });
    } else if (attentionScore < 0.2) {
      report.recommendation = 'throttle_down';
    }

    return report;
  }

  /**
   * [PIXI] Detects if the brain is repeating the same signal pattern over and over.
   */
  private detectSemanticLoop(history: any[]): boolean {
    if (history.length < 10) return false;
    
    // Analyze the last 10 event types
    const recentTypes = history.slice(-10).map(e => e.type);
    const uniqueTypes = new Set(recentTypes);
    
    // If only 1 or 2 unique types in 10 signals, we are likely looping
    return uniqueTypes.size <= 2;
  }

  private detectStuckState(history: any[]): boolean {
    // Standard error density check
    if (history.length < 50) return false;
    const errors = history.filter(e => e.type === 'system:error');
    return errors.length > 30; // More aggressive PIXI threshold
  }
}

export const metacognition = new PixiMetacognition();
export default metacognition;

