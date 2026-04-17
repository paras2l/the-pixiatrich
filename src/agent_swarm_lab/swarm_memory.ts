// SwarmMemory and related types for Agent Swarm Lab (TypeScript)

export interface SwarmRunRecord {
  runId: string;
  problem: string;
  status: string;
  agentCount: number;
  taskCount: number;
  bestStrategy: string;
  confidence: number;
  score: number;
  createdAt: string;
  metadata: Record<string, any>;
}

import { memorySystem } from '../core/memory/MemorySystem';

export class SwarmMemory {
  private memory = memorySystem;

  public async recordRun(record: SwarmRunRecord): Promise<void> {
    console.log(`💾 [SWARM-MEMORY] Archiving run ${record.runId} to persistent memory...`);
    
    await this.memory.rememberLongTerm(
        `swarm:run:${record.runId}`,
        record.bestStrategy,
        'agent_swarm_lab.swarm_memory',
        record.score,
        ['swarm', 'strategy', record.status]
    );
    
    console.log(`💾 [SWARM-MEMORY] Archive completed for mission ${record.runId}.`);
  }
}
