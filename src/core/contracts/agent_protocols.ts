/**
 * PIXI V0 [SINGULARITY] — Agent Registry & Coordination Layer
 *
 * This file contains the agent registry and coordination logic.
 * The static data (templates, workflows) is now loaded via JSON 
 * to prevent Rollup stack overflow.
 */

// ─── AGENT PROFILE CONTRACT ───────────────────────────────────────────────────
export interface AgentProfile {
  agentId: string;
  name: string;
  status: 'idle' | 'busy' | 'unavailable';
  basePrompt: string;
  capabilities: string[];
}

// ─── RUNTIME DATA INJECTION ──────────────────────────────────────────────────
export let RAG_PATTERNS = {};
export let SPECIALIST_AGENTS = {};
export let TOOL_PATTERNS = { TOOL_DEFINITION_TEMPLATE: {}, PIXI_TOOLS: [], PLUGIN_SYSTEM: {} };
export let MULTI_AGENT_COORDINATION = { ORCHESTRATOR_PROTOCOL: "", AGENT_SELECTION_MATRIX: {}, PARALLEL_EXECUTION: {}, CODE_EXECUTION: {} };

export function hydrateAgentWisdom(data: any) {
  RAG_PATTERNS = data.ragPatterns || {};
  SPECIALIST_AGENTS = data.specialists || {};
  TOOL_PATTERNS = data.tools || {};
  MULTI_AGENT_COORDINATION = data.coordination || {};

  // Re-bind singleton
  PIXI_AGENTS.ragPatterns = RAG_PATTERNS;
  PIXI_AGENTS.specialists = SPECIALIST_AGENTS;
  PIXI_AGENTS.tools = TOOL_PATTERNS;
  PIXI_AGENTS.coordination = MULTI_AGENT_COORDINATION;
}

// ─── AgentRegistry ─────────────────────────────────────────────────────────
export class AgentRegistry {
  private static agents = new Map<string, any>();

  static register(): void {
    Object.entries(SPECIALIST_AGENTS).forEach(([key, agent]) => {
      this.agents.set((agent as any).name, agent);
    });
  }

  static getAgent(name: string) {
    return this.agents.get(name);
  }

  static getBestAgent(taskDescription: string): string {
    const taskLower = taskDescription.toLowerCase();
    
    // [PIXI V9] SOVEREIGN ID MAPPING
    for (const [keyword, agentName] of Object.entries(MULTI_AGENT_COORDINATION.AGENT_SELECTION_MATRIX || {})) {
      if (taskLower.includes(keyword)) {
          // Force PIXI prefix for the registry
          if (agentName === 'RESEARCH_AGENT') return 'PIXI_RESEARCHER';
          if (agentName === 'CODER_AGENT') return 'PIXI_CODER';
          if (agentName === 'TRADING_AGENT') return 'PIXI_TRADER';
          return agentName as string;
      }
    }
    
    return 'PIXI_RESEARCHER'; // Final Sovereign Fallback
  }

  static buildAgentPrompt(agentName: string, task: string, context: string): string {
    const agent = this.getAgent(agentName);
    if (!agent) return task;
    return `${agent.system_prompt}\n\nTASK: ${task}\n\nCONTEXT: ${context}`;
  }

  static all(): AgentProfile[] {
    return Array.from(this.agents.values()).map((agent: any) => ({
      agentId: agent.name || 'UNKNOWN',
      name: agent.name || 'Unknown Agent',
      status: 'idle' as const,
      basePrompt: agent.system_prompt || '',
      capabilities: agent.capabilities || []
    }));
  }
}

// ─── EXPORT AGENTS ──────────────────────────────────────────────────────────
export const PIXI_AGENTS = {
  ragPatterns: RAG_PATTERNS,
  specialists: SPECIALIST_AGENTS,
  tools: TOOL_PATTERNS,
  coordination: MULTI_AGENT_COORDINATION,
  registry: AgentRegistry,
};
