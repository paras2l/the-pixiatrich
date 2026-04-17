import { MemorySystem } from '../memory/MemorySystem';
import { KnowledgeGap } from './KnowledgeGapDetector';

/**
 * [PIXI] Research Question Specification
 */
export interface ResearchQuestion {
  question_id: string;
  question: string;
  domain: string;
  gap_id: string;
  intent: "trend_analysis" | "risk_assessment" | "strategy_research" | "evidence_comparison" | "general_research";
  priority: number;
  breadth: "wide" | "medium";
  expected_sources: string[];
  tags: string[];
  metadata: Record<string, any>;
}

export interface QuestionReport {
  generated_at: string;
  questions: ResearchQuestion[];
  metadata: Record<string, any>;
}

export class QuestionGenerator {
  private templates: Record<string, string[]> = {
    market_intelligence: [
      "What are emerging companies and trends in {domain} this quarter?",
      "Which recent policy changes are affecting {domain}?",
      "What leading indicators predict directional changes in {domain}?"
    ],
    risk_intelligence: [
      "What newly identified risk vectors are most relevant to {title}?",
      "Which mitigation strategies are recommended for {domain}?",
      "How have major failures in {domain} been prevented recently?"
    ],
    planning_resilience: [
      "What workflow patterns improve reliability under uncertainty for {domain}?",
      "Which modern planning frameworks reduce rework in {domain}?"
    ],
    reasoning_support: [
      "What updated reference knowledge reduces uncertainty for {title}?",
      "Which competing interpretations exist for {description}?"
    ],
    capability_intelligence: [
      "Which capabilities are becoming essential for robust autonomy in {domain}?",
      "What capability gaps are repeatedly reported by similar AI systems?"
    ]
  };

  private generics = [
    "What are the latest high-confidence updates related to {title}?",
    "Which primary sources provide verifiable data for {domain}?",
    "What consensus and disagreements currently exist around {description}?",
    "Which developments in the last 30 days materially changed {domain}?"
  ];

  constructor(private memory: MemorySystem) {}

  public async generate(gaps: KnowledgeGap[], maxQuestions: number = 24, perGap: number = 2): Promise<QuestionReport> {
    const now = new Date().toISOString();
    const out: ResearchQuestion[] = [];

    for (const gap of gaps) {
      const gapQuestions = this.generateForGap(gap, perGap);
      out.push(...gapQuestions);
    }

    // Deduplicate by question text
    const unique = Array.from(new Map(out.map(q => [q.question.toLowerCase().trim(), q])).values());
    const sorted = unique.sort((a, b) => b.priority - a.priority).slice(0, maxQuestions);

    const report: QuestionReport = {
      generated_at: now,
      questions: sorted,
      metadata: { source_gap_count: gaps.length, question_count: sorted.length }
    };

    await this.persist(report);
    return report;
  }

  private generateForGap(gap: KnowledgeGap, perGap: number): ResearchQuestion[] {
    const domainTemplates = this.templates[gap.domain] || [];
    const candidates = [...domainTemplates, ...this.generics];
    const questions: ResearchQuestion[] = [];

    for (const temp of candidates) {
      const text = temp
        .replace(/{domain}/g, gap.domain)
        .replace(/{title}/g, gap.title)
        .replace(/{description}/g, gap.description);
      
      if (text.length < 24 || !text.endsWith("?")) continue;

      questions.push(this.mkQuestion(gap, text));
      if (questions.length >= perGap) break;
    }

    if (questions.length === 0) {
      questions.push(this.mkQuestion(gap, `What are the most important current developments in ${gap.domain}?`));
    }

    return questions;
  }

  private mkQuestion(gap: KnowledgeGap, text: string): ResearchQuestion {
    const intent = this.inferIntent(text);
    const priority = this.calculatePriority(gap.score);
    return {
      question_id: `q-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      question: text,
      domain: gap.domain,
      gap_id: gap.gap_id,
      intent,
      priority,
      breadth: gap.novelty >= 0.75 ? "wide" : "medium",
      expected_sources: this.getSources(intent),
      tags: Array.from(new Set([gap.domain, intent, ...gap.tags])),
      metadata: { gap_title: gap.title, gap_score: gap.score }
    };
  }

  private inferIntent(text: string): ResearchQuestion["intent"] {
    const lower = text.toLowerCase();
    if (lower.includes("trend") || lower.includes("latest")) return "trend_analysis";
    if (lower.includes("risk") || lower.includes("mitigation")) return "risk_assessment";
    if (lower.includes("strategy") || lower.includes("framework")) return "strategy_research";
    if (lower.includes("consensus") || lower.includes("disagree")) return "evidence_comparison";
    return "general_research";
  }

  private calculatePriority(score: number): number {
    if (score >= 0.85) return 95;
    if (score >= 0.72) return 82;
    if (score >= 0.6) return 68;
    return 55;
  }

  private getSources(intent: string): string[] {
    switch (intent) {
      case "trend_analysis": return ["news", "market_reports"];
      case "risk_assessment": return ["policy", "regulatory"];
      case "strategy_research": return ["papers", "whitepapers"];
      case "evidence_comparison": return ["multi_source", "peer_reviewed"];
      default: return ["web_search", "official_docs"];
    }
  }

  private async persist(report: QuestionReport): Promise<void> {
    await this.memory.rememberShortTerm("curiosity:last_question_report", report, ["curiosity", "question"]);
  }
}
