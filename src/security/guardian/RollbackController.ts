import { SovereignMemory } from '../../core/memory/SovereignMemory';
import * as crypto from 'crypto';

export interface StabilitySnapshot {
  snapshotId: string;
  timestamp: string;
  state: Record<string, any>;
  reason: string;
  score: number;
}

export interface RollbackAttempt {
  attemptId: string;
  timestamp: string;
  snapshotId: string;
  triggerReason: string;
  success: boolean;
  restoredKeys: string[];
  notes: string[];
}

export class RollbackController {
  private memory: SovereignMemory;
  private snapshots: StabilitySnapshot[] = [];
  private attempts: RollbackAttempt[] = [];
  private readonly maxSnapshots: number = 20;

  constructor(memory: SovereignMemory, maxSnapshots: number = 20) {
    this.memory = memory;
    this.maxSnapshots = maxSnapshots;
  }

  /**
   * Captures a stable state snapshot.
   */
  public async createSnapshot(reason: string, state: Record<string, any>, score: number): Promise<StabilitySnapshot> {
    const snapshot: StabilitySnapshot = {
      snapshotId: `stable-${crypto.randomBytes(5).toString('hex')}`,
      timestamp: new Date().toISOString(),
      state: JSON.parse(JSON.stringify(state)), // Deep clone
      reason,
      score: Math.max(0, Math.min(1, score))
    };

    this.snapshots.push(snapshot);
    this.snapshots.sort((a, b) => a.timestamp.localeCompare(b.timestamp));

    if (this.snapshots.length > this.maxSnapshots) {
      this.snapshots.shift();
    }

    await this.persistSnapshot(snapshot);
    return snapshot;
  }

  /**
   * Rolls back to the most recent stable snapshot meeting the score threshold.
   */
  public async rollbackToLastStable(triggerReason: string, minScore: number = 0.72): Promise<RollbackAttempt> {
    const candidates = this.snapshots.filter(s => s.score >= minScore);
    const target = candidates.length > 0 ? candidates[candidates.length - 1] : 
                   (this.snapshots.length > 0 ? this.snapshots[this.snapshots.length - 1] : null);

    if (!target) {
      return this.recordAttempt({
        attemptId: `rollback-${crypto.randomBytes(5).toString('hex')}`,
        timestamp: new Date().toISOString(),
        snapshotId: 'none',
        triggerReason,
        success: false,
        restoredKeys: [],
        notes: ['no_snapshot_available']
      });
    }

    const restoredKeys: string[] = [];
    const notes: string[] = [];
    let success = true;

    // Rollback implementation: we write the snapshot state back to memory.
    for (const [key, value] of Object.entries(target.state)) {
      try {
        await this.memory.remember(`guardian:restored:${key}`, value, ['guardian', 'rollback', 'restoration']);
        restoredKeys.push(key);
      } catch (error: any) {
        success = false;
        notes.push(`restore_failed:${key}:${error.message}`);
      }
    }

    return this.recordAttempt({
      attemptId: `rollback-${crypto.randomBytes(5).toString('hex')}`,
      timestamp: new Date().toISOString(),
      snapshotId: target.snapshotId,
      triggerReason,
      success,
      restoredKeys,
      notes
    });
  }

  public diagnostics(): Record<string, any> {
    const latest = this.snapshots[this.snapshots.length - 1];
    return {
      snapshotsTotal: this.snapshots.length,
      attemptsTotal: this.attempts.length,
      latestSnapshot: latest ? {
        id: latest.snapshotId,
        score: latest.score,
        timestamp: latest.timestamp,
        keys: Object.keys(latest.state)
      } : null
    };
  }

  private async recordAttempt(attempt: RollbackAttempt): Promise<RollbackAttempt> {
    this.attempts.push(attempt);
    if (this.attempts.length > 100) this.attempts.shift();

    await this.memory.remember(`guardian:rollback:last_attempt`, attempt, ['guardian', 'rollback', 'history']);
    return attempt;
  }

  private async persistSnapshot(snapshot: StabilitySnapshot) {
    // Persist snapshot to memory
    await this.memory.remember(`stability:snapshot:${snapshot.snapshotId}`, snapshot, ['guardian', 'stability', 'snapshot']);
  }
}
