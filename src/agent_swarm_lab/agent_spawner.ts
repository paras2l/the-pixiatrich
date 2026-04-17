// AgentSpawner and related types for Agent Swarm Lab (TypeScript)

export interface SpawnPolicy {
  maxAgents: number;
  allowedRoles: string[];
  allowDuplicateRoles: boolean;
}

export interface SpawnedAgent {
  agentId: string;
  runId: string;
  role: string;
  goal: string;
  specialization: string;
  capabilities: string[];
  constraints: Record<string, any>;
  metadata: Record<string, any>;
}

export class AgentSpawner {
  // memory: MemorySystem;
  policy: SpawnPolicy;
  constructor(/*memory: MemorySystem, policy?: SpawnPolicy*/) {
    // this.memory = memory;
    this.policy = {
      maxAgents: 8,
      allowedRoles: [
        'research',
        'planner',
        'critic',
        'optimizer',
        'coder',
        'validator',
        'risk_analyst',
        'synthesizer',
      ],
      allowDuplicateRoles: true,
    };
  }

  public spawn(params: {
    runId: string;
    problem: string;
    requestedRoles?: Iterable<string>;
    maxAgents?: number;
  }): SpawnedAgent[] {
    console.log(`🏭 [SWARM-SPAWNER] Spawning agents for mission ${params.runId}...`);
    
    const roles = params.requestedRoles ? Array.from(params.requestedRoles) : this.policy.allowedRoles.slice(0, 3);
    const limit = params.maxAgents || this.policy.maxAgents;
    
    const agents: SpawnedAgent[] = [];
    for (let i = 0; i < Math.min(roles.length, limit); i++) {
        const role = roles[i];
        const agentId = `agent-${params.runId}-${role}-${i+1}`;
        agents.push({
            agentId,
            runId: params.runId,
            role,
            goal: params.problem,
            specialization: role,
            capabilities: ['reasoning', 'communication', role],
            constraints: { max_iterations: 10 },
            metadata: { spawned_at: new Date().toISOString() }
        });
        console.log(`🏭 [SWARM-SPAWNER] Instantiated sentinel: ${agentId}`);
    }
    return agents;
  }
}
