import { v4 as uuidv4 } from 'uuid';
import { ContextSnapshot, ExecutionPlan, PlanStep } from '../contracts/Domain';

/**
 * [PIXI] Planning System
 * 
 * The "How-To" architect that converts strategic decisions into step-by-step Execution Plans.
 */
export class PlanningSystem {
  constructor(private bus: any) {}

  public async buildPlan(goal: string, context: ContextSnapshot, strategy: string): Promise<ExecutionPlan> {
    const planId = `plan-${uuidv4().substring(0, 8)}`;
    
    // 1. Task Decomposition
    const steps = this.decompose(goal, context);

    const plan: ExecutionPlan = {
      planId,
      goal,
      steps,
      strategy,
      confidence: 0.88,
      createdAt: new Date().toISOString()
    };

    this.bus.publish({
      topic: 'planning.completed',
      source: 'planning_system',
      payload: { planId, goal, stepCount: steps.length }
    });

    return plan;
  }

  private decompose(goal: string, context: ContextSnapshot): PlanStep[] {
    const obj = goal.toLowerCase();
    
    // Heuristic decomposer ported from task_decomposer.py
    if (obj.includes('clean') || obj.includes('optimize')) {
      return [
        this.mkStep('Scan filesystem for temporary bloat', 'ResearchAgent', 'FileSearch'),
        this.mkStep('Analyze resource consumption patterns', 'CoderAgent', 'Profiling'),
        this.mkStep('Apply optimized configuration patches', 'SystemAgent', 'ConfigControl')
      ];
    }

    if (obj.includes('research') || obj.includes('analyze')) {
      return [
        this.mkStep('Gather external data sources', 'ResearchAgent', 'WebSearch'),
        this.mkStep('Synthesize evidence into structured brief', 'ResearchAgent', 'Analysis'),
        this.mkStep('Review findings for goal alignment', 'GeneralAgent', 'Review')
      ];
    }

    return [
      this.mkStep(`Initialize execution for ${goal}`, 'GeneralAgent', 'Setup'),
      this.mkStep(`Execute primary action for ${goal}`, 'GeneralAgent', 'Execute'),
      this.mkStep(`Verify outcome of ${goal}`, 'GeneralAgent', 'Verify')
    ];
  }

  private mkStep(description: string, role: string, skill: string): PlanStep {
    return {
      stepId: `step-${uuidv4().substring(0, 4)}`,
      description,
      agentRole: role,
      skillName: skill,
      priority: 50
    };
  }
}
