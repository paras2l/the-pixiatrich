import { v4 as uuidv4 } from 'uuid';
import { ScenarioGenerator } from './scenario_generator';
import { StrategySimulator } from './strategy_simulator';
import { OutcomePredictor } from './outcome_predictor';
import { RiskAnalyzer } from './risk_analyzer';
import { SimulationMemory } from './simulation_memory';
import { SimulationResult } from './types';

/**
 * SimulationCore - Orchestrates the predictive simulation engine.
 * Tying together scenario generation, strategy execution, outcome prediction, and risk analysis.
 */
export class SimulationCore {
  private scenarioGenerator: ScenarioGenerator;
  private strategySimulator: StrategySimulator;
  private outcomePredictor: OutcomePredictor;
  private riskAnalyzer: RiskAnalyzer;
  private simulationMemory: SimulationMemory;

  constructor() {
    this.scenarioGenerator = new ScenarioGenerator();
    this.strategySimulator = new StrategySimulator();
    this.outcomePredictor = new OutcomePredictor();
    this.riskAnalyzer = new RiskAnalyzer();
    this.simulationMemory = new SimulationMemory();
  }

  /**
   * Run full simulation suite for a set of candidate strategies.
   */
  public async simulate(
    strategies: any[],
    worldState: Record<string, any>,
    context: Record<string, any> = {}
  ): Promise<SimulationResult[]> {
    const simulationId = uuidv4();
    const results: SimulationResult[] = [];

    // 1. Generate core scenarios once per simulation batch
    const scenarios = this.scenarioGenerator.generateScenarios(worldState, context, 30, 8);

    for (const strategy of strategies) {
      // 2. Play strategy against scenarios
      const simulationOutcomes = this.strategySimulator.simulateStrategy(strategy, scenarios, worldState);

      // 3. Predict outcomes
      const predictions = this.outcomePredictor.predictOutcomes(
        strategy.id || strategy.name || uuidv4(),
        strategy,
        simulationOutcomes,
        scenarios
      );

      // 4. Analyze risks
      const riskAnalysis = this.riskAnalyzer.analyzeStrategyRisks(strategy, scenarios, predictions);

      // 5. Consolidate results
      const result: SimulationResult = {
        simulationId,
        strategyId: strategy.id || strategy.name || 'unknown',
        timestamp: new Date().toISOString(),
        scenarios,
        executions: simulationOutcomes.scenarioResults,
        predictions: {
          individual: predictions.individualPredictions,
          overallSuccessRate: predictions.overallSuccessRate,
          expectedOutcomeValue: predictions.expectedOutcomeValue,
          expectedTimeDays: predictions.expectedTimeDays,
          overallConfidence: predictions.overallConfidence,
          bestCase: predictions.bestCase,
          worstCase: predictions.worstCase,
          mostLikely: predictions.mostLikely,
        },
        risks: {
          totalRisk: riskAnalysis.totalRisk,
          criticalRisks: riskAnalysis.criticalRisks,
          averageSeverity: riskAnalysis.averageSeverity,
          risksByCategory: riskAnalysis.risksByCategory,
          mitigations: riskAnalysis.mitigations,
        },
      };

      // 6. Store in memory for feedback loop
      this.simulationMemory.storeSimulationResult(
        simulationId,
        worldState,
        strategies.map(s => s.id || s.name || 'unknown'),
        strategy.id || strategy.name || 'unknown',
        result.predictions
      );

      results.push(result);
    }

    return results;
  }

  /**
   * Select the best strategy based on simulation results.
   */
  public async selectBestStrategy(
    strategies: any[],
    worldState: Record<string, any>,
    context: Record<string, any> = {}
  ): Promise<{ bestStrategyId: string; result: SimulationResult }> {
    const results = await this.simulate(strategies, worldState, context);

    if (results.length === 0) throw new Error('Simulation produced no results');

    // Rank by expected value adjusted for risk and confidence
    const ranked = results.sort((a, b) => {
      const scoreA = (a.predictions.expectedOutcomeValue * a.predictions.overallConfidence) / (1 + a.risks.totalRisk);
      const scoreB = (b.predictions.expectedOutcomeValue * b.predictions.overallConfidence) / (1 + b.risks.totalRisk);
      return scoreB - scoreA;
    });

    return {
      bestStrategyId: ranked[0].strategyId,
      result: ranked[0],
    };
  }

  /**
   * Access to simulation memory for feedback registration.
   */
  public getMemory(): SimulationMemory {
    return this.simulationMemory;
  }
}
