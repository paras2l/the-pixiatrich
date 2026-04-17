import { v4 as uuidv4 } from 'uuid';
import { 
  OutcomePrediction, 
  Scenario, 
  ScenarioType 
} from './types';

/**
 * OutcomePredictor - Predicts potential outcomes of strategies across different scenarios.
 * SOVEREIGN PIXI Logic.
 */
export class OutcomePredictor {
  /**
   * Predict outcomes for a strategy across scenarios.
   */
  public predictOutcomes(
    strategyId: string,
    strategy: Record<string, any>,
    simulationOutcomes: any,
    scenarios: Scenario[]
  ): {
    strategyId: string;
    individualPredictions: OutcomePrediction[];
    overallSuccessRate: number;
    expectedOutcomeValue: number;
    expectedTimeDays: number;
    overallConfidence: number;
    bestCase: number;
    worstCase: number;
    mostLikely: number;
  } {
    const predictions: OutcomePrediction[] = [];
    const scenarioResults = simulationOutcomes.scenarioResults || [];

    for (const scenarioResult of scenarioResults) {
      const scenario = scenarios.find(s => s.scenarioId === scenarioResult.scenarioId);
      const prediction = this.predictScenarioOutcome(
        strategyId,
        strategy,
        scenarioResult,
        scenario
      );
      predictions.push(prediction);
    }

    const aggregated = this.aggregatePredictions(predictions);

    return {
      strategyId,
      individualPredictions: predictions,
      overallSuccessRate: aggregated.successRate,
      expectedOutcomeValue: aggregated.avgOutcomeValue,
      expectedTimeDays: aggregated.avgCompletionTime,
      overallConfidence: aggregated.overallConfidence,
      bestCase: aggregated.bestCase,
      worstCase: aggregated.worstCase,
      mostLikely: aggregated.mostLikely,
    };
  }

  private predictScenarioOutcome(
    strategyId: string,
    strategy: Record<string, any>,
    scenarioResult: any,
    scenario?: Scenario
  ): OutcomePrediction {
    const scenarioType = scenario?.scenarioType || ScenarioType.REALISTIC;
    const strategyComplexity = strategy.complexity || 50;
    const estimatedDuration = strategy.estimatedDurationDays || 30;

    // Calculate success probability
    const successProb = this.calculateSuccessProbability(
      scenarioType,
      strategyComplexity,
      scenarioResult
    );

    // Calculate outcome value
    const outcomeValue = this.estimateOutcomeValue(
      strategy,
      successProb,
      scenarioType
    );

    // Estimate time
    const duration = this.estimateDuration(estimatedDuration, scenarioType);

    // Calculate confidence
    const confidence = this.calculateConfidence(scenarioType, successProb, scenarioResult);

    // Generate reasoning
    const reasoning = this.generatePredictionReasoning(
      strategyId,
      successProb,
      outcomeValue,
      scenarioType
    );

    return {
      predictionId: uuidv4(),
      strategyId,
      scenarioId: scenarioResult.scenarioId,
      successProbability: successProb,
      outcomeValue,
      timeToCompletion: duration,
      confidence,
      reasoning,
    };
  }

  private calculateSuccessProbability(
    scenarioType: ScenarioType,
    strategyComplexity: number,
    scenarioResult: any
  ): number {
    const scenarioMultipliers: Record<ScenarioType, number> = {
      [ScenarioType.OPTIMISTIC]: 1.3,
      [ScenarioType.REALISTIC]: 1.0,
      [ScenarioType.PESSIMISTIC]: 0.7,
      [ScenarioType.ALTERNATIVE]: 0.9,
    };

    const baseProb = scenarioMultipliers[scenarioType] || 1.0;
    const complexityFactor = 1.0 - (strategyComplexity / 100.0) * 0.4;
    
    // Check for risks in scenario
    const blockingEvents = (scenarioResult.keyEvents || []).filter((e: any) => e.type === 'risk');
    const eventFactor = Math.max(0.5, 1.0 - blockingEvents.length * 0.1);

    const successProb = baseProb * complexityFactor * eventFactor;
    return Math.max(0.1, Math.min(0.95, successProb));
  }

  private estimateOutcomeValue(
    strategy: Record<string, any>,
    successProbability: number,
    scenarioType: ScenarioType
  ): number {
    const baseValue = strategy.expectedValue || 100.0;
    const scenarioFactors: Record<ScenarioType, number> = {
      [ScenarioType.OPTIMISTIC]: 1.5,
      [ScenarioType.REALISTIC]: 1.0,
      [ScenarioType.PESSIMISTIC]: 0.6,
      [ScenarioType.ALTERNATIVE]: 0.8,
    };

    const scenarioFactor = scenarioFactors[scenarioType] || 1.0;
    return Math.max(0, baseValue * scenarioFactor * successProbability);
  }

  private estimateDuration(estimatedDuration: number, scenarioType: ScenarioType): number {
    const factors: Record<ScenarioType, number> = {
      [ScenarioType.OPTIMISTIC]: 0.8,
      [ScenarioType.REALISTIC]: 1.0,
      [ScenarioType.PESSIMISTIC]: 1.4,
      [ScenarioType.ALTERNATIVE]: 1.1,
    };

    const factor = factors[scenarioType] || 1.0;
    const variance = estimatedDuration * 0.1 * (0.5 - Math.random());
    return Math.round(estimatedDuration * factor + variance);
  }

  private calculateConfidence(
    scenarioType: ScenarioType,
    successProbability: number,
    scenarioResult: any
  ): number {
    const scenarioConfidence: Record<ScenarioType, number> = {
      [ScenarioType.REALISTIC]: 0.9,
      [ScenarioType.OPTIMISTIC]: 0.7,
      [ScenarioType.PESSIMISTIC]: 0.75,
      [ScenarioType.ALTERNATIVE]: 0.6,
    };

    const baseConfidence = scenarioConfidence[scenarioType] || 0.7;
    const probConfidence = 0.5 + (successProbability * 0.5);
    return (baseConfidence + probConfidence) / 2.0;
  }

  private aggregatePredictions(predictions: OutcomePrediction[]): any {
    if (predictions.length === 0) {
      return {
        successRate: 0.5,
        avgOutcomeValue: 0.0,
        avgCompletionTime: 0,
        overallConfidence: 0.0,
        bestCase: 0.0,
        worstCase: 0.0,
        mostLikely: 0.0,
      };
    }

    const successProbs = predictions.map(p => p.successProbability);
    const outcomeValues = predictions.map(p => p.outcomeValue);
    const durations = predictions.map(p => p.timeToCompletion);
    const confidences = predictions.map(p => p.confidence);

    const mean = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / arr.length;
    const median = (arr: number[]) => {
      const sorted = [...arr].sort((a, b) => a - b);
      const mid = Math.floor(sorted.length / 2);
      return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    };

    return {
      successRate: mean(successProbs),
      avgOutcomeValue: mean(outcomeValues),
      avgCompletionTime: Math.round(mean(durations)),
      overallConfidence: mean(confidences),
      bestCase: Math.max(...outcomeValues),
      worstCase: Math.min(...outcomeValues),
      mostLikely: median(outcomeValues),
    };
  }

  private generatePredictionReasoning(
    strategyId: string,
    successProbability: number,
    outcomeValue: number,
    scenarioType: ScenarioType
  ): string {
    const successRange = successProbability > 0.7 ? 'high' : successProbability > 0.4 ? 'moderate' : 'low';
    const valueRange = outcomeValue > 100 ? 'significant' : outcomeValue > 50 ? 'moderate' : 'modest';

    return (
      `In ${scenarioType} scenario, strategy ${strategyId} has ${successRange} ` +
      `success probability (${(successProbability * 100).toFixed(1)}%) with ${valueRange} expected value ` +
      `(${outcomeValue.toFixed(0)}).`
    );
  }
}
