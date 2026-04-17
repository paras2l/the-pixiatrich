import * as crypto from 'crypto';

/**
 * TaskGuardDecision [PIXI]
 * Result of task validation attempt.
 */
export interface TaskGuardDecision {
  allowed: boolean;
  reason: string;
  risk_score: number;
  blocked_by?: string;
}

/**
 * TaskGuard [PIXI]
 * 
 * Capability:
 * - Validates tasks against recursive patterns and system state.
 * - Prevents infinite task loops and maximum depth violations.
 * - Uses fingerprinting (SHA256) to detect redundant work.
 */
export class TaskGuard {
  private readonly maxTaskDepth: number;
  private history: string[] = [];
  private recursionMap: Map<string, number> = new Map();

  constructor(options: { maxTaskDepth?: number } = {}) {
    this.maxTaskDepth = options.maxTaskDepth ?? 4;
  }

  /**
   * Analyzes a task before dispatch to prevent infinite loops.
   */
  public evaluateTask(
    task: Record<string, any>,
    options: { active_tasks?: Record<string, any>[] } = {}
  ): TaskGuardDecision {
    const depth = Number(task.depth ?? 0);

    if (depth > this.maxTaskDepth) {
      return {
        allowed: false,
        reason: 'max_depth_exceeded',
        risk_score: 1.0,
        blocked_by: 'depth_guard'
      };
    }

    const fingerprint = this.computeFingerprint(task);
    if (this.detectRecursion(fingerprint, options.active_tasks ?? [])) {
      return {
        allowed: false,
        reason: 'recursive_pattern_detected',
        risk_score: 0.95,
        blocked_by: 'recursion_guard'
      };
    }

    this.history.push(fingerprint);
    if (this.history.length > 1000) {
      this.history.shift();
    }

    return {
      allowed: true,
      reason: 'valid',
      risk_score: 0.1
    };
  }

  public getDiagnostics(): any {
    return {
      max_task_depth: this.maxTaskDepth,
      history_count: this.history.length,
      recursion_map_size: this.recursionMap.size
    };
  }

  private computeFingerprint(task: Record<string, any>): string {
    const raw = `${task.task_name ?? 'unnamed'}:${task.objective ?? 'none'}`;
    return crypto.createHash('sha256').update(raw).digest('hex').slice(0, 16);
  }

  private detectRecursion(fingerprint: string, activeTasks: Record<string, any>[]): boolean {
    let matches = 0;
    for (const task of activeTasks) {
      if (this.computeFingerprint(task) === fingerprint) {
        matches++;
      }
    }
    // If a task with the same fingerprint appears 2 or more times, flag it.
    return matches >= 2;
  }
}
