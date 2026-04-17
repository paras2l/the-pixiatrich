// AgentExecutor and related types for Agent Swarm Lab (TypeScript)

export interface ExecutionBudget {
  maxApiCallsTotal: number;
  maxComputeStepsTotal: number;
  maxApiCallsPerAgent: number;
  maxComputeStepsPerAgent: number;
}

export interface AgentExecution {
  runId: string;
  agentId: string;
  taskId: string;
  role: string;
  success: boolean;
  summary: string;
  approach: string;
  score: number;
  apiCallsUsed: number;
  computeStepsUsed: number;
  warnings: string[];
  metadata: Record<string, any>;
}

export interface ExecutionBatch {
  runId: string;
  startedAt: string;
  completedAt: string;
  executions: AgentExecution[];
  budget: Record<string, any>;
}

export class AgentExecutor {
  // memory: MemorySystem;
  budget: ExecutionBudget;
  constructor(/*memory: MemorySystem, budget?: ExecutionBudget*/) {
    // this.memory = memory;
    this.budget = {
      maxApiCallsTotal: 40,
      maxComputeStepsTotal: 500,
      maxApiCallsPerAgent: 8,
      maxComputeStepsPerAgent: 120,
    };
  }
}
