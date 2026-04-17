// Knowledge gap detector for the Curiosity Engine [PIXI]
// SOVEREIGN PIXI Logic PIXI.curiosity_engine.knowledge_gap_detector

import { SovereignMemory } from '../core/memory/SovereignMemory';

/**
 * WorldStateModel Mock [PIXI] — Reifying broken anchors.
 */
export interface WorldStateModel {
  current(): {
    systemHealth: number;
    confidence: number;
    constraints: any[];
    opportunities: any[];
  };
}

export interface KnowledgeGap {
  gapId: string;
  domain: string;
  title: string;
  description: string;
  urgency: number;
  confidence: number;
  novelty: number;
  evidence?: string[];
  tags?: string[];
  metadata?: Record<string, any>;
}

export function scoreGap(gap: KnowledgeGap): number {
  return Math.round((gap.urgency * 0.45 + gap.confidence * 0.35 + gap.novelty * 0.2) * 10000) / 10000;
}

export interface KnowledgeGapReport {
  generatedAt: string;
  gaps: KnowledgeGap[];
  metadata?: Record<string, any>;
}

/**
 * KnowledgeGapDetector [PIXI]
 * 
 * Capability:
 * - Identifies weak or missing knowledge by combining:
 *   - memory signals (semantic search entropy)
 *   - world model state (confidence, health)
 *   - intentional domain focus
 */
export class KnowledgeGapDetector {
  private memory: SovereignMemory;
  private worldModel: WorldStateModel;

  constructor(memory: SovereignMemory, worldModel: WorldStateModel) {
    this.memory = memory;
    this.worldModel = worldModel;
    console.log('🧠 [PIXI] KnowledgeGapDetector initialized');
  }

  /**
   * Run detection cycle.
   */
  public async detect({ focusDomains = [], limit = 12 }: { focusDomains?: string[]; limit?: number } = {}): Promise<KnowledgeGapReport> {
    const now = new Date().toISOString();
    const world = this.worldModel.current();
    const requestedDomains = focusDomains.map(d => d.trim().toLowerCase()).filter(d => d);

    const gaps: KnowledgeGap[] = [];
    
    // 1. Evidence from World State
    gaps.push(...this.fromWorldState(world));
    
    // 2. Evidence from Semantic Memory (Reasoning/Planning)
    gaps.push(...(await this.fromReasoningMemory()));
    gaps.push(...(await this.fromPlanningMemory()));
    gaps.push(...(await this.fromSelfImprovementMemory()));
    
    // 3. Evidence from Intentional Domains
    if (requestedDomains.length > 0) {
      gaps.push(...(await this.fromDomainQueries(requestedDomains)));
    }

    // Deduplicate and filter
    let deduped = this.deduplicate(gaps);
    
    // Sort and limit
    deduped.sort((a, b) => scoreGap(b) - scoreGap(a));
    const resultGaps = deduped.slice(0, limit);

    const report: KnowledgeGapReport = {
      generatedAt: now,
      gaps: resultGaps,
      metadata: {
        worldHealth: world.systemHealth,
        worldConfidence: world.confidence,
        requestedDomains,
        count: resultGaps.length
      }
    };

    await this.persist(report);
    return report;
  }

  private fromWorldState(world: any): KnowledgeGap[] {
    const out: KnowledgeGap[] = [];
    
    if (world.confidence < 0.65) {
      out.push(this.mk({
        domain: 'world_model',
        title: 'Low world-state confidence',
        description: 'World model confidence is below threshold; new external evidence is needed.',
        urgency: 0.82,
        confidence: 0.78,
        novelty: 0.72,
        evidence: [`world_confidence=${world.confidence}`],
        tags: ['world_model', 'confidence', 'uncertainty']
      }));
    }

    const constraints = Array.isArray(world.constraints) ? world.constraints : [];
    for (const c of constraints) {
      const text = String(c).toLowerCase();
      if (text.includes('high_stakes')) {
        out.push(this.mk({
          domain: 'risk_intelligence',
          title: 'High-stakes domain requires current evidence',
          description: 'The active domain is high stakes and should be refreshed with external data.',
          urgency: 0.88,
          confidence: 0.81,
          novelty: 0.67,
          evidence: [`constraint=${c}`],
          tags: ['risk', 'market', 'policy']
        }));
      }
      if (text.includes('deadline')) {
        out.push(this.mk({
          domain: 'execution_optimization',
          title: 'Deadline pressure knowledge gap',
          description: 'Need tactics for faster execution under deadlines.',
          urgency: 0.77,
          confidence: 0.7,
          novelty: 0.65,
          evidence: [`constraint=${c}`],
          tags: ['planning', 'execution']
        }));
      }
    }

    const opportunities = Array.isArray(world.opportunities) ? world.opportunities : [];
    if (opportunities.some(o => String(o).toLowerCase().includes('market_intel'))) {
      out.push(this.mk({
        domain: 'market_intelligence',
        title: 'Market intelligence enrichment opportunity',
        description: 'Context indicates opportunity to refresh market data.',
        urgency: 0.72,
        confidence: 0.69,
        novelty: 0.73,
        tags: ['market', 'intel']
      }));
    }

    return out;
  }

  private async fromReasoningMemory(): Promise<KnowledgeGap[]> {
    const out: KnowledgeGap[] = [];
    const hits = await this.memory.semanticSearch('reasoning uncertainty low confidence unknown', 8);
    
    if (hits.length > 0 && hits[0].score > 0.22) {
      out.push(this.mk({
        domain: 'reasoning_support',
        title: 'Reasoning uncertainty trend',
        description: 'Reasoning traces indicate recurring uncertainty.',
        urgency: Math.min(0.9, 0.45 + hits[0].score),
        confidence: Math.min(0.9, 0.42 + hits[0].score),
        novelty: 0.62,
        evidence: hits.slice(0, 4).map(h => `hit=${h.id}:${h.score.toFixed(3)}`),
        tags: ['reasoning', 'uncertainty']
      }));
    }

    return out;
  }

  private async fromPlanningMemory(): Promise<KnowledgeGap[]> {
    const out: KnowledgeGap[] = [];
    const hits = await this.memory.semanticSearch('planning failed blocked missing dependencies', 8);
    if (!hits.length) return out;

    const avg = hits.reduce((s, h) => s + h.score, 0) / hits.length;
    if (avg > 0.2) {
      out.push(this.mk({
        domain: 'planning_resilience',
        title: 'Planning resilience gap',
        description: 'Planning traces suggest missing procedural knowledge.',
        urgency: Math.min(0.85, 0.4 + avg),
        confidence: Math.min(0.82, 0.38 + avg),
        novelty: 0.66,
        tags: ['planning', 'resilience']
      }));
    }
    return out;
  }

  private async fromSelfImprovementMemory(): Promise<KnowledgeGap[]> {
    const out: KnowledgeGap[] = [];
    const hits = await this.memory.semanticSearch('self improvement capability failure gap', 8);
    if (!hits.length) return out;

    const avg = hits.reduce((s, h) => s + h.score, 0) / hits.length;
    if (avg > 0.18) {
      out.push(this.mk({
        domain: 'capability_intelligence',
        title: 'Capability trend gap',
        description: 'Repeated capability shortfalls found in history.',
        urgency: Math.min(0.84, 0.41 + avg),
        confidence: Math.min(0.79, 0.36 + avg),
        novelty: 0.71,
        tags: ['self_improvement', 'capability']
      }));
    }
    return out;
  }

  private async fromDomainQueries(domains: string[]): Promise<KnowledgeGap[]> {
    const out: KnowledgeGap[] = [];
    for (const domain of domains) {
      const hits = await this.memory.semanticSearch(`${domain} latest trends research updates`, 6);
      if (hits.length === 0) {
        out.push(this.mk({
          domain,
          title: `Sparse memory coverage for ${domain}`,
          description: `No meaningful semantic history found for domain '${domain}'.`,
          urgency: 0.74,
          confidence: 0.68,
          novelty: 0.82,
          evidence: ['semantic_search_returned_empty'],
          tags: [domain, 'coverage']
        }));
      }
    }
    return out;
  }

  private deduplicate(rows: KnowledgeGap[]): KnowledgeGap[] {
    const merged = new Map<string, KnowledgeGap>();
    for (const row of rows) {
      const key = `${row.domain}|${row.title.toLowerCase()}`;
      const existing = merged.get(key);
      if (!existing) {
        merged.set(key, row);
      } else {
        existing.urgency = Math.max(existing.urgency, row.urgency);
        existing.confidence = Math.max(existing.confidence, row.confidence);
        existing.novelty = Math.max(existing.novelty, row.novelty);
        existing.evidence = [...new Set([...(existing.evidence || []), ...(row.evidence || [])])];
        existing.tags = [...new Set([...(existing.tags || []), ...(row.tags || [])])];
      }
    }
    return Array.from(merged.values());
  }

  private async persist(report: KnowledgeGapReport): Promise<void> {
    await this.memory.remember('curiosity:last_gap_report', report, ['curiosity', 'knowledge_gap']);
  }

  private mk(init: Partial<KnowledgeGap>): KnowledgeGap {
    return {
      gapId: `gap-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
      domain: init.domain || 'general',
      title: init.title || 'Untitled Gap',
      description: init.description || '',
      urgency: init.urgency || 0.5,
      confidence: init.confidence || 0.5,
      novelty: init.novelty || 0.5,
      evidence: init.evidence || [],
      tags: init.tags || [],
      metadata: { detectedAt: new Date().toISOString() }
    };
  }
}
