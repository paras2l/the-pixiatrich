import { knowledgeMemory } from '../../storage/knowledge_memory.ts';
import { SpawnedAgent } from './AgentSpawner.ts';
import { SwarmTask } from './TaskDivider.ts';

/**
 * ExecutionBudget [PIXI]
 * Safety limits for swarm execution.
 */
export interface ExecutionBudget {
  max_api_calls_total: number;
  max_compute_steps_total: number;
  max_api_calls_per_agent: number;
  max_compute_steps_per_agent: number;
}

/**
 * AgentExecution [PIXI]
 * Record of a single agent task execution.
 */
export interface AgentExecution {
  run_id: string;
  agent_id: string;
  task_id: string;
  role: string;
  success: boolean;
  summary: string;
  approach: string;
  score: number;
  api_calls_used: number;
  compute_steps_used: number;
  warnings: string[];
  metadata: Record<string, any>;
}

/**
 * ExecutionBatch [PIXI]
 * Batch of agent executions for a swarm run.
 */
export interface ExecutionBatch {
  run_id: string;
  started_at: string;
  completed_at: string;
  executions: AgentExecution[];
  budget: Record<string, any>;
}

/**
 * AgentExecutor [PIXI]
 * 
 * Capability:
 * - Executes swarm tasks with strict budget enforcement.
 * - Map agents to tasks based on role hints and round-robin.
 * - Monitors API call and compute-step usage across the swarm.
 */
export class AgentExecutor {
  private budget: ExecutionBudget;

  constructor(budget?: Partial<ExecutionBudget>) {
    this.budget = {
      max_api_calls_total: budget?.max_api_calls_total ?? 40,
      max_compute_steps_total: budget?.max_compute_steps_total ?? 500,
      max_api_calls_per_agent: budget?.max_api_calls_per_agent ?? 8,
      max_compute_steps_per_agent: budget?.max_compute_steps_per_agent ?? 120
    };
  }

  /**
   * Execute swarm tasks and monitor run-time budgets.
   */
  public execute(runId: string, agents: SpawnedAgent[], tasks: SwarmTask[], context: Record<string, any> = {}): ExecutionBatch {
    const startedAt = new Date().toISOString();
    const executions: AgentExecution[] = [];

    let apiUsedTotal = 0;
    let computeUsedTotal = 0;

    if (tasks.length === 0 || agents.length === 0) {
        return {
            run_id: runId,
            started_at: startedAt,
            completed_at: new Date().toISOString(),
            executions: [],
            budget: {
                api_used_total: 0,
                compute_used_total: 0,
                api_limit_total: this.budget.max_api_calls_total,
                compute_limit_total: this.budget.max_compute_steps_total
            }
        };
    }

    const assignments = this.assign(agents, tasks);

    for (const [agent, task] of assignments) {
        if (apiUsedTotal >= this.budget.max_api_calls_total) {
            executions.push(this.createBudgetBlockedRecord(runId, agent, task, 'api_budget_exhausted'));
            continue;
        }
        if (computeUsedTotal >= this.budget.max_compute_steps_total) {
            executions.push(this.createBudgetBlockedRecord(runId, agent, task, 'compute_budget_exhausted'));
            continue;
        }

        const execution = this.runAgentTask(runId, agent, task, context);
        executions.push(execution);
        apiUsedTotal += execution.api_calls_used;
        computeUsedTotal += execution.compute_steps_used;
    }

    const batch: ExecutionBatch = {
        run_id: runId,
        started_at: startedAt,
        completed_at: new Date().toISOString(),
        executions: executions,
        budget: {
            api_used_total: apiUsedTotal,
            compute_used_total: computeUsedTotal,
            api_limit_total: this.budget.max_api_calls_total,
            compute_limit_total: this.budget.max_compute_steps_total,
            api_remaining: Math.max(0, this.budget.max_api_calls_total - apiUsedTotal),
            compute_remaining: Math.max(0, this.budget.max_compute_steps_total - computeUsedTotal)
        }
    };

    this.persist(batch);
    return batch;
  }

  private assign(agents: SpawnedAgent[], tasks: SwarmTask[]): Array<[SpawnedAgent, SwarmTask]> {
    const out: Array<[SpawnedAgent, SwarmTask]> = [];
    const byRole = new Map<string, SpawnedAgent[]>();
    for (const agent of agents) {
        if (!byRole.has(agent.role)) byRole.set(agent.role, []);
        byRole.get(agent.role)!.push(agent);
    }

    let roundRobinIdx = 0;
    for (const task of tasks) {
        const pool = byRole.get(task.role_hint);
        let agent: SpawnedAgent;
        if (pool && pool.length > 0) {
            agent = pool.shift()!;
            pool.push(agent);
        } else {
            agent = agents[roundRobinIdx % agents.length];
            roundRobinIdx++;
        }
        out.push([agent, task]);
    }
    return out;
  }

  private runAgentTask(runId: string, agent: SpawnedAgent, task: SwarmTask, context: Record<string, any>): AgentExecution {
    const warnings: string[] = [];
    if (task.constraints.no_recursive_swarm && context.swarm_active) {
        warnings.push('recursive_swarm_guard_active');
    }

    const complexity = this.estimateComplexity(task);
    let apiCalls = Math.min(this.budget.max_api_calls_per_agent, Math.max(1, Math.floor(complexity / 2)));
    let computeSteps = Math.min(this.budget.max_compute_steps_per_agent, Math.max(8, complexity * 10));

    if (warnings.includes('recursive_swarm_guard_active')) {
        apiCalls = Math.min(apiCalls, 2);
        computeSteps = Math.min(computeSteps, 30);
    }

    const approach = this.getApproachFor(agent.role);
    const summary = `${agent.role} agent explored task '${task.title.substring(0, 80)}' using ${approach}. Produced constrained candidate with ${apiCalls} API calls and ${computeSteps} compute steps.`;

    const score = this.score(agent, task, warnings);
    const success = score >= 0.5;

    return {
        run_id: runId,
        agent_id: agent.agent_id,
        task_id: task.task_id,
        role: agent.role,
        success,
        summary,
        approach,
        score,
        api_calls_used: apiCalls,
        compute_steps_used: computeSteps,
        warnings,
        metadata: {
            task_priority: task.priority,
            dependencies: task.dependencies,
            executed_at: new Date().toISOString()
        }
    };
  }

  private getApproachFor(role: string): string {
    const mapping: Record<string, string> = {
        research: 'multi-source evidence scan',
        planner: 'hierarchical planning',
        critic: 'counterexample stress-test',
        optimizer: 'cost-performance pruning',
        coder: 'implementation sketching',
        validator: 'invariant-driven checks',
        risk_analyst: 'risk-weighted scenario review',
        synthesizer: 'cross-solution reconciliation'
    };
    return mapping[role] || 'general analysis';
  }

  private estimateComplexity(task: SwarmTask): number {
    const length = task.objective.length;
    const depWeight = task.dependencies.length * 3;
    const priorityWeight = Math.max(1, Math.floor(task.priority / 20));
    return Math.min(12, Math.max(1, Math.floor(length / 60) + depWeight + priorityWeight));
  }

  private score(agent: SpawnedAgent, task: SwarmTask, warnings: string[]): number {
    let base = 0.55;
    if (task.role_hint === agent.role) base += 0.2;
    if (task.dependencies.length > 0) base -= 0.04;
    base -= Math.min(0.2, warnings.length * 0.06);
    return Math.round(Math.max(0.05, Math.min(0.98, base)) * 10000) / 10000;
  }

  private createBudgetBlockedRecord(runId: string, agent: SpawnedAgent, task: SwarmTask, reason: string): AgentExecution {
    return {
        run_id: runId,
        agent_id: agent.agent_id,
        task_id: task.task_id,
        role: agent.role,
        success: false,
        summary: `Execution blocked by budget policy: ${reason}`,
        approach: 'blocked',
        score: 0.0,
        api_calls_used: 0,
        compute_steps_used: 0,
        warnings: [reason],
        metadata: { blocked_at: new Date().toISOString() }
    };
  }

  private persist(batch: ExecutionBatch): void {
    const payload = {
        run_id: batch.run_id,
        started_at: batch.started_at,
        completed_at: batch.completed_at,
        budget: batch.budget,
        executions: batch.executions.map(e => ({
            agent_id: e.agent_id,
            task_id: e.task_id,
            role: e.role,
            success: e.success,
            score: e.score,
            api_calls: e.api_calls_used,
            compute_steps: e.compute_steps_used,
            warnings: e.warnings
        }))
    };

    knowledgeMemory.store({
        content: `[SWARM_EXECUTION] Run: ${batch.run_id} Results: ${batch.executions.length}`,
        domain: 'agent',
        importance: 0.77,
        tags: ['swarm', 'execution'],
        summary: JSON.stringify(payload)
    });
  }
}
