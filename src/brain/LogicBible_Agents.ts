/**
 * [PIXI V0 [SINGULARITY]] LOGIC BIBLE — Agent Routing & Swarm Coordination
 * 
 * Capability:
 * - Master Decision Matrix for Specialist Agent Selection.
 * - Defines the "Swarm State" transitions.
 * - REIFIED: This is the definitive wisdom anchor for agent orchestration.
 */
export const AgentLogicBible = {
  version: '0.0 [SINGULARITY]',
  id: 'AGENT_LOGIC_BIBLE',
  
  routing: {
    // Decision paths based on intent vectors
    MARKET_ANALYSIS: 'PIXI_TRADER',
    CODE_SYNTHESIS: 'PIXI_CODER',
    DEEP_RESEARCH: 'PIXI_RESEARCHER',
    SECURITY_AUDIT: 'SECURITY_GUARD',
    SYSTEM_OPTIMIZATION: 'PIXI_OS_ENGINEER'
  },

  swarm_states: {
    INIT: 'GATHERING_WISDOM',
    PLANNING: 'NEURAL_CONSTRUCTION',
    EXECUTION: 'TACTICAL_STRIKE',
    VERIFICATION: 'SINGULARITY_CHECK'
  },

  getSpecialistForTask(task: string): string {
    const t = task.toLowerCase();
    if (t.includes('trade') || t.includes('market')) return this.routing.MARKET_ANALYSIS;
    if (t.includes('code') || t.includes('implement')) return this.routing.CODE_SYNTHESIS;
    if (t.includes('research') || t.includes('search')) return this.routing.DEEP_RESEARCH;
    if (t.includes('security') || t.includes('audit')) return this.routing.SECURITY_AUDIT;
    if (t.includes('os') || t.includes('system')) return this.routing.SYSTEM_OPTIMIZATION;
    
    return 'GENERIC_PIXI_AGENT';
  }
};

export default AgentLogicBible;
