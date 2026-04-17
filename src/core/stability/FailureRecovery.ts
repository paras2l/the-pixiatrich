export interface RecoveryPolicy {
  maxTaskRetries: number;
  enableAgentRestart: boolean;
  enableTaskRetry: boolean;
  enableOperationRollback: boolean;
}

export interface RecoveryAction {
  actionType: string;
  targetId: string;
  success: boolean;
  details: Record<string, any>;
  timestamp: string;
}

/**
 * [PIXI] Failure Recovery
 * 
 * Coordinates task retries, agent restarts, and rollback requests.
 * Uses a tiered recovery strategy to maintain system uptime.
 */
export class FailureRecovery {
  private retryTracker: Map<string, number> = new Map();
  private recoveryHistory: RecoveryAction[] = [];
  private readonly MAX_HISTORY = 100;

  constructor(
    private policy: RecoveryPolicy = {
      maxTaskRetries: 2,
      enableAgentRestart: true,
      enableTaskRetry: true,
      enableOperationRollback: true
    }
  ) {}

  public recordRecovery(action: Partial<RecoveryAction>): RecoveryAction {
    const fullAction: RecoveryAction = {
      actionType: action.actionType || 'unknown',
      targetId: action.targetId || 'global',
      success: action.success ?? false,
      details: action.details || {},
      timestamp: new Date().toISOString()
    };
    this.recoveryHistory.push(fullAction);
    if (this.recoveryHistory.length > this.MAX_HISTORY) this.recoveryHistory.shift();
    return fullAction;
  }

  public async recoverTaskFailure(
    taskId: string,
    error: string,
    retryFn?: (id: string) => Promise<boolean>
  ): Promise<RecoveryAction> {
    if (!this.policy.enableTaskRetry) {
      return this.recordRecovery({ actionType: 'task_retry_disabled', targetId: taskId, success: false, details: { error } });
    }

    const currentRetries = this.retryTracker.get(taskId) || 0;
    if (currentRetries >= this.policy.maxTaskRetries) {
      return this.recordRecovery({ actionType: 'task_retry_exhausted', targetId: taskId, success: false, details: { error, retries: currentRetries } });
    }

    this.retryTracker.set(taskId, currentRetries + 1);

    let retried = false;
    if (retryFn) {
      try {
        retried = await retryFn(taskId);
      } catch (exc: any) {
        return this.recordRecovery({
          actionType: 'task_retry_exception',
          targetId: taskId,
          success: false,
          details: { error: exc.message, originalError: error }
        });
      }
    }

    return this.recordRecovery({
      actionType: 'task_retry',
      targetId: taskId,
      success: retried,
      details: { attempt: currentRetries + 1, originalError: error }
    });
  }

  public async restartAgent(agentId: string, agentObj?: any): Promise<RecoveryAction> {
    if (!this.policy.enableAgentRestart) {
      return this.recordRecovery({ actionType: 'agent_restart_disabled', targetId: agentId, success: false });
    }

    if (!agentObj) {
      return this.recordRecovery({ actionType: 'agent_restart_skipped', targetId: agentId, success: false, details: { reason: 'no_agent_object' } });
    }

    try {
      // Soft-revive logic: clear queues, reset status
      if (typeof agentObj.reset === 'function') {
        agentObj.reset();
      } else {
        if (agentObj.taskQueue) agentObj.taskQueue = [];
        if (agentObj.activeTaskId) agentObj.activeTaskId = null;
        if (agentObj.status) agentObj.status = 'idle';
      }

      return this.recordRecovery({ actionType: 'agent_restart', targetId: agentId, success: true });
    } catch (exc: any) {
      return this.recordRecovery({ actionType: 'agent_restart_exception', targetId: agentId, success: false, details: { error: exc.message } });
    }
  }

  public diagnostics() {
    return {
      policy: { ...this.policy },
      history: this.recoveryHistory.slice(-25)
    };
  }
}
