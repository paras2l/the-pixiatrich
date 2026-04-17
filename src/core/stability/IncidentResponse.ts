import { eventBus } from '../../core/event_bus.ts';

/**
 * RecoveryPolicy [PIXI]
 * Rules for incident handling.
 */
export interface RecoveryPolicy {
  max_task_retries: number;
  enable_agent_restart: boolean;
  enable_task_retry: boolean;
  enable_operation_rollback: boolean;
}

/**
 * RecoveryAction [PIXI]
 * Record of a corrective measure taken.
 */
export interface RecoveryAction {
  action_type: string;
  target_id: string;
  success: boolean;
  details: Record<string, any>;
  timestamp: string;
}

/**
 * IncidentResponse [PIXI]
 * 
 * Capability:
 * - Coordinates automated recovery from failures.
 * - Manages task retry limits.
 * - Triggers agent reboots (resetting state).
 * - Requests rollbacks for failed actions.
 * - Maintains a history of recovery efforts.
 */
export class IncidentResponse {
  private policy: RecoveryPolicy;
  private retryTracker: Map<string, number> = new Map();
  private history: RecoveryAction[] = [];

  constructor(policy?: Partial<RecoveryPolicy>) {
    this.policy = {
      max_task_retries: policy?.max_task_retries ?? 2,
      enable_agent_restart: policy?.enable_agent_restart ?? true,
      enable_task_retry: policy?.enable_task_retry ?? true,
      enable_operation_rollback: policy?.enable_operation_rollback ?? true
    };
  }

  /**
   * Attempt task recovery.
   */
  public recoverTask(taskId: string, error: string): RecoveryAction {
    if (!this.policy.enable_task_retry) {
      return this.record({
        action_type: 'task_retry_disabled',
        target_id: taskId,
        success: false,
        details: { error },
        timestamp: new Date().toISOString()
      });
    }

    const retries = this.retryTracker.get(taskId) || 0;
    if (retries >= this.policy.max_task_retries) {
      return this.record({
        action_type: 'task_retry_exhausted',
        target_id: taskId,
        success: false,
        details: { error, retries },
        timestamp: new Date().toISOString()
      });
    }

    this.retryTracker.set(taskId, retries + 1);

    // Emit event for the dispatcher to pick up
    eventBus.emit('stability:task_retry_requested', { taskId, attempt: retries + 1 });

    return this.record({
      action_type: 'task_retry_initiated',
      target_id: taskId,
      success: true,
      details: { attempt: retries + 1, original_error: error },
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Reboot an unstable agent.
   */
  public restartAgent(agentId: string): RecoveryAction {
    if (!this.policy.enable_agent_restart) {
      return this.record({
        action_type: 'agent_restart_disabled',
        target_id: agentId,
        success: false,
        details: {},
        timestamp: new Date().toISOString()
      });
    }

    eventBus.emit('stability:agent_restart_requested', { agentId });

    return this.record({
      action_type: 'agent_restart_initiated',
      target_id: agentId,
      success: true,
      details: {},
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Rollback a failed operation.
   */
  public rollback(operationId: string, payload: any): RecoveryAction {
    if (!this.policy.enable_operation_rollback) {
      return this.record({
        action_type: 'rollback_disabled',
        target_id: operationId,
        success: false,
        details: {},
        timestamp: new Date().toISOString()
      });
    }

    eventBus.emit('stability:rollback_requested', { operationId, payload });

    return this.record({
      action_type: 'rollback_initiated',
      target_id: operationId,
      success: true,
      details: { payload },
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Return recovery operation diagnostics.
   */
  public diagnostics(): Record<string, any> {
    return {
      policy: this.policy,
      recent_actions: this.history.slice(-20),
      retry_tracker_size: this.retryTracker.size
    };
  }

  private record(action: RecoveryAction): RecoveryAction {
    this.history.push(action);
    if (this.history.length > 200) this.history.shift();
    return action;
  }
}
