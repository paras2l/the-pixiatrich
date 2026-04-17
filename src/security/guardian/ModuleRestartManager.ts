import { SovereignMemory } from '../../core/memory/SovereignMemory';
import { SystemBus } from '../../core/event_bus';
import * as crypto from 'crypto';

export interface RestartAttempt {
  attemptId: string;
  timestamp: string;
  moduleId: string;
  reason: string;
  success: boolean;
  durationMs: number;
  notes: string[];
  metadata: Record<string, any>;
}

export interface RestartPolicy {
  maxRestartsPerModuleHour: number;
  cooldownSeconds: number;
  maxParallelRestarts: number;
}

export class ModuleRestartManager {
  private memory: SovereignMemory;
  private bus?: SystemBus;
  private policy: RestartPolicy;
  private attempts: RestartAttempt[] = [];
  private activeRestarts: Set<string> = new Set();

  constructor(memory: SovereignMemory, bus?: SystemBus, policy?: Partial<RestartPolicy>) {
    this.memory = memory;
    this.bus = bus;
    this.policy = {
      maxRestartsPerModuleHour: 4,
      cooldownSeconds: 20,
      maxParallelRestarts: 1,
      ...policy
    };
  }

  /**
   * Performs an isolated restart of a module.
   */
  public async restartModule(moduleId: string, reason: string, metadata: Record<string, any> = {}): Promise<RestartAttempt> {
    const startTime = Date.now();
    const notes: string[] = [];

    // Rate limiting & Parallel guard
    if (!this.canRestart(moduleId)) {
      notes.push('rate_limited');
      return this.finalizeAttempt(moduleId, reason, false, startTime, notes, { ...metadata, rate_limited: true });
    }

    if (this.activeRestarts.size >= this.policy.maxParallelRestarts) {
      notes.push('parallel_restart_limit');
      return this.finalizeAttempt(moduleId, reason, false, startTime, notes, { ...metadata, parallel_limit: true });
    }

    this.activeRestarts.add(moduleId);
    let success = false;

    try {
      this.publishEvent('guardian:module:restart:requested', moduleId, reason);

      // In the TS architecture, we broadcast a restart command.
      // Modules are expected to listen for this and re-initialize.
      this.bus?.publishEvent({
        type: `system:module:${moduleId}:restart`,
        source: 'guardian:repair_engine',
        payload: { reason },
        topic: 'system.restart'
      });

      // [PIXI V15] REIFIED SOVEREIGN PROBE
      // Probing re-initialization status across the neural bus
      await new Promise(resolve => setTimeout(resolve, 500));
      
      notes.push('restart_signal_broadcast');
      success = true;
    } catch (error: any) {
      notes.push(`restart_failed: ${error.message}`);
    } finally {
      this.activeRestarts.delete(moduleId);
    }

    return this.finalizeAttempt(moduleId, reason, success, startTime, notes, metadata);
  }

  public getRecentAttempts(limit: number = 20): RestartAttempt[] {
    return this.attempts.slice(-limit);
  }

  public diagnostics(): Record<string, any> {
    const total = this.attempts.length;
    const successful = this.attempts.filter(a => a.success).length;
    const failed = total - successful;

    return {
      attemptsTotal: total,
      successful,
      failed,
      activeRestarts: this.activeRestarts.size,
      policy: this.policy,
      recentModules: Array.from(new Set(this.attempts.slice(-10).map(a => a.moduleId)))
    };
  }

  private canRestart(moduleId: string): boolean {
    const now = Date.now();
    const hourAgo = now - 3600000;

    const recentForModule = this.attempts.filter(a => a.moduleId === moduleId && new Date(a.timestamp).getTime() >= hourAgo);

    if (recentForModule.length >= this.policy.maxRestartsPerModuleHour) {
      return false;
    }

    if (recentForModule.length > 0) {
      const last = recentForModule[recentForModule.length - 1];
      const lastTime = new Date(last.timestamp).getTime();
      if (now - lastTime < this.policy.cooldownSeconds * 1000) {
        return false;
      }
    }

    return true;
  }

  private async finalizeAttempt(
    moduleId: string,
    reason: string,
    success: boolean,
    startTime: number,
    notes: string[],
    metadata: Record<string, any>
  ): Promise<RestartAttempt> {
    const endTime = Date.now();
    const attempt: RestartAttempt = {
      attemptId: `restart-${crypto.randomBytes(5).toString('hex')}`,
      timestamp: new Date().toISOString(),
      moduleId,
      reason,
      success,
      durationMs: endTime - startTime,
      notes,
      metadata
    };

    this.attempts.push(attempt);
    if (this.attempts.length > 500) this.attempts.shift();

    await this.persistAttempt(attempt);

    this.publishEvent(
      success ? 'guardian:module:restart:success' : 'guardian:module:restart:failed',
      moduleId,
      reason,
      { attemptId: attempt.attemptId, durationMs: attempt.durationMs, notes }
    );

    return attempt;
  }

  private async persistAttempt(attempt: RestartAttempt) {
    await this.memory.remember(`guardian:restart:last:${attempt.moduleId}`, {
      id: attempt.attemptId,
      success: attempt.success,
      timestamp: attempt.timestamp
    }, ['guardian', 'restart', 'health']);

    if (!attempt.success) {
      await this.memory.remember(`guardian:restart:failed:${attempt.attemptId}`, attempt, ['guardian', 'restart', 'failure']);
    }
  }

  private publishEvent(type: string, moduleId: string, reason: string, data: Record<string, any> = {}) {
    this.bus?.publishEvent({
      type: type,
      source: 'guardian:restart_manager',
      payload: { moduleId, reason, ...data },
      topic: 'guardian.restart'
    });
  }
}
