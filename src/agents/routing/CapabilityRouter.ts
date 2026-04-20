import { agentRegistry } from '../management/AgentRegistry.ts';
import { AgentProcess } from '../core/AgentProcess.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Capability Router
 * 
 * Capability:
 * - Semantic Agent-Task Matching.
 * - Proficiency-based Selection.
 */
export class CapabilityRouter {
  /**
   * Identifies the most capable agent for a specific requirement.
   */
  public findOptimalAgent(requirement: string): AgentProcess {
    console.log(`🎯 [FLEET:ROUTER] Finding optimal agent for requirement: "${requirement}"`);
    
    const agents = agentRegistry.allAgents();
    let bestAgent = agents[0];
    let topScore = -1;

    for (const agent of agents) {
      const score = this.calculateMatchScore(agent, requirement);
      if (score > topScore) {
        topScore = score;
        bestAgent = agent;
      }
    }

    console.log(`🎯 [FLEET:ROUTER] Selected: ${bestAgent.name} (Score: ${topScore.toFixed(2)})`);
    return bestAgent;
  }

  /**
   * Heuristic: Match role tags and proficiency levels.
   */
  private calculateMatchScore(agent: AgentProcess, requirement: string): number {
    let score = 0;
    const reqLower = requirement.toLowerCase();

    // 1. Role Match bonus
    if (reqLower.includes(agent.role.toLowerCase())) score += 0.5;

    // 2. Capability keyword match
    for (const cap of agent.capabilities) {
      if (reqLower.includes(cap.name.toLowerCase())) {
        score += cap.proficiency;
      }
      for (const tag of cap.tags) {
        if (reqLower.includes(tag.toLowerCase())) score += 0.2;
      }
    }

    return score;
  }
}

export const capabilityRouter = new CapabilityRouter();
export default capabilityRouter;

