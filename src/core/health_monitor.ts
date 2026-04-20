// @ts-nocheck
import { eventBus } from './event_bus.ts';
import { workspaceState } from '../workspace/workspace_state.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Health Monitor (The Vital Watcher)
 * 
 * Capability:
 * - Biological Pulse: Detects memory leaks and instability patterns.
 * - Resource Balancer: Shifts agent priority weights based on mission focus.
 */
export class PixiHealthMonitor {
  private history: any[] = [];

  constructor() {
    this.startVitalScan();
    this.setupListeners();
  }

  private setupListeners(): void {
    // 1. Resource Balancer: React to mission changes
    eventBus.on('brain:goal:received', (mission) => {
      this.rebalanceResources(mission.goal);
    });

    // 2. Recovery: Listen for crash signals
    eventBus.on('swarm:agent:crashed', (data) => {
      console.warn(`💓 [CORE:HEALTH] Stability breach: ${data.agentId} failure. Repairing...`);
      eventBus.emit('core:repair:requested', { target: data.agentId, reason: 'unstable_pattern' });
    });
  }

  /**
   * Continuous pulse check for drift and leaks.
   */
  public startVitalScan(): void {
    setInterval(() => {
      const state = workspaceState.getState();
      const health = state.health;
      
      this.history.push({ ...health, t: Date.now() });
      if (this.history.length > 100) this.history.shift();

      this.checkStabilityPatterns();
    }, 10000);
  }

  /**
   * Identifies leaking memory or runaway CPU threads.
   */
  private checkStabilityPatterns(): void {
    if (this.history.length < 5) return;

    const lastFive = this.history.slice(-5);
    const memoryDrift = lastFive[4].memory_usage - lastFive[0].memory_usage;

    if (memoryDrift > 0.2) { // 20% jump in 50 seconds is a potential leak
      console.warn(`💓 [CORE:HEALTH] Performance Drift: Rapid memory growth detected.`);
      eventBus.emit('system:alert', { type: 'memory_drift', value: memoryDrift });
    }
  }

  /**
   * Optimizes the agent priority matrix for the current task.
   */
  private rebalanceResources(goal: string): void {
    const isCodingTask = goal.toLowerCase().includes('code') || goal.toLowerCase().includes('repo');
    const priority = isCodingTask ? 'coding_heavy' : 'balanced';
    
    console.log(`💓 [CORE:HEALTH] Balancing resources for [${priority}] mode.`);
    eventBus.emit('system:priority:rebalanced', { mode: priority });
  }
}

export const healthMonitor = new PixiHealthMonitor();
export default healthMonitor;

