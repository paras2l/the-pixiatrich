// Memory and world-model updater for Curiosity Engine learning outputs [PIXI]
// SOVEREIGN PIXI Logic PIXI.curiosity_engine.learning_memory_updater

import { SummaryBatch, SummaryRecord } from './knowledge_summarizer';
import { SovereignMemory } from '../core/memory/SovereignMemory';

/**
 * WorldStateModel Mock [PIXI] — Reifying broken anchors.
 */
export interface WorldStateModel {
  refresh(options: any): Promise<void>;
}

export interface UpdateRecord {
  updateId: string;
  summaryId: string;
  stored: boolean;
  confidence: number;
  worldModelUpdated: boolean;
  key: string;
  notes: string[];
  metadata: Record<string, any>;
}

export interface UpdateBatch {
  generatedAt: string;
  records: UpdateRecord[];
  metadata?: Record<string, any>;
}

/**
 * LearningMemoryUpdater [PIXI]
 * 
 * Capability:
 * - Persists verified knowledge into long-term memory.
 * - Refreshes world-model signals based on new information.
 */
export class LearningMemoryUpdater {
  private memory: SovereignMemory;
  private worldModel: WorldStateModel;

  constructor(memory: SovereignMemory, worldModel: WorldStateModel) {
    this.memory = memory;
    this.worldModel = worldModel;
    console.log('💾 [PIXI] LearningMemoryUpdater initialized');
  }

  /**
   * Apply summaries to target storage systems.
   */
  public async apply(
    summaries: SummaryBatch | SummaryRecord[],
    options: { minConfidence?: number; refreshContext?: any } = {}
  ): Promise<UpdateBatch> {
    const minConfidence = options.minConfidence ?? 0.52;
    const rows = Array.isArray(summaries) ? summaries : summaries.records;
    const out: UpdateRecord[] = [];

    for (const summary of rows) {
      out.push(await this.applyOne(summary, minConfidence));
    }

    const worldUpdated = out.some(r => r.worldModelUpdated);
    if (worldUpdated) {
      console.log('🌍 [PIXI] Significant knowledge acquired. Triggering World Model refresh...');
      try {
        await this.worldModel.refresh({ signals: { source: 'curiosity_learning_batch' } });
      } catch (err) {
        console.warn('⚠️ [PIXI] World Model refresh failed:', err);
      }
    }

    const batch: UpdateBatch = {
      generatedAt: new Date().toISOString(),
      records: out,
      metadata: {
        count: out.length,
        stored: out.filter(r => r.stored).length,
        worldUpdated,
        avgConfidence: out.length ? out.reduce((s, r) => s + r.confidence, 0) / out.length : 0
      }
    };

    await this.persistBatch(batch);
    return batch;
  }

  private async applyOne(summary: SummaryRecord, minConfidence: number): Promise<UpdateRecord> {
    const key = `curiosity:knowledge:${summary.domain}:${summary.summaryId}`;
    const notes: string[] = [];

    if (summary.confidence < minConfidence) {
      notes.push('below_confidence_threshold');
      await this.memory.remember(`curiosity:quarantine:${summary.summaryId}`, {
        summaryId: summary.summaryId,
        domain: summary.domain,
        confidence: summary.confidence,
        reason: 'below_confidence_threshold'
      }, ['curiosity', 'quarantine']);
      
      return {
        updateId: `upd-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
        summaryId: summary.summaryId,
        stored: false,
        confidence: summary.confidence,
        worldModelUpdated: false,
        key,
        notes,
        metadata: { domain: summary.domain }
      };
    }

    // 1. Storage
    const payload = this.payloadForSummary(summary);
    await this.memory.remember(key, payload, ['curiosity', 'knowledge', summary.domain]);

    // 2. Semantic Embedding (Searchable) — Using the now built-in semanticSearch support or simulated
    await this.memory.remember(`curiosity:knowledge:${summary.summaryId}`, {
      text: `${summary.domain} ${summary.title} ${summary.summaryText.substring(0, 1200)}`,
      metadata: {
        type: 'curiosity_knowledge',
        domain: summary.domain,
        confidence: summary.confidence,
        summaryId: summary.summaryId
      }
    });

    notes.push('stored_in_sovereign_memory');
    notes.push('semantic_anchors_updated');

    return this.mkUpdateRecord(summary, true, key, notes, true);
  }

  private payloadForSummary(summary: SummaryRecord): Record<string, any> {
    return {
      ...summary,
      storedAt: new Date().toISOString()
    };
  }

  private mkUpdateRecord(summary: SummaryRecord, stored: boolean, key: string, notes: string[], worldUpdated = false): UpdateRecord {
    return {
      updateId: `upd-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
      summaryId: summary.summaryId,
      stored,
      confidence: summary.confidence,
      worldModelUpdated: worldUpdated,
      key,
      notes,
      metadata: {
        domain: summary.domain,
        citationCount: summary.citations.length,
        freshnessHint: summary.freshnessHint
      }
    };
  }

  private async persistBatch(batch: UpdateBatch): Promise<void> {
    const payload = { type: 'curiosity_update_batch', ...batch };
    await this.memory.remember('curiosity:last_update_batch', payload, ['curiosity', 'update']);
  }
}
