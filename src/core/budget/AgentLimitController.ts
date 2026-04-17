import { MemorySystem } from '../memory/MemorySystem';

/**
 * [PIXI] Agent Spawning Limits
 */
export interface AgentLimitPolicy {
  max_agents_simultaneous: number;
  max_agents_per_hour: number;
  max_total_agents_per_day: number;
  reserved_for_critical: number;
  min_agents_per_task: number;
  max_agents_for_trivial: number;
  max_agents_for_simple: number;
  max_agents_for_moderate: number;
  max_agents_for_complex: number;
  max_agents_for_expert: number;
}

export interface AgentSpawnRecord {
  record_id: string;
  task_id: string;
  spawned_at: string;
  agents_spawned: number;
  complexity_score: number;
  difficulty_category: string;
  status: "active" | "completed" | "failed";
}

export class AgentLimitController {
  private policy: AgentLimitPolicy = {
    max_agents_simultaneous: 8,
    max_agents_per_hour: 50,
    max_total_agents_per_day: 200,
    reserved_for_critical: 2,
    min_agents_per_task: 1,
    max_agents_for_trivial: 1,
    max_agents_for_simple: 2,
    max_agents_for_moderate: 4,
    max_agents_for_complex: 6,
    max_agents_for_expert: 8
  };

  private spawnRecords: AgentSpawnRecord[] = [];
  private currentAgentCount: number = 0;

  constructor(private memory: MemorySystem) {}

  public computeLimit(complexityScore: number): number {
    let limit = 1;
    if (complexityScore < 0.1) limit = this.policy.max_agents_for_trivial;
    else if (complexityScore < 0.3) limit = this.policy.max_agents_for_simple;
    else if (complexityScore < 0.6) limit = this.policy.max_agents_for_moderate;
    else if (complexityScore < 0.8) limit = this.policy.max_agents_for_complex;
    else limit = this.policy.max_agents_for_expert;
    
    return Math.max(this.policy.min_agents_per_task, limit);
  }

  public canSpawn(count: number): { allowed: boolean; reason: string } {
    if (this.currentAgentCount + count > this.policy.max_agents_simultaneous) {
      return { allowed: false, reason: "Simultaneous limit exceeded" };
    }
    
    const hourly = this.countInWindow(60);
    if (hourly + count > this.policy.max_agents_per_hour) {
      return { allowed: false, reason: "Hourly limit exceeded" };
    }

    const daily = this.countInWindow(1440);
    if (daily + count > this.policy.max_total_agents_per_day) {
      return { allowed: false, reason: "Daily limit exceeded" };
    }

    return { allowed: true, reason: "OK" };
  }

  public recordSpawn(taskId: string, count: number, score: number, category: string): AgentSpawnRecord {
    const recordId = `spawn-${Math.floor(Math.random() * 1000000).toString().padStart(6, '0')}`;
    const record: AgentSpawnRecord = {
      record_id: recordId,
      task_id: taskId,
      spawned_at: new Date().toISOString(),
      agents_spawned: count,
      complexity_score: score,
      difficulty_category: category,
      status: "active"
    };

    this.spawnRecords.push(record);
    this.currentAgentCount += count;
    this.storeRecord(record);
    return record;
  }

  public markCompleted(recordId: string): void {
    const record = this.spawnRecords.find(r => r.record_id === recordId);
    if (record && record.status === "active") {
      record.status = "completed";
      this.currentAgentCount = Math.max(0, this.currentAgentCount - record.agents_spawned);
    }
  }

  private countInWindow(minutes: number): number {
    const cutoff = Date.now() - (minutes * 60 * 1000);
    return this.spawnRecords
      .filter(r => new Date(r.spawned_at).getTime() > cutoff && r.status !== "failed")
      .reduce((acc, r) => acc + r.agents_spawned, 0);
  }

  private async storeRecord(record: AgentSpawnRecord): Promise<void> {
    await this.memory.rememberLongTerm(`agent_spawn_record:${record.record_id}`, record, ["agent", "spawn", "limit"]);
  }
}
