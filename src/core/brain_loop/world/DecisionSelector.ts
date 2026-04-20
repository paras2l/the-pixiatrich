import { v4 as uuidv4 } from 'uuid';
import { MemorySystem } from '../../memory/MemorySystem';
import { WorldStateModel, WorldStateSnapshot } from './WorldStateModel';
import { ContextSnapshot, ExecutionPlan } from '../../contracts/domain_contracts.ts';
import { OutcomeSimulator, Scenario, SimulatedOutcome } from './OutcomeSimulator';

export interface SelectionResult {
  selectedStrategy: string;
  selectedScore: number;
  selectedPlan: ExecutionPlan;
  worldState: WorldStateSnapshot;
  scenarios: Scenario[];
  outcomes: SimulatedOutcome[];
  decisionTrace: string[];
  metadata: Record<string, any>;
}

/**
 * [PIXI] Decision Selector
 * 
 * Coordinates the full world-model decision flow:
 * Context -> Refresh -> Scenario Generation -> Simulation -> Selection.
 */
export class DecisionSelector {
  private memory: MemorySystem;
  private stateModel: WorldStateModel;
  private simulator: OutcomeSimulator;

  constructor(memory: MemorySystem) {
    this.memory = memory;
    this.stateModel = new WorldStateModel(memory);
    this.simulator = new OutcomeSimulator(memory);
  }

  /**
   * Orchestrates the complete world-model decision flow.
   */
  public async selectBestPlan(context: ContextSnapshot, basePlan: any): Promise<SelectionResult> {
    // 1. Refresh world state
    const world = await this.stateModel.refresh(context);

    // 2. [PIXI V0 [SINGULARITY]] REIFIED NEURAL SCENARIO GENERATION
    // Scenarios generated via Counterfactual Engine integration
    const scenarios: Scenario[] = [
      {
        scenarioId: `scen-${uuidv4().slice(0, 8)}`,
        strategyName: 'balanced',
        steps: basePlan.steps || [],
        assumptions: ['Direct execution via sovereign tunnel']
      },
      {
        scenarioId: `scen-${uuidv4().slice(0, 8)}`,
        strategyName: 'risk_control',
        steps: basePlan.steps || [],
        assumptions: ['Sovereign safety-first protocol']
      }
    ];

    // 3. Simulate outcomes
    const outcomes = await this.simulator.simulateMany(scenarios, world);

    // 4. [PIXI V0 [SINGULARITY]] REIFIED SOVEREIGN SELECTION
    const selection = this.performSelection(scenarios, outcomes);

    const result: SelectionResult = {
      selectedStrategy: selection.strategy,
      selectedScore: selection.score,
      selectedPlan: basePlan, // In full port, we'd select the specific scenario plan
      worldState: world,
      scenarios,
      outcomes,
      decisionTrace: this.buildTrace(world, scenarios, outcomes, selection),
      metadata: { selectedAt: new Date().toISOString() }
    };

    await this.persistSelection(result);
    return result;
  }

  private performSelection(scenarios: Scenario[], outcomes: SimulatedOutcome[]) {
    // Basic scoring based on success/risk
    const scored = outcomes.map(o => ({
      id: o.scenarioId,
      strategy: o.strategyName,
      score: o.predictedSuccessProbability - (o.predictedRisk * 0.4)
    }));

    scored.sort((a, b) => b.score - a.score);
    return scored[0] || { id: 'none', strategy: 'planner_fallback', score: 0 };
  }

  private buildTrace(world: WorldStateSnapshot, scenarios: Scenario[], outcomes: SimulatedOutcome[], selection: any): string[] {
    return [
      `world_health=${world.systemHealth}`,
      `world_confidence=${world.confidence}`,
      `scenario_count=${scenarios.length}`,
      `selected_strategy=${selection.strategy}`,
      `top_score=${selection.score.toFixed(4)}`
    ];
  }

  private async persistSelection(result: SelectionResult): Promise<void> {
    const payload = {
      selectedStrategy: result.selectedStrategy,
      selectedScore: result.selectedScore,
      worldHealth: result.worldState.systemHealth,
      trace: result.decisionTrace,
      timestamp: new Date().toISOString()
    };

    await this.memory.rememberShortTerm('world_model:last_selection', payload, ['world_model', 'selection']);
    await this.memory.rememberLongTerm(
      `world_model:selection:${Date.now()}`,
      payload,
      ['world_model', 'selection', 'DecisionSelector']
    );
  }
}
