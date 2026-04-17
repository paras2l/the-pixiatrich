// [PIXI] Knowledge Gap Detector — Reified
// This version is hardened for the Sovereign Core Memory Protocol.

import { MemorySystem } from '../memory/MemorySystem';
import { WorldModel } from '../world/WorldModel';

export interface KnowledgeGap {
  gap_id: string;
  domain: string;
  title: string;
  description: string;
  urgency: number; // 0.0 - 1.0
  confidence: number; // 0.0 - 1.0
  novelty: number; // 0.0 - 1.0
  evidence: string[];
  tags: string[];
  metadata: Record<string, any>;
  score: number;
}

export interface KnowledgeGapReport {
  generated_at: string;
  gaps: KnowledgeGap[];
  metadata: Record<string, any>;
}

export class KnowledgeGapDetector {
  constructor(private memory: MemorySystem, private worldModel: WorldModel) {}

  public async detect(focusDomains: string[] = [], limit: number = 12): Promise<KnowledgeGapReport> {
    const now = new Date().toISOString();
    const world = (this.worldModel as any).getCurrentState ? (this.worldModel as any).getCurrentState() : { confidence: 0.9, constraints: [] };
    const requestedDomains = focusDomains.map(d => d.trim().toLowerCase()).filter(d => d);

    let gaps: KnowledgeGap[] = [];

    // 1. Detect from World State
    gaps.push(...this.fromWorldState(world));

    // 2. Detect from Reasoning Clusters
    gaps.push(...(await this.fromReasoningMemory()));

    // 3. Detect from Planning & Failures
    gaps.push(...(await this.fromPlanningMemory()));

    // 4. Detect from Domain Specific Queries
    if (requestedDomains.length > 0) {
      gaps.push(...(await this.fromDomainQueries(requestedDomains)));
    }

    // Deduplicate and Sort
    const deduped = this.deduplicate(gaps);
    const result = deduped
      .sort((a, b) => b.score - a.score)
      .slice(0, Math.max(1, limit));

    const report: KnowledgeGapReport = {
      generated_at: now,
      gaps: result,
      metadata: {
        world_confidence: world.confidence,
        count: result.length,
        requested_domains: requestedDomains
      }
    };

    await this.persist(report);
    return report;
  }

  private fromWorldState(world: any): KnowledgeGap[] {
    const out: KnowledgeGap[] = [];
    if (world.confidence < 0.65) {
      out.push(this.mk({
        domain: "world_model",
        title: "Low world-state confidence",
        description: "World model confidence is below threshold; new external evidence is needed.",
        urgency: 0.82, confidence: 0.78, novelty: 0.72,
        evidence: [`world_confidence=${world.confidence}`],
        tags: ["world_model", "confidence"]
      }));
    }

    const constraints = world.constraints || [];
    for (const c of constraints) {
      const text = String(c).toLowerCase();
      if (text.includes("high_stakes")) {
        out.push(this.mk({
          domain: "risk_intelligence",
          title: "High-stakes domain requires evidence",
          description: "Active high-stakes constraints detected; refreshing baseline data.",
          urgency: 0.88, confidence: 0.81, novelty: 0.67,
          evidence: [`constraint=${c}`],
          tags: ["risk", "policy"]
        }));
      }
    }
    return out;
  }

  private async fromReasoningMemory(): Promise<KnowledgeGap[]> {
    const hits = await (this.memory as any).semanticSearch("reasoning uncertainty low confidence unknown", 8);
    if (!hits || hits.length === 0) return [];

    const top = hits[0];
    if (top.score > 0.22) {
      return [this.mk({
        domain: "reasoning_support",
        title: "Reasoning uncertainty trend",
        description: "Frequent uncertainty detected in reasoning traces.",
        urgency: Math.min(0.9, 0.45 + top.score),
        confidence: Math.min(0.9, 0.42 + top.score),
        novelty: 0.62,
        evidence: hits.slice(0, 4).map((h: any) => `${h.id}:${h.score.toFixed(3)}`),
        tags: ["reasoning", "uncertainty"]
      })];
    }
    return [];
  }

  private async fromPlanningMemory(): Promise<KnowledgeGap[]> {
    const hits = await (this.memory as any).semanticSearch("planning failed blocked missing dependencies", 8);
    if (!hits || hits.length === 0) return [];

    const avg = hits.reduce((acc: number, h: any) => acc + h.score, 0) / hits.length;
    if (avg > 0.2) {
      return [this.mk({
        domain: "planning_resilience",
        title: "Planning resilience gap",
        description: "Recurring blocks in planning suggest missing procedural knowledge.",
        urgency: Math.min(0.85, 0.4 + avg),
        confidence: Math.min(0.82, 0.38 + avg),
        novelty: 0.66,
        evidence: hits.slice(0, 3).map((h: any) => `${h.id}:${h.score.toFixed(3)}`),
        tags: ["planning", "resilience"]
      })];
    }
    return [];
  }

  private async fromDomainQueries(domains: string[]): Promise<KnowledgeGap[]> {
    const out: KnowledgeGap[] = [];
    for (const domain of domains) {
      const hits = await (this.memory as any).semanticSearch(`${domain} latest trends research`, 6);
      if (!hits || hits.length === 0) {
        out.push(this.mk({
          domain: domain,
          title: `Sparse coverage for ${domain}`,
          description: `No semantic history found for ${domain}.`,
          urgency: 0.74, confidence: 0.68, novelty: 0.82,
          evidence: ["no_hits"],
          tags: [domain, "coverage"]
        }));
      } else {
        const avg = hits.reduce((acc: number, h: any) => acc + h.score, 0) / hits.length;
        if (avg < 0.24) {
          out.push(this.mk({
            domain,
            title: `Weak memory confidence for ${domain}`,
            description: `Reinforcement needed for domain ${domain}.`,
            urgency: 0.68, confidence: 0.61, novelty: 0.76,
            evidence: [`avg_score=${avg.toFixed(3)}`],
            tags: [domain, "confidence"]
          }));
        }
      }
    }
    return out;
  }

  private deduplicate(rows: KnowledgeGap[]): KnowledgeGap[] {
    const map = new Map<string, KnowledgeGap>();
    for (const row of rows) {
      const key = `${row.domain}|${row.title.toLowerCase()}`;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, row);
      } else {
        existing.urgency = Math.max(existing.urgency, row.urgency);
        existing.confidence = Math.max(existing.confidence, row.confidence);
        existing.novelty = Math.max(existing.novelty, row.novelty);
        existing.evidence = Array.from(new Set([...existing.evidence, ...row.evidence]));
        existing.tags = Array.from(new Set([...existing.tags, ...row.tags]));
        existing.score = this.calculateScore(existing);
      }
    }
    return Array.from(map.values());
  }

  private async persist(report: KnowledgeGapReport): Promise<void> {
    const payload = { ...report, type: "curiosity_knowledge_gap_report" };
    await this.memory.rememberShortTerm("curiosity:last_gap_report", payload, ["curiosity", "gap"]);
    await this.memory.rememberLongTerm(`curiosity:gap_report:${report.generated_at}`, payload, ["curiosity", "gap"]);
  }

  private mk(opts: any): KnowledgeGap {
    const gapId = `gap-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const gap = {
      gap_id: gapId,
      ...opts,
      score: 0,
      metadata: { detected_at: new Date().toISOString() }
    };
    gap.score = this.calculateScore(gap);
    return gap;
  }

  private calculateScore(gap: KnowledgeGap): number {
    return Number((gap.urgency * 0.45 + gap.confidence * 0.35 + gap.novelty * 0.2).toFixed(4));
  }
}
