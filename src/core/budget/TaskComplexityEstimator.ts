import { MemorySystem } from '../memory/MemorySystem';

/**
 * [PIXI] Task Complexity Analysis Result
 */
export interface TaskProfile {
  task_id: string;
  complexity_score: number; // 0.0 to 1.0
  difficulty_category: "trivial" | "simple" | "moderate" | "complex" | "expert";
  estimated_tokens: number;
  has_external_dependencies: boolean;
  has_research_requirements: boolean;
  has_code_generation: boolean;
  decision_branches: number;
  uncertainty_level: number; // 0.0 to 1.0
  reasoning_intensity: number; // 0.0 to 1.0
  estimated_time_seconds: number;
  confidence: number; // 0.0 to 1.0
  metadata: Record<string, any>;
}

export class TaskComplexityEstimator {
  private complexityPatterns = {
    trivial: { keywords: ["hello", "simple", "basic", "trivial", "easy"], score: 0.05 },
    simple: { keywords: ["basic", "standard", "common", "straightforward"], score: 0.2 },
    moderate: { keywords: ["complex", "analyze", "combine", "integrate", "optimize"], score: 0.5 },
    complex: { keywords: ["architecture", "design", "novel", "research", "multi-step"], score: 0.75 },
    expert: { keywords: ["cutting-edge", "breakthrough", "autonomous", "self-improving"], score: 0.95 },
  };

  constructor(private memory: MemorySystem) {}

  public estimate(taskDescription: string): TaskProfile {
    const taskId = `task_${Math.floor(Math.random() * 1000000).toString().padStart(6, '0')}`;
    const lower = taskDescription.toLowerCase();

    // 1. Token Estimation
    const tokens = taskDescription.split(/\s+/).length;
    const estimatedTokens = Math.floor(tokens * 1.3);

    // 2. Feature Detection
    const hasExternal = this.hasKeywords(lower, ["api", "external", "download", "fetch", "query", "integration"]);
    const hasResearch = this.hasKeywords(lower, ["research", "find", "investigate", "explore", "analyze", "summarize"]);
    const hasCode = this.hasKeywords(lower, ["code", "function", "class", "implementation", "algorithm", "library"]);
    
    // 3. Structural Analysis
    const branches = this.countDecisionBranches(lower);
    const uncertainty = this.estimateUncertainty(lower);
    const reasoning = this.estimateReasoningIntensity(lower);

    // 4. Scoring Heuristics (PIXI Reification)
    let baseScore = 0.0;
    for (const [cat, patterns] of Object.entries(this.complexityPatterns)) {
      if (patterns.keywords.some(kw => lower.includes(kw))) {
        baseScore = Math.max(baseScore, patterns.score);
      }
    }

    if (estimatedTokens > 1500) baseScore += 0.2;
    else if (estimatedTokens < 50) baseScore = Math.min(baseScore, 0.1);

    // Score Adjustments
    let score = baseScore;
    if (hasExternal) score += 0.15;
    if (hasResearch) score += 0.1;
    if (hasCode) score += 0.12;
    score += Math.min(0.2, Math.max(0, branches - 1) * 0.05);
    score += uncertainty * 0.1;
    score += reasoning * 0.15;

    score = Math.max(0.0, Math.min(1.0, score));

    // 5. Categorization
    const category = this.categorize(score);
    const timeEstimate = Math.floor(score * 300) + (branches * 20) + (hasResearch ? 120 : 0);
    const confidence = this.computeConfidence(taskDescription.length, true, baseScore < 0.5 || baseScore > 0.8);

    const profile: TaskProfile = {
      task_id: taskId,
      complexity_score: score,
      difficulty_category: category as any,
      estimated_tokens: estimatedTokens,
      has_external_dependencies: hasExternal,
      has_research_requirements: hasResearch,
      has_code_generation: hasCode,
      decision_branches: branches,
      uncertainty_level: uncertainty,
      reasoning_intensity: reasoning,
      estimated_time_seconds: timeEstimate,
      confidence: confidence,
      metadata: { analyzed_at: new Date().toISOString() }
    };

    this.storeProfile(profile);
    return profile;
  }

  private hasKeywords(text: string, keywords: string[]): boolean {
    return keywords.some(kw => text.includes(kw));
  }

  private countDecisionBranches(text: string): number {
    const conditionals = (text.match(/\b(if|then|else|case|when)\b/g) || []).length;
    const options = (text.match(/\b(or|alternatively|either)\b/g) || []).length;
    return Math.max(1, conditionals + Math.floor(options / 2));
  }

  private estimateUncertainty(text: string): number {
    const words = ["maybe", "possibly", "uncertain", "ambiguous", "trade-off", "balance", "consider", "evaluate"];
    const count = words.filter(w => text.includes(w)).length;
    return Math.min(0.9, count * 0.15);
  }

  private estimateReasoningIntensity(text: string): number {
    const words = ["explain", "reason", "justify", "analyze", "evaluate", "compare", "contrast", "synthesize", "critical"];
    const count = words.filter(w => text.includes(w)).length;
    return Math.min(0.95, count * 0.2);
  }

  private categorize(score: number): string {
    if (score < 0.1) return "trivial";
    if (score < 0.3) return "simple";
    if (score < 0.6) return "moderate";
    if (score < 0.8) return "complex";
    return "expert";
  }

  private computeConfidence(len: number, hasContext: boolean, patternMatch: boolean): number {
    let conf = 0.7;
    if (len > 200) conf += 0.15;
    else if (len < 50) conf -= 0.1;
    if (hasContext) conf += 0.1;
    if (patternMatch) conf += 0.05;
    return Math.min(0.95, Math.max(0.3, conf));
  }

  private async storeProfile(profile: TaskProfile): Promise<void> {
    await this.memory.rememberLongTerm(`task_profile:${profile.task_id}`, profile, ["task", "complexity", "profile"]);
  }
}
