import { GoalInferenceResult } from './goal_inference.ts';
import { ConstraintAnalysisResult } from './constraint_analyzer.ts';
import { StrategyGenerationResult, StrategyOption } from './strategy_generator.ts';
import { SimulationCore } from '../simulation/simulation_core.ts';
import { SimulationResult } from '../simulation/types.ts';

/**
 * [PIXI] Strategy Score
 * 
 * Detailed scoring row for one strategy candidate.
 * REIFIED PIXI StrategyScore.
 */
export interface StrategyScore {
  strategyId: string;
  name: string;
  total: number;
  qualityComponent: number;
  speedComponent: number;
  riskComponent: number;
  resourceComponent: number;
  robustnessComponent: number;
  alignmentComponent: number;
  penalties: string[];
  bonuses: string[];
}

/**
 * [PIXI] Reasoning Decision
 * 
 * Selected decision output consumed by the planning system.
 * REIFIED PIXI ReasoningDecision.
 */
export interface ReasoningDecision {
  selectedStrategyId: string;
  selectedStrategyName: string;
  selectedStyle: string;
  objective: string;
  planningGoal: string;
  confidence: number;
  scores: StrategyScore[];
  alternatives: any[];
  rationale: string[];
  decisionTrace: string[];
  simulationResults?: SimulationResult[];
  metadata: Record<string, any>;
}

/**
 * [PIXI] Reasoning Decision Engine
 * 
 * REIFIED PIXI ReasoningDecisionEngine.
 * Evaluates strategy candidates and selects the best option.
 */
export class ReasoningDecisionEngine {
  private simulationCore: SimulationCore;

  constructor() {
    this.simulationCore = new SimulationCore();
  }

  /**
   * Score candidates and produce final reasoning decision.
   */
  public async decide(
    inference: GoalInferenceResult,
    constraints: ConstraintAnalysisResult,
    strategies: StrategyGenerationResult,
    context: any,
    worldState: any | undefined
  ): Promise<ReasoningDecision> {
    const scored = strategies.strategies.map(item => this.scoreStrategy(item, inference, constraints));
    const ranked = scored.sort((a, b) => b.total - a.total);

    let selectedScore = ranked.length > 0 ? ranked[0] : this.fallbackScore(inference);
    let simulationResults: SimulationResult[] | undefined = undefined;

    // Trigger simulation if confidence is low or top strategies are close
    const scoreGap = (ranked.length > 1) ? (ranked[0].total - ranked[1].total) : 1.0;
    const baseConfidence = this.decisionConfidence(selectedScore, inference, constraints);

    if (strategies.strategies.length > 0 && (baseConfidence < 0.7 || scoreGap < 0.05)) {
      try {
        // Only simulate top candidates to save budget
        const topCandidates = strategies.strategies.filter(s => 
          ranked.slice(0, 3).some(r => r.strategyId === s.strategyId)
        );
        
        simulationResults = await this.simulationCore.simulate(topCandidates, worldState || {}, context);
        
        // Refine selection based on simulation results
        const bestSim = simulationResults.sort((a, b) => {
          const scoreA = (a.predictions.expectedOutcomeValue * a.predictions.overallConfidence) / (1 + a.risks.totalRisk);
          const scoreB = (b.predictions.expectedOutcomeValue * b.predictions.overallConfidence) / (1 + b.risks.totalRisk);
          return scoreB - scoreA;
        })[0];

        if (bestSim.strategyId !== selectedScore.strategyId) {
          const newSelected = ranked.find(r => r.strategyId === bestSim.strategyId);
          if (newSelected) {
            selectedScore = newSelected;
          }
        }
      } catch (err) {
        console.warn("[PIXI] Simulation failed, falling back to heuristic decision:", err);
      }
    }

    const selectedStrategy = this.resolveStrategy(selectedScore.strategyId, strategies.strategies);

    const planningGoal = this.composePlanningGoal(inference, constraints, selectedStrategy);
    const alternatives = this.buildAlternatives(ranked);
    const rationale = this.buildRationale(selectedScore, selectedStrategy, inference, constraints, simulationResults);
    const trace = this.buildTrace(ranked, selectedScore, constraints);

    const confidence = this.decisionConfidence(selectedScore, inference, constraints, simulationResults);

    return {
      selectedStrategyId: selectedScore.strategyId,
      selectedStrategyName: selectedScore.name,
      selectedStyle: selectedStrategy ? selectedStrategy.style : "balanced",
      objective: inference.inferredGoal,
      planningGoal: planningGoal,
      confidence: confidence,
      scores: ranked,
      alternatives: alternatives,
      rationale: rationale,
      decisionTrace: trace,
      simulationResults: simulationResults,
      metadata: {
        generatedAt: new Date().toISOString(),
        objectiveType: inference.objectiveType,
        modeHint: constraints.recommendedMode,
        simulated: simulationResults !== undefined
      }
    };
  }

  public summarize(decision: ReasoningDecision): Record<string, any> {
    return {
      selected_strategy: decision.selectedStrategyName,
      style: decision.selectedStyle,
      planning_goal: decision.planningGoal,
      confidence: decision.confidence,
      alternatives: decision.alternatives,
      top_score: decision.scores.length > 0 ? decision.scores[0].total : 0.0
    };
  }

  private scoreStrategy(
    strategy: StrategyOption,
    inference: GoalInferenceResult,
    constraints: ConstraintAnalysisResult
  ): StrategyScore {
    const quality = strategy.qualityScore * 0.23;
    const speed = strategy.speedScore * this.speedWeight(inference, constraints);
    const risk = (1.0 - strategy.riskScore) * 0.22;
    const resource = strategy.resourceScore * this.resourceWeight(constraints);
    const robustness = strategy.robustnessScore * 0.18;
    const alignment = this.alignmentScore(strategy, inference, constraints) * 0.17;

    let total = quality + speed + risk + resource + robustness + alignment;
    const penalties: string[] = [];
    const bonuses: string[] = [];

    if (strategy.riskScore > constraints.riskScore + 0.2) {
      total -= 0.08;
      penalties.push("risk_above_profile");
    }
    if (constraints.recommendedMode === "cautious" && ["aggressive", "exploratory"].includes(strategy.style)) {
      total -= 0.07;
      penalties.push("mode_mismatch_cautious");
    }
    if (constraints.recommendedMode === "resource_saving" && strategy.resourceScore < 0.65) {
      total -= 0.05;
      penalties.push("resource_underfit");
    }
    if (constraints.timePressure > 0.8 && strategy.speedScore < 0.55) {
      total -= 0.05;
      penalties.push("insufficient_speed_for_deadline");
    }

    if (strategy.style === constraints.recommendedMode) {
      total += 0.06;
      bonuses.push("mode_alignment_bonus");
    }
    if (strategy.robustnessScore > 0.75 && constraints.riskScore > 0.65) {
      total += 0.04;
      bonuses.push("robustness_under_risk_bonus");
    }
    if (strategy.speedScore > 0.75 && constraints.timePressure > 0.7) {
      total += 0.03;
      bonuses.push("deadline_speed_bonus");
    }
    if (strategy.resourceScore > 0.78 && constraints.resourcePressure > 0.72) {
      total += 0.03;
      bonuses.push("resource_efficiency_bonus");
    }

    total = parseFloat(Math.min(0.99, Math.max(0.01, total)).toFixed(5));
    return {
      strategyId: strategy.strategyId,
      name: strategy.name,
      total,
      qualityComponent: parseFloat(quality.toFixed(5)),
      speedComponent: parseFloat(speed.toFixed(5)),
      riskComponent: parseFloat(risk.toFixed(5)),
      resourceComponent: parseFloat(resource.toFixed(5)),
      robustnessComponent: parseFloat(robustness.toFixed(5)),
      alignmentComponent: parseFloat(alignment.toFixed(5)),
      penalties,
      bonuses
    };
  }

  private speedWeight(inference: GoalInferenceResult, constraints: ConstraintAnalysisResult): number {
    let weight = 0.1;
    weight += inference.urgency * 0.08;
    weight += constraints.timePressure * 0.05;
    return Math.min(0.25, Math.max(0.08, weight));
  }

  private resourceWeight(constraints: ConstraintAnalysisResult): number {
    let weight = 0.1;
    if (constraints.resourcePressure > 0.7) weight += 0.05;
    if (constraints.recommendedMode === "resource_saving") weight += 0.04;
    return Math.min(0.2, Math.max(0.08, weight));
  }

  private alignmentScore(
    strategy: StrategyOption,
    inference: GoalInferenceResult,
    constraints: ConstraintAnalysisResult
  ): number {
    let score = 0.58;
    if (["analysis", "planning"].includes(inference.objectiveType) && ["analysis_first", "cautious", "balanced"].includes(strategy.style)) {
      score += 0.13;
    }
    if (["delivery", "execution"].includes(inference.objectiveType) && ["incremental", "balanced", "aggressive"].includes(strategy.style)) {
      score += 0.12;
    }
    if (inference.objectiveType === "creative" && ["draft_refine", "balanced"].includes(strategy.style)) {
      score += 0.14;
    }
    if (constraints.recommendedMode === strategy.style) {
      score += 0.12;
    }
    return Math.min(0.99, Math.max(0.1, score));
  }

  private resolveStrategy(strategyId: string, rows: StrategyOption[]): StrategyOption | undefined {
    return rows.find(r => r.strategyId === strategyId);
  }

  private composePlanningGoal(
    inference: GoalInferenceResult,
    constraints: ConstraintAnalysisResult,
    strategy: StrategyOption | undefined
  ): string {
    const style = strategy ? strategy.style : constraints.recommendedMode;
    const hint = `[reasoning_style=${style}; urgency=${inference.urgency}; feasibility=${constraints.overallFeasibility}]`;
    return `${inference.inferredGoal} ${hint}`.trim();
  }

  private buildAlternatives(ranked: StrategyScore[]): any[] {
    return ranked.slice(1, 4).map(row => ({
      strategy_id: row.strategyId,
      name: row.name,
      score: row.total,
      penalties: row.penalties,
      bonuses: row.bonuses,
    }));
  }

  private buildRationale(
    selected: StrategyScore,
    selectedStrategy: StrategyOption | undefined,
    inference: GoalInferenceResult,
    constraints: ConstraintAnalysisResult,
    simulationResults?: SimulationResult[]
  ): string[] {
    const reasons: string[] = [];
    reasons.push(`Selected ${selected.name} with score=${selected.total.toFixed(4)}.`);
    reasons.push(
      "Component profile: " +
      `quality=${selected.qualityComponent.toFixed(3)}, speed=${selected.speedComponent.toFixed(3)}, ` +
      `risk=${selected.riskComponent.toFixed(3)}, resource=${selected.resourceComponent.toFixed(3)}.`
    );
    reasons.push(
      `Objective type=${inference.objectiveType}, urgency=${inference.urgency}, mode=${constraints.recommendedMode}.`
    );

    if (simulationResults) {
      const bestSim = simulationResults.find(s => s.strategyId === selected.strategyId);
      if (bestSim) {
        reasons.push(`Validated via predictive simulation (conf=${bestSim.predictions.overallConfidence.toFixed(2)}).`);
        if (bestSim.risks.criticalRisks.length > 0) {
          reasons.push(`Identified ${bestSim.risks.criticalRisks.length} mitigated risks: ${bestSim.risks.criticalRisks[0].riskName}.`);
        }
      }
    }

    if (selected.bonuses.length > 0) {
      reasons.push("Bonuses: " + selected.bonuses.join(", "));
    }
    if (selected.penalties.length > 0) {
      reasons.push("Penalties accepted: " + selected.penalties.join(", "));
    }
    if (selectedStrategy && selectedStrategy.tradeoffs.length > 0) {
      reasons.push("Tradeoffs: " + selectedStrategy.tradeoffs.slice(0, 2).join("; "));
    }
    return reasons.slice(0, 6);
  }

  private buildTrace(ranked: StrategyScore[], selected: StrategyScore, constraints: ConstraintAnalysisResult): string[] {
    const trace = [
      `mode_hint=${constraints.recommendedMode}`,
      `risk=${constraints.riskScore}`,
      `time_pressure=${constraints.timePressure}`,
      `resource_pressure=${constraints.resourcePressure}`,
      `selected=${selected.strategyId}`,
    ];
    if (ranked.length > 0) {
      trace.push("ranking=" + ranked.slice(0, 5).map(r => `${r.strategyId}:${r.total.toFixed(3)}`).join(","));
    }
    return trace;
  }

  private decisionConfidence(
    selected: StrategyScore,
    inference: GoalInferenceResult,
    constraints: ConstraintAnalysisResult,
    simulationResults?: SimulationResult[]
  ): number {
    let confidence = 0.45;
    confidence += selected.total * 0.35;
    confidence += inference.confidence * 0.2;
    confidence += Math.max(0.0, 0.25 - constraints.riskScore) * 0.2;

    if (simulationResults) {
      const bestSim = simulationResults.find(s => s.strategyId === selected.strategyId);
      if (bestSim) {
        // Boost confidence if simulation confirms outcome
        confidence += (bestSim.predictions.overallConfidence * 0.1);
      }
    }

    return parseFloat(Math.min(0.99, Math.max(0.05, confidence)).toFixed(4));
  }

  private fallbackScore(inference: GoalInferenceResult): StrategyScore {
    return {
      strategyId: "fallback",
      name: "Fallback Balanced",
      total: parseFloat(Math.max(0.2, inference.confidence * 0.5).toFixed(5)),
      qualityComponent: 0.1,
      speedComponent: 0.08,
      riskComponent: 0.1,
      resourceComponent: 0.07,
      robustnessComponent: 0.09,
      alignmentComponent: 0.1,
      penalties: ["no_strategy_candidates"],
      bonuses: []
    };
  }
}

export const reasoningDecisionEngine = new ReasoningDecisionEngine();
export default reasoningDecisionEngine;
