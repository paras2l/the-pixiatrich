/**
 * RecoveryPolicy [PIXI]
 * Rules for task retries and subsystem restarts.
 */
export interface RecoveryPolicy {
  max_task_retries: number;
  enable_agent_restart: boolean;
  enable_task_retry: boolean;
  enable_operation_rollback: boolean;
}

/**
 * RecoveryAction [PIXI]
 * Result of a recovery attempt.
 */
export interface RecoveryAction {
  action_type: string;
  target_id: string;
  success: boolean;
  details: Record<string, any>;
  timestamp: string;
}

/**
 * FailureRecovery [PIXI]
 * 
 * Capability:
 * - Coordinates automated retries for failed tasks.
 * - Handles soft-restarts for unstable agents (clearing queues, resetting status).
 * - Requests rollbacks from the action system for failed operations.
 * - Maintains a bounded history of all recovery actions.
 */
export class FailureRecovery {
  private policy: RecoveryPolicy;
  private retryTracker: Map<string, number> = new Map();
  private recoveryHistory: RecoveryAction[] = [];

  constructor(policy?: Partial<RecoveryPolicy>) {
    this.policy = {
      max_task_retries: policy?.max_task_retries ?? 2,
      enable_agent_restart: policy?.enable_agent_restart ?? true,
      enable_task_retry: policy?.enable_task_retry ?? true,
      enable_operation_rollback: policy?.enable_operation_rollback ?? true
    };
  }

  /**
   * Tries to recover a failed task with bounded retries.
   */
  public async recoverTaskFailure(
    taskId: string,
    error: string,
    options: { dispatcher?: any } = {}
  ): Promise<RecoveryAction> {
    if (!this.policy.enable_task_retry) {
      return this.record({
        action_type: 'task_retry_disabled',
        target_id: taskId,
        success: false,
        details: { error },
        timestamp: new Date().toISOString()
      });
    }

    const currentRetries = this.retryTracker.get(taskId) ?? 0;
    if (currentRetries >= this.policy.max_task_retries) {
      return this.record({
        action_type: 'task_retry_exhausted',
        target_id: taskId,
        success: false,
        details: { error, retries: currentRetries },
        timestamp: new Date().toISOString()
      });
    }

    this.retryTracker.set(taskId, currentRetries + 1);

    let retried = false;
    const { dispatcher } = options;
    if (dispatcher && typeof dispatcher.execute_assigned_task === 'function') {
      try {
        const result = await dispatcher.execute_assigned_task(taskId);
        retried = !!(result && result.success);
      } catch (exc: any) {
        return this.record({
          action_type: 'task_retry_exception',
          target_id: taskId,
          success: false,
          details: { error: exc.message, original_error: error },
          timestamp: new Date().toISOString()
        });
      }
    }

    return this.record({
      action_type: 'task_retry',
      target_id: taskId,
      success: retried,
      details: { attempt: currentRetries + 1, original_error: error },
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Soft-restarts or revives an unstable agent.
   */
  public async restartAgent(
    agentId: string,
    options: { agent_manager?: any } = {}
  ): Promise<RecoveryAction> {
    if (!this.policy.enable_agent_restart) {
      return this.record({
        action_type: 'agent_restart_disabled',
        target_id: agentId,
        success: false,
        details: {},
        timestamp: new Date().toISOString()
      });
    }

    const { agent_manager } = options;
    if (!agent_manager) {
      return this.record({
        action_type: 'agent_restart_skipped',
        target_id: agentId,
        success: false,
        details: { reason: 'no_agent_manager' },
        timestamp: new Date().toISOString()
      });
    }

    const registry = agent_manager.registry;
    const agent = (registry && typeof registry.getAgent === 'function') 
      ? registry.getAgent(agentId) 
      : null;

    if (!agent) {
      return this.record({
        action_type: 'agent_restart_missing',
        target_id: agentId,
        success: false,
        details: {},
        timestamp: new Date().toISOString()
      });
    }

    try {
      // Logic for soft-reset (clearing queues, resetting IDLE status)
      if (agent.taskQueue && typeof agent.taskQueue.clear === 'function') {
        agent.taskQueue.clear();
      }
      agent.activeTaskId = null;
      agent.status = 'IDLE'; // Assuming PIXI string status

      if (typeof agent.touchHeartbeat === 'function') {
        agent.touchHeartbeat();
      }

      return this.record({
        action_type: 'agent_restart',
        target_id: agentId,
        success: true,
        details: {},
        timestamp: new Date().toISOString()
      });
    } catch (exc: any) {
      return this.record({
        action_type: 'agent_restart_exception',
        target_id: agentId,
        success: false,
        details: { error: exc.message },
        timestamp: new Date().toISOString()
      });
    }
  }

  /**
   * Request rollback for a failed operation.
   */
  public async rollbackOperation(
    operationId: string,
    rollbackPayload: Record<string, any>,
    options: { action_system?: any } = {}
  ): Promise<RecoveryAction> {
    if (!this.policy.enable_operation_rollback) {
      return this.record({
        action_type: 'rollback_disabled',
        target_id: operationId,
        success: false,
        details: {},
        timestamp: new Date().toISOString()
      });
    }

    const { action_system } = options;
    if (!action_system) {
      return this.record({
        action_type: 'rollback_skipped',
        target_id: operationId,
        success: false,
        details: { reason: 'no_action_system' },
        timestamp: new Date().toISOString()
      });
    }

    try {
      let success = false;
      if (typeof action_system.rollback === 'function') {
        success = !!(await action_system.rollback(rollbackPayload));
      } else if (typeof action_system.rollbackOperation === 'function') {
        success = !!(await action_system.rollbackOperation(rollbackPayload));
      }

      return this.record({
        action_type: 'rollback_operation',
        target_id: operationId,
        success: success,
        details: { payload: rollbackPayload },
        timestamp: new Date().toISOString()
      });
    } catch (exc: any) {
      return this.record({
        action_type: 'rollback_exception',
        target_id: operationId,
        success: false,
        details: { error: exc.message },
        timestamp: new Date().toISOString()
      });
    }
  }

  public getDiagnostics(): any {
    return {
      policy: this.policy,
      retry_tracker: Object.fromEntries(this.retryTracker),
      recent_actions: this.recoveryHistory.slice(-25)
    };
  }

  private record(action: RecoveryAction): RecoveryAction {
    this.recoveryHistory.push(action);
    if (this.recoveryHistory.length > 500) {
      this.recoveryHistory.shift();
    }
    return action;
  }
}
