import { capabilityRouter } from './CapabilityRouter.ts';
import { taskExecutor } from '../execution/TaskExecutor.ts';
import { AgentProcess, AgentStatus } from '../core/AgentProcess.ts';
import { eventBus } from '../../core/event_bus.ts';

export interface DispatchRecord {
  dispatch_id: string;
  task_id: string;
  agent_id: string;
  route_score: number;
  timestamp: string;
}

/**
 * PIXI V0 [SINGULARITY] [PIXI] Task Dispatcher
 * 
 * Capability:
 * - Workforce Load Balancing.
 * - End-to-end Task Orchestration.
 * - Dispatch Auditing & Feedback.
 */
export class TaskDispatcher {
  private dispatch_history: DispatchRecord[] = [];

  /**
   * Dispatches a raw requirement to the most capable agent and executes it.
   */
  public async dispatch(domain: string, action: string, params: any, context?: any): Promise<any> {
    // 1. Allocate Cognitive Budget
    const task_id = `task-${Date.now()}`;
    const budget = await require('../../autonomy/budget/BudgetCore.ts').budgetCore.allocateBudget(
      task_id, 
      params?.description || action, 
      context
    );

    // 2. Identify the optimal agent
    const requirement = `${domain} ${action} ${params?.description || ''}`;
    const agent = capabilityRouter.findOptimalAgent(requirement);

    // 3. Validate Sovereignty Boundaries
    const isAllowed = agent.validateBoundary(action, { 
      isSovereignCommand: context?.isSovereignCommand, 
      codeword: context?.codeword 
    });

    if (!isAllowed) {
      require('../../autonomy/budget/BudgetCore.ts').budgetCore.releaseAllocation(budget.allocation_id);
      throw new Error(`[DISPATCH] Action ${action} rejected by agent boundaries.`);
    }

    // 4. Wrap into a task packet and record
    const record: DispatchRecord = {
      dispatch_id: `disp-${Math.random().toString(36).slice(2, 10)}`,
      task_id,
      agent_id: agent.agent_id,
      route_score: 0.9, 
      timestamp: new Date().toISOString()
    };
    this.dispatch_history.push(record);

    const packet = {
      id: task_id,
      allocation_id: budget.allocation_id,
      agent_id: agent.agent_id,
      domain,
      action,
      params,
      budget: {
        max_agents: budget.max_agents,
        max_depth: budget.reasoning_depth
      }
    };

    // 4. Handshake and execute
    try {
      return await taskExecutor.executeTask(packet);
    } catch (err) {
      console.warn(`🔄 [FLEET:DISPATCH] Specialist failed. Attempting generalized fallback...`);
      return await this.fallbackDispatch(domain, action, params);
    }
  }

  /**
   * reification of planner_feedback_payload() sovereign.
   */
  public getPlannerFeedback(results: any[]): any {
    const successful = results.filter(r => r.success);
    const failed = results.filter(r => !r.success);

    return {
      total: results.length,
      successful: successful.length,
      failed: failed.length,
      recommended_reasoning_input: {
        failure_patterns: failed.map(r => r.error).filter(Boolean),
        success_examples: successful.map(r => r.task_id)
      }
    };
  }

  public diagnostics(): any {
    return {
      dispatch_count: this.dispatch_history.length,
      latest_dispatches: this.dispatch_history.slice(-10)
    };
  }

  private async fallbackDispatch(domain: string, action: string, params: any): Promise<any> {
    // Basic fallback logic: Find the first IDLE agent
    const agents = require('../management/AgentRegistry.ts').agentRegistry.allAgents();
    const fallback = agents.find((a: AgentProcess) => a.status === AgentStatus.IDLE) || agents[0];
    
    return await taskExecutor.executeTask({
      id: `task-fb-${Date.now()}`,
      agent_id: fallback.agent_id,
      domain,
      action,
      params
    });
  }
}

export const taskDispatcher = new TaskDispatcher();
export default taskDispatcher;

