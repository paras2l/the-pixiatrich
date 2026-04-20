import { MemorySystem } from '../memory/MemorySystem';
import { SystemBus } from '../event_bus';
import { TaskComplexityEstimator } from './TaskComplexityEstimator';
import { ComputeAllocator } from './ComputeAllocator';
import { ReasoningDepthManager } from './ReasoningDepthManager';
import { AgentLimitController } from './AgentLimitController';


/**
 * [PIXI] Budget Policies & Records
 */
export interface BudgetPolicy {
  max_reasoning_depth: number;
  max_agents_simultaneous: number;
  max_total_api_calls: number;
  max_total_compute_steps: number;
  min_minutes_between_allocations: number;
  max_allocations_per_hour: number;
}


export interface BudgetAllocation {
  allocation_id: string;
  task_id: string;
  created_at: string;
  expires_at: string;
  complexity_score: number;
  profile: any;
  resources: any;
  reasoning_depth: number;
  max_agents: number;
  api_budget: number;
  compute_budget: number;
}


export class BudgetCore {
  private policy: BudgetPolicy = {
    max_reasoning_depth: 8,
    max_agents_simultaneous: 8,
    max_total_api_calls: 100,
    max_total_compute_steps: 1000,
    min_minutes_between_allocations: 2,
    max_allocations_per_hour: 30
  };

  
  private estimator: TaskComplexityEstimator;
  private allocator: ComputeAllocator;
  private depthManager: ReasoningDepthManager;
  private agentController: AgentLimitController;

  private activeAllocations: Map<string, BudgetAllocation> = new Map();
  private lastAllocationTime: number = 0;
  private allocationCountHour: number = 0;

  constructor(private memory: MemorySystem, private bus: any) {
    this.estimator = new TaskComplexityEstimator(this.memory);
    this.allocator = new ComputeAllocator(this.memory);
    this.depthManager = new ReasoningDepthManager(this.memory);
    this.agentController = new AgentLimitController(this.memory);
  }

  public allocate(taskId: string, description: string): BudgetAllocation {
    if (!this.canAllocate()) {
      throw new Error("Budget allocation rate limit exceeded");
    }

    const now = Date.now();
    const profile = this.estimator.estimate(description);
    const resources = this.allocator.allocate(profile.complexity_score, profile);
    const depth = this.depthManager.computeDepth(profile.complexity_score);
    const maxAgents = this.agentController.computeLimit(profile.complexity_score);

    const allocation: BudgetAllocation = {
      allocation_id: `budget-${Math.random().toString(36).substring(2, 12)}`,
      task_id: taskId,
      created_at: new Date().toISOString(),
      expires_at: new Date(now + 3600000).toISOString(),
      complexity_score: profile.complexity_score,
      profile: profile,
      resources: resources,
      reasoning_depth: depth,
      max_agents: maxAgents,
      api_budget: resources.api_calls_allocated,
      compute_budget: resources.compute_steps_allocated
    };

    this.activeAllocations.set(allocation.allocation_id, allocation);
    this.lastAllocationTime = now;
    this.allocationCountHour++;

    this.bus.publish({
      topic: "cognitive_budget.allocated",
      payload: { 
        allocation_id: allocation.allocation_id, 
        task_id: taskId, 
        complexity: profile.complexity_score,
        reasoning_depth: depth,
        max_agents: maxAgents
      }
    });

    return allocation;
  }

  public allocateBudget(taskId: string, description: string, options?: any): BudgetAllocation {
    return this.allocate(taskId, description);
  }

  public recordConsumption(payload: any): void {
    const allocationId = payload.allocation_id || payload.task_id; // Simple mapping for test compat
    if (!allocationId) return;

    const allocation = this.activeAllocations.get(allocationId) || Array.from(this.activeAllocations.values()).find(a => a.task_id === allocationId);
    if (!allocation) return;

    const apiUsage = payload.api_calls || payload.api || 0;
    const computeUsage = payload.compute_steps || payload.compute || 0;

    if (apiUsage > allocation.api_budget) {
      this.publishExceeded(allocation.allocation_id, allocation.task_id, "API Budget Exceeded");
    }
    if (computeUsage > allocation.compute_budget) {
      this.publishExceeded(allocation.allocation_id, allocation.task_id, "Compute Budget Exceeded");
    }
  }

  public release(allocationId: string): void {
    this.activeAllocations.delete(allocationId);
    this.bus.publish({ topic: "cognitive_budget.released", payload: { allocation_id: allocationId } });
  }

  private canAllocate(): boolean {
    const now = Date.now();
    if (now - this.lastAllocationTime < this.policy.min_minutes_between_allocations * 60 * 1000) return false;
    // Simple hourly reset
    if (this.allocationCountHour > this.policy.max_allocations_per_hour) return false;
    return true;
  }

  private publishExceeded(id: string, taskId: string, reason: string): void {
    this.bus.publish({
      topic: "cognitive_budget.exceeded",
      payload: { allocation_id: id, task_id: taskId, reason }
    });
  }
}

import { memorySystem } from '../memory/MemorySystem';
import { eventBus } from '../event_bus';

// Export a singleton instance for use throughout the app
export const budgetCore = new BudgetCore(memorySystem, eventBus);
