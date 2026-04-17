import { knowledgeMemory } from '../../storage/knowledge_memory.ts';
import { ResourceMonitor, ResourceSnapshot } from './ResourceMonitor.ts';
import { TaskGuard, TaskGuardDecision } from './TaskGuard.ts';
import { FailureRecovery, RecoveryAction } from './FailureRecovery.ts';
import { RateLimiter, RateDecision, RatePolicy } from './RateLimiter.ts';
import { SystemHealthMonitor, HealthSnapshot } from './SystemHealthMonitor.ts';

/**
 * StabilityConfig [PIXI]
 * Control intervals and operation channels for stability loop.
 */
export interface StabilityConfig {
  monitor_interval_seconds: number;
  persist_interval_seconds: number;
  api_rate_per_minute: number;
  browser_rate_per_minute: number;
  task_rate_per_minute: number;
}

/**
 * StabilityCycleResult [PIXI]
 * Consolidates snapshots and throttling results from one safety cycle.
 */
export interface StabilityCycleResult {
  timestamp: string;
  resource_snapshot: Record<string, any>;
  health_snapshot: Record<string, any>;
  throttle_applied: boolean;
  throttle_details: Record<string, any>;
  notes: string[];
}

/**
 * SystemStabilityCore [PIXI]
 * 
 * Capability:
 * - Central stability coordinator (The Governance Layer).
 * - Background loop for health monitoring and resource regulation.
 * - Integration point for all system-critical operations.
 * - Enforces rate limits and validates task safety (recursion guard).
 */
export class SystemStabilityCore {
  private memorySystem: any | null = null;
  private resourceMonitor = new ResourceMonitor();
  private taskGuard = new TaskGuard();
  private failureRecovery = new FailureRecovery();
  private rateLimiter = new RateLimiter();
  private healthMonitor = new SystemHealthMonitor();
  private config: StabilityConfig;

  private agentManager: any | null = null;
  private taskDispatcher: any | null = null;
  private actionSystem: any | null = null;
  private simulationEngine: any | null = null;
  private selfImprovementManager: any | null = null;

  private isRunning: boolean = false;
  private timer: any | null = null;
  private lastPersistAt: number = 0;
  private recentErrors: { timestamp: string; [key: string]: any }[] = [];
  private cycleHistory: StabilityCycleResult[] = [];

  constructor(config?: Partial<StabilityConfig>) {
    this.config = {
      monitor_interval_seconds: config?.monitor_interval_seconds ?? 2.0,
      persist_interval_seconds: config?.persist_interval_seconds ?? 10.0,
      api_rate_per_minute: config?.api_rate_per_minute ?? 500,
      browser_rate_per_minute: config?.browser_rate_per_minute ?? 180,
      task_rate_per_minute: config?.task_rate_per_minute ?? 320
    };
    this.initializeDefaultRatePolicies();
  }

  public configureIntegrations(options: {
    memorySystem?: any;
    agentManager?: any;
    taskDispatcher?: any;
    actionSystem?: any;
    simulationEngine?: any;
    selfImprovementManager?: any;
  }): void {
    this.memorySystem = options.memorySystem ?? this.memorySystem;
    this.agentManager = options.agentManager ?? this.agentManager;
    this.taskDispatcher = options.taskDispatcher ?? this.taskDispatcher;
    this.actionSystem = options.actionSystem ?? this.actionSystem;
    this.simulationEngine = options.simulationEngine ?? this.simulationEngine;
    this.selfImprovementManager = options.selfImprovementManager ?? this.selfImprovementManager;
  }

  /**
   * Run stability loop continuously in the background.
   */
  public startBackground(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    console.log('🛡️ [STABILITY] Monitoring started.');
    this.backgroundLoop();
  }

  public stopBackground(): void {
    this.isRunning = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    console.log('🛡️ [STABILITY] Monitoring stopped.');
  }

  /**
   * Execute one stability cycle manually.
   */
  public async runOnce(): Promise<StabilityCycleResult> {
    const resourceSnapshot = await this.resourceMonitor.sample({
      api_calls_per_minute: 0, // Should be connected to actual call tracking
      task_executions_per_minute: 0 
    });

    const throttle = this.resourceMonitor.getThrottleRecommendation(resourceSnapshot);
    if (throttle.apply_throttle) {
      this.applyThrottle(throttle);
    }

    const healthSnapshot = this.healthMonitor.collectSnapshot({
      agent_manager: this.agentManager,
      task_dispatcher: this.taskDispatcher,
      memory_system: this.memorySystem,
      simulation_engine: this.simulationEngine,
      self_improvement_manager: this.selfImprovementManager,
      recent_errors: this.recentErrors
    });

    const notes: string[] = [];
    if (healthSnapshot.overall_status !== 'healthy') {
      notes.push(...healthSnapshot.warnings);
    }

    const result: StabilityCycleResult = {
      timestamp: new Date().toISOString(),
      resource_snapshot: {
        cpu_percent: resourceSnapshot.cpu_percent,
        ram_percent: resourceSnapshot.ram_percent,
        gpu_percent: resourceSnapshot.gpu_percent,
        api_calls_per_minute: resourceSnapshot.api_calls_per_minute,
        task_executions_per_minute: resourceSnapshot.task_executions_per_minute,
        reasons: resourceSnapshot.reasons
      },
      health_snapshot: {
        overall_status: healthSnapshot.overall_status,
        error_rate: healthSnapshot.error_rate,
        warnings: healthSnapshot.warnings
      },
      throttle_applied: throttle.apply_throttle,
      throttle_details: throttle,
      notes: notes
    };

    this.cycleHistory.push(result);
    if (this.cycleHistory.length > 1000) this.cycleHistory.shift();

    this.periodicPersist(result);
    return result;
  }

  /**
   * Validate tasks before they enter dispatch queues.
   */
  public guardTaskSubmission(
    task: Record<string, any>,
    options: { active_tasks?: Record<string, any>[] } = {}
  ): TaskGuardDecision {
    return this.taskGuard.evaluateTask(task, options);
  }

  /**
   * Rate-limit operations such as API, browser, and task channels.
   */
  public enforceRateLimit(channel: string): RateDecision {
    return this.rateLimiter.allow(channel);
  }

  /**
   * Run recovery actions for task, agent, and operation failures.
   */
  public async handleFailure(options: {
    taskId?: string;
    agentId?: string;
    operationId?: string;
    error: string;
    rollbackPayload?: Record<string, any>;
  }): Promise<any> {
    const actions: RecoveryAction[] = [];
    this.recordError(options.error);

    if (options.taskId) {
      actions.push(await this.failureRecovery.recoverTaskFailure(options.taskId, options.error, { dispatcher: this.taskDispatcher }));
    }
    if (options.agentId) {
      actions.push(await this.failureRecovery.restartAgent(options.agentId, { agent_manager: this.agentManager }));
    }
    if (options.operationId && options.rollbackPayload) {
      actions.push(await this.failureRecovery.rollbackOperation(options.operationId, options.rollbackPayload, { action_system: this.actionSystem }));
    }

    return {
      error: options.error,
      actions: actions
    };
  }

  public getDiagnostics(): any {
    const latest = this.cycleHistory[this.cycleHistory.length - 1] || null;
    return {
      running: this.isRunning,
      history_count: this.cycleHistory.length,
      latest_cycle: latest,
      resource_monitor: this.resourceMonitor.getDiagnostics(),
      task_guard: this.taskGuard.getDiagnostics(),
      failure_recovery: this.failureRecovery.getDiagnostics(),
      rate_limiter: this.rateLimiter.getDiagnostics(),
      health_monitor: this.healthMonitor.getDiagnostics()
    };
  }

  private async backgroundLoop(): Promise<void> {
    if (!this.isRunning) return;

    try {
      await this.runOnce();
    } catch (e: any) {
      this.recordError(`stability_cycle_error:${e.message}`);
    }

    this.timer = setTimeout(() => this.backgroundLoop(), this.config.monitor_interval_seconds * 1000);
  }

  private initializeDefaultRatePolicies(): void {
    this.rateLimiter.registerPolicy({
      key: 'api_calls',
      max_calls: this.config.api_rate_per_minute,
      period_seconds: 60.0,
      burst_limit: Math.max(1, Math.floor(this.config.api_rate_per_minute * 0.2))
    });
    this.rateLimiter.registerPolicy({
      key: 'browser_actions',
      max_calls: this.config.browser_rate_per_minute,
      period_seconds: 60.0,
      burst_limit: Math.max(1, Math.floor(this.config.browser_rate_per_minute * 0.15))
    });
    this.rateLimiter.registerPolicy({
      key: 'task_executions',
      max_calls: this.config.task_rate_per_minute,
      period_seconds: 60.0,
      burst_limit: Math.max(1, Math.floor(this.config.task_rate_per_minute * 0.2))
    });
  }

  private applyThrottle(throttle: any): void {
    const multiplier = Math.min(throttle.api_multiplier ?? 1.0, throttle.task_multiplier ?? 1.0);
    this.rateLimiter.applyGlobalMultiplier(multiplier);
  }

  private recordError(error: string): void {
    this.recentErrors.push({
      timestamp: new Date().toISOString(),
      severity: 'error',
      message: error
    });
    if (this.recentErrors.length > 200) this.recentErrors.shift();
  }

  private periodicPersist(result: StabilityCycleResult): void {
    const nowSeconds = Date.now() / 1000;
    
    // Short-term persistence (Always)
    knowledgeMemory.store({
      content: `[STABILITY_HEARTBEAT] status=${result.health_snapshot.overall_status} cpu=${result.resource_snapshot.cpu_percent}% ram=${result.resource_snapshot.ram_percent}%`,
      domain: 'agent',
      importance: 0.3,
      tags: ['stability_core', 'monitoring', 'heartbeat'],
      summary: result.notes.join(' | ')
    });

    // Long-term persistence (Periodic)
    if (nowSeconds - this.lastPersistAt < this.config.persist_interval_seconds) return;

    this.lastPersistAt = nowSeconds;
    knowledgeMemory.store({
      content: `[STABILITY_CYCLE_REPORT] Cycle at ${result.timestamp}. Health: ${result.health_snapshot.overall_status}. Throttling: ${result.throttle_applied}.`,
      domain: 'agent',
      importance: 0.8,
      tags: ['stability_core', 'cycle', 'report'],
      summary: JSON.stringify(result)
    });
  }
}

// Singletons within core usually preferred
export const systemStabilityCore = new SystemStabilityCore();
export default systemStabilityCore;
