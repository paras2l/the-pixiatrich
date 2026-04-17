import { GoalInferenceResult } from './goal_inference.ts';
import { ConstraintAnalysisResult } from './constraint_analyzer.ts';

/**
 * [PIXI] Strategy Step
 * 
 * A pre-planning action primitive used for reasoning-level strategy.
 * REIFIED PIXI StrategyStep.
 */
export interface StrategyStep {
  id: string;
  title: string;
  intent: string;
  estimatedCost: number;
  estimatedRisk: number;
  expectedValue: number;
  dependsOn: string[];
  tags: string[];
}

/**
 * [PIXI] Strategy Option
 * 
 * One candidate strategy for objective achievement.
 * REIFIED PIXI StrategyOption.
 */
export interface StrategyOption {
  strategyId: string;
  name: string;
  style: string;
  objective: string;
  summary: string;
  confidence: number;
  speedScore: number;
  qualityScore: number;
  robustnessScore: number;
  resourceScore: number;
  riskScore: number;
  feasibility: number;
  assumptions: string[];
  tradeoffs: string[];
  steps: StrategyStep[];
  metadata: Record<string, any>;
}

/**
 * [PIXI] Strategy Generation Result
 * 
 * Collection of generated strategies with generation metadata.
 * REIFIED PIXI StrategyGenerationResult.
 */
export interface StrategyGenerationResult {
  objective: string;
  recommendedStyleHint: string;
  strategies: StrategyOption[];
  metadata: Record<string, any>;
}

/**
 * [PIXI] Strategy Generator
 * 
 * REIFIED PIXI StrategyGenerator.
 * Constructs strategy options under inferred constraints.
 */
export class StrategyGenerator {
  constructor() {}

  /**
   * Generate strategy variants and return ranked candidates.
   */
  public generate(
    inference: GoalInferenceResult,
    constraints: ConstraintAnalysisResult,
    context: any,
    worldState: any | undefined,
    maxStrategies = 6
  ): StrategyGenerationResult {
    const candidates: StrategyOption[] = [];

    candidates.push(this.buildBaseline(inference, constraints, context, worldState));
    candidates.push(this.buildCautious(inference, constraints, context, worldState));
    candidates.push(this.buildFastTrack(inference, constraints, context, worldState));
    candidates.push(this.buildResourceSaving(inference, constraints, context, worldState));
    candidates.push(this.buildExploratory(inference, constraints, context, worldState));

    if (["analysis", "planning"].includes(inference.objectiveType)) {
      candidates.push(this.buildHypothesisDriven(inference, constraints, context, worldState));
    }
    if (["delivery", "execution"].includes(inference.objectiveType)) {
      candidates.push(this.buildIncrementalDelivery(inference, constraints, context, worldState));
    }
    if (inference.objectiveType === "creative") {
      candidates.push(this.buildTwoPassCreative(inference, constraints, context, worldState));
    }

    for (const row of candidates) {
      this.adjustForConstraints(row, constraints);
      this.deriveTradeoffs(row);
      row.feasibility = this.estimateStrategyFeasibility(row, constraints);
    }

    const ranked = candidates.sort((a, b) => {
      if (b.feasibility !== a.feasibility) return b.feasibility - a.feasibility;
      if (b.robustnessScore !== a.robustnessScore) return b.robustnessScore - a.robustnessScore;
      return b.qualityScore - a.qualityScore;
    });

    const limited = ranked.slice(0, Math.max(2, maxStrategies));

    return {
      objective: inference.inferredGoal,
      recommendedStyleHint: constraints.recommendedMode,
      strategies: limited,
      metadata: {
        generatedAt: new Date().toISOString(),
        objectiveType: inference.objectiveType,
        count: limited.length
      }
    };
  }

  public summarize(result: StrategyGenerationResult): Record<string, any> {
    return {
      objective: result.objective,
      style_hint: result.recommendedStyleHint,
      strategies: result.strategies.map(row => ({
        id: row.strategyId,
        name: row.name,
        style: row.style,
        feasibility: row.feasibility,
        risk: row.riskScore,
        speed: row.speedScore
      }))
    };
  }

  private buildBaseline(inference: GoalInferenceResult, constraints: ConstraintAnalysisResult, context: any, worldState: any | undefined): StrategyOption {
    return {
      strategyId: "baseline_balanced",
      name: "Balanced Baseline",
      style: "balanced",
      objective: inference.inferredGoal,
      summary: "Standard execution with balanced emphasis on quality, speed, and robustness.",
      confidence: 0.67,
      speedScore: 0.62,
      qualityScore: 0.68,
      robustnessScore: 0.66,
      resourceScore: 0.64,
      riskScore: Math.max(0.15, constraints.riskScore * 0.95),
      feasibility: 0.0,
      assumptions: ["No extreme constraints appear beyond normal operational range."],
      tradeoffs: [],
      steps: [
        this.step("s1", "Align Objective", "Refine objective statement and acceptance criteria.", 0.18, 0.18, 0.63),
        this.step("s2", "Prepare Inputs", "Collect and validate required context and dependencies.", 0.24, 0.2, 0.68, ["s1"]),
        this.step("s3", "Execute Core Path", "Run primary workflow for objective realization.", 0.42, 0.28, 0.74, ["s2"]),
        this.step("s4", "Verify Outcome", "Check output quality and safety constraints.", 0.2, 0.19, 0.69, ["s3"]),
      ],
      metadata: {}
    };
  }

  private buildCautious(inference: GoalInferenceResult, constraints: ConstraintAnalysisResult, context: any, worldState: any | undefined): StrategyOption {
    return {
      strategyId: "cautious_guardrail",
      name: "Guardrail-First",
      style: "cautious",
      objective: inference.inferredGoal,
      summary: "Conservative strategy with explicit checkpoints and reduced blast radius.",
      confidence: 0.72,
      speedScore: 0.4,
      qualityScore: 0.73,
      robustnessScore: 0.84,
      resourceScore: 0.56,
      riskScore: Math.max(0.08, constraints.riskScore * 0.68),
      feasibility: 0.0,
      assumptions: ["Safety and correctness are higher priority than speed."],
      tradeoffs: [],
      steps: [
        this.step("s1", "Safety Precheck", "Confirm policy, permissions, and risk boundaries.", 0.19, 0.08, 0.68),
        this.step("s2", "Scenario Preview", "Simulate small-scope result before full execution.", 0.24, 0.12, 0.71, ["s1"]),
        this.step("s3", "Controlled Execution", "Execute in bounded phases with checkpoints.", 0.48, 0.17, 0.73, ["s2"]),
        this.step("s4", "Post-Execution Audit", "Verify outcome and persist audit memory.", 0.22, 0.11, 0.7, ["s3"]),
      ],
      metadata: {}
    };
  }

  private buildFastTrack(inference: GoalInferenceResult, constraints: ConstraintAnalysisResult, context: any, worldState: any | undefined): StrategyOption {
    return {
      strategyId: "fast_track",
      name: "Fast Track",
      style: "aggressive",
      objective: inference.inferredGoal,
      summary: "Speed-optimized path prioritizing rapid first-pass delivery.",
      confidence: 0.61,
      speedScore: 0.87,
      qualityScore: 0.56,
      robustnessScore: 0.49,
      resourceScore: 0.58,
      riskScore: Math.min(0.98, constraints.riskScore * 1.24),
      feasibility: 0.0,
      assumptions: ["A fast draft is acceptable and refinement can follow later."],
      tradeoffs: [],
      steps: [
        this.step("s1", "Narrow Scope", "Constrain objective to highest-value slice.", 0.11, 0.22, 0.6),
        this.step("s2", "Direct Execution", "Execute shortest viable path immediately.", 0.38, 0.38, 0.7, ["s1"]),
        this.step("s3", "Quick Validation", "Run minimal checks before delivery.", 0.12, 0.24, 0.59, ["s2"]),
      ],
      metadata: {}
    };
  }

  private buildResourceSaving(inference: GoalInferenceResult, constraints: ConstraintAnalysisResult, context: any, worldState: any | undefined): StrategyOption {
    return {
      strategyId: "resource_saving",
      name: "Resource Saver",
      style: "resource_saving",
      objective: inference.inferredGoal,
      summary: "Minimizes compute, memory, and concurrency footprint under pressure.",
      confidence: 0.66,
      speedScore: 0.52,
      qualityScore: 0.61,
      robustnessScore: 0.62,
      resourceScore: 0.87,
      riskScore: Math.max(0.12, constraints.riskScore * 0.9),
      feasibility: 0.0,
      assumptions: ["System pressure is significant and requires lean execution."],
      tradeoffs: [],
      steps: [
        this.step("s1", "Prioritize Essentials", "Drop optional branches and secondary outputs.", 0.09, 0.2, 0.61),
        this.step("s2", "Sequential Lightweight Run", "Execute minimal sequence without heavy parallelism.", 0.28, 0.22, 0.66, ["s1"]),
        this.step("s3", "Compact Result", "Return compressed but actionable output.", 0.08, 0.19, 0.58, ["s2"]),
      ],
      metadata: {}
    };
  }

  private buildExploratory(inference: GoalInferenceResult, constraints: ConstraintAnalysisResult, context: any, worldState: any | undefined): StrategyOption {
    return {
      strategyId: "exploratory_probe",
      name: "Exploratory Probe",
      style: "exploratory",
      objective: inference.inferredGoal,
      summary: "Runs an evidence-gathering probe first when objective certainty is low.",
      confidence: 0.58,
      speedScore: 0.46,
      qualityScore: 0.66,
      robustnessScore: 0.64,
      resourceScore: 0.6,
      riskScore: Math.max(0.16, constraints.riskScore * 0.92),
      feasibility: 0.0,
      assumptions: ["Additional evidence can improve downstream plan quality."],
      tradeoffs: [],
      steps: [
        this.step("s1", "Probe Context", "Gather high-signal facts to reduce ambiguity.", 0.2, 0.15, 0.69),
        this.step("s2", "Refine Objective", "Update objective framing from probe findings.", 0.11, 0.12, 0.65, ["s1"]),
        this.step("s3", "Execute Refined Path", "Run selected execution path from refined objective.", 0.35, 0.26, 0.7, ["s2"]),
      ],
      metadata: {}
    };
  }

  private buildHypothesisDriven(inference: GoalInferenceResult, constraints: ConstraintAnalysisResult, context: any, worldState: any | undefined): StrategyOption {
    return {
      strategyId: "hypothesis_driven",
      name: "Hypothesis Driven",
      style: "analysis_first",
      objective: inference.inferredGoal,
      summary: "Constructs explicit hypotheses, tests them, then commits to a final path.",
      confidence: 0.7,
      speedScore: 0.45,
      qualityScore: 0.76,
      robustnessScore: 0.74,
      resourceScore: 0.54,
      riskScore: Math.max(0.11, constraints.riskScore * 0.8),
      feasibility: 0.0,
      assumptions: ["The objective benefits from explicit comparative analysis."],
      tradeoffs: [],
      steps: [
        this.step("s1", "Define Hypotheses", "Build candidate explanations or options.", 0.2, 0.15, 0.73),
        this.step("s2", "Test Hypotheses", "Gather evidence and score options.", 0.3, 0.2, 0.75, ["s1"]),
        this.step("s3", "Commit Path", "Select best-supported path and execute.", 0.3, 0.21, 0.74, ["s2"]),
      ],
      metadata: {}
    };
  }

  private buildIncrementalDelivery(inference: GoalInferenceResult, constraints: ConstraintAnalysisResult, context: any, worldState: any | undefined): StrategyOption {
    return {
      strategyId: "incremental_delivery",
      name: "Incremental Delivery",
      style: "incremental",
      objective: inference.inferredGoal,
      summary: "Delivers value in small validated increments with fast feedback loops.",
      confidence: 0.73,
      speedScore: 0.67,
      qualityScore: 0.72,
      robustnessScore: 0.76,
      resourceScore: 0.63,
      riskScore: Math.max(0.1, constraints.riskScore * 0.78),
      feasibility: 0.0,
      assumptions: ["Frequent checkpoints reduce rework and improve reliability."],
      tradeoffs: [],
      steps: [
        this.step("s1", "Define Increment 1", "Select smallest high-value deliverable.", 0.1, 0.14, 0.69),
        this.step("s2", "Implement Increment 1", "Execute and verify first increment.", 0.26, 0.21, 0.74, ["s1"]),
        this.step("s3", "Expand Increment", "Add next slice based on validated state.", 0.28, 0.23, 0.73, ["s2"]),
        this.step("s4", "Consolidate", "Merge increments into coherent final outcome.", 0.17, 0.18, 0.71, ["s3"]),
      ],
      metadata: {}
    };
  }

  private buildTwoPassCreative(inference: GoalInferenceResult, constraints: ConstraintAnalysisResult, context: any, worldState: any | undefined): StrategyOption {
    return {
      strategyId: "creative_two_pass",
      name: "Creative Two-Pass",
      style: "draft_refine",
      objective: inference.inferredGoal,
      summary: "Creates a rapid draft first, then performs targeted refinement pass.",
      confidence: 0.71,
      speedScore: 0.65,
      qualityScore: 0.79,
      robustnessScore: 0.67,
      resourceScore: 0.58,
      riskScore: Math.max(0.12, constraints.riskScore * 0.84),
      feasibility: 0.0,
      assumptions: ["Creative quality improves with explicit refinement phase."],
      tradeoffs: [],
      steps: [
        this.step("s1", "Draft", "Generate broad creative draft quickly.", 0.24, 0.24, 0.7),
        this.step("s2", "Critique", "Identify weak sections and style issues.", 0.14, 0.16, 0.71, ["s1"]),
        this.step("s3", "Refine", "Apply focused improvements and consistency pass.", 0.27, 0.18, 0.78, ["s2"]),
      ],
      metadata: {}
    };
  }

  private adjustForConstraints(strategy: StrategyOption, constraints: ConstraintAnalysisResult): void {
    if (constraints.recommendedMode === "cautious" && ["aggressive", "exploratory"].includes(strategy.style)) {
      strategy.confidence = parseFloat(Math.max(0.1, strategy.confidence - 0.12).toFixed(4));
      strategy.riskScore = parseFloat(Math.min(0.99, strategy.riskScore + 0.09).toFixed(4));
    }
    if (constraints.recommendedMode === "aggressive" && ["aggressive", "incremental"].includes(strategy.style)) {
      strategy.confidence = parseFloat(Math.min(0.99, strategy.confidence + 0.07).toFixed(4));
      strategy.speedScore = parseFloat(Math.min(0.99, strategy.speedScore + 0.06).toFixed(4));
    }
    if (constraints.recommendedMode === "resource_saving" && strategy.style === "resource_saving") {
      strategy.confidence = parseFloat(Math.min(0.99, strategy.confidence + 0.08).toFixed(4));
      strategy.resourceScore = parseFloat(Math.min(0.99, strategy.resourceScore + 0.07).toFixed(4));
    }

    if (constraints.timePressure > 0.8) {
      strategy.speedScore = parseFloat(Math.min(0.99, strategy.speedScore + 0.05).toFixed(4));
    }
    if (constraints.riskScore > 0.75) {
      strategy.robustnessScore = parseFloat(Math.min(0.99, strategy.robustnessScore + 0.04).toFixed(4));
    }
    if (constraints.resourcePressure > 0.75) {
      strategy.resourceScore = parseFloat(Math.min(0.99, strategy.resourceScore + 0.06).toFixed(4));
    }
  }

  private deriveTradeoffs(strategy: StrategyOption): void {
    const tradeoffs: string[] = [];
    if (strategy.speedScore > strategy.qualityScore + 0.18) {
      tradeoffs.push("Prioritizes speed over deep quality checks.");
    }
    if (strategy.robustnessScore > strategy.speedScore + 0.2) {
      tradeoffs.push("Adds checkpoint overhead for reliability.");
    }
    if (strategy.resourceScore > 0.8 && strategy.qualityScore < 0.7) {
      tradeoffs.push("Resource efficiency may constrain output richness.");
    }
    if (strategy.riskScore > 0.7) {
      tradeoffs.push("Risk profile is elevated and may require approvals.");
    }
    strategy.tradeoffs = tradeoffs.slice(0, 4);
  }

  private estimateStrategyFeasibility(strategy: StrategyOption, constraints: ConstraintAnalysisResult): number {
    let score = (
      strategy.confidence * 0.18
      + strategy.qualityScore * 0.2
      + strategy.robustnessScore * 0.2
      + strategy.speedScore * 0.14
      + strategy.resourceScore * 0.12
      + (1.0 - strategy.riskScore) * 0.16
    );
    score -= Math.max(0.0, constraints.riskScore - strategy.robustnessScore) * 0.08;
    score -= Math.max(0.0, constraints.resourcePressure - strategy.resourceScore) * 0.07;
    if (constraints.hardConstraints.length > 0) {
      score -= 0.05 + Math.min(0.15, constraints.hardConstraints.length * 0.03);
    }
    return parseFloat(Math.min(0.99, Math.max(0.01, score)).toFixed(4));
  }

  private step(
    sid: string,
    title: string,
    intent: string,
    cost: number,
    risk: number,
    value: number,
    dependsOn: string[] = []
  ): StrategyStep {
    return {
      id: sid,
      title,
      intent,
      estimatedCost: parseFloat(cost.toFixed(4)),
      estimatedRisk: parseFloat(risk.toFixed(4)),
      expectedValue: parseFloat(value.toFixed(4)),
      dependsOn,
      tags: []
    };
  }
}

export const strategyGenerator = new StrategyGenerator();
export default strategyGenerator;
