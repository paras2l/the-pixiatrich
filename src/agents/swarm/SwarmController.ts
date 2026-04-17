import { eventBus } from '../../core/event_bus.ts';
import { TaskDivider, DivisionPlan } from './TaskDivider.ts';
import { AgentSpawner, SpawnedAgent } from './AgentSpawner.ts';
import { AgentExecutor, ExecutionBatch } from './AgentExecutor.ts';
import { ResultCollector, CollectionReport } from './ResultCollector.ts';
import { ConsensusEngine, ConsensusDecision } from './ConsensusEngine.ts';
import { SwarmMemory } from './SwarmMemory.ts';

/**
 * SwarmPolicy [PIXI]
 * Enforces safety and budget constraints.
 */
export interface SwarmPolicy {
  max_spawned_agents: number;
  max_swarm_depth: number;
  min_minutes_between_runs: number;
  max_runs_per_hour: number;
}

/**
 * SwarmConfig [PIXI]
 * Configuration for a swarm run.
 */
export interface SwarmConfig {
  max_agents?: number;
  max_tasks?: number;
  roles?: string[];
  priority?: number;
  context?: Record<string, any>;
  force?: boolean;
}

/**
 * SwarmController [PIXI]
 * 
 * Capability:
 * - Orchestrates the full lifecycle of an Agent Swarm.
 * - Division → Spawning → Execution → Collection → Consensus.
 * - Enforces safety guards (Recursion depth, Rate limits).
 * - System Bus Integration (Handles swarm.run, swarm.diagnostics).
 */
export class SwarmController {
  private divider: TaskDivider;
  private spawner: AgentSpawner;
  private executor: AgentExecutor;
  private collector: ResultCollector;
  private consensus: ConsensusEngine;
  private memory: SwarmMemory;

  // Safety Props
  private policy: SwarmPolicy;
  private activeDepth: number = 0;
  private lastRunAt: Date | null = null;
  private runHistory: Date[] = [];

  constructor(
    divider: TaskDivider,
    spawner: AgentSpawner,
    executor: AgentExecutor,
    collector: ResultCollector,
    consensus: ConsensusEngine,
    memory: SwarmMemory,
    policy?: Partial<SwarmPolicy>
  ) {
    this.divider = divider;
    this.spawner = spawner;
    this.executor = executor;
    this.collector = collector;
    this.consensus = consensus;
    this.memory = memory;

    this.policy = {
      max_spawned_agents: policy?.max_spawned_agents ?? 8,
      max_swarm_depth: policy?.max_swarm_depth ?? 1,
      min_minutes_between_runs: policy?.min_minutes_between_runs ?? 4,
      max_runs_per_hour: policy?.max_runs_per_hour ?? 20
    };

    this.setupListeners();
  }

  /**
   * Listen for System Bus events.
   */
  private setupListeners() {
    eventBus.on('swarm:run', async (payload: any) => {
      const problem = payload.problem;
      if (!problem) return;
      await this.execute(problem, payload);
    });

    eventBus.on('swarm:diagnostics', () => {
      const status = this.getSafetyStatus();
      eventBus.emit('swarm:status_report', status);
    });
  }

  /**
   * Execute a full Multi-Agent Swarm operation with safety guards.
   */
  public async execute(problem: string, config: SwarmConfig = {}): Promise<ConsensusDecision | null> {
    const runId = `swarm-run-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;

    // 1. Safety Guard Check
    const { allowed, reason } = this.canRun(config.force || false);
    if (!allowed) {
      console.warn(`🛑 [SWARM] Run blocked: ${reason}`);
      eventBus.emit('swarm:run_blocked', { runId, reason });
      return null;
    }

    console.log(`🐝 [SWARM] Starting run ${runId} for problem: ${problem.substring(0, 100)}...`);
    this.markStarted();
    eventBus.emit('swarm:run_started', { runId, problem, config });

    try {
      // 2. Division: Break problem into parallel subtasks
      const plan = this.divider.divide(runId, problem, config.roles || [], config.max_tasks || 12);
      await this.memory.recordArtifact(runId, 'division_plan', plan);

      // 3. Spawning: Create specialized sub-agents for the task roles
      const agents = this.spawner.spawn(runId, problem, plan.tasks.map(t => t.role_hint), config.max_agents || this.policy.max_spawned_agents);
      await this.memory.recordArtifact(runId, 'spawned_agents', agents);

      // 4. Execution: Run sub-tasks
      const executionContext = { ...(config.context || {}), swarm_active: true, swarm_depth: this.activeDepth };
      const batch = this.executor.execute(runId, agents, plan.tasks, executionContext);
      await this.memory.recordArtifact(runId, 'execution_batch', batch);

      // 5. Collection: Aggregate results
      const report = this.collector.collect(runId, batch.executions);
      await this.memory.recordArtifact(runId, 'collection_report', report);

      // 6. Consensus: Weighted voting
      const decision = this.consensus.decide(runId, report.results);
      
      // 7. Persistence
      await this.memory.recordRun({
        run_id: runId,
        problem,
        status: decision.score > 0.4 ? 'completed' : 'weak_consensus',
        agent_count: agents.length,
        task_count: plan.tasks.length,
        best_strategy: decision.selected_solution.substring(0, 280),
        confidence: decision.confidence,
        score: decision.score,
        created_at: new Date().toISOString(),
        metadata: {
          config,
          metrics: report.metrics,
          budget_used: batch.budget,
          final_decision_id: decision.run_id
        }
      });

      console.log(`✅ [SWARM] Run ${runId} finished. Winner Confidence: ${decision.confidence.toFixed(2)}`);
      this.markCompleted();
      eventBus.emit('swarm:run_completed', { runId, decision });
      return decision;

    } catch (error: any) {
      console.error(`❌ [SWARM] Run ${runId} failed:`, error.message);
      this.markCompleted();
      eventBus.emit('swarm:run_failed', { runId, error: error.message });
      
      await this.memory.recordRun({
        run_id: runId,
        problem,
        status: 'failed',
        agent_count: 0,
        task_count: 0,
        best_strategy: 'N/A',
        confidence: 0,
        score: 0,
        created_at: new Date().toISOString(),
        metadata: { error: error.message, stack: error.stack }
      });

      return null;
    }
  }

  /**
   * Safety Guard Logic
   */
  private canRun(force: boolean): { allowed: boolean; reason: string } {
    if (force) return { allowed: true, reason: 'forced' };

    // Recursion Guard
    if (this.activeDepth >= this.policy.max_swarm_depth) {
      return { allowed: false, reason: 'max_recursion_depth_reached' };
    }

    const now = new Date();

    // Min Intervals Guard
    if (this.lastRunAt && (now.getTime() - this.lastRunAt.getTime() < this.policy.min_minutes_between_runs * 60000)) {
      return { allowed: false, reason: 'rate_limited_interval' };
    }

    // Hourly Limit Guard
    this.trimRunHistory();
    if (this.runHistory.length >= this.policy.max_runs_per_hour) {
      return { allowed: false, reason: 'hourly_limit_exceeded' };
    }

    return { allowed: true, reason: 'ok' };
  }

  private markStarted() {
    const now = new Date();
    this.lastRunAt = now;
    this.runHistory.push(now);
    this.activeDepth++;
  }

  private markCompleted() {
    this.activeDepth = Math.max(0, this.activeDepth - 1);
  }

  private trimRunHistory() {
    const oneHourAgo = new Date(Date.now() - 3600000);
    this.runHistory = this.runHistory.filter(d => d > oneHourAgo);
  }

  public getSafetyStatus() {
    this.trimRunHistory();
    return {
      active_depth: this.activeDepth,
      runs_last_hour: this.runHistory.length,
      last_run_at: this.lastRunAt?.toISOString() || null,
      healthy: this.activeDepth < this.policy.max_swarm_depth && this.runHistory.length < this.policy.max_runs_per_hour,
      policy: this.policy
    };
  }

  public async getInsights(): Promise<Record<string, any>> {
    return await this.memory.getStatistics();
  }
}
