// [PIXI] World State Model Core — Reified
// Maintains a current state representation from live signals and memory.

import { ContextSnapshot } from '../../contracts/domain_contracts';
import { sovereignMemory } from '../../memory/SovereignMemory';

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

/**
 * WorldStateModel [PIXI V8.0]
 */
export class WorldStateModel {
  public id = 'PIXI_WORLD_STATE';
  public version = '8.0.0_STABLE';
  private currentSnapshot: WorldStateSnapshot;
  private historyList: WorldStateSnapshot[] = [];
  private historyLimit = 250;

  constructor() {
    this.currentSnapshot = {
      timestamp: new Date().toISOString(),
      currentApplication: 'unknown',
      userActivity: 'unknown',
      timeOfDay: 'unknown',
      systemHealth: 'healthy',
      activeEntities: [],
      constraints: [],
      opportunities: [],
      memoryKnowledge: [],
      confidence: 0,
    };
  }

  public async refresh(context: Partial<ContextSnapshot>): Promise<WorldStateSnapshot> {
    const knowledge = await this.retrieveRelevantKnowledge(context);
    const health = this.deriveHealth(context);
    
    const snapshot: WorldStateSnapshot = {
      timestamp: new Date().toISOString(),
      currentApplication: context.currentApplication || this.currentSnapshot.currentApplication,
      userActivity: context.userActivity || this.currentSnapshot.userActivity,
      timeOfDay: context.timeOfDay || this.currentSnapshot.timeOfDay,
      systemHealth: health,
      activeEntities: this.deriveEntities(context),
      constraints: this.deriveConstraints(context, health),
      opportunities: this.deriveOpportunities(context, knowledge),
      memoryKnowledge: knowledge,
      confidence: this.estimateConfidence(context, knowledge),
    };

    this.currentSnapshot = snapshot;
    this.historyList.push(snapshot);
    if (this.historyList.length > this.historyLimit) this.historyList.shift();

    await this.persistSnapshot(snapshot);
    return snapshot;
  }

  public current(): WorldStateSnapshot {
    return this.currentSnapshot;
  }

  public getCurrentState(): WorldStateSnapshot { // Compatibility
    return this.currentSnapshot;
  }

  private async retrieveRelevantKnowledge(context: Partial<ContextSnapshot>): Promise<WorldKnowledgeItem[]> {
    const query = `${context.currentApplication} ${context.userActivity}`;
    const hits = await sovereignMemory.semanticSearch(query, 6);
    
    if (!hits) return [];
    
    return hits.map((chunk: any) => ({
      docId: chunk.id,
      summary: chunk.content ? String(chunk.content).slice(0, 200) : '',
      score: chunk.score || 0.85,
      metadata: chunk.metadata || {}
    }));
  }

  private deriveHealth(context: Partial<ContextSnapshot>): 'healthy' | 'degraded' | 'critical' {
    const metrics = context.signals?.system_metrics || {};
    const cpu = parseFloat(metrics.cpu_percent || 0);
    const mem = parseFloat(metrics.memory_percent || 0);

    if (cpu >= 92 || mem >= 92) return 'critical';
    if (cpu >= 78 || mem >= 78) return 'degraded';
    return 'healthy';
  }

  private deriveConstraints(context: Partial<ContextSnapshot>, health: string): string[] {
    const out: string[] = [];
    if (health !== 'healthy') out.push('resource_pressure');
    const app = (context.currentApplication || '').toLowerCase();
    if (['tradingview', 'mt5', 'broker'].some(k => app.includes(k))) out.push('high_stakes_domain');
    return out;
  }

  private deriveOpportunities(context: Partial<ContextSnapshot>, knowledge: WorldKnowledgeItem[]): string[] {
    const out: string[] = [];
    if (['research', 'analysis'].includes(context.userActivity || '')) out.push('summarization_opportunity');
    if (knowledge.some(k => k.score >= 0.7)) out.push('memory_guided_shortcut');
    return out;
  }

  private deriveEntities(context: Partial<ContextSnapshot>): string[] {
    const entities = new Set<string>();
    if (context.currentApplication) entities.add(context.currentApplication);
    if (context.userActivity) entities.add(context.userActivity);
    return Array.from(entities);
  }

  private estimateConfidence(context: Partial<ContextSnapshot>, knowledge: WorldKnowledgeItem[]): number {
    return Number((0.4 + (knowledge.length * 0.1)).toFixed(2));
  }

  private async persistSnapshot(snapshot: WorldStateSnapshot): Promise<void> {
    await sovereignMemory.rememberShortTerm('world:last_snapshot', snapshot, ['world_model', 'state']);
  }
}

export const worldStateModel = new WorldStateModel();
export default worldStateModel;
