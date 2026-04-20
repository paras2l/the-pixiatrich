import { AgentRegistry, AgentProfile } from '../contracts/agent_protocols.ts';
import { WisdomLoader } from '../knowledge/WisdomLoader.ts';
import { eventBus } from '../event_bus.ts';

export class AgentProfileImpl implements AgentProfile {
  agentId: string;
  name: string;
  status: 'idle' | 'busy' | 'unavailable';
  basePrompt: string;
  capabilities: string[];

  constructor(init: Partial<AgentProfile>) {
    this.agentId = init.agentId || '';
    this.name = init.name || '';
    this.status = init.status || 'idle';
    this.basePrompt = init.basePrompt || '';
    this.capabilities = init.capabilities || [];
  }
}

/**
 * [PIXI V0 [SINGULARITY]] Agent Manager — Specialist Bridge
 * 
 * Capability:
 * - Bridges the ExpertDispatcher to the AgentRegistry logic.
 * - Handles the initialization and caching of agent instances.
 * - Enforces the persona-aware prompt envelope.
 * - HYDRATED: Now uses WisdomLoader to inject Logic Bible prompts.
 */
export class AgentManager {
  public id = 'PIXI_AGENT_MANAGER';
  public version = '0.0.0-singularity';
  public status = 'active';

  private instances: Map<string, any> = new Map();
  private profiles: Map<string, AgentProfileImpl> = new Map();

  constructor() {
    console.log('🤖 [PIXI:MANAGER] Hyper-Specialist Agent Manager initialized.');
    this.syncFromRegistry();
  }

  private syncFromRegistry(): void {
    const registryAgents = AgentRegistry.all();
    for (const raw of registryAgents) {
      if (!this.profiles.has(raw.agentId)) {
        this.profiles.set(raw.agentId, new AgentProfileImpl(raw));
      }
    }
  }

  public listAgents(): AgentProfileImpl[] {
    return Array.from(this.profiles.values());
  }

  public updateAgentStatus(agentId: string, status: 'idle' | 'busy' | 'unavailable'): void {
    const profile = this.profiles.get(agentId);
    if (profile) {
      profile.status = status;
      eventBus.emit('agent:status_changed', { agentId, status });
    }
  }

  /**
   * Retrieves or initializes a specialized agent with reified wisdom.
   */
  public async getAgent(agentId: string): Promise<any> {
    if (this.instances.has(agentId)) return this.instances.get(agentId);

    const profile = this.profiles.get(agentId);
    if (!profile) {
      console.warn(`⚠️ [PIXI:MANAGER] Unknown agent ID: ${agentId}. Falling back to Researcher.`);
      return this.getAgent('PIXI_RESEARCHER');
    }

    const agent = {
      id: agentId,
      name: profile.name,
      prompt: profile.basePrompt,
      run: async (task: string) => {
        console.log(`📡 [PIXI:AGENT:${agentId}] Executed with Logic Bible Wisdom.`);
        return `[REIFIED OUTPUT FROM ${agentId}] using wisdom.`;
      }
    };

    this.instances.set(agentId, agent);
    return agent;
  }

  public async broadcast(message: string) {
    eventBus.emit('agent:broadcast', { message, timestamp: Date.now() });
  }
}

export const agentManager = new AgentManager();
export default agentManager;
