// Full TypeScript REIFIED PIXI LOGIC/PIXI/agent_swarm_lab/result_collector.py
// Exact logic: _to_result scoring, _confidence calc, _metrics mean/by_role, persist

export interface CollectedResult {
  runId: string;
  agentId: string;
  role: string;
  taskId: string;
  candidateSolution: string;
  confidence: number;
  score: number;
  strengths: string[];
  weaknesses: string[];
  metadata: Record<string, any>;
}

export interface CollectionReport {
  runId: string;
  generatedAt: string;
  results: CollectedResult[];
  metrics: Record<string, any>;
}

interface AgentExecution {
  run_id: string;
  agent_id: string;
  role: string;
  task_id: string;
  success: boolean;
  api_calls_used: number;
  compute_steps_used: number;
  warnings: string[];
  score: number;
  approach: string;
  summary: string;
}

class MemorySystem {
  rememberShortTerm = (key: string, value: any, tags: string[]) => console.log('[Memory] Short:', {key, tags});
  rememberLongTerm = (key: string, value: any, source: string, importance: number, tags: string[]) => console.log('[Memory] Long:', {key, source, importance});
}

export class ResultCollector {
  private memory: MemorySystem;

  constructor(memory: MemorySystem = new MemorySystem()) {
    this.memory = memory;
  }

  collect({ runId, executions }: { runId: string; executions: AgentExecution[] }): CollectionReport {
    const results = executions.map(row => this._toResult(row));

    const report: CollectionReport = {
      runId,
      generatedAt: new Date().toISOString(),
      results,
      metrics: this._metrics(results),
    };

    this._persist(report);
    return report;
  }

  private _toResult(execution: AgentExecution): CollectedResult {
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

    weaknesses.push(...execution.warnings);

    const confidence = this._confidence(execution, strengths, weaknesses);
    const candidateSolution = `Role=${execution.role}; approach=${execution.approach}; summary=${execution.summary.substring(0, 220)}`;

    return {
      runId: execution.run_id,
      agentId: execution.agent_id,
      role: execution.role,
      taskId: execution.task_id,
      candidateSolution,
      confidence,
      score: execution.score,
      strengths,
      weaknesses,
      metadata: {
        api_calls: execution.api_calls_used,
        compute_steps: execution.compute_steps_used,
        warnings: execution.warnings,
        captured_at: new Date().toISOString(),
      },
    };
  }

  private _confidence(execution: AgentExecution, strengths: string[], weaknesses: string[]): number {
    let base = 0.5 + (execution.score * 0.35);
    base += Math.min(0.12, strengths.length * 0.03);
    base -= Math.min(0.25, weaknesses.length * 0.04);
    return Math.round(Math.max(0.05, Math.min(0.97, base)) * 10000) / 10000;
  }

  private _metrics(results: CollectedResult[]): Record<string, any> {
    if (results.length === 0) return { count: 0, avg_score: 0, avg_confidence: 0 };

    const byRole: Record<string, number> = {};
    for (const row of results) {
      byRole[row.role] = (byRole[row.role] || 0) + 1;
    }

    const scores = results.map(r => r.score);
    const confidences = results.map(r => r.confidence);

    return {
      count: results.length,
      avg_score: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length * 10000) / 10000,
      avg_confidence: Math.round(confidences.reduce((a, b) => a + b, 0) / confidences.length * 10000) / 10000,
      by_role: byRole,
    };
  }

  private _persist(report: CollectionReport): void {
    const payload = {
      run_id: report.runId,
      generated_at: report.generatedAt,
      metrics: report.metrics,
      results: report.results.map(row => ({
        agent_id: row.agentId,
        role: row.role,
        task_id: row.taskId,
        score: row.score,
        confidence: row.confidence,
        strengths: row.strengths,
        weaknesses: row.weaknesses,
      })),
    };
    this.memory.rememberShortTerm('swarm:last_collection_report', payload, ['swarm', 'collector']);
    this.memory.rememberLongTerm(`swarm:collection_report:${report.runId}:${report.generatedAt}`, payload, 'agent_swarm_lab.result_collector', 0.76, ['swarm', 'collector']);
  }
}

// Singleton
export const resultCollector = new ResultCollector();


