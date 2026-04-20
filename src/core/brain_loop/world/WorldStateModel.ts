import { MemorySystem } from '../../memory/MemorySystem';

export interface WorldKnowledgeItem {
  docId: string;
  summary: string;
  score: number;
  metadata: Record<string, any>;
}

export interface WorldStateSnapshot {
  timestamp: string;
  currentApplication: string;
  userActivity: string;
  timeOfDay: string;
  systemHealth: 'healthy' | 'degraded' | 'critical';
  activeEntities: string[];
  constraints: string[];
  opportunities: string[];
  memoryKnowledge: WorldKnowledgeItem[];
  confidence: number;
}

import { ContextSnapshot } from '../../contracts/domain_contracts.ts';

/**
 * [PIXI] World State Model
 * 
 * Maintains a high-fidelity representation of the current world state,
 * integrating live context signals with memory-backed situational awareness.
 */
export class WorldStateModel {
  private memory: MemorySystem;
  private currentSnapshot: WorldStateSnapshot;
  private history: WorldStateSnapshot[] = [];
  private readonly historyLimit = 500;

  constructor(memory: MemorySystem) {
    this.memory = memory;
    this.currentSnapshot = this.createDefaultSnapshot();
  }

  /**
   * Refreshes the world state from latest context and memory signals.
   */
  public async refresh(context: ContextSnapshot): Promise<WorldStateSnapshot> {
    const knowledge = await this.retrieveRelevantKnowledge(context);
    const health = this.deriveHealth(context);
    const constraints = this.deriveConstraints(context, health);
    const opportunities = this.deriveOpportunities(context, knowledge);
    const entities = this.deriveEntities(context);
    const confidence = this.estimateConfidence(context, knowledge);

    const snapshot: WorldStateSnapshot = {
      timestamp: new Date().toISOString(),
      currentApplication: context.currentApplication,
      userActivity: context.userActivity,
      timeOfDay: context.timeOfDay,
      systemHealth: health,
      activeEntities: entities,
      constraints,
      opportunities,
      memoryKnowledge: knowledge,
      confidence
    };

    this.currentSnapshot = snapshot;
    this.history.push(snapshot);
    if (this.history.length > this.historyLimit) {
      this.history.shift();
    }

    await this.persistSnapshot(snapshot);
    return snapshot;
  }

  public getCurrent(): WorldStateSnapshot {
    return this.currentSnapshot;
  }

  public getActionConstraints(): Record<string, boolean> {
    const state = this.currentSnapshot;
    return {
      allowParallelHeavyTasks: state.systemHealth === 'healthy',
      preferLowRiskPath: state.systemHealth !== 'healthy',
      timeSensitive: state.constraints.includes('deadline_detected'),
      needsHumanConfirmation: state.constraints.includes('high_stakes_domain')
    };
  }

  private async retrieveRelevantKnowledge(context: ContextSnapshot): Promise<WorldKnowledgeItem[]> {
    const query = `${context.currentApplication} ${context.userActivity}`;
    // [PIXI V0 [SINGULARITY]] REIFIED MEMORY RETRIEVAL
    const memories = await this.memory.searchSemantic(query, 5);
    return memories.map(m => ({
      docId: m.id,
      summary: m.content.substring(0, 100),
      score: 0.9,
      metadata: m.metadata || {}
    }));
  }

  private deriveHealth(context: ContextSnapshot): WorldStateSnapshot['systemHealth'] {
    const metrics = context.signals?.systemMetrics || {};
    const cpu = parseFloat(metrics.cpuPercent || 0);
    const mem = parseFloat(metrics.memoryPercent || 0);

    if (cpu >= 90 || mem >= 90) return 'critical';
    if (cpu >= 75 || mem >= 75) return 'degraded';
    return 'healthy';
  }

  private deriveConstraints(context: ContextSnapshot, health: string): string[] {
    const constraints: string[] = [];
    if (health !== 'healthy') constraints.push('resource_pressure');

    if (['night', 'late_night'].includes(context.timeOfDay)) {
      constraints.push('low_energy_window');
    }

    const app = context.currentApplication.toLowerCase();
    if (['tradingview', 'mt5', 'broker_terminal'].includes(app)) {
      constraints.push('high_stakes_domain');
    }

    return constraints;
  }

  private deriveOpportunities(context: ContextSnapshot, knowledge: WorldKnowledgeItem[]): string[] {
    const opportunities: string[] = [];
    if (['research', 'analysis'].includes(context.userActivity)) {
      opportunities.push('summarization_opportunity');
    }
    if (['development', 'coding'].includes(context.userActivity)) {
      opportunities.push('implementation_acceleration');
    }
    if (knowledge.some(item => item.score >= 0.7)) {
      opportunities.push('memory_guided_shortcut');
    }
    return opportunities;
  }

  private deriveEntities(context: ContextSnapshot): string[] {
    const entities = [context.currentApplication, context.userActivity, context.timeOfDay];
    return Array.from(new Set(entities.map(e => e.trim().toLowerCase()).filter(Boolean)));
  }

  private estimateConfidence(context: ContextSnapshot, knowledge: WorldKnowledgeItem[]): number {
    const signalQuality = context.signals ? 0.4 : 0.2;
    const knowledgeQuality = Math.min(0.4, knowledge.length * 0.08);
    const appQuality = context.currentApplication !== 'unknown' ? 0.2 : 0.05;
    return Number((signalQuality + knowledgeQuality + appQuality).toFixed(3));
  }

  private async persistSnapshot(snapshot: WorldStateSnapshot): Promise<void> {
    await this.memory.rememberShortTerm('world_state:latest', {
      app: snapshot.currentApplication,
      activity: snapshot.userActivity,
      health: snapshot.systemHealth,
      constraints: snapshot.constraints,
      opportunities: snapshot.opportunities,
      confidence: snapshot.confidence
    }, ['world_model', 'state']);
  }

  private createDefaultSnapshot(): WorldStateSnapshot {
    return {
      timestamp: new Date().toISOString(),
      currentApplication: 'unknown',
      userActivity: 'unknown',
      timeOfDay: 'unknown',
      systemHealth: 'healthy',
      activeEntities: [],
      constraints: [],
      opportunities: [],
      memoryKnowledge: [],
      confidence: 0
    };
  }
}
