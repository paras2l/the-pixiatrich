import { ContextSnapshot } from '../../contracts/domain_contracts.ts';

/**
 * [PIXI] Goal Hypothesis
 * 
 * One candidate interpretation for the user's real objective.
 * REIFIED PIXI GoalHypothesis.
 */
export interface GoalHypothesis {
  label: string;
  objective: string;
  confidence: number;
  objectiveType: string;
  horizon: string;
  urgency: number;
  rationale: string[];
  entities: Record<string, string[]>;
  assumptions: string[];
}

/**
 * [PIXI] Goal Inference Result
 * 
 * Structured output consumed by downstream reasoning modules.
 * REIFIED PIXI GoalInferenceResult.
 */
export interface GoalInferenceResult {
  inferredGoal: string;
  objectiveType: string;
  horizon: string;
  urgency: number;
  confidence: number;
  hypotheses: GoalHypothesis[];
  entities: Record<string, string[]>;
  clarifyingQuestions: string[];
  metadata: Record<string, any>;
}

/**
 * [PIXI] Goal Inference Engine
 * 
 * REIFIED PIXI GoalInferenceEngine.
 * Infers the true objective behind user instructions and runtime context.
 */
export class GoalInferenceEngine {
  private static readonly TIME_WORDS: Record<string, number> = {
    "immediately": 0.95,
    "urgent": 0.95,
    "asap": 0.92,
    "now": 0.9,
    "today": 0.8,
    "tonight": 0.82,
    "tomorrow": 0.72,
    "later": 0.45,
    "eventually": 0.3,
    "someday": 0.2,
  };

  private static readonly DOMAIN_PATTERNS: [RegExp, string, string][] = [
    [/\b(video|youtube|script|voiceover|thumbnail|render)\b/i, "creative_production", "creative"],
    [/\b(code|build|refactor|debug|project|deploy|test)\b/i, "software_delivery", "delivery"],
    [/\b(market|stock|crypto|trade|analysis|setup)\b/i, "market_analysis", "analysis"],
    [/\b(research|compare|study|investigate|summarize)\b/i, "knowledge_discovery", "analysis"],
    [/\b(automate|workflow|pipeline|orchestrate|schedule)\b/i, "workflow_orchestration", "execution"],
    [/\b(message|email|reply|send|notify)\b/i, "communication", "execution"],
    [/\b(open|launch|close|click|type|search)\b/i, "device_control", "execution"],
  ];

  private static readonly ENTITY_PATTERNS: Record<string, RegExp> = {
    "applications": /\b(vscode|chrome|edge|whatsapp|telegram|tradingview|mt5|notion)\b/gi,
    "assets": /\b([A-Z]{2,6}USDT|[A-Z]{2,6}\/[A-Z]{2,6}|BTC|ETH|SOL|AAPL|TSLA)\b/gi,
    "artifacts": /\b(report|dashboard|summary|script|video|plan|checklist|brief)\b/gi,
    "actions": /\b(open|launch|build|research|analyze|create|send|automate|summarize)\b/gi,
  };

  constructor() {}

  /**
   * Infer objective intent from text + context + runtime signals.
   */
  public async infer(
    userText: string,
    context: ContextSnapshot,
    queuedGoals: any[] = [],
    worldSignals: Record<string, any> = {}
  ): Promise<GoalInferenceResult> {
    const clean = this.normalize(userText);
    
    const domainHypotheses = this.buildDomainHypotheses(clean, context);
    const contextHypotheses = this.buildContextHypotheses(clean, context);
    const queueHypotheses = this.buildQueueHypotheses(queuedGoals, context);

    let candidates = [...domainHypotheses, ...contextHypotheses, ...queueHypotheses];
    if (candidates.length === 0) {
      candidates.push(this.fallbackHypothesis(clean, context));
    }

    const urgencyBase = this.inferUrgency(clean, context, worldSignals);
    for (const item of candidates) {
      item.urgency = parseFloat(Math.max(item.urgency, urgencyBase * 0.85).toFixed(4));
      item.confidence = parseFloat(Math.min(0.99, item.confidence + urgencyBase * 0.05).toFixed(4));
    }

    const ranked = candidates.sort((a, b) => {
      if (b.confidence !== a.confidence) return b.confidence - a.confidence;
      return b.urgency - a.urgency;
    });

    const best = ranked[0];
    const entities = this.extractEntities(clean);
    const clarifiers = this.buildClarifiers(best, clean, entities);

    return {
      inferredGoal: best.objective,
      objectiveType: best.objectiveType,
      horizon: best.horizon,
      urgency: best.urgency,
      confidence: best.confidence,
      hypotheses: ranked,
      entities,
      clarifyingQuestions: clarifiers,
      metadata: {
        generatedAt: new Date().toISOString(),
        candidateCount: ranked.length,
        inputText: clean
      }
    };
  }

  /**
   * Infer objective when no direct command text exists.
   */
  public async inferFromSignals(context: ContextSnapshot, worldSignals: Record<string, any> = {}): Promise<GoalInferenceResult> {
    const synthesized = this.synthesizeTextFromContext(context, worldSignals);
    return this.infer(synthesized, context, [], worldSignals);
  }

  public summarize(result: GoalInferenceResult): Record<string, any> {
    return {
      goal: result.inferredGoal,
      type: result.objectiveType,
      horizon: result.horizon,
      urgency: result.urgency,
      confidence: result.confidence,
      hypotheses: result.hypotheses.slice(0, 4).map(h => ({
        label: h.label,
        objective: h.objective,
        confidence: h.confidence
      }))
    };
  }

  private buildDomainHypotheses(text: string, context: ContextSnapshot): GoalHypothesis[] {
    const out: GoalHypothesis[] = [];
    for (const [pattern, label, objectiveType] of GoalInferenceEngine.DOMAIN_PATTERNS) {
      if (!pattern.test(text)) continue;

      const horizon = this.inferHorizon(text, objectiveType);
      const objective = this.buildObjectiveText(label, text);
      
      out.push({
        label,
        objective,
        confidence: this.baseConfidenceFor(label),
        objectiveType,
        horizon,
        urgency: 0.55,
        rationale: [`domain_match:${label}`, `pattern:${pattern.source}`],
        entities: this.extractEntities(text),
        assumptions: [`Objective requires ${label.replace(/_/g, ' ')} capabilities.`]
      });
    }

    const app = (context.currentApplication || "").toLowerCase();
    if (app.includes('trading') && !out.some(h => h.label === 'market_analysis')) {
      out.push({
        label: "market_analysis",
        objective: "Generate a market analysis brief and identify actionable signals.",
        confidence: 0.71,
        objectiveType: "analysis",
        horizon: "short_term",
        urgency: 0.66,
        rationale: ["foreground_app:trading"],
        entities: {},
        assumptions: []
      });
    }
    return out;
  }

  private buildContextHypotheses(text: string, context: ContextSnapshot): GoalHypothesis[] {
    const out: GoalHypothesis[] = [];
    const activity = (context.userActivity || "unknown").toLowerCase();

    if (["development", "coding"].includes(activity)) {
      out.push({
        label: "software_delivery",
        objective: "Deliver implementation progress for the active software objective.",
        confidence: 0.62,
        objectiveType: "delivery",
        horizon: "short_term",
        urgency: 0.58,
        rationale: ["activity:development"],
        entities: {},
        assumptions: []
      });
    }

    if (["research", "analysis"].includes(activity)) {
      out.push({
        label: "knowledge_discovery",
        objective: "Synthesize research findings and extract practical next actions.",
        confidence: 0.6,
        objectiveType: "analysis",
        horizon: "short_term",
        urgency: 0.52,
        rationale: ["activity:research"],
        entities: {},
        assumptions: []
      });
    }

    if (text.trim() === "") {
      out.push(this.fallbackHypothesis(text, context));
    }
    return out;
  }

  private buildQueueHypotheses(queuedGoals: any[], context: ContextSnapshot): GoalHypothesis[] {
    const out: GoalHypothesis[] = [];
    if (!queuedGoals || queuedGoals.length === 0) return out;

    const nextGoal = queuedGoals[0];
    const goalText = this.normalize(String(nextGoal.text || ""));
    if (!goalText) return out;

    out.push({
      label: "queued_goal_execution",
      objective: `Advance queued objective: ${goalText}`,
      confidence: 0.69,
      objectiveType: "execution",
      horizon: "short_term",
      urgency: 0.61,
      rationale: ["queued_goal_present"],
      entities: {},
      assumptions: ["Queued goals represent explicit user priorities."]
    });

    if (queuedGoals.length > 1) {
      out.push({
        label: "queue_optimization",
        objective: "Optimize the order of queued goals to maximize value under constraints.",
        confidence: 0.52,
        objectiveType: "planning",
        horizon: "mid_term",
        urgency: 0.45,
        rationale: ["multiple_queued_goals"],
        entities: {},
        assumptions: []
      });
    }
    return out;
  }

  private fallbackHypothesis(text: string, context: ContextSnapshot): GoalHypothesis {
    const objective = text ? text : "Provide general assistance aligned to current context.";
    return {
      label: "general_assistance",
      objective: `Support the user with the objective: ${objective}`,
      confidence: 0.48,
      objectiveType: "execution",
      horizon: "short_term",
      urgency: 0.4,
      rationale: ["fallback_inference"],
      entities: {},
      assumptions: []
    };
  }

  private inferUrgency(text: string, context: ContextSnapshot, worldSignals: Record<string, any>): number {
    let score = 0.35;
    const lower = text.toLowerCase();

    for (const [token, weight] of Object.entries(GoalInferenceEngine.TIME_WORDS)) {
      if (lower.includes(token)) {
        score = Math.max(score, weight);
      }
    }

    const tod = (context.timeOfDay || "").toLowerCase();
    if (["morning", "afternoon"].includes(tod)) score += 0.03;

    if (worldSignals.high_stakes_domain) score += 0.08;
    if (worldSignals.deadline_detected) score += 0.15;
    if (["degraded", "critical"].includes(worldSignals.system_health)) score += 0.05;

    return parseFloat(Math.min(0.98, Math.max(0.1, score)).toFixed(4));
  }

  private inferHorizon(text: string, objectiveType: string): string {
    const lower = text.toLowerCase();
    const immediateKeywords = ["today", "now", "immediately", "asap", "quick"];
    const shortTermKeywords = ["this week", "soon", "later", "tonight"];
    const longTermKeywords = ["roadmap", "quarter", "long term", "future"];

    if (immediateKeywords.some(k => lower.includes(k))) return "immediate";
    if (shortTermKeywords.some(k => lower.includes(k))) return "short_term";
    if (longTermKeywords.some(k => lower.includes(k))) return "long_term";

    if (["planning", "analysis"].includes(objectiveType)) return "short_term";
    return "immediate";
  }

  private buildObjectiveText(label: string, rawText: string): string {
    const clean = rawText.trim();
    switch (label) {
      case "software_delivery":
        return `Translate request into implementable software tasks and deliver validated progress: ${clean}`;
      case "creative_production":
        return `Produce creative assets and narrative outputs aligned with the request: ${clean}`;
      case "market_analysis":
        return `Analyze current market context and produce a risk-aware insight brief for: ${clean}`;
      case "workflow_orchestration":
        return `Design and execute an automation workflow for: ${clean}`;
      case "communication":
        return `Prepare and execute communication outcome requested by user: ${clean}`;
      default:
        return `Execute the user objective effectively: ${clean}`;
    }
  }

  private extractEntities(text: string): Record<string, string[]> {
    const out: Record<string, string[]> = {};
    for (const [key, pattern] of Object.entries(GoalInferenceEngine.ENTITY_PATTERNS)) {
      const matches = text.match(pattern);
      if (matches) {
        const normalized = Array.from(new Set(matches.map(m => m.trim()))).sort();
        if (normalized.length > 0) out[key] = normalized;
      }
    }
    return out;
  }

  private buildClarifiers(best: GoalHypothesis, text: string, entities: Record<string, string[]>): string[] {
    const questions: string[] = [];
    if (best.confidence < 0.6) {
      questions.push("What is the single highest-priority outcome you want first?");
    }
    if (!entities.artifacts && ["delivery", "analysis", "creative"].includes(best.objectiveType)) {
      questions.push("What output format do you want (report, checklist, code patch, or summary)?");
    }
    if (["short_term", "long_term"].includes(best.horizon) && !text.toLowerCase().includes("immediate")) {
      questions.push("Do you want a quick draft now or a deeper multi-step execution?");
    }
    return questions.slice(0, 3);
  }

  private baseConfidenceFor(label: string): number {
    const table: Record<string, number> = {
      "software_delivery": 0.74,
      "creative_production": 0.72,
      "market_analysis": 0.75,
      "knowledge_discovery": 0.68,
      "workflow_orchestration": 0.7,
      "communication": 0.65,
      "device_control": 0.63,
    };
    return table[label] || 0.58;
  }

  private normalize(text: string): string {
    return text.trim().replace(/\s+/g, ' ');
  }

  private synthesizeTextFromContext(context: ContextSnapshot, worldSignals: Record<string, any>): string {
    const app = context.currentApplication || "unknown";
    const activity = context.userActivity || "unknown";
    const urgency = worldSignals.deadline_detected ? "high" : "normal";
    return `Context-driven objective for app=${app} activity=${activity} urgency=${urgency}`;
  }
}

export const goalInferenceEngine = new GoalInferenceEngine();
export default goalInferenceEngine;
