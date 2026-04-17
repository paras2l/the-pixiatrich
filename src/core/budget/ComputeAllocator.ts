import { MemorySystem } from '../memory/MemorySystem';
import { TaskProfile } from './TaskComplexityEstimator';

/**
 * [PIXI] Compute Resource Allocation
 */
export interface ResourceAllocation {
  allocation_id: string;
  api_calls_allocated: number;
  api_calls_per_minute: number;
  compute_steps_allocated: number;
  compute_steps_per_minute: number;
  gpu_memory_mb: number;
  research_budget_minutes: number;
  agent_spawn_budget: number;
  priority_level: "low" | "normal" | "high" | "critical";
  time_limit_minutes: number;
  soft_limit: boolean;
  hard_limit: boolean;
  metadata: Record<string, any>;
}

export class ComputeAllocator {
  private resourceLimits = {
    total_api_calls_per_hour: 500,
    total_compute_steps_per_hour: 5000,
    total_gpu_memory_mb: 8192,
    min_per_task_api: 5,
    max_per_task_api: 200,
    min_per_task_compute: 50,
    max_per_task_compute: 2000,
  };

  constructor(private memory: MemorySystem) {}

  public allocate(complexityScore: number, profile: TaskProfile): ResourceAllocation {
    const allocationId = `resource-${Math.floor(Math.random() * 1000000).toString().padStart(6, '0')}`;

    // 1. API Allocation
    const apiBudget = this.allocateApi(complexityScore, profile.has_external_dependencies);
    
    // 2. Compute Allocation
    const computeBudget = this.allocateCompute(complexityScore, profile.reasoning_intensity);

    // 3. GPU Allocation
    const gpuMemory = this.allocateGPU(complexityScore, profile.has_code_generation);

    // 4. Metadata Derived Values
    const researchBudget = profile.has_research_requirements ? (5 + Math.floor(complexityScore * 55)) : 0;
    const agentBudget = this.allocateAgents(complexityScore);
    const priority = this.computePriority(complexityScore);
    const timeLimit = Math.floor(5 + complexityScore * 55);

    const allocation: ResourceAllocation = {
      allocation_id: allocationId,
      api_calls_allocated: apiBudget.total,
      api_calls_per_minute: apiBudget.per_minute,
      compute_steps_allocated: computeBudget.total,
      compute_steps_per_minute: computeBudget.per_minute,
      gpu_memory_mb: gpuMemory,
      research_budget_minutes: researchBudget,
      agent_spawn_budget: agentBudget,
      priority_level: priority as any,
      time_limit_minutes: timeLimit,
      soft_limit: complexityScore < 0.7,
      hard_limit: complexityScore >= 0.7,
      metadata: { complexity_score: complexityScore, analyzed_at: new Date().toISOString() }
    };

    this.storeAllocation(allocation);
    return allocation;
  }

  private allocateApi(score: number, external: boolean): { total: number; per_minute: number } {
    const min = this.resourceLimits.min_per_task_api;
    const max = this.resourceLimits.max_per_task_api;
    let total = Math.floor(min + (max - min) * score);
    if (external) total = Math.floor(total * 1.5);
    total = Math.max(min, Math.min(max, total));
    return { total, per_minute: Math.max(1, Math.floor(total / 10)) };
  }

  private allocateCompute(score: number, reasoning: number): { total: number; per_minute: number } {
    const min = this.resourceLimits.min_per_task_compute;
    const max = this.resourceLimits.max_per_task_compute;
    let total = Math.floor(min + (max - min) * score);
    if (reasoning > 0.7) total = Math.floor(total * 1.4);
    total = Math.max(min, Math.min(max, total));
    return { total, per_minute: Math.max(10, Math.floor(total / 20)) };
  }

  private allocateGPU(score: number, coding: boolean): number {
    const available = this.resourceLimits.total_gpu_memory_mb - 512;
    const gpuNeeded = coding ? (available * score * 0.8) : (available * score * 0.3);
    return Math.max(128, Math.floor(Math.min(available, gpuNeeded)));
  }

  private allocateAgents(score: number): number {
    if (score < 0.3) return 1;
    if (score < 0.5) return 2;
    if (score < 0.7) return 4;
    return 8;
  }

  private computePriority(score: number): string {
    if (score < 0.2) return "low";
    if (score < 0.6) return "normal";
    if (score < 0.85) return "high";
    return "critical";
  }

  private async storeAllocation(allocation: ResourceAllocation): Promise<void> {
    await this.memory.rememberLongTerm(`resource_allocation:${allocation.allocation_id}`, allocation, ["compute", "resource", "allocation"]);
  }
}
