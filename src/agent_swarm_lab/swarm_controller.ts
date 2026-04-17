// SwarmController and related types for Agent Swarm Lab (TypeScript)

export interface SwarmPolicy {
  maxSpawnedAgents: number;
  maxSwarmDepth: number;
  minMinutesBetweenRuns: number;
  maxRunsPerHour: number;
  maxApiCallsTotal: number;
  maxComputeStepsTotal: number;
  maxApiCallsPerAgent: number;
  maxComputeStepsPerAgent: number;
}

export interface SwarmRunResult {
  runId: string;
  startedAt: string;
  completedAt: string;
  triggered: boolean;
  reason: string;
  agents: any[];
  division?: any;
  execution?: any;
  collection?: any;
  consensus?: any;
  notes: string[];
  errors: string[];
  metadata: Record<string, any>;
}
