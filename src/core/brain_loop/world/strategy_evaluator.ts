import { knowledgeMemory } from '../../../storage/knowledge_memory.ts';
import { Scenario } from './scenario_generator.ts';
import { SimulatedOutcome } from './outcome_simulator.ts';
import { WorldStateSnapshot } from './world_model_core.ts';

/**
 * [PIXI] Evaluation Weights
 */
export interface EvaluationWeights {
  successWeight: number;
  riskWeight: number;
  durationWeight: number;
  efficiencyWeight: number;
  confidenceWeight: number;
}

const DEFAULT_WEIGHTS: EvaluationWeights = {
  successWeight: 0.42,
  riskWeight: 0.24,
  durationWeight: 0.18,
  efficiencyWeight: 0.10,
  confidenceWeight: 0.06
};

/**
 * [PIXI] Evaluated Strategy
 */
export interface EvaluatedStrategy {
  scenarioId: string;
  strategyName: string;
  score: number;
  scoreBreakdown: Record<string, number>;
  recommendation: string;
  reasoning: string[];
  metadata: Record<string, any>;
}

/**
 * [PIXI] Strategy Evaluator
 * 
 * REIFIED PIXI StrategyEvaluator.
 * Scores simulated outcomes to identify the optimal strategy.
 */
export class StrategyEvaluator {
  private weights: EvaluationWeights;

  constructor(weights?: EvaluationWeights) {
    this.weights = weights || DEFAULT_WEIGHTS;
  }

  /**
   * Evaluates multiple simulated outcomes.
   */
  public async evaluateMany(
    scenarios: Scenario[],
    outcomes: SimulatedOutcome[],
    worldState: WorldStateSnapshot
  ): Promise<EvaluatedStrategy[]> {
    const scenarioMap = new Map(scenarios.map(s => [s.scenarioId, s]));
    const results: EvaluatedStrategy[] = [];

    for (const outcome of outcomes) {
      const scenario = scenarioMap.get(outcome.scenarioId);
      if (!scenario) continue;
      results.push(await this.evaluate(scenario, outcome, worldState));
    }

    const ranked = results.sort((a, b) => b.score - a.score);
    await this.persistEvaluations(ranked, worldState);
    return ranked;
  }

  /**
   * Evaluates a single outcome with weighted scoring logic.
   */
  public async evaluate(
    scenario: Scenario,
    outcome: SimulatedOutcome,
    worldState: WorldStateSnapshot
  ): Promise<EvaluatedStrategy> {
    const durationScore = this.computeDurationComponent(outcome.predictedDurationMinutes);
    const riskScore = 1.0 - outcome.predictedRisk;
    const successScore = outcome.predictedSuccessProbability;
    const efficiencyScore = this.computeEfficiencyComponent(outcome);
    const confidenceScore = outcome.confidence;

    const weighted = (
      successScore * this.weights.successWeight +
      riskScore * this.weights.riskWeight +
      durationScore * this.weights.durationWeight +
      efficiencyScore * this.weights.efficiencyWeight +
      confidenceScore * this.weights.confidenceWeight
    );

    const adjusted = await this.applyContextAdjustments(weighted, scenario, outcome, worldState);
    const recommendation = this.getRecommendation(adjusted);

    const breakdown = {
      successComponent: parseFloat((successScore * this.weights.successWeight).toFixed(5)),
      riskComponent: parseFloat((riskScore * this.weights.riskWeight).toFixed(5)),
      durationComponent: parseFloat((durationScore * this.weights.durationWeight).toFixed(5)),
      efficiencyComponent: parseFloat((efficiencyScore * this.weights.efficiencyWeight).toFixed(5)),
      confidenceComponent: parseFloat((confidenceScore * this.weights.confidenceWeight).toFixed(5)),
      adjustedScore: parseFloat(adjusted.toFixed(5))
    };

    const reasoning = this.buildReasoning(scenario, outcome, worldState, adjusted);

    return {
      scenarioId: scenario.scenarioId,
      strategyName: scenario.strategyName,
      score: parseFloat(adjusted.toFixed(5)),
      scoreBreakdown: breakdown,
      recommendation,
      reasoning,
      metadata: { evaluatedAt: new Date().toISOString() }
    };
  }

  private computeDurationComponent(durationMinutes: number): number {
    if (durationMinutes <= 15) return 1.0;
    if (durationMinutes >= 120) return 0.15;
    return Math.max(0.15, 1.0 - (durationMinutes - 15) / 125.0);
  }

  private computeEfficiencyComponent(outcome: SimulatedOutcome): number {
    const resourcePenalty = Math.min(0.8, outcome.resourceIntensity);
    const stepCount = outcome.metrics.stepCount || 1.0;
    const stepPenalty = Math.min(0.3, stepCount * 0.02);
    return Math.max(0.1, 1.0 - resourcePenalty * 0.6 - stepPenalty);
  }

  private getRecommendation(score: number): string {
    if (score >= 0.78) return "strong_recommend";
    if (score >= 0.63) return "recommend";
    if (score >= 0.48) return "conditional";
    return "avoid";
  }

  private async applyContextAdjustments(
    baseScore: number,
    scenario: Scenario,
    outcome: SimulatedOutcome,
    worldState: WorldStateSnapshot
  ): Promise<number> {
    let score = baseScore;

    if (worldState.constraints.includes("high_stakes_domain")) {
      if (scenario.strategyName === "risk_control") score += 0.07;
      if (scenario.strategyName === "speed_optimized") score -= 0.08;
    }

    if (worldState.systemHealth !== "healthy" && scenario.strategyName === "parallel_execution") {
      score -= 0.05;
    }

    if (worldState.opportunities.includes("memory_guided_shortcut") && scenario.strategyName === "memory_guided") {
      score += 0.06;
    }

    if (outcome.predictedSuccessProbability < 0.45) {
      score -= 0.1;
    }

    const memoryPenalty = await this.computeHistoricalPenalty(scenario.strategyName);
    score -= memoryPenalty;

    return Math.min(1.0, Math.max(0.0, score));
  }

  private async computeHistoricalPenalty(strategyName: string): Promise<number> {
    const hits = await knowledgeMemory.search(`${strategyName} failure`, undefined, 3);
    if (hits.length === 0) return 0.0;
    
    // Default score assumption for relevance
    const avgScore = 0.75; 
    return Math.min(0.08, avgScore * 0.06);
  }

  private buildReasoning(
    scenario: Scenario,
    outcome: SimulatedOutcome,
    worldState: WorldStateSnapshot,
    score: number
  ): string[] {
    const reasons: string[] = [];
    reasons.push(`strategy=${scenario.strategyName}`);
    reasons.push(`score=${score.toFixed(3)}`);
    reasons.push(`success=${outcome.predictedSuccessProbability.toFixed(3)}`);
    reasons.push(`risk=${outcome.predictedRisk.toFixed(3)}`);
    reasons.push(`duration=${outcome.predictedDurationMinutes.toFixed(1)}m`);

    if (worldState.systemHealth !== "healthy") reasons.push("system_health_adjustment_applied");
    if (worldState.constraints.includes("high_stakes_domain")) reasons.push("high_stakes_safety_bias");
    if (scenario.strategyName === "memory_guided") reasons.push("memory_signal_used");
    
    return reasons;
  }

  private async persistEvaluations(evaluations: EvaluatedStrategy[], worldState: WorldStateSnapshot): Promise<void> {
    if (evaluations.length === 0) return;

    await knowledgeMemory.store({
      content: `Evaluated ${evaluations.length} strategies for ${worldState.currentApplication}. Best option: ${evaluations[0].strategyName} (${evaluations[0].score})`,
      domain: 'agent',
      importance: 0.3,
      tags: ['world_model', 'evaluation'],
      source: 'strategy_evaluator'
    });
  }
}

export const strategyEvaluator = new StrategyEvaluator();
export default strategyEvaluator;
