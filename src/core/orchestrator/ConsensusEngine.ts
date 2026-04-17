import { v4 as uuidv4 } from 'uuid';

export interface CollectedResult {
  agent_id: string;
  role: string;
  candidate_solution: string;
  confidence: number;
  score: number;
  weaknesses: string[];
  strengths: string[];
}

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
 * [PIXI] Consensus Engine
 * 
 * High-fidelity reification of PIXI.agent_swarm_lab.consensus_engine.
 * Selects best solution using weighted scoring and role-diversity voting.
 */
export class ConsensusEngine {
  constructor(private memory: any) {}

  public async decide(run_id: string, results: CollectedResult[]): Promise<ConsensusDecision> {
    if (results.length === 0) {
      return this.generateEmptyDecision(run_id);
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
      run_id,
      winner_agent_id: winner.row.agent_id,
      winner_role: winner.row.role,
      selected_solution: winner.row.candidate_solution,
      confidence: Number(Math.min(0.98, winner.row.confidence * 0.75 + winner.final_score * 0.25).toFixed(4)),
      score: Number(winner.final_score.toFixed(4)),
      rationale,
      alternatives,
      voting: {
        total_votes: scored.reduce((acc, curr) => acc + curr.votes, 0),
        role_votes: this.getRoleVoteBreakdown(scored)
      },
      metadata: {
        generated_at: new Date().toISOString(),
        candidate_count: results.length
      }
    };

    await this.persist(decision);
    return decision;
  }

  private scoreRows(rows: CollectedResult[]): any[] {
    const roleVotes = this.getRoleVotes(rows);
    return rows.map(row => {
      const votes = roleVotes[row.role] || 0;
      const quality = (row.score * 0.55) + (row.confidence * 0.35);
      const penalty = Math.min(0.2, row.weaknesses.length * 0.025);
      const bonus = Math.min(0.1, row.strengths.length * 0.02);
      const vote_bonus = Math.min(0.12, votes * 0.03);
      const final_score = Math.max(0.0, Math.min(1.0, quality - penalty + bonus + vote_bonus));
      return { row, votes, final_score };
    });
  }

  private getRoleVotes(rows: CollectedResult[]): Record<string, number> {
    const grouped: Record<string, number[]> = {};
    rows.forEach(r => {
      if (!grouped[r.role]) grouped[r.role] = [];
      grouped[r.role].push(r.score);
    });

    const votes: Record<string, number> = {};
    for (const [role, scores] of Object.entries(grouped)) {
      const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
      if (avg >= 0.8) votes[role] = 4;
      else if (avg >= 0.65) votes[role] = 3;
      else if (avg >= 0.5) votes[role] = 2;
      else votes[role] = 1;
    }
    return votes;
  }

  private getRoleVoteBreakdown(scored: any[]): Record<string, number> {
    const out: Record<string, number> = {};
    scored.forEach(item => {
      out[item.row.role] = item.votes;
    });
    return out;
  }

  private generateEmptyDecision(run_id: string): ConsensusDecision {
    return {
      run_id,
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
  }

  private async persist(decision: ConsensusDecision): Promise<void> {
    await this.memory.rememberShortTerm('swarm:last_consensus', decision, ['swarm', 'consensus']);
  }
}

/**
 * [PIXI] Task Divider
 * 
 * High-fidelity reification of PIXI.agent_swarm_lab.task_divider.
 */
export class TaskDivider {
  constructor(private memory: any) {}

  public async divide(run_id: string, problem: string, roles: string[], max_tasks: number = 18): Promise<any> {
    const roleList = roles.length > 0 ? roles : ['research', 'planner', 'critic', 'synthesizer'];
    const units = this.extractUnits(problem);
    const tasks: any[] = [];

    for (let i = 0; i < units.length; i++) {
      const unit = units[i];
      const role = roleList[i % roleList.length];
      const priority = Math.max(30, 95 - (i * 4));
      const dependencies = role === 'synthesizer' ? tasks.slice(0, 4).map(t => t.task_id) : [];

      tasks.push({
        task_id: `swarm-task-${run_id}-${i + 1}`,
        run_id,
        title: unit.title,
        objective: unit.objective,
        role_hint: role,
        priority,
        dependencies,
        constraints: {
          max_execution_seconds: 60,
          max_external_calls: 5,
          no_recursive_swarm: true
        },
        metadata: {
          unit_kind: unit.kind,
          created_at: new Date().toISOString()
        }
      });

      if (tasks.length >= max_tasks) break;
    }

    const plan = {
      run_id,
      generated_at: new Date().toISOString(),
      root_problem: problem,
      tasks,
      summary: this.getSummary(tasks)
    };

    await this.persist(plan);
    return plan;
  }

  private extractUnits(problem: string): any[] {
    const stripped = problem.trim();
    if (!stripped) {
      return [
        { kind: 'goal', title: 'Define objective', objective: 'Clarify target outcomes and constraints.' },
        { kind: 'analysis', title: 'Gather evidence', objective: 'Collect evidence and baseline assumptions.' },
        { kind: 'synthesis', title: 'Propose solution', objective: 'Synthesize best solution from findings.' }
      ];
    }

    const parts = stripped.replace(/;/g, '.').split('.').map(p => p.trim()).filter(p => p);
    const finalParts = parts.length < 3 ? stripped.split(',').map(p => p.trim()).filter(p => p) : parts;

    const units = finalParts.slice(0, 12).map((part, idx) => {
      let kind = 'analysis';
      const low = part.toLowerCase();
      if (['design', 'plan', 'architecture', 'roadmap'].some(t => low.includes(t))) kind = 'planning';
      else if (['risk', 'constraint', 'security', 'failure'].some(t => low.includes(t))) kind = 'risk';
      else if (['implement', 'code', 'build', 'integration'].some(t => low.includes(t))) kind = 'implementation';
      else if (['validate', 'test', 'verify'].some(t => low.includes(t))) kind = 'validation';

      return {
        kind,
        title: `Subtask ${idx + 1}: ${part.substring(0, 70)}`,
        objective: part
      };
    });

    units.push({
      kind: 'synthesis',
      title: 'Synthesize multi-agent output',
      objective: 'Compare alternatives, resolve conflicts, and produce a final strategy.'
    });

    return units;
  }

  private getSummary(tasks: any[]): any {
    const counts: Record<string, number> = {};
    tasks.forEach(t => {
      counts[t.role_hint] = (counts[t.role_hint] || 0) + 1;
    });

    return {
      task_count: tasks.length,
      role_distribution: counts,
      max_priority: Math.max(...tasks.map(t => t.priority)),
      dependency_edges: tasks.reduce((acc, curr) => acc + curr.dependencies.length, 0)
    };
  }

  private async persist(plan: any): Promise<void> {
    await this.memory.rememberShortTerm('swarm:last_division_plan', plan, ['swarm', 'division']);
  }
}

