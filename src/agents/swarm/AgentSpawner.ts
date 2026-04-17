import { knowledgeMemory } from '../../storage/knowledge_memory.ts';

/**
 * SpawnPolicy [PIXI]
 * Rules for agent spawning limits.
 */
export interface SpawnPolicy {
  max_agents: number;
  allowed_roles: string[];
  allow_duplicate_roles: boolean;
}

/**
 * SpawnedAgent [PIXI]
 * Temporary specialized agent for a swarm run.
 */
export interface SpawnedAgent {
  agent_id: string;
  run_id: string;
  role: string;
  goal: string;
  specialization: string;
  capabilities: string[];
  constraints: Record<string, any>;
  metadata: Record<string, any>;
}

/**
 * AgentSpawner [PIXI]
 * 
 * Capability:
 * - Creates specialized sub-agents based on problem context.
 * - Manages role resolution and capability assignment.
 * - Persists spawn records for tracking and swarm coordination.
 */
export class AgentSpawner {
  private policy: SpawnPolicy;

  constructor(options?: Partial<SpawnPolicy>) {
    this.policy = {
      max_agents: options?.max_agents ?? 8,
      allowed_roles: options?.allowed_roles ?? [
        'research',
        'planner',
        'critic',
        'optimizer',
        'coder',
        'validator',
        'risk_analyst',
        'synthesizer'
      ],
      allow_duplicate_roles: options?.allow_duplicate_roles ?? true
    };
  }

  /**
   * Create bounded temporary sub-agents for swarm experiments.
   */
  public spawn(runId: string, problem: string, requestedRoles?: string[], maxAgents?: number): SpawnedAgent[] {
    const limit = Math.min(this.policy.max_agents, Math.max(1, maxAgents ?? this.policy.max_agents));
    const roles = this.resolveRoles(problem, requestedRoles, limit);

    const agents: SpawnedAgent[] = roles.map(role => this.createAgent(runId, role, problem));
    
    this.persist(runId, agents);
    return agents;
  }

  private resolveRoles(problem: string, requestedRoles: string[] | undefined, limit: number): string[] {
    let roles: string[];
    if (requestedRoles && requestedRoles.length > 0) {
      roles = requestedRoles.map(r => r.trim().toLowerCase());
    } else {
      roles = this.suggestRoles(problem);
    }

    let filtered = roles.filter(role => this.policy.allowed_roles.includes(role));
    if (filtered.length === 0) {
      filtered = ['research', 'planner', 'critic', 'optimizer'];
    }

    if (!this.policy.allow_duplicate_roles) {
      filtered = Array.from(new Set(filtered));
    }

    return filtered.slice(0, limit);
  }

  private suggestRoles(problem: string): string[] {
    const text = problem.toLowerCase();
    const roles = ['research', 'planner', 'critic', 'synthesizer'];
    
    if (['code', 'api', 'bug', 'performance', 'refactor'].some(t => text.includes(t))) {
      roles.push('coder', 'validator', 'optimizer');
    }
    
    if (['risk', 'trade', 'security', 'policy'].some(t => text.includes(t))) {
      roles.push('risk_analyst');
    }

    return roles;
  }

  private createAgent(runId: string, role: string, problem: string): SpawnedAgent {
    const agentId = `swarm-agent-${Math.random().toString(36).substring(2, 12)}`;
    return {
      agent_id: agentId,
      run_id: runId,
      role: role,
      goal: `Explore ${role} approach for: ${problem.substring(0, 180)}`,
      specialization: this.getSpecialization(role, problem),
      capabilities: this.getCapabilities(role),
      constraints: {
        max_steps: 8,
        max_tokens: 1800,
        no_recursive_swarm_spawn: true
      },
      metadata: {
        spawned_at: new Date().toISOString(),
        temporary: true
      }
    };
  }

  private getSpecialization(role: string, problem: string): string {
    const mapping: Record<string, string> = {
      research: 'evidence gathering and references',
      planner: 'strategy decomposition and milestones',
      critic: 'failure modes and edge-case analysis',
      optimizer: 'latency/cost and throughput improvements',
      coder: 'implementation path and interfaces',
      validator: 'tests and invariants',
      risk_analyst: 'risk matrix and safeguards',
      synthesizer: 'cross-agent synthesis'
    };
    const base = mapping[role] || 'general exploration';
    return `${base} for problem scope '${problem.substring(0, 90)}'`;
  }

  private getCapabilities(role: string): string[] {
    const mapping: Record<string, string[]> = {
      research: ['search', 'fact_check', 'compare_sources'],
      planner: ['task_breakdown', 'roadmapping', 'dependency_mapping'],
      critic: ['failure_analysis', 'constraint_check', 'counterexample_generation'],
      optimizer: ['profiling', 'cost_estimation', 'optimization'],
      coder: ['implementation_design', 'api_contracts', 'code_generation'],
      validator: ['test_design', 'assertion_generation', 'verification'],
      risk_analyst: ['risk_scoring', 'safety_review', 'mitigation'],
      synthesizer: ['consensus_building', 'merge_strategies', 'summary']
    };
    return mapping[role] || ['analysis'];
  }

  private persist(runId: string, agents: SpawnedAgent[]): void {
    const payload = {
      run_id: runId,
      count: agents.length,
      agents: agents.map(a => ({
        agent_id: a.agent_id,
        role: a.role,
        goal: a.goal,
        specialization: a.specialization,
        capabilities: a.capabilities
      })),
      timestamp: new Date().toISOString()
    };

    knowledgeMemory.store({
      content: `[SWARM_SPAWN] Run: ${runId} Agents: ${agents.length}`,
      domain: 'agent',
      importance: 0.72,
      tags: ['swarm', 'spawn'],
      summary: JSON.stringify(payload)
    });
  }
}
