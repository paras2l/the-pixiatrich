import { ContextSnapshot, ExecutionPlan } from '../../contracts/domain_contracts.ts';
import { knowledgeMemory } from '../../../storage/knowledge_memory.ts';
import { OutcomeSimulator, SimulatedOutcome, outcomeSimulator } from './outcome_simulator.ts';
import { Scenario, ScenarioGenerator, scenarioGenerator } from './scenario_generator.ts';
import { EvaluatedStrategy, StrategyEvaluator, strategyEvaluator } from './strategy_evaluator.ts';
import { WorldStateModel, WorldStateSnapshot, worldStateModel } from './world_model_core.ts';
import { eventBus } from '../../event_bus.ts';

/**
 * [PIXI] Selection Result
 * 
 * REIFIED PIXI SelectionResult.
 */
export interface SelectionResult {
  selectedStrategy: string;
  selectedScore: number;
  selectedPlan: ExecutionPlan;
  worldState: WorldStateSnapshot;
  scenarios: Scenario[];
  outcomes: SimulatedOutcome[];
  evaluations: EvaluatedStrategy[];
  decisionTrace: string[];
  metadata: Record<string, any>;
}

/**
 * [PIXI] Decision Selector
 * 
 * REIFIED PIXI DecisionSelector.
 * Coordinates the full world-model flow to select the optimal strategy.
 */
export class DecisionSelector {
  private worldStateModel: WorldStateModel;
  private scenarioGenerator: ScenarioGenerator;
  private outcomeSimulator: OutcomeSimulator;
  private strategyEvaluator: StrategyEvaluator;

  constructor(
    worldStateModelInstance?: WorldStateModel,
    scenarioGeneratorInstance?: ScenarioGenerator,
    outcomeSimulatorInstance?: OutcomeSimulator,
    strategyEvaluatorInstance?: StrategyEvaluator
  ) {
    this.worldStateModel = worldStateModelInstance || worldStateModel;
    this.scenarioGenerator = scenarioGeneratorInstance || scenarioGenerator;
    this.outcomeSimulator = outcomeSimulatorInstance || outcomeSimulator;
    this.strategyEvaluator = strategyEvaluatorInstance || strategyEvaluator;
  }

  /**
   * Run complete world-model decision flow and return the chosen plan.
   * Logic adheres to discrete cognitive beats.
   */
  public async selectBestPlan(
    context: ContextSnapshot,
    plannerPlan: ExecutionPlan,
    maxScenarios = 5
  ): Promise<SelectionResult> {
    // 1. Build current world model snapshot from context + memory knowledge.
    const world = await this.worldStateModel.refresh(context);

    // 2. Generate alternative strategy scenarios from the planner plan.
    const scenarios = this.scenarioGenerator.generate(plannerPlan, world, maxScenarios);

    // 3. Simulate expected outcomes for each scenario.
    const outcomes = await this.outcomeSimulator.simulateMany(scenarios, world);

    // 4. Score each scenario by success, risk, efficiency, and duration.
    const evaluations = await this.strategyEvaluator.evaluateMany(scenarios, outcomes, world);
    
    const trace = this.buildDecisionTrace(world, scenarios, outcomes, evaluations);

    // 5. Select top evaluated strategy and convert back to executable plan.
    if (evaluations.length === 0) {
      const selectedScenario = scenarios.length > 0 ? scenarios[0] : null;
      const selectedPlan = !selectedScenario 
        ? plannerPlan 
        : this.scenarioGenerator.toExecutionPlan(plannerPlan.goal, selectedScenario);

      return {
        selectedStrategy: selectedScenario ? selectedScenario.strategyName : "planner_fallback",
        selectedScore: 0.0,
        selectedPlan: selectedPlan,
        worldState: world,
        scenarios: scenarios,
        outcomes: outcomes,
        evaluations: evaluations,
        decisionTrace: trace,
        metadata: { fallback: true }
      };
    }

    const top = evaluations[0];
    const selectedScenario = scenarios.find(s => s.scenarioId === top.scenarioId);
    
    let selectedPlan: ExecutionPlan;
    let selectedStrategy: string;

    if (!selectedScenario) {
      selectedPlan = plannerPlan;
      selectedStrategy = "planner_fallback";
    } else {
      selectedPlan = this.scenarioGenerator.toExecutionPlan(plannerPlan.goal, selectedScenario);
      selectedStrategy = selectedScenario.strategyName;
    }

    const result: SelectionResult = {
      selectedStrategy: selectedStrategy,
      selectedScore: top.score,
      selectedPlan: selectedPlan,
      worldState: world,
      scenarios: scenarios,
      outcomes: outcomes,
      evaluations: evaluations,
      decisionTrace: trace,
      metadata: { selectedAt: new Date().toISOString() }
    };

    await this.persistSelection(result);
    return result;
  }

  /**
   * Explains the selection in a compact human-readable format.
   */
  public explainSelection(result: SelectionResult): string {
    const lines: string[] = [
      `selected_strategy=${result.selectedStrategy}`,
      `selected_score=${result.selectedScore.toFixed(5)}`,
      `world_health=${result.worldState.systemHealth}`,
      `scenario_count=${result.scenarios.length}`,
      `plan_step_count=${result.selectedPlan.steps.length}`,
    ];
    if (result.evaluations.length > 0) {
      lines.push("top_candidates=" + result.evaluations.slice(0, 3).map(r => r.strategyName).join(","));
    }
    if (result.decisionTrace.length > 0) {
      lines.push("trace=" + result.decisionTrace.slice(0, 5).join("|"));
    }
    return lines.join("; ");
  }

  private buildDecisionTrace(
    world: WorldStateSnapshot,
    scenarios: Scenario[],
    outcomes: SimulatedOutcome[],
    evaluations: EvaluatedStrategy[]
  ): string[] {
    const trace: string[] = [];
    trace.push(`world_health=${world.systemHealth}`);
    trace.push(`world_confidence=${world.confidence.toFixed(3)}`);
    trace.push(`scenario_count=${scenarios.length}`);
    trace.push(`outcome_count=${outcomes.length}`);
    trace.push(`evaluation_count=${evaluations.length}`);
    if (scenarios.length > 0) {
      trace.push("strategies=" + scenarios.map(r => r.strategyName).join(","));
    }
    if (evaluations.length > 0) {
      trace.push(`top_score=${evaluations[0].score.toFixed(5)}`);
      trace.push(`top_strategy=${evaluations[0].strategyName}`);
    }
    return trace;
  }

  private async persistSelection(result: SelectionResult): Promise<void> {
    const payload = {
      selected_strategy: result.selectedStrategy,
      selected_score: result.selectedScore,
      plan_steps: result.selectedPlan.steps.length,
      world_health: result.worldState.systemHealth,
      scenario_count: result.scenarios.length,
      trace: result.decisionTrace.slice(0, 10),
      timestamp: new Date().toISOString(),
    };

    await knowledgeMemory.store({
      content: `Decision selected strategy=${result.selectedStrategy} score=${result.selectedScore} health=${result.worldState.systemHealth}`,
      domain: 'agent',
      importance: 0.5,
      tags: ['world_model', 'selection'],
      source: 'decision_selector'
    });

    // Semantic memory for long-term pattern recognition
    eventBus.emit('brain:knowledge:store', {
      content: `Selected strategy ${result.selectedStrategy} for ${result.worldState.currentApplication}. Outcome predicted score: ${result.selectedScore}`,
      domain: 'agent',
      importance: 0.6,
      tags: ['decision', 'strategy-selection'],
      source: 'decision_selector'
    });
  }
}

export const decisionSelector = new DecisionSelector();
export default decisionSelector;
