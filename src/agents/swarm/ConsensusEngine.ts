import { knowledgeMemory } from '../../storage/knowledge_memory.ts';

/**
 * CollectedResult [PIXI]
 * Candidate result from a swarm agent.
 */
export interface CollectedResult {
  agent_id: string;
  role: string;
  candidate_solution: string;
  score: number;
  confidence: number;
  strengths: string[];
  weaknesses: string[];
  metadata: Record<string, any>;
}

/**
 * ConsensusDecision [PIXI]
 * Final selected swarm decision.
 */
export interface ConsensusDecision {
  run_id: string;
  winner_agent_id: string;
  winner_role: string;
  selected_solution: string;
  confidence: number;
  score: number;
  rationale: string[];
  alternatives: any[];
  voting: Record<string, any>;
  metadata: Record<string, any>;
}

/**
 * ConsensusEngine [PIXI]
 * 
 * Capability:
 * - Weighted scoring of candidate swarm solutions.
 * - Role-diversity based voting system.
 * - Winner selection with rationale and alternative tracking.
 */
export class ConsensusEngine {
  /**
   * Select best solution from multiple candidate outputs.
   */
  public decide(runId: string, results: CollectedResult[]): ConsensusDecision {
    if (results.length === 0) {
      const empty: ConsensusDecision = {
        run_id: runId,
        winner_agent_id: 'none',
        winner_role: 'none',
        selected_solution: 'No results produced by swarm.',
        confidence: 0.05,
        score: 0.0,
        rationale: ['empty_result_set'],
        alternatives: [],
        voting: { total_votes: 0 },
        metadata: { generated_at: new Date().toISOString() }
      };
      this.persist(empty);
      return empty;
    }

    const scored = this.scoreRows(results);
    const sorted = [...scored].sort((a, b) => b.final_score - a.final_score);
    const winner = sorted[0];

    const alternatives = sorted.slice(1, 6).map(item => ({
      agent_id: item.row.agent_id,
      role: item.row.role,
      score: item.final_score,
      confidence: item.row.confidence
    }));

    const rationale = [
      `Winner scored highest weighted score (${winner.final_score.toFixed(3)}).`,
      `Role diversity votes contributed ${winner.votes} votes.`,
      `Candidate confidence=${winner.row.confidence.toFixed(3)} and execution score=${winner.row.score.toFixed(3)}.`
    ];

    const decision: ConsensusDecision = {
      run_id: runId,
      winner_agent_id: winner.row.agent_id,
      winner_role: winner.row.role,
      selected_solution: winner.row.candidate_solution,
      confidence: Math.round(Math.min(0.98, winner.row.confidence * 0.75 + winner.final_score * 0.25) * 10000) / 10000,
      score: Math.round(winner.final_score * 10000) / 10000,
      rationale,
      alternatives,
      voting: {
        total_votes: scored.reduce((sum, item) => sum + item.votes, 0),
        role_votes: this.roleVoteBreakdown(scored)
      },
      metadata: { 
        generated_at: new Date().toISOString(), 
        candidate_count: results.length 
      }
    };

    this.persist(decision);
    return decision;
  }

  private scoreRows(rows: CollectedResult[]): any[] {
    const roleVotesMap = this.computeRoleVotes(rows);
    return rows.map(row => {
      const votes = roleVotesMap.get(row.role) || 0;
      const quality = row.score * 0.55 + row.confidence * 0.35;
      const penalty = Math.min(0.2, row.weaknesses.length * 0.025);
      const bonus = Math.min(0.1, row.strengths.length * 0.02);
      const voteBonus = Math.min(0.12, votes * 0.03);
      const finalScore = Math.max(0.0, Math.min(1.0, quality - penalty + bonus + voteBonus));
      return { row, votes, final_score: finalScore };
    });
  }

  private computeRoleVotes(rows: CollectedResult[]): Map<string, number> {
    const grouped = new Map<string, number[]>();
    for (const row of rows) {
      if (!grouped.has(row.role)) grouped.set(row.role, []);
      grouped.get(row.role)!.push(row.score);
    }

    const votes = new Map<string, number>();
    for (const [role, scores] of grouped.entries()) {
      const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
      if (avg >= 0.8) votes.set(role, 4);
      else if (avg >= 0.65) votes.set(role, 3);
      else if (avg >= 0.5) votes.set(role, 2);
      else votes.set(role, 1);
    }
    return votes;
  }

  private roleVoteBreakdown(scored: any[]): Record<string, number> {
    const breakdown: Record<string, number> = {};
    for (const item of scored) {
      breakdown[item.row.role] = item.votes;
    }
    return breakdown;
  }

  private persist(decision: ConsensusDecision): void {
    knowledgeMemory.store({
      content: `[SWARM_CONSENSUS] Run: ${decision.run_id} Winner: ${decision.winner_agent_id} Role: ${decision.winner_role} Score: ${decision.score}`,
      domain: 'agent',
      importance: 0.84,
      tags: ['swarm', 'consensus'],
      summary: JSON.stringify(decision)
    });
  }
}
