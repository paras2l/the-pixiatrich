import { AgentProcess } from '../core/AgentProcess.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Agent Registry
 * 
 * Capability:
 * - Workforce Inventory Management.
 * - Fleet Snapshots for Sync.
 */
export class AgentRegistry {
  private agents: Map<string, AgentProcess> = new Map();

  public registerAgent(agent: AgentProcess): void {
    console.log(`📋 [FLEET:REGISTRY] Registering agent: ${agent.name} (${agent.agent_id})`);
    this.agents.set(agent.agent_id, agent);
  }

  public unregisterAgent(agentId: string): boolean {
    return this.agents.delete(agentId);
  }

  public getAgent(agentId: string): AgentProcess | undefined {
    return this.agents.get(agentId);
  }

  public allAgents(): AgentProcess[] {
    return Array.from(this.agents.values());
  }

  public getAgentsByRole(role: string): AgentProcess[] {
    return this.allAgents().filter(a => a.role === role);
  }

  /**
   * Generates a complete fleet snapshot for persistence.
   */
  public registrySnapshot(): any {
    return {
      count: this.agents.size,
      agents: this.allAgents().map(a => a.healthSnapshot()),
      timestamp: new Date().toISOString()
    };
  }
}

export const agentRegistry = new AgentRegistry();
export default agentRegistry;

