import { AgentRegistry } from '../contracts/agent_protocols.ts';
import { wisdomLoader } from '../knowledge/WisdomLoader.ts';
import { eventBus } from '../event_bus.ts';

/**
 * [PIXI V15] Agent Manager — Specialist Bridge
 * 
 * Capability:
 * - Bridges the ExpertDispatcher to the AgentRegistry logic.
 * - Handles the initialization and caching of agent instances.
 * - Enforces the persona-aware prompt envelope.
 * - HYDRATED: Now uses WisdomLoader to inject Logic Bible prompts.
 */
export class AgentManager {
  private instances: Map<string, any> = new Map();

  constructor() {
    console.log('🤖 [PIXI:MANAGER] Hyper-Specialist Agent Manager initialized.');
  }

  /**
   * Retrieves or initializes a specialized agent with reified wisdom.
   */
  public async getAgent(agentId: string): Promise<any> {
    if (this.instances.has(agentId)) return this.instances.get(agentId);

    // Resolve agent from registry
    const template = AgentRegistry.getAgent(agentId);
    if (!template) {
      console.warn(`⚠️ [PIXI:MANAGER] Unknown agent ID: ${agentId}. Falling back to Researcher.`);
      return this.getAgent('PIXI_RESEARCHER');
    }

    // HYDRATE: Fetch the high-fidelity prompt from the Wisdom Loader
    const logicBible = this.mapToBible(agentId);
    const specialistPrompt = wisdomLoader.getSpecialistPrompt(logicBible, agentId) || template.basePrompt;

    // Create a lightweight runtime instance
    const agent = {
      id: agentId,
      name: template.name,
      prompt: specialistPrompt,
      run: async (task: string) => {
        console.log(`📡 [PIXI:AGENT:${agentId}] Executed with Logic Bible Wisdom.`);
        // In a real execution, this would be the prompt sent to the LLM
        return `[REIFIED OUTPUT FROM ${agentId}] using wisdom.`;
      }
    };

    this.instances.set(agentId, agent);
    return agent;
  }

  private mapToBible(agentId: string): 'Trading' | 'Researcher' | 'Coder' {
    if (agentId.includes('TRADING') || agentId.includes('FUNDAMENTALS')) return 'Trading';
    if (agentId.includes('RESEARCHER') || agentId.includes('SEARCH')) return 'Researcher';
    return 'Coder';
  }

  public async broadcast(message: string) {
    eventBus.emit('agent:broadcast', { message, timestamp: Date.now() });
  }
}

export const agentManager = new AgentManager();
export default agentManager;
