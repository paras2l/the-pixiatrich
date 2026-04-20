// @ts-nocheck
import { agentRegistry, AgentSignature } from './agent_registry.ts';

/**
 * PIXI V0 [SINGULARITY] Capability Router (The Expert Dispatcher)
 * 
 * Capability:
 * - Intelligent Task Routing
 * - Proficiency-based Scoring
 * - Optimal Agent Selection
 * 
 * Logic Synthesis:
 * - CapabilityRouter.ts (Muscle)
 */

export interface RoutingResult {
  agentId: string;
  score: number;
  reason: string;
}

export class PixiCapabilityRouter {
  public route(requiredSkills: string[]): RoutingResult[] {
    const agents = agentRegistry.getAllAgents();
    
    return agents
      .map(agent => ({
        agentId: agent.id,
        score: this.calculateMatch(agent, requiredSkills),
        reason: `Capability match for ${requiredSkills.join(', ')}`
      }))
      .filter(res => res.score > 0)
      .sort((a, b) => b.score - a.score);
  }

  private calculateMatch(agent: AgentSignature, required: string[]): number {
    let score = 0;
    required.forEach(skill => {
      const match = agent.capabilities.find(c => c.name === skill || c.tags.includes(skill));
      if (match) score += match.proficiency;
    });
    return score / required.length;
  }
}

export const capabilityRouter = new PixiCapabilityRouter();
export default capabilityRouter;

