import { SovereignMemory } from '../../core/memory/SovereignMemory';
import { SystemBus } from '../../core/event_bus';
import { ModuleRestartManager } from './ModuleRestartManager';
import { RollbackController } from './RollbackController';
import * as crypto from 'crypto';

export interface RepairPlan {
  planId: string;
  timestamp: string;
  trigger: string;
  sourceModule: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
  actions: string[];
}

export interface RepairResult {
  repairId: string;
  planId: string;
  timestamp: string;
  success: boolean;
  actionsPerformed: string[];
  errors: string[];
  diagnostics?: any;
}

/**
 * [PIXI] Repair Engine
 * 
 * Orchestrates self-healing operations across the Cognitive OS.
 * Manages restarts, rollbacks, and runtime flag resets.
 */
export class RepairEngine {
  private memory: SovereignMemory;
  private bus: SystemBus | null;
  private restartManager: ModuleRestartManager;
  private rollbackController: RollbackController;
  private history: RepairResult[] = [];

  constructor(memory: SovereignMemory, bus: SystemBus | null = null) {
    this.memory = memory;
    this.bus = bus;
    this.restartManager = new ModuleRestartManager(memory, bus);
    this.rollbackController = new RollbackController(memory);
  }

  /**
   * Constructs a strategic repair plan based on failure context.
   */
  public buildPlan(trigger: string, sourceModule: string, severity: 'info' | 'warning' | 'error' | 'critical'): RepairPlan {
    const actions: string[] = [];
    
    // Tiered Recovery Logic [PIXI Protocol]
    switch (severity) {
      case 'critical':
        actions.push('module_surgical_restart');
        actions.push('clear_memory_cache');
        actions.push('reset_runtime_flags');
        actions.push('escalate_to_rollback');
        break;
      
      case 'error':
        if (['reasoning_engine', 'planning_system', 'agent_system'].includes(sourceModule)) {
          actions.push('session_context_compaction');
        }
        actions.push('module_surgical_restart');
        actions.push('clear_memory_cache');
        break;
      
      case 'warning':
        actions.push('reset_runtime_flags');
        actions.push('clear_memory_cache');
        break;
      
      default:
        actions.push('passive_log_rotation');
        break;
    }

    return {
      planId: `repair-plan-${crypto.randomBytes(6).toString('hex')}`,
      timestamp: new Date().toISOString(),
      trigger,
      sourceModule,
      severity,
      actions
    };
  }

  /**
   * Executes the generated repair plan.
   */
  public async executePlan(plan: RepairPlan): Promise<RepairResult> {
    const repairId = `repair-res-${crypto.randomBytes(6).toString('hex')}`;
    const performed: string[] = [];
    const errors: string[] = [];

    console.log(`[REPAIR] 🔧 Executing plan ${plan.planId} for ${plan.sourceModule} (${plan.severity})`);

    for (const action of plan.actions) {
      try {
        await this.performAction(action, plan.sourceModule);
        performed.push(action);
      } catch (err: any) {
        errors.push(`${action}: ${err.message}`);
        console.error(`[REPAIR] ❌ Action ${action} failed:`, err);
      }
    }

    const result: RepairResult = {
      repairId,
      planId: plan.planId,
      timestamp: new Date().toISOString(),
      success: errors.length === 0,
      actionsPerformed: performed,
      errors,
      diagnostics: {
        restarts: this.restartManager.diagnostics(),
        rollbacks: this.rollbackController.diagnostics()
      }
    };

    this.history.push(result);
    if (this.history.length > 200) this.history.shift();
    
    await this.persistResult(result);
    return result;
  }

  /**
   * Low-level action execution.
   */
  private async performAction(action: string, source: string): Promise<void> {
    switch (action) {
      case 'module_surgical_restart':
        await this.restartManager.restartModule(source, 'guardian_repair_triggered');
        break;
      
      case 'clear_memory_cache':
        await this.clearMemoryCache(source);
        break;
      
      case 'reset_runtime_flags':
        await this.resetRuntimeFlags(source);
        break;
      
      case 'escalate_to_rollback':
        await this.rollbackController.rollbackToLastStable(`Repair failed for ${source}`);
        break;
        
      case 'session_context_compaction':
        this.bus?.publishEvent({
          type: 'guardian.repair.compaction_requested',
          source: 'repair_engine',
          payload: { moduleId: source },
          topic: 'guardian.repair'
        });
        break;

      default:
        // Passive or Unknown
        break;
    }
    
    // Safety delay between actions
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  /**
   * Resets problematic runtime flags in memory.
   */
  private async resetRuntimeFlags(moduleId: string) {
    const flags = ['error_count', 'failure_spike', 'retries_exhausted', 'quarantine_status'];
    for (const flag of flags) {
      await this.memory.remember(`runtime:flags:${moduleId}:${flag}`, 0, ['guardian', 'reset']);
    }
  }

  /**
   * Instructs memory to clear hot caches for a module.
   */
  private async clearMemoryCache(moduleId: string) {
    await this.memory.remember(`cache:purge:${moduleId}`, { timestamp: Date.now() }, ['guardian', 'cache']);
    this.bus?.publishEvent({
      type: 'guardian.repair.cache_purge',
      source: 'repair_engine',
      payload: { moduleId },
      topic: 'guardian.repair'
    });
  }

  public diagnostics(): Record<string, any> {
    return {
      restarts: this.restartManager.diagnostics(),
      rollbacks: this.rollbackController.diagnostics(),
      historySize: this.history.length,
      successRate: this.history.length > 0 
        ? this.history.filter(h => h.success).length / this.history.length 
        : 1.0
    };
  }

  private async persistResult(result: RepairResult): Promise<void> {
    await this.memory.remember('guardian:repair:last_result', result, ['guardian', 'repair', 'history']);
  }
}
