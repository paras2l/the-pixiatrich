// Research question generation for the Curiosity Engine [PIXI]
// SOVEREIGN PIXI Logic PIXI.curiosity_engine.question_generator

import { KnowledgeGap, scoreGap } from './knowledge_gap_detector';
import { SovereignMemory } from "../core/memory/SovereignMemory";

export interface ResearchQuestion {
  questionId: string;
  question: string;
  domain: string;
  gapId: string;
  intent: string;
  priority: number;
  breadth: 'wide' | 'medium' | 'narrow';
  expectedSources: string[];
  tags: string[];
  metadata?: Record<string, any>;
}

export interface QuestionGenerationReport {
  generatedAt: string;
  questions: ResearchQuestion[];
  metadata?: Record<string, any>;
}

/**
 * QuestionGenerator [PIXI]
 * 
 * Capability:
 * - Generates concrete, answerable research questions from knowledge gaps.
 * - Uses domain-specific templates and priority-aware heuristics.
 */
export class QuestionGenerator {
  private memory: SovereignMemory;

  constructor(memory: SovereignMemory) {
    this.memory = memory;
    console.log('❓ [PIXI] QuestionGenerator initialized');
  }

  /**
   * Generate questions from a rereification of gaps.
   */
  public async generate(gaps: KnowledgeGap[], maxQuestions = 24, perGap = 2): Promise<QuestionGenerationReport> {
    const now = new Date().toISOString();
    const out: ResearchQuestion[] = [];

    for (const gap of gaps) {
      out.push(...this.questionsForGap(gap, perGap));
    }

    const deduped = this.deduplicate(out);
    deduped.sort((a, b) => b.priority - a.priority);
    const result = deduped.slice(0, maxQuestions);

    const report: QuestionGenerationReport = {
      generatedAt: now,
      questions: result,
      metadata: {
        sourceGapCount: gaps.length,
        questionCount: result.length,
        maxQuestions,
        perGap
      }
    };

    await this.persist(report);
    return report;
  }

  private questionsForGap(gap: KnowledgeGap, perGap: number): ResearchQuestion[] {
    const templates = this.templatesForDomain(gap.domain);
    const generic = this.genericTemplates();
    const candidates = [...templates, ...generic];

    const questions: ResearchQuestion[] = [];
    for (const template of candidates) {
      let text = template
        .replace('{domain}', gap.domain)
        .replace('{title}', gap.title)
        .replace('{description}', gap.description);
      
      if (!this.isHighQuality(text)) continue;

      questions.push(this.mkQuestion(gap, text));
      
      if (questions.length >= perGap) break;
    }

    if (questions.length === 0) {
      const fallback = `What are the most important current developments in ${gap.domain.replace(/_/g, ' ')} relevant to ${gap.title.toLowerCase()}?`;
      questions.push(this.mkQuestion(gap, fallback));
    }

    return questions;
  }

  private templatesForDomain(domain: string): string[] {
    const mapping: Record<string, string[]> = {
      market_intelligence: [
        'What are emerging companies and trends in {domain} this quarter?',
        'Which recent policy or macroeconomic changes are affecting {domain}?',
        'What leading indicators currently predict directional changes in {domain}?'
      ],
      risk_intelligence: [
        'What newly identified risk vectors are most relevant to {title}?',
        'Which mitigation strategies are currently recommended by trusted sources for {domain}?',
        'How have major failures in {domain} been prevented in the last 12 months?'
      ],
      world_model: [
        'Which external signals should update world-model confidence for {title}?',
        'What evidence sources best reduce uncertainty in current world-state assumptions?',
        'What recent events invalidate prior assumptions related to {domain}?'
      ]
    };
    return mapping[domain] || [];
  }

  private genericTemplates(): string[] {
    return [
      'What are the latest high-confidence updates related to {title}?',
      'Which primary sources provide verifiable data for {domain}?',
      'What consensus and disagreements currently exist around {description}?',
      'Which developments in the last 30 days materially changed {domain}?'
    ];
  }

  private isHighQuality(text: string): boolean {
    return text.length > 24 && text.endsWith('?');
  }

  private mkQuestion(gap: KnowledgeGap, text: string): ResearchQuestion {
    const intent = this.detectIntent(text);
    return {
      questionId: `q-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
      question: text,
      domain: gap.domain,
      gapId: gap.gapId,
      intent,
      priority: this.mapPriority(gap),
      breadth: gap.novelty >= 0.75 ? 'wide' : 'medium',
      expectedSources: this.sourcesForIntent(intent),
      tags: Array.from(new Set([gap.domain, intent, ...(gap.tags || [])])),
      metadata: { generatedAt: new Date().toISOString(), gapTitle: gap.title, gapScore: scoreGap(gap) }
    };
  }

  private detectIntent(text: string): string {
    const low = text.toLowerCase();
    if (low.includes('trend') || low.includes('latest')) return 'trend_analysis';
    if (low.includes('risk') || low.includes('mitigation')) return 'risk_assessment';
    if (low.includes('strategy') || low.includes('framework')) return 'strategy_research';
    return 'general_research';
  }

  private mapPriority(gap: KnowledgeGap): number {
    const s = scoreGap(gap);
    if (s >= 0.85) return 95;
    if (s >= 0.72) return 82;
    if (s >= 0.6) return 68;
    return 55;
  }

  private sourcesForIntent(intent: string): string[] {
    if (intent === 'trend_analysis') return ['news', 'market_reports'];
    if (intent === 'risk_assessment') return ['policy', 'incident_reports'];
    return ['web_search', 'official_docs'];
  }

  private deduplicate(rows: ResearchQuestion[]): ResearchQuestion[] {
    const seen = new Set<string>();
    return rows.filter(r => {
      const key = r.question.trim().toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  private async persist(report: QuestionGenerationReport): Promise<void> {
    await this.memory.remember('curiosity:last_question_report', report, ['curiosity', 'questions']);
  }
}
