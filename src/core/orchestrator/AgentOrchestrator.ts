import { v4 as uuidv4 } from 'uuid';

export interface TaskRoute {
  taskId: string;
  agentId: string;
  confidence: number;
  reason: string;
}

export interface ExecutionResult {
  taskId: string;
  success: boolean;
  output: string;
  summary: string; // [PIXI] satisfy Scheduler/PixiBrain
  artifacts: Record<string, any>;
}

/**
 * [PIXI] Agent Task Definition
 * Portable task structure for multi-agent dispatch.
 */
export class AgentTask {
  taskId: string;
  title: string;
  description: string;
  metadata: Record<string, any>;

  constructor(data: {
    taskId: string;
    title: string;
    description: string;
    metadata: Record<string, any>;
  }) {
    this.taskId = data.taskId;
    this.title = data.title;
    this.description = data.description;
    this.metadata = data.metadata || {};
  }
}

/**
 * [PIXI] Agent Orchestrator
 * 
 * The tactical general that coordinates task routing and agent execution.
 */
export class AgentOrchestrator {
  constructor(
    private agentManager: any,
    private bus: any,
    private memory: any
  ) {}

  public async executeGoal(goalId: string, objective: string, milestones: any[]): Promise<void> {
    this.bus.publish({
      topic: 'orchestrator.plan_started',
      source: 'orchestrator',
      payload: { goalId, steps: milestones.length }
    });

    for (const ms of milestones) {
      if (ms.status === 'completed') continue;

      const task = new AgentTask({
        taskId: ms.milestoneId,
        title: ms.title || "Goal Milestone",
        description: ms.objective,
        metadata: { goalId }
      });

      const result = await this.executeTask(task);
      
      this.bus.publish({
        topic: 'orchestrator.task_completed',
        source: 'orchestrator',
        payload: { 
          goalId, 
          taskId: ms.milestoneId, 
          success: result.success,
          output: result.summary
        }
      });

      if (!result.success) {
        this.bus.publish({
          topic: 'orchestrator.plan_halted',
          source: 'orchestrator',
          payload: { goalId, reason: result.output }
        });
        break;
      }
    }
  }

  /**
   * [PIXI] Public Task Execution Bridge
   * Entry point for Scheduler and PixiBrain.
   */
  public async executeTask(task: AgentTask): Promise<ExecutionResult> {
    const route = this.routeTask(task);
    
    this.bus.publish({
      topic: 'orchestrator.task_dispatched',
      source: 'orchestrator',
      payload: { taskId: task.taskId, agent: route.agentId }
    });

    try {
      // Integration with AgentManager from Phase 2
      const agent = await this.agentManager.getAgent(route.agentId);
      const output = await agent.run(task.description);
      
      return {
        taskId: task.taskId,
        success: true,
        output: output,
        summary: output.substring(0, 500),
        artifacts: {}
      };
    } catch (error) {
      return {
        taskId: task.taskId,
        success: false,
        output: `Execution Error: ${error}`,
        summary: `Failed to execute ${task.taskId}`,
        artifacts: { error: String(error) }
      };
    }
  }

  private routeTask(task: AgentTask): TaskRoute {
    const obj = (task.description + " " + task.title).toLowerCase();
    let agentId = 'PIXI_RESEARCHER'; // Sovereign Fallback
    let confidence = 0.7;
    let reason = 'Default fallback';

    if (obj.includes('code') || obj.includes('implement') || obj.includes('debug')) {
      agentId = 'PIXI_CODER';
      confidence = 0.95;
      reason = 'Matched coding patterns';
    } else if (obj.includes('market') || obj.includes('trade') || obj.includes('stock')) {
      agentId = 'PIXI_TRADER';
      confidence = 0.92;
      reason = 'Matched trading patterns';
    } else if (obj.includes('research') || obj.includes('search') || obj.includes('find')) {
      agentId = 'PIXI_RESEARCHER';
      confidence = 0.88;
      reason = 'Matched research patterns';
    }

    return { taskId: task.taskId, agentId, confidence, reason };
  }
}
