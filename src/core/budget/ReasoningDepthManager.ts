import { MemorySystem } from '../memory/MemorySystem';

/**
 * [PIXI] Reasoning Depth Policies & Records
 */
export interface ReasoningDepthPolicy {
  min_depth: number;
  max_depth: number;
  default_depth: number;
  allow_recursion: boolean;
  max_recursion_depth: number;
  depth_for_trivial: number;
  depth_for_simple: number;
  depth_for_moderate: number;
  depth_for_complex: number;
  depth_for_expert: number;
}

export interface ReasoningCycleRecord {
  cycle_id: string;
  depth_level: number;
  reasoning_steps_completed: number;
  reasoning_steps_limit: number;
  conclusion: string;
  confidence: number;
  recursion_level: number;
  branching_factor: number;
  tokens_used: number;
  timestamp: string;
  metadata: Record<string, any>;
}

export class ReasoningDepthManager {
  private policy: ReasoningDepthPolicy = {
    min_depth: 1, max_depth: 8, default_depth: 3,
    allow_recursion: false, max_recursion_depth: 1,
    depth_for_trivial: 1, depth_for_simple: 2, depth_for_moderate: 4, depth_for_complex: 6, depth_for_expert: 8
  };

  private activeCycles: Map<string, ReasoningCycleRecord> = new Map();
  private recursionStack: number[] = [];

  constructor(private memory: MemorySystem) {}

  public computeDepth(complexityScore: number, maxDepthOverride?: number): number {
    let depth = this.policy.depth_for_moderate;
    if (complexityScore < 0.1) depth = this.policy.depth_for_trivial;
    else if (complexityScore < 0.3) depth = this.policy.depth_for_simple;
    else if (complexityScore < 0.6) depth = this.policy.depth_for_moderate;
    else if (complexityScore < 0.8) depth = this.policy.depth_for_complex;
    else depth = this.policy.depth_for_expert;

    if (maxDepthOverride !== undefined) depth = Math.min(depth, maxDepthOverride);
    return Math.max(this.policy.min_depth, Math.min(this.policy.max_depth, depth));
  }

  public startCycle(taskId: string, stepsLimit: number = 100): ReasoningCycleRecord {
    const cycleId = `reasoning-${Math.floor(Math.random() * 1000000).toString().padStart(6, '0')}`;
    const record: ReasoningCycleRecord = {
      cycle_id: cycleId,
      depth_level: 1,
      reasoning_steps_completed: 0,
      reasoning_steps_limit: stepsLimit,
      conclusion: "",
      confidence: 0,
      recursion_level: this.recursionStack.length,
      branching_factor: 1,
      tokens_used: 0,
      timestamp: new Date().toISOString(),
      metadata: {}
    };

    this.activeCycles.set(cycleId, record);
    this.recursionStack.push(this.recursionStack.length);
    return record;
  }

  public endCycle(cycleId: string, conclusion: string, confidence: number, stepsUsed: number): void {
    const record = this.activeCycles.get(cycleId);
    if (!record) return;

    record.conclusion = conclusion;
    record.confidence = confidence;
    record.reasoning_steps_completed = stepsUsed;

    this.activeCycles.delete(cycleId);
    this.recursionStack.pop();
    this.storeCycle(record);
  }

  public canContinue(cycleId: string): boolean {
    const record = this.activeCycles.get(cycleId);
    if (!record) return false;
    return (
      record.reasoning_steps_completed < record.reasoning_steps_limit &&
      record.depth_level < this.policy.max_depth &&
      record.recursion_level < this.policy.max_recursion_depth
    );
  }

  public advance(cycleId: string, steps: number = 1): boolean {
    const record = this.activeCycles.get(cycleId);
    if (!record) return false;
    record.reasoning_steps_completed += steps;
    return record.reasoning_steps_completed < record.reasoning_steps_limit;
  }

  private async storeCycle(record: ReasoningCycleRecord): Promise<void> {
    await this.memory.rememberLongTerm(`reasoning_cycle:${record.cycle_id}`, record, ["reasoning", "depth", "cycle"]);
  }
}
