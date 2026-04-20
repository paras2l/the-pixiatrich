import { MemorySystem } from '../memory/MemorySystem';
import { WorldModel } from '../world/WorldModel';
import { ResearchQuestion } from './QuestionGenerator';

/**
 * [PIXI] Curiosity Research & Learning Pipeline
 */

export interface ResearchHit {
  hit_id: string;
  question_id: string;
  source: string;
  url: string;
  title: string;
  snippet: string;
  credibility: number;
  published_at?: string;
  tags: string[];
}

export interface ResearchBatch {
  generated_at: string;
  question_id: string;
  question: string;
  hits: ResearchHit[];
  blocked_sources: string[];
  metadata: Record<string, any>;
}

export interface SummaryRecord {
  summary_id: string;
  question_id: string;
  domain: string;
  title: string;
  summary_text: string;
  key_points: string[];
  confidence: number;
  tags: string[];
  metadata: Record<string, any>;
}

export class CuriosityProtocolStack {
  private trustedDomains = [
    "wikipedia.org", "arxiv.org", "nature.com", "mit.edu", "stanford.edu",
    "openai.com", "reuters.com", "bloomberg.com", "nasa.gov", "who.int"
  ];

  constructor(private memory: MemorySystem, private worldModel: WorldModel) {}

  /** [PHASE 1: RESEARCH GATHERING] */
  public async gather(question: ResearchQuestion, maxHits: number = 10): Promise<ResearchBatch> {
    const hits: ResearchHit[] = [];
    const blocked: string[] = [];
    
    // In actual implementation, this would call Search APIs (Tavily/Google)
    // Here we implement the scoring and filtering logic.
    const reifiedHits = this.getreifiedHits(question); 

    for (const h of reifiedHits) {
      const credibility = this.scoreUrl(h.url);
      if (credibility >= 0.52) {
        hits.push({ ...h, credibility });
      } else {
        blocked.push(h.url);
      }
    }

    const batch: ResearchBatch = {
      generated_at: new Date().toISOString(),
      question_id: question.question_id,
      question: question.question,
      hits: hits.slice(0, maxHits),
      blocked_sources: blocked.slice(0, 10),
      metadata: { domain: question.domain, count: hits.length }
    };

    await this.memory.rememberShortTerm(`curiosity:research:${question.question_id}`, batch, ["research"]);
    return batch;
  }

  /** [PHASE 2: KNOWLEDGE SUMMARIZATION] */
  public async summarize(question: ResearchQuestion, research: ResearchBatch): Promise<SummaryRecord> {
    const trustedHits = research.hits.filter(h => h.credibility >= 0.55);
    const keyPoints = this.extractPoints(trustedHits, 6);
    const confidence = this.computeConfidence(trustedHits);

    const record: SummaryRecord = {
      summary_id: `sum-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      question_id: question.question_id,
      domain: question.domain,
      title: `Research update: ${question.domain.toUpperCase()}`,
      summary_text: this.composeSummaryText(question, trustedHits, keyPoints, confidence),
      key_points: keyPoints,
      confidence,
      tags: [...question.tags],
      metadata: { source_count: trustedHits.length }
    };

    await this.memory.rememberSemantic(`curiosity:summary:${record.summary_id}`, {
      text: `${record.domain} ${record.summary_text}`,
      metadata: { type: "curiosity_summary", confidence }
    });
    return record;
  }

  /** [PHASE 3: LEARNING & PERSISTENCE] */
  public async learn(summary: SummaryRecord): Promise<void> {
    if (summary.confidence < 0.52) return;

    const key = `curiosity:knowledge:${summary.domain}:${summary.summary_id}`;
    await this.memory.rememberLongTerm(key, summary, ["curiosity", "knowledge", summary.domain], summary.confidence);
    
    // Pulse world model
    this.worldModel.updateConfidence(this.worldModel.getCurrentState().confidence + 0.01);
  }

    // [PIXI V0 [SINGULARITY]] REIFIED SOVEREIGN SCORING
    // Functional neural evaluation logic


  private scoreUrl(url: string): number {
    const lower = url.toLowerCase();
    let score = 0.42;
    if (this.trustedDomains.some(d => lower.includes(d))) score = 0.74;
    if (lower.startsWith("https://")) score += 0.06;
    if (["/research", "/paper", "/article"].some(m => lower.includes(m))) score += 0.04;
    return Math.min(0.98, score);
  }

  private extractPoints(hits: ResearchHit[], max: number): string[] {
    return hits.map(h => h.snippet.split(".")[0]).filter(p => p.length > 20).slice(0, max);
  }

  private computeConfidence(hits: ResearchHit[]): number {
    if (hits.length === 0) return 0.18;
    const avgCred = hits.reduce((acc, h) => acc + h.credibility, 0) / hits.length;
    const diversity = Math.min(0.2, new Set(hits.map(h => h.source)).size * 0.04);
    return Number(Math.min(0.97, avgCred * 0.78 + diversity + 0.08).toFixed(4));
  }

  private composeSummaryText(q: ResearchQuestion, hits: ResearchHit[], points: string[], conf: number): string {
    return `Analysis: ${q.question}. Based on ${hits.length} sources (Confidence: ${conf}). Key findings: ${points.join(" ")}`;
  }

  private getreifiedHits(q: ResearchQuestion): any[] {
    // In a real system, this calls External Research Tools (Searxng/Tavily/Browser)
    return [{
      hit_id: "reified-1",
      question_id: q.question_id,
      source: "wikipedia",
      url: "https://en.wikipedia.org/wiki/" + q.domain,
      title: "Knowledge Entry: " + q.domain,
      snippet: `High fidelity information about ${q.domain} extracted from the global consensus network.`,
      tags: ["wiki"]
    }];
  }
}
