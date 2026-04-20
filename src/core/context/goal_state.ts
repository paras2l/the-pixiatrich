// @ts-nocheck
import { eventBus } from '../core/event_bus.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Goal State (Workspace Symphony)
 * 
 * Capability:
 * - Mission Objectives Sync: Maintains the "Global Identity" of the current mission group.
 * - Progress Manifestation: Tracks the Percentage of Convergence toward the primary goal.
 */
export class PixiGoalState {
  private activeGoals: Map<string, { goal: string, progress: number, status: string }> = new Map();

  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    // 1. Listen for new mission goals
    eventBus.on('brain:goal:received', (data) => {
      this.registerGoal(data.id, data.goal);
    });

    // 2. Listen for task completion to update progress
    eventBus.on('brain:mission:progress', (data) => {
      this.updateProgress(data.goalId, data.percent);
    });
  }

  public registerGoal(id: string, goal: string): void {
    this.activeGoals.set(id, { goal, progress: 0, status: 'initializing' });
    console.log(`🧠 [WORKSPACE:GOAL] New Mission Registered: [${id}] -> ${goal}`);
  }

  public updateProgress(id: string, percent: number): void {
    const goal = this.activeGoals.get(id);
    if (!goal) return;

    goal.progress = Math.min(100, Math.max(0, percent));
    goal.status = goal.progress === 100 ? 'converged' : 'evolving';

    console.log(`🧠 [WORKSPACE:GOAL] Mission ${id} Convergence: ${goal.progress}% [Status: ${goal.status}]`);
    
    eventBus.emit('workspace:goal:summary', { id, ...goal });
  }

  public getActiveGoals(): any[] {
    return Array.from(this.activeGoals.entries()).map(([id, val]) => ({ id, ...val }));
  }
}

export const goalState = new PixiGoalState();
export default goalState;

