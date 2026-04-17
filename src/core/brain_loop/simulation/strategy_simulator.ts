import { v4 as uuidv4 } from 'uuid';
import { 
  SimulatedStep, 
  SimulationExecution, 
  Scenario, 
  ScenarioType 
} from './types';

/**
 * StrategySimulator - Simulates execution of strategies in various scenarios.
 */
export class StrategySimulator {
  /**
   * Simulate a strategy across multiple scenarios.
   */
  public simulateStrategy(
    strategy: Record<string, any>,
    scenarios: Scenario[],
    worldState: Record<string, any>
  ): {
    strategyId: string;
    scenarioResults: any[];
    avgSuccessRate: number;
    avgDurationDays: number;
    criticalFailures: string[];
    commonBottlenecks: any[];
  } {
    const strategyId = strategy.id || strategy.name || uuidv4();
    const scenarioResults: any[] = [];

    // Simulate strategy in each scenario
    for (const scenario of scenarios) {
      const execution = this.executeStrategyInScenario(strategy, scenario, worldState);
      scenarioResults.push(this.executionToDict(execution));
    }

    // Aggregate results
    const aggregated = this.aggregateScenarioResults(scenarioResults);

    return {
      strategyId,
      scenarioResults,
      avgSuccessRate: aggregated.successRate,
      avgDurationDays: aggregated.avgDuration,
      criticalFailures: aggregated.criticalFailures,
      commonBottlenecks: aggregated.commonBottlenecks,
    };
  }

  private executeStrategyInScenario(
    strategy: Record<string, any>,
    scenario: Scenario,
    worldState: Record<string, any>
  ): SimulationExecution {
    const strategyId = strategy.id || strategy.name || 'unknown';
    const execution: SimulationExecution = {
      executionId: uuidv4(),
      strategyId,
      scenarioId: scenario.scenarioId,
      success: false,
      stepsCompleted: 0,
      stepsFailed: 0,
      totalDurationDays: 0,
      finalState: {},
      bottlenecks: [],
      milestones: [],
    };

    // Decompose strategy into steps
    const steps = this.decomposeStrategy(strategy);

    if (steps.length === 0) {
      return execution;
    }

    // Execute each step
    const completedSteps: string[] = [];
    let totalDuration = 0;
    let currentState = JSON.parse(JSON.stringify(worldState)); // Deep copy

    const scenarioType = scenario.scenarioType;
    const scenarioEvents = scenario.keyEvents || [];

    for (const step of steps) {
      // Check if dependencies are met
      if (!this.checkDependenciesMet(step, completedSteps)) {
        execution.stepsFailed++;
        execution.bottlenecks.push(`Unmet dependencies for: ${step.name}`);
        continue;
      }

      // Simulate step execution
      const stepSuccess = this.executeStep(step, scenarioType, currentState, scenarioEvents);

      if (stepSuccess) {
        execution.stepsCompleted++;
        completedSteps.push(step.stepId);
        totalDuration += step.estimatedDurationDays;
        currentState = this.updateStateAfterStep(currentState, step);

        // Record milestone
        execution.milestones.push({
          step: step.name,
          day: totalDuration,
          stateUpdate: JSON.parse(JSON.stringify(currentState)),
        });
      } else {
        execution.stepsFailed++;
        
        // Check if this is a critical step
        if (step.critical) {
          execution.bottlenecks.push(`Critical failure: ${step.name}`);
          break; // Stop execution on critical failure
        }
      }
    }

    // Finalize execution
    execution.success = execution.stepsFailed === 0 && execution.stepsCompleted === steps.length;
    execution.totalDurationDays = totalDuration;
    execution.finalState = currentState;

    return execution;
  }

  private decomposeStrategy(strategy: Record<string, any>): SimulatedStep[] {
    // If strategy already has steps, use those
    if (strategy.steps && Array.isArray(strategy.steps)) {
      return strategy.steps.map((s: any, i: number) => ({
        stepId: s.stepId || uuidv4(),
        stepNumber: i + 1,
        name: s.name || `Step ${i + 1}`,
        description: s.description || '',
        estimatedDurationDays: s.durationDays || 5,
        successProbability: s.successProbability || 0.85,
        resourcesRequired: s.resources || [],
        dependencies: s.dependencies || [],
        critical: s.critical || false,
      }));
    }

    // Otherwise, generate generic phases
    const totalDuration = strategy.estimatedDurationDays || 30;
    const numSteps = Math.max(1, Math.floor(totalDuration / 10));

    const steps: SimulatedStep[] = [];
    for (let i = 0; i < numSteps; i++) {
      steps.push({
        stepId: uuidv4(),
        stepNumber: i + 1,
        name: `${strategy.name || 'Strategy'} - Phase ${i + 1}`,
        description: `Execute phase ${i + 1}`,
        estimatedDurationDays: Math.max(1, Math.floor(totalDuration / numSteps)),
        successProbability: 0.85 - (i * 0.05),
        resourcesRequired: strategy.requiredResources || [],
        dependencies: i > 0 ? [steps[i-1].stepId] : [],
        critical: i === 0, // First step is critical by default
      });
    }

    return steps;
  }

  private executeStep(
    step: SimulatedStep,
    scenarioType: ScenarioType,
    currentState: Record<string, any>,
    scenarioEvents: any[]
  ): boolean {
    let finalProb = step.successProbability;

    // Scenario type affects success probability
    const scenarioMultipliers: Record<ScenarioType, number> = {
      [ScenarioType.OPTIMISTIC]: 1.2,
      [ScenarioType.REALISTIC]: 1.0,
      [ScenarioType.PESSIMISTIC]: 0.7,
      [ScenarioType.ALTERNATIVE]: 0.9,
    };

    const scenarioFactor = scenarioMultipliers[scenarioType] || 1.0;

    // Check for interfering events in scenario
    let eventFactor = 1.0;
    for (const event of scenarioEvents) {
      if (event.type === 'risk' && event.impact?.severity === 'high') {
        eventFactor *= 0.8;
      }
    }

    // Calculate final success probability
    const adjustedProb = Math.min(0.95, Math.max(0.1, finalProb * scenarioFactor * eventFactor));

    // Simulate result
    return Math.random() < adjustedProb;
  }

  private checkDependenciesMet(step: SimulatedStep, completedSteps: string[]): boolean {
    if (!step.dependencies || step.dependencies.length === 0) return true;
    return step.dependencies.every(dep => completedSteps.includes(dep));
  }

  private updateStateAfterStep(currentState: Record<string, any>, step: SimulatedStep): Record<string, any> {
    const newState = JSON.parse(JSON.stringify(currentState));

    // Progress metrics
    if ('progressPercent' in newState) {
      newState.progressPercent = Math.min(100, newState.progressPercent + 20);
    }

    // Resource consumption
    if (step.resourcesRequired && step.resourcesRequired.length > 0) {
      if (!newState.resourcesRemaining) newState.resourcesRemaining = {};
      for (const res of step.resourcesRequired) {
        if (newState.resourcesRemaining[res] !== undefined) {
          newState.resourcesRemaining[res] = Math.max(0, newState.resourcesRemaining[res] - 10);
        }
      }
    }

    // Add step completion marker
    if (!newState.completedSteps) newState.completedSteps = [];
    newState.completedSteps.push(step.name);

    return newState;
  }

  private aggregateScenarioResults(results: any[]): any {
    if (results.length === 0) {
      return {
        successRate: 0.0,
        avgDuration: 0,
        criticalFailures: [],
        commonBottlenecks: [],
      };
    }

    const successCount = results.filter(r => r.success).length;
    const durations = results.map(r => r.totalDurationDays);

    const bottleneckCounts: Record<string, number> = {};
    for (const result of results) {
      for (const b of result.bottlenecks || []) {
        bottleneckCounts[b] = (bottleneckCounts[b] || 0) + 1;
      }
    }

    const commonBottlenecks = Object.entries(bottleneckCounts)
      .map(([name, count]) => ({ bottleneck: name, frequency: count }))
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, 3);

    return {
      successRate: successCount / results.length,
      avgDuration: durations.reduce((a, b) => a + b, 0) / results.length,
      criticalFailures: results.filter(r => r.bottlenecks.some((b: string) => b.includes('Critical'))).map(r => r.scenarioId),
      commonBottlenecks,
    };
  }

  private executionToDict(execution: SimulationExecution): any {
    return {
      executionId: execution.executionId,
      strategyId: execution.strategyId,
      scenarioId: execution.scenarioId,
      success: execution.success,
      stepsCompleted: execution.stepsCompleted,
      stepsFailed: execution.stepsFailed,
      totalDurationDays: execution.totalDurationDays,
      bottlenecks: execution.bottlenecks,
      milestones: execution.milestones,
      finalState: execution.finalState,
    };
  }
}
