// [PIXI V13] REIFIED SIMULATION ENGINE
// Probabilistic Strategy Simulation and Scenario Synthesis.


// Data structures
export interface StrategyStep {
  stepId: string;
  stepNumber: number;
  name: string;
  description: string;
  estimatedDurationDays: number;
  successProbability: number;
  resourcesRequired: string[];
  dependencies: string[];
  critical?: boolean;
}

export interface SimulationExecution {
  executionId: string;
  strategyId: string;
  scenarioId: string;
  stepsCompleted: number;
  stepsFailed: number;
  totalDurationDays: number;
  success: boolean;
  finalState: Record<string, any>;
  bottlenecks: string[];
  milestonesReached: Array<Record<string, any>>;
}

function uuidv4(): string {
  // Simple UUID generator for browser/Node
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0,
      v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export class StrategySimulator {
  private _stepStore: Record<string, StrategyStep> = {};

  simulateStrategy(
    strategy: Record<string, any>,
    scenarios: Array<Record<string, any>>,
    worldState: Record<string, any>
  ): Record<string, any> {
    const strategyId = strategy.id || strategy.name || uuidv4();
    const scenarioResults: any[] = [];
    for (const scenario of scenarios) {
      const execution = this._executeStrategyInScenario(strategy, scenario, worldState);
      scenarioResults.push(this._executionToDict(execution));
    }
    const aggregated = this._aggregateScenarioResults(scenarioResults);
    return {
      strategy_id: strategyId,
      scenario_results: scenarioResults,
      avg_success_rate: aggregated.successRate,
      avg_duration_days: aggregated.avgDuration,
      critical_failures: aggregated.criticalFailures,
      common_bottlenecks: aggregated.commonBottlenecks,
    };
  }

  simulateSingleExecution(
    strategy: Record<string, any>,
    scenario: Record<string, any>,
    worldState: Record<string, any>
  ): Record<string, any> {
    const execution = this._executeStrategyInScenario(strategy, scenario, worldState);
    return {
      execution_id: execution.executionId,
      strategy_id: execution.strategyId,
      scenario_id: execution.scenarioId,
      success: execution.success,
      duration_days: execution.totalDurationDays,
      steps_completed: execution.stepsCompleted,
      steps_failed: execution.stepsFailed,
      bottlenecks: execution.bottlenecks,
      final_state: execution.finalState,
    };
  }

  private _executeStrategyInScenario(
    strategy: Record<string, any>,
    scenario: Record<string, any>,
    worldState: Record<string, any>
  ): SimulationExecution {
    const execution: SimulationExecution = {
      executionId: uuidv4(),
      strategyId: strategy.id || strategy.name || 'unknown',
      scenarioId: scenario.scenario_id || 'unknown',
      stepsCompleted: 0,
      stepsFailed: 0,
      totalDurationDays: 0,
      success: false,
      finalState: { ...worldState },
      bottlenecks: [],
      milestonesReached: [],
    };
    const steps = this._decomposeStrategy(strategy);
    if (!steps.length) {
      execution.success = false;
      return execution;
    }
    const completedSteps: string[] = [];
    const failedSteps: string[] = [];
    let totalDuration = 0;
    let currentState = { ...worldState };
    const scenarioType = scenario.scenario_type || 'realistic';
    const scenarioEvents = scenario.key_events || [];
    for (const step of steps) {
      if (!this._checkDependenciesMet(step, completedSteps)) {
        failedSteps.push(step.name);
        execution.stepsFailed++;
        execution.bottlenecks.push(`Unmet dependencies for: ${step.name}`);
        continue;
      }
      const stepSuccess = this._executeStep(step, scenarioType, currentState, scenarioEvents);
      if (stepSuccess) {
        execution.stepsCompleted++;
        completedSteps.push(step.stepId);
        totalDuration += step.estimatedDurationDays;
        currentState = this._updateStateAfterStep(currentState, step);
        execution.milestonesReached.push({
          step: step.name,
          day: totalDuration,
          state_update: Object.fromEntries(Object.entries(currentState).filter(([k]) => k !== 'original')),
        });
      } else {
        execution.stepsFailed++;
        failedSteps.push(step.name);
        if (step.critical) {
          execution.bottlenecks.push(`Critical failure: ${step.name}`);
          break;
        }
      }
    }
    execution.success = failedSteps.length === 0;
    execution.totalDurationDays = totalDuration;
    execution.finalState = currentState;
    return execution;
  }

  private _decomposeStrategy(strategy: Record<string, any>): StrategyStep[] {
    if (Array.isArray(strategy.steps)) {
      return strategy.steps.map((stepData: any, i: number) => ({
        stepId: uuidv4(),
        stepNumber: i + 1,
        name: stepData.name || `Step ${i + 1}`,
        description: stepData.description || '',
        estimatedDurationDays: stepData.duration_days || 5,
        successProbability: stepData.success_probability || 0.85,
        resourcesRequired: stepData.resources || [],
        dependencies: stepData.dependencies || [],
        critical: stepData.critical || false,
      }));
    }
    const totalDuration = strategy.estimated_duration_days || 30;
    const numSteps = Math.max(1, Math.floor(totalDuration / 10));
    return Array.from({ length: numSteps }, (_, i) => ({
      stepId: uuidv4(),
      stepNumber: i + 1,
      name: (strategy.name || 'Strategy') + ` - Phase ${i + 1}`,
      description: `Execute phase ${i + 1}`,
      estimatedDurationDays: Math.max(1, Math.floor(totalDuration / numSteps)),
      successProbability: 0.85 - i * 0.05,
      resourcesRequired: strategy.required_resources || [],
      dependencies: [],
    }));
  }

  private _executeStep(
    step: StrategyStep,
    scenarioType: string,
    currentState: Record<string, any>,
    scenarioEvents: Array<Record<string, any>>
  ): boolean {
    const baseSuccessProb = step.successProbability;
    const scenarioMultipliers: Record<string, number> = {
      optimistic: 1.2,
      realistic: 1.0,
      pessimistic: 0.7,
      alternative: 0.9,
    };
    const scenarioFactor = scenarioMultipliers[scenarioType] || 1.0;
    let eventFactor = 1.0;
    for (const event of scenarioEvents) {
      if (event.type === 'risk' && event.severity === 'high') {
        eventFactor *= 0.8;
      }
    }
    const finalProb = Math.min(0.95, Math.max(0.1, baseSuccessProb * scenarioFactor * eventFactor));
    return Math.random() < finalProb;
  }

  private _checkDependenciesMet(step: StrategyStep, completedSteps: string[]): boolean {
    if (!step.dependencies || !step.dependencies.length) return true;
    return step.dependencies.every(dep => completedSteps.includes(dep));
  }

  private _updateStateAfterStep(currentState: Record<string, any>, step: StrategyStep): Record<string, any> {
    const newState = { ...currentState };
    if ('progress_percent' in newState) {
      newState.progress_percent = Math.min(100, (newState.progress_percent || 0) + 10);
    }
    if (step.resourcesRequired && step.resourcesRequired.length) {
      if (!newState.resources_remaining) newState.resources_remaining = {};
      for (const resource of step.resourcesRequired) {
        if (resource in newState.resources_remaining) {
          newState.resources_remaining[resource] = Math.max(0, newState.resources_remaining[resource] - 10);
        }
      }
    }
    if (!newState.completed_steps) newState.completed_steps = [];
    newState.completed_steps.push(step.name);
    return newState;
  }

  private _aggregateScenarioResults(scenarioResults: Array<Record<string, any>>): any {
    if (!scenarioResults.length) {
      return {
        successRate: 0.0,
        avgDuration: 0,
        criticalFailures: [],
        commonBottlenecks: [],
      };
    }
    const successCount = scenarioResults.filter(r => r.success).length;
    const durations = scenarioResults.map(r => r.total_duration_days || 0);
    const allBottlenecks: string[] = [];
    for (const result of scenarioResults) {
      if (Array.isArray(result.bottlenecks)) allBottlenecks.push(...result.bottlenecks);
    }
    const bottleneckCounts: Record<string, number> = {};
    for (const bottleneck of allBottlenecks) {
      bottleneckCounts[bottleneck] = (bottleneckCounts[bottleneck] || 0) + 1;
    }
    const commonBottlenecks = Object.entries(bottleneckCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([bottleneck, count]) => ({ bottleneck, frequency: count }));
    return {
      successRate: scenarioResults.length ? successCount / scenarioResults.length : 0.0,
      avgDuration: durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : 0,
      criticalFailures: [],
      commonBottlenecks,
    };
  }

  private _executionToDict(execution: SimulationExecution): Record<string, any> {
    return {
      execution_id: execution.executionId,
      strategy_id: execution.strategyId,
      scenario_id: execution.scenarioId,
      success: execution.success,
      steps_completed: execution.stepsCompleted,
      steps_failed: execution.stepsFailed,
      total_duration_days: execution.totalDurationDays,
      bottlenecks: execution.bottlenecks,
      milestones: execution.milestonesReached,
      final_state: execution.finalState,
    };
  }
}

// [PIXI V13] REIFIED SCENARIO GENERATOR
export class ScenarioGenerator {
  public generate(context: any): any {
    const riskTolerance = context.morals?.riskTolerance || 0.5;
    
    const scenarios = [
      {
        scenario_id: 'optimistic',
        scenario_type: 'optimistic',
        name: 'Blue Sky Path',
        key_events: [{ type: 'resource', severity: 'low', effect: 'surplus' }],
        probability: 0.2 + (riskTolerance * 0.1)
      },
      {
        scenario_id: 'realistic',
        scenario_type: 'realistic',
        name: 'Standard Trajectory',
        key_events: [],
        probability: 0.5
      },
      {
        scenario_id: 'pessimistic',
        scenario_type: 'pessimistic',
        name: 'High Friction',
        key_events: [{ type: 'risk', severity: 'high', effect: 'blockage' }],
        probability: 0.3 - (riskTolerance * 0.1)
      }
    ];

    return { 
        scenarios, 
        details: `Probabilistic scenarios synthesized with risk_tolerance=${riskTolerance.toFixed(2)}.` 
    };
  }
}
