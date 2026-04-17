import { eventBus } from '../event_bus.ts';

export interface ExecutionStep {
  id: string;
  description: string;
  agentRole: 'browser' | 'shell' | 'coder' | 'researcher' | 'orchestrator';
  skillName: string;
  metadata?: Record<string, any>;
}

export interface ExecutionPlan {
  goal: string;
  steps: ExecutionStep[];
  strategy: string;
}

/**
 * [PIXI] Planning Engine
 * 
 * Ported from planner_core.py and plan_executor.py.
 * Converts high-level milestones into step-by-step executable plans.
 */
export class PlanningEngine {
  
  /**
   * Builds an execution plan for a specific goal or milestone objective.
   */
  public buildPlan(goal: string, context: any = {}): ExecutionPlan {
    const lowerGoal = goal.toLowerCase();
    let strategy = 'linear';
    let steps: ExecutionStep[] = [];

    if (this.isResearchGoal(lowerGoal)) {
      strategy = 'depth_search';
      steps = this.buildResearchSteps(goal);
    } else if (this.isWebGoal(lowerGoal)) {
      strategy = 'browser_automation';
      steps = this.buildWebSteps(goal);
    } else if (this.isCodingGoal(lowerGoal)) {
      strategy = 'test_driven_development';
      steps = this.buildCodingSteps(goal);
    } else {
      steps = this.buildGenericSteps(goal);
    }

    const plan: ExecutionPlan = { goal, steps, strategy };
    
    console.log(`[PLANNER] 🗺️ Plan built for: "${goal.slice(0, 40)}..." [Steps: ${steps.length}, Strategy: ${strategy}]`);
    
    eventBus.emit('system:planning:generated', { 
      goal, 
      stepCount: steps.length, 
      strategy 
    });

    return plan;
  }

  private isResearchGoal(goal: string): boolean {
    return ['research', 'find', 'search', 'investigate', 'analyze', 'summarize'].some(k => goal.includes(k));
  }

  private isWebGoal(goal: string): boolean {
    return ['website', 'url', 'online', 'browser', 'page', 'social'].some(k => goal.includes(k));
  }

  private isCodingGoal(goal: string): boolean {
    return ['build', 'code', 'refactor', 'debug', 'typescript', 'rust', 'fix'].some(k => goal.includes(k));
  }

  private buildResearchSteps(goal: string): ExecutionStep[] {
    return [
      { id: 'step_1', description: `Extract search keywords from objective: ${goal}`, agentRole: 'researcher', skillName: 'keyword-extractor' },
      { id: 'step_2', description: 'Search web for primary sources', agentRole: 'browser', skillName: 'search_web' },
      { id: 'step_3', description: 'Analyze findings and extract insights', agentRole: 'researcher', skillName: 'summarize' },
      { id: 'step_4', description: 'Finalize research brief and next actions', agentRole: 'orchestrator', skillName: 'report-generator' }
    ];
  }

  private buildWebSteps(goal: string): ExecutionStep[] {
    return [
      { id: 'step_1', description: `Navigate to target URL or search relevant sites for: ${goal}`, agentRole: 'browser', skillName: 'open_browser_url' },
      { id: 'step_2', description: 'Interact with page elements based on objective', agentRole: 'browser', skillName: 'browser_interact' },
      { id: 'step_3', description: 'Capture evidence and results', agentRole: 'browser', skillName: 'capture_screenshot' },
      { id: 'step_4', description: 'Verify objective completion', agentRole: 'orchestrator', skillName: 'validator' }
    ];
  }

  private buildCodingSteps(goal: string): ExecutionStep[] {
    return [
      { id: 'step_1', description: `Identify target files for: ${goal}`, agentRole: 'coder', skillName: 'list_dir' },
      { id: 'step_2', description: 'Read and analyze source code', agentRole: 'coder', skillName: 'view_file' },
      { id: 'step_3', description: 'Apply requested code changes', agentRole: 'coder', skillName: 'replace_file_content' },
      { id: 'step_4', description: 'Verify changes with terminal commands or tests', agentRole: 'shell', skillName: 'run_command' }
    ];
  }

  private buildGenericSteps(goal: string): ExecutionStep[] {
    return [
      { id: 'step_1', description: `Analyze objective: ${goal}`, agentRole: 'orchestrator', skillName: 'analyzer' },
      { id: 'step_2', description: 'Execute primary task sequence', agentRole: 'shell', skillName: 'run_command' },
      { id: 'step_3', description: 'Validate output', agentRole: 'orchestrator', skillName: 'validator' }
    ];
  }

  /**
   * Diagnostic preview mapping legacy parity.
   */
  public diagnostics(goal: string, context: any): any {
    const plan = this.buildPlan(goal, context);
    return {
      goal,
      context,
      strategy: plan.strategy,
      steps: plan.steps
    };
  }
}

export const planningEngine = new PlanningEngine();
export default planningEngine;
