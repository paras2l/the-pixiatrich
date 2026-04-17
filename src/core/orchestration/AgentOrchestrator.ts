import { eventBus } from '../event_bus.ts';
import { planningEngine, ExecutionPlan, ExecutionStep } from '../planning/PlanningEngine.ts';
import { agentRegistry } from '../../agents/management/AgentRegistry.ts';
import { AgentStatus } from '../../agents/core/AgentProcess.ts';

export interface StepResult {
  stepId: string;
  success: boolean;
  output: string;
}

export interface OrchestrationReport {
  goal: string;
  results: StepResult[];
  successCount: number;
  failureCount: number;
}

/**
 * [PIXI] Agent Orchestrator
 * 
 * Ported from agent_orchestrator.py.
 * The central C2 (Command & Control) unit that executes planned missions by 
 * delegating tasks to specialized sub-agents.
 */
export class AgentOrchestrator {
  
  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    // Listen for mission execution requests
    eventBus.on('agent:mission:execute', async (message: any) => {
      const payload = message.payload || {};
      if (payload.goal) {
        await this.executeGoal(payload.goal, payload.context);
      }
    });
  }

  /**
   * High-level entry point to execute a goal through the full pipeline.
   */
  public async executeGoal(goal: string, context: any = {}): Promise<OrchestrationReport> {
    console.log(`[ORCHESTRATOR] 🎖️ Initiating Mission: "${goal}"`);
    
    // 1. Plan the mission
    const plan = planningEngine.buildPlan(goal, context);
    eventBus.emit('agent:mission:started', { goal, stepCount: plan.steps.length });

    // 2. Execute the plan steps sequentially
    const results: StepResult[] = [];
    
    for (const step of plan.steps) {
      const result = await this.executeStep(step, context);
      results.push(result);
      
      // Emit step completion for UI/telemetry
      eventBus.emit('agent:step:completed', { 
        goal, 
        stepId: step.id, 
        success: result.success, 
        output: result.output 
      });

      // Stop execution if a critical step fails (Legacy Logic Parity)
      if (!result.success && step.agentRole === 'orchestrator') {
        console.warn(`[ORCHESTRATOR] ⚠️ Critical step failure in ${step.id}. Aborting mission.`);
        break;
      }
    }

    const report: OrchestrationReport = {
      goal,
      results,
      successCount: results.filter(r => r.success).length,
      failureCount: results.filter(r => !r.success).length
    };

    // 3. Finalize
    console.log(`[ORCHESTRATOR] ✅ Mission Finished: ${report.successCount} succeeded, ${report.failureCount} failed.`);
    eventBus.emit('agent:mission:completed', report);

    return report;
  }

  /**
   * Finds an available agent for the role and delegates the task.
   */
  private async executeStep(step: ExecutionStep, context: any): Promise<StepResult> {
    console.log(`[ORCHESTRATOR] Delegating [${step.id}] "${step.description}" to role: ${step.agentRole}`);
    
    // 1. Locate suitable agents
    const candidates = agentRegistry.getAgentsByRole(step.agentRole);
    const idleAgent = candidates.find(a => a.status === AgentStatus.IDLE) || candidates[0];

    if (!idleAgent) {
      return { 
        stepId: step.id, 
        success: false, 
        output: `No agents found for role: ${step.agentRole}` 
      };
    }

    try {
      // 2. Real Execution Bridge
      // Propagate context (codeword, etc.) to the agent
      const executionResult = await idleAgent.execute({
        ...step,
        metadata: {
          ...(step.metadata || {}),
          parent_context: context,
          codeword: context.codeword
        }
      });
      
      return {
        stepId: step.id,
        success: executionResult.success !== false,
        output: executionResult.output || executionResult.message || 'Task completed'
      };

    } catch (e: any) {
      console.error(`[ORCHESTRATOR] Execution crash in step ${step.id}:`, e);
      return {
        stepId: step.id,
        success: false,
        output: `Execution crash: ${e.message || String(e)}`
      };
    }
  }

  /**
   * Direct task execution (One-off) matching legacy executeTask().
   */
  public async executeDirect(taskId: string, title: string, description: string): Promise<any> {
    eventBus.emit('agent:task:direct', { taskId, title, description });
    // Routing logic would go here
    return { status: 'delegated', taskId };
  }
}

export const agentOrchestrator = new AgentOrchestrator();
export default agentOrchestrator;
