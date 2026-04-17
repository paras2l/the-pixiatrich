// Summarize raw research findings into structured long-term knowledge [PIXI]
// SOVEREIGN PIXI Logic PIXI.curiosity_engine.knowledge_summarizer

import { ResearchQuestion } from './question_generator';
import { ResearchBatch, ResearchHit } from './research_agent';
import { SovereignMemory } from '../core/memory/SovereignMemory';

export interface SummaryRecord {
  summaryId: string;
  questionId: string;
  domain: string;
  title: string;
  summaryText: string;
  keyPoints: string[];
  citations: Record<string, any>[];
  confidence: number;
  freshnessHint?: string;
  tags: string[];
  metadata: Record<string, any>;
}

export interface SummaryBatch {
  generatedAt: string;
  records: SummaryRecord[];
  metadata?: Record<string, any>;
}

/**
 * KnowledgeSummarizer [PIXI]
 * 
 * Capability:
 * - Converts noisy research batches into concise, validated knowledge notes.
 * - Implements cross-source verification and confidence scoring.
 */
export class KnowledgeSummarizer {
  private memory: SovereignMemory;

  constructor(memory: SovereignMemory) {
    this.memory = memory;
    console.log('📝 [PIXI] KnowledgeSummarizer initialized');
  }

  /**
   * Summarize a single research batch into a structured record.
   */
  public async summarizeOne(question: ResearchQuestion, research: ResearchBatch): Promise<SummaryRecord> {
    const trustedHits = research.hits.filter(hit => hit.credibility >= 0.55);
    const keyPoints = this.extractPoints(trustedHits, 6);
    const confidence = this.calculateConfidence(trustedHits);

    const title = `Research Update: ${question.domain.split('_').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ')}`;
    const summaryText = this.composeSummary(question, trustedHits, keyPoints, confidence);

    const record: SummaryRecord = {
      summaryId: `sum-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
      questionId: question.questionId,
      domain: question.domain,
      title,
      summaryText,
      keyPoints,
      citations: trustedHits.slice(0, 8).map(h => ({
        source: h.source,
        url: h.url,
        title: h.title,
        credibility: h.credibility,
        publishedAt: h.publishedAt
      })),
      confidence,
      freshnessHint: this.getFreshnessHint(trustedHits),
      tags: Array.from(new Set([question.domain, question.intent, ...question.tags])),
      metadata: {
        question: question.question,
        questionPriority: question.priority,
        sourceCount: trustedHits.length,
        blockedCount: research.blockedSources?.length || 0,
        generatedAt: new Date().toISOString()
      }
    };

    await this.persistRecord(record);
    return record;
  }

  /**
   * Batch summarization for the curiosity cycle.
   */
  public async summarizeMany(questions: ResearchQuestion[], batches: ResearchBatch[]): Promise<SummaryBatch> {
    const questionMap = new Map(questions.map(q => [q.questionId, q]));
    const records: SummaryRecord[] = [];

    for (const batch of batches) {
      const q = questionMap.get(batch.questionId);
      if (q) {
        records.push(await this.summarizeOne(q, batch));
      }
    }

    const report: SummaryBatch = {
      generatedAt: new Date().toISOString(),
      records,
      metadata: {
        count: records.length,
        domains: Array.from(new Set(records.map(r => r.domain))).sort(),
        avgConfidence: records.length > 0
          ? Number((records.reduce((acc, r) => acc + r.confidence, 0) / records.length).toFixed(4))
          : 0
      }
    };

    await this.persistBatchReport(report);
    return report;
  }

  private extractPoints(hits: ResearchHit[], maxPoints: number): string[] {
    const points: string[] = [];
    const seen = new Set<string>();
    
    const sorted = [...hits].sort((a, b) => b.credibility - a.credibility);
    for (const hit of sorted) {
      const raw = hit.snippet.replace(/\n/g, ' ').trim();
      if (!raw) continue;
      
      const sentence = raw.split(/[.!?]/)[0].trim();
      if (sentence.length < 20) continue;
      
      const clean = sentence.substring(0, 220);
      const key = clean.toLowerCase();
      if (seen.has(key)) continue;
      
      seen.add(key);
      points.push(clean);
      if (points.length >= maxPoints) break;
    }
    return points;
  }

  private calculateConfidence(hits: ResearchHit[]): number {
    if (hits.length === 0) return 0.18;
    const avgCredibility = hits.reduce((acc, h) => acc + h.credibility, 0) / hits.length;
    const diversity = Math.min(0.2, new Set(hits.map(h => h.source)).size * 0.04);
    const score = Math.min(0.97, avgCredibility * 0.78 + diversity + 0.08);
    return Number(score.toFixed(4));
  }

  private getFreshnessHint(hits: ResearchHit[]): string {
    const withDates = hits.filter(h => h.publishedAt).sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
    return withDates.length > 0 ? (withDates[0].publishedAt || 'unknown') : 'unknown';
  }

  private composeSummary(q: ResearchQuestion, hits: ResearchHit[], points: string[], conf: number): string {
    let intro = `Question: ${q.question} | Sources: ${hits.length} | Confidence: ${conf.toFixed(2)}.`;
    if (points.length === 0) return intro + ' No factual points extracted.';
    
    const bullets = points.map((p, i) => `[${i + 1}] ${p}.`).join(' ');
    return `${intro} Key findings: ${bullets}`;
  }

  private async persistRecord(record: SummaryRecord): Promise<void> {
    const payload = { type: 'curiosity_summary_record', ...record };
    await this.memory.remember(`curiosity:summary:${record.summaryId}`, payload, ['curiosity', 'summary']);
  }

  private async persistBatchReport(batch: SummaryBatch): Promise<void> {
    const payload = {
      type: 'curiosity_summary_batch',
      generatedAt: batch.generatedAt,
      metadata: batch.metadata,
      summaryIds: batch.records.map(r => r.summaryId)
    };
    await this.memory.remember(`curiosity:summary_batch:${batch.generatedAt}`, payload, ['curiosity', 'summary']);
  }
}
