import { eventBus } from '../event_bus.ts';
import { goalRegistry, GoalRecord, GoalStatus } from './GoalRegistry.ts';
import { goalDecomposer, GoalDecompositionResult } from './GoalDecomposer.ts';
import { notificationEngine } from '../integration/NotificationEngine.ts';

export interface ScheduledMilestonePlan {
  goal: GoalRecord;
  milestone: any;
  selectedPlan: any;
  metadata: Record<string, any>;
}

/**
 * [PIXI] Goal Manager
 * 
 * Ported from goal_manager.py.
 * Central orchestrator for PIXI's long-running objectives.
 */
export class GoalManager {
  
  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    // 1. Listen for high-level intents that should become goals
    eventBus.on('brain:intent:goal_proposal', async (message) => {
      const payload = message.payload;
      await this.createGoalFromReasoning(payload.reasoning, {
        sourceText: payload.sourceText,
        priority: payload.priority || 60
      });
    });

    // 2. Listen for execution feedback to close the loop
    eventBus.on('agent:step:completed', async (message) => {
      await this.handleStepCompletion(message.payload as any);
    });
  }

  /**
   * High-fidelity goal creation from reasoning reports.
   */
  public async createGoalFromReasoning(reasoning: any, options: { sourceText: string; priority?: number; metadata?: any }): Promise<GoalRecord> {
    console.log(`[GOAL] 🎯 New Objective Detected: ${reasoning.objective}`);
    
    // 1. Create the base goal
    const goal = await goalRegistry.createGoal({
      title: this.titleFromReasoning(reasoning, options.sourceText),
      objective: reasoning.objective,
      priority: options.priority || 60,
      horizon: reasoning.inferred?.horizon || 'short_term',
      objectiveType: reasoning.inferred?.objectiveType || 'execution',
      confidence: reasoning.confidence || 0.5,
      reasoningId: reasoning.reasoningId,
      tags: ['long_running', reasoning.decision?.selectedStyle || 'balanced'],
      metadata: {
        sourceText: options.sourceText,
        selectedStyle: reasoning.decision?.selectedStyle || 'balanced',
        ...options.metadata
      }
    });

    // 2. Decompose into milestones
    const decomposition = goalDecomposer.decompose(goal, reasoning);
    
    // 3. Attach milestones and activate
    await goalRegistry.updateMilestones(
      goal.goalId, 
      decomposition.milestones.map((m: any) => m.milestoneId),
      decomposition.milestones.length
    );
    
    await goalRegistry.updateStatus(goal.goalId, 'active');

    // 4. Notify UI
    notificationEngine.notify(
      `New Goal: ${goal.title}`,
      `Decomposed into ${decomposition.milestones.length} milestones.`,
      'normal'
    );

    eventBus.emit('system:goal:orchestrated', { goalId: goal.goalId, decomposition });
    return goal;
  }

  private async handleStepCompletion(payload: { goal: string; stepId: string; success: boolean; output: string }) {
    const goals = goalRegistry.listGoals();
    // Match by objective title or text (PIXI heuristic)
    const activeGoal = goals.find(g => g.status === 'active' && (payload.goal.includes(g.title) || g.objective.includes(payload.goal)));
    
    if (!activeGoal) return;

    console.log(`[GOAL:LOOP] Tracking progress for Goal: ${activeGoal.goalId} | Step: ${payload.stepId}`);

    // Update internal metadata for tracking
    const currentMetadata = activeGoal.metadata || {};
    const stepResults = currentMetadata.stepResults || [];
    stepResults.push({ stepId: payload.stepId, success: payload.success, timestamp: Date.now() });

    await goalRegistry.annotate(activeGoal.goalId, { stepResults });

    // Check for goal completion (Heuristic: All planned steps reported and successful)
    // In a real system, this would check against the specific plan produced by the PlanningEngine
    const successfulSteps = stepResults.filter((s: any) => s.success).length;
    if (activeGoal.milestoneCount && successfulSteps >= activeGoal.milestoneCount) {
      await this.completeGoal(activeGoal.goalId);
    } else if (!payload.success && activeGoal.priority > 80) {
      // High priority goal failure on a step might require escalation
      console.warn(`[GOAL:RECOVERY] Critical step failure in high-priority goal ${activeGoal.goalId}.`);
    }
  }

  public async completeGoal(goalId: string): Promise<void> {
    const goal = goalRegistry.get(goalId);
    if (!goal || goal.status === 'completed') return;

    await goalRegistry.updateStatus(goalId, 'completed');
    notificationEngine.notify(
      `Mission Complete: ${goal.title}`,
      `Successfully achieved objective: ${goal.objective.slice(0, 100)}...`,
      'high'
    );

    eventBus.emit('system:goal:completed', { goalId });
  }

  public async failGoal(goalId: string, reason: string): Promise<void> {
    const goal = goalRegistry.get(goalId);
    if (!goal) return;

    await goalRegistry.updateStatus(goalId, 'failed', reason);
    notificationEngine.notify(
      `Goal Failed: ${goal.title}`,
      `Reason: ${reason}`,
      'critical'
    );
  }

  private titleFromReasoning(reasoning: any, sourceText: string): string {
    const typeLabel = (reasoning.inferred?.objectiveType || 'Execution').replace('_', ' ');
    const compact = sourceText.trim().slice(0, 50);
    return compact ? `${typeLabel}: ${compact}` : `${typeLabel} Objective`;
  }

  /**
   * Returns stats about the active mission swarm.
   */
  public getSnapshot() {
    const goals = goalRegistry.listGoals();
    return {
      total: goals.length,
      active: goals.filter(g => g.status === 'active').length,
      pending: goals.filter(g => g.status === 'pending').length,
      completed: goals.filter(g => g.status === 'completed').length,
      failed: goals.filter(g => g.status === 'failed').length
    };
  }
}

export const goalManager = new GoalManager();
export default goalManager;


