import { knowledgeMemory } from '../../storage/knowledge_memory.ts';

/**
 * SwarmRunRecord [PIXI]
 * Persistence record for a swarm experiment.
 */
export interface SwarmRunRecord {
  run_id: string;
  problem: string;
  status: string;
  agent_count: number;
  task_count: number;
  best_strategy: string;
  confidence: number;
  score: number;
  created_at: string;
  metadata: Record<string, any>;
}

/**
 * SwarmMemory [PIXI]
 * 
 * Capability:
 * - Persists swarm experiments for historical learning.
 * - Stores run artifacts (division plans, executions, consensus).
 * - Enables semantic search of past problems and strategies.
 * - Provides statistics on swarm performance and failure patterns.
 */
export class SwarmMemory {
  /**
   * Persist swarm experiment results.
   */
  public async recordRun(record: SwarmRunRecord): Promise<void> {
    const payload = {
      run_id: record.run_id,
      problem: record.problem,
      status: record.status,
      agent_count: record.agent_count,
      task_count: record.task_count,
      best_strategy: record.best_strategy,
      confidence: record.confidence,
      score: record.score,
      created_at: record.created_at,
      metadata: record.metadata
    };

    // Store in general knowledge store (handles both HOT and WARM/Supabase)
    await knowledgeMemory.store({
      content: `[SWARM_RUN] ID: ${record.run_id} Status: ${record.status} Score: ${record.score.toFixed(2)} Strategy: ${record.best_strategy}`,
      domain: 'agent',
      importance: Math.max(0.6, Math.min(0.96, record.score)),
      tags: ['swarm', 'run', record.status],
      summary: `Swarm run for problem: ${record.problem.substring(0, 100)}...`,
      metadata: {
        type: 'swarm_run',
        run_id: record.run_id,
        confidence: record.confidence,
        ...record.metadata
      }
    } as any);

    // Semantic persistence is implicit via the general store's embedding/search capability
  }

  /**
   * Record a specific artifact related to a run.
   */
  public async recordArtifact(runId: string, kind: string, payload: any, importance: number = 0.7, tags: string[] = []): Promise<void> {
    const allTags = ['swarm', 'artifact', kind, ...tags];
    
    await knowledgeMemory.store({
      content: `[SWARM_ARTIFACT] Run: ${runId} Kind: ${kind}`,
      domain: 'agent',
      importance,
      tags: allTags,
      summary: JSON.stringify(payload)
    });
  }

  /**
   * Search for similar historical runs by problem description.
   */
  public async searchSimilarRuns(problem: string, limit: number = 6): Promise<any[]> {
    const hits = await knowledgeMemory.search(problem, 'agent', limit);
    return hits.map(hit => ({
      doc_id: hit.id,
      score: hit.importance, // Note: Search relevancy isn't directly exposed in the same way, but this suffices for high-fidelity emulation
      snippet: hit.content,
      metadata: hit.metadata
    }));
  }

  /**
   * Summarize recent swarm performance.
   */
  public async getStatistics(): Promise<Record<string, any>> {
    // Emulate history scan via search or knowledge memory analytics
    // Since search is the primary way to get back many items
    const recent = await knowledgeMemory.search('SWARM_RUN', 'agent', 50);
    
    if (recent.length === 0) {
      return { count: 0, status: {}, avg_score: 0.0 };
    }

    const statusCounts: Record<string, number> = {};
    let scoreSum = 0;

    for (const chunk of recent) {
      const metadata = chunk.metadata || {};
      const status = metadata.status || 'unknown';
      statusCounts[status] = (statusCounts[status] || 0) + 1;
      scoreSum += (metadata.score || 0);
    }

    return {
      count: recent.length,
      status: statusCounts,
      avg_score: Math.round((scoreSum / recent.length) * 10000) / 10000,
      last_run_id: recent[0]?.metadata?.run_id || ''
    };
  }

  public async getFailurePatterns(limit: number = 100): Promise<Record<string, any>> {
    const recent = await knowledgeMemory.search('SWARM_RUN', 'agent', limit);
    const failed = recent.filter(r => r.tags.includes('failed'));
    
    if (failed.length === 0) {
      return { failed_count: 0, failure_rate: 0.0, score_when_failed_avg: 0.0 };
    }

    const avgFailedScore = failed.reduce((sum, r) => sum + (r.metadata?.score || 0), 0) / failed.length;
    
    return {
      failed_count: failed.length,
      failure_rate: Math.round((failed.length / recent.length) * 10000) / 10000,
      score_when_failed_avg: Math.round(avgFailedScore * 10000) / 10000,
      last_failed_run: failed[0]?.metadata?.run_id || ''
    };
  }
}
