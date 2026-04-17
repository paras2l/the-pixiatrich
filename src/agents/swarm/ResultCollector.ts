import { knowledgeMemory } from '../../storage/knowledge_memory.ts';
import { AgentExecution } from './AgentExecutor.ts';
import { CollectedResult } from './ConsensusEngine.ts';

/**
 * CollectionReport [PIXI]
 * Structured rereification of all collected swarm results.
 */
export interface CollectionReport {
  run_id: string;
  generated_at: string;
  results: CollectedResult[];
  metrics: Record<string, any>;
}

/**
 * ResultCollector [PIXI]
 * 
 * Capability:
 * - Transforms raw agent executions into structured candidate results.
 * - Performs qualitative analysis (strengths/weaknesses).
 * - Computes candidate confidence based on performance metrics.
 * - Aggregates swarm metrics for the entire run.
 */
export class ResultCollector {
  /**
   * Aggregate execution outputs into structured result rows.
   */
  public collect(runId: string, executions: AgentExecution[]): CollectionReport {
    const results = executions.map(e => this.toResult(e));

    const report: CollectionReport = {
      run_id: runId,
      generated_at: new Date().toISOString(),
      results,
      metrics: this.computeMetrics(results)
    };

    this.persist(report);
    return report;
  }

  private toResult(execution: AgentExecution): CollectedResult {
    const strengths: string[] = [];
    const weaknesses: string[] = [];

    if (execution.success) {
      strengths.push('completed_assigned_exploration');
    } else {
      weaknesses.push('execution_unsuccessful');
    }

    if (execution.api_calls_used <= 3) {
      strengths.push('api_efficient');
    } else if (execution.api_calls_used >= 7) {
      weaknesses.push('api_heavy');
    }

    if (execution.compute_steps_used <= 40) {
      strengths.push('compute_efficient');
    } else if (execution.compute_steps_used >= 90) {
      weaknesses.push('compute_heavy');
    }

    if (execution.warnings && execution.warnings.length > 0) {
      weaknesses.push(...execution.warnings);
    }

    const confidence = this.computeConfidence(execution, strengths, weaknesses);
    const candidateSolution = `Role=${execution.role}; approach=${execution.approach}; summary=${execution.summary.substring(0, 220)}`;

    return {
      agent_id: execution.agent_id,
      role: execution.role,
      candidate_solution: candidateSolution,
      confidence,
      score: execution.score,
      strengths,
      weaknesses,
      metadata: {
        api_calls: execution.api_calls_used,
        compute_steps: execution.compute_steps_used,
        warnings: execution.warnings,
        captured_at: new Date().toISOString(),
        task_id: execution.task_id,
        run_id: execution.run_id
      }
    };
  }

  private computeConfidence(execution: AgentExecution, strengths: string[], weaknesses: string[]): number {
    let base = 0.5 + (execution.score * 0.35);
    base += Math.min(0.12, strengths.length * 0.03);
    base -= Math.min(0.25, weaknesses.length * 0.04);
    return Math.round(Math.max(0.05, Math.min(0.97, base)) * 10000) / 10000;
  }

  private computeMetrics(results: CollectedResult[]): Record<string, any> {
    if (results.length === 0) {
      return { count: 0, avg_score: 0.0, avg_confidence: 0.0 };
    }

    const byRole: Record<string, number> = {};
    for (const r of results) {
      byRole[r.role] = (byRole[r.role] || 0) + 1;
    }

    const avgScore = results.reduce((sum, r) => sum + r.score, 0) / results.length;
    const avgConfidence = results.reduce((sum, r) => sum + r.confidence, 0) / results.length;

    return {
      count: results.length,
      avg_score: Math.round(avgScore * 10000) / 10000,
      avg_confidence: Math.round(avgConfidence * 10000) / 10000,
      by_role: byRole
    };
  }

  private persist(report: CollectionReport): void {
    const payload = {
      run_id: report.run_id,
      generated_at: report.generated_at,
      metrics: report.metrics,
      results: report.results.map(r => ({
        agent_id: r.agent_id,
        role: r.role,
        task_id: r.metadata?.task_id,
        score: r.score,
        confidence: r.confidence,
        strengths: r.strengths,
        weaknesses: r.weaknesses
      }))
    };

    knowledgeMemory.store({
      content: `[SWARM_COLLECTION] Run: ${report.run_id} Results: ${report.results.length}`,
      domain: 'agent',
      importance: 0.76,
      tags: ['swarm', 'collector'],
      summary: JSON.stringify(payload)
    });
  }
}
