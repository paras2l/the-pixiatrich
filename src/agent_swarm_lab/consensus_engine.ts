// ConsensusEngine and related types for Agent Swarm Lab (TypeScript)

export interface ConsensusDecision {
  runId: string;
  winnerAgentId: string;
  winnerRole: string;
  selectedSolution: string;
  confidence: number;
  score: number;
  rationale: string[];
  alternatives: Record<string, any>[];
  voting: Record<string, any>;
  metadata: Record<string, any>;
}

export class ConsensusEngine {
  // memory: MemorySystem;
  constructor(/*memory: MemorySystem*/) {
    // this.memory = memory;
  }

  public decide(params: { runId: string; results: any[] }): ConsensusDecision {
    console.log(`🐝 [SWARM-CONSENSUS] Synthesizing consensus from ${params.results.length} agent reports...`);
    
    // Functional Weighted Selection: Pick highest score/confidence result
    const sorted = [...params.results].sort((a, b) => (b.score || 0) * (b.confidence || 0) - (a.score || 0) * (a.confidence || 0));
    const winner = sorted[0] || {};

    return {
      runId: params.runId,
      winnerAgentId: winner.agentId || 'swarm_consensus',
      winnerRole: winner.role || 'synthesizer',
      selectedSolution: winner.content || '',
      confidence: winner.confidence || 0.8,
      score: winner.score || 0.9,
      rationale: winner.rationale || ['Selected via performance-weighted swarm majority.'],
      alternatives: sorted.slice(1),
      voting: { participants: params.results.length },
      metadata: { synthesized_at: new Date().toISOString() },
    };
  }
}
