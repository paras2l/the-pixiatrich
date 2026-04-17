import { MemorySystem } from '../../memory/MemorySystem';
import { WorldStateSnapshot } from './WorldStateModel';
import { PlanStep } from '../../contracts/domain_contracts.ts';

export interface Scenario {
  scenarioId: string;
  strategyName: string;
  steps: PlanStep[];
  assumptions: string[];
}

export interface SimulatedOutcome {
  scenarioId: string;
  strategyName: string;
  predictedDurationMinutes: number;
  predictedRisk: number;
  predictedSuccessProbability: number;
  resourceIntensity: number;
  confidence: number;
  insights: string[];
  metrics: Record<string, number>;
}

/**
 * [PIXI] Outcome Simulator
 * 
 * Simulates expected outcomes for execution strategies using heuristics
 * and historical performance metrics from memory.
 */
export class OutcomeSimulator {
  private memory: MemorySystem;

  constructor(memory: MemorySystem) {
    this.memory = memory;
  }

  /**
   * Simulates outcomes for multiple scenarios.
   */
  public async simulateMany(scenarios: Scenario[], worldState: WorldStateSnapshot): Promise<SimulatedOutcome[]> {
    const outcomes: SimulatedOutcome[] = [];
    for (const scenario of scenarios) {
      outcomes.push(await this.simulate(scenario, worldState));
    }
    await this.persistBatch(outcomes, worldState);
    return outcomes;
  }

  /**
   * Simulates a single scenario outcome.
   */
  public async simulate(scenario: Scenario, worldState: WorldStateSnapshot): Promise<SimulatedOutcome> {
    const baseDuration = this.estimateDuration(scenario);
    const baseRisk = this.estimateRisk(scenario, worldState);
    const baseSuccess = this.estimateSuccess(scenario, worldState, baseRisk);
    const resourceIntensity = this.estimateResourceIntensity(scenario, worldState);

    // Contextual Adjustment (reifieding memory hits for now)
    const memoryAdjust = { durationFactor: 1.0, riskFactor: 1.0, successFactor: 1.0, knowledgeHits: 0 };
    
    const duration = Math.max(1.0, baseDuration * memoryAdjust.durationFactor);
    const risk = Math.min(1.0, Math.max(0.0, baseRisk * memoryAdjust.riskFactor));
    const success = Math.min(1.0, Math.max(0.0, baseSuccess * memoryAdjust.successFactor));

    const confidence = this.estimateConfidence(worldState, memoryAdjust);
    const insights = this.buildInsights(scenario, worldState, duration, risk, success, resourceIntensity);

    return {
      scenarioId: scenario.scenarioId,
      strategyName: scenario.strategyName,
      predictedDurationMinutes: Number(duration.toFixed(2)),
      predictedRisk: Number(risk.toFixed(4)),
      predictedSuccessProbability: Number(success.toFixed(4)),
      resourceIntensity: Number(resourceIntensity.toFixed(4)),
      confidence: Number(confidence.toFixed(4)),
      insights,
      metrics: {
        stepCount: scenario.steps.length,
        assumptionCount: scenario.assumptions.length,
        knowledgeHits: memoryAdjust.knowledgeHits
      }
    };
  }

  private estimateDuration(scenario: Scenario): number {
    return scenario.steps.reduce((acc, step) => acc + (step.estimatedMinutes || 5), 0);
  }

  private estimateRisk(scenario: Scenario, worldState: WorldStateSnapshot): number {
    const avgStepRisk = scenario.steps.reduce((acc, step) => acc + (step.riskWeight || 0.1), 0) / Math.max(1, scenario.steps.length);
    const healthModifier = worldState.systemHealth !== 'healthy' ? 1.15 : 0.95;
    const stakesModifier = worldState.constraints.includes('high_stakes_domain') ? 1.2 : 1.0;
    
    return Math.min(1.0, Math.max(0.01, avgStepRisk * healthModifier * stakesModifier));
  }

  private estimateSuccess(scenario: Scenario, worldState: WorldStateSnapshot, risk: number): number {
    let base = 0.82;
    if (scenario.strategyName === 'risk_control') base += 0.06;
    if (scenario.strategyName === 'speed_optimized') base -= 0.05;
    
    if (worldState.systemHealth === 'degraded') base -= 0.07;
    if (worldState.systemHealth === 'critical') base -= 0.12;

    base -= risk * 0.35;
    return Math.min(1.0, Math.max(0.05, base));
  }

  private estimateResourceIntensity(scenario: Scenario, worldState: WorldStateSnapshot): number {
    const stepCount = Math.max(1, scenario.steps.length);
    const intensity = (stepCount / 10.0);
    return Math.min(1.0, Math.max(0.05, intensity + (worldState.systemHealth !== 'healthy' ? 0.25 : 0)));
  }

  private estimateConfidence(worldState: WorldStateSnapshot, adjustment: any): number {
    return Math.min(1.0, worldState.confidence * 0.6 + adjustment.knowledgeHits * 0.05);
  }

  private buildInsights(scenario: Scenario, worldState: WorldStateSnapshot, duration: number, risk: number, success: number, intensity: number): string[] {
    const insights = [
      `strategy=${scenario.strategyName}`,
      `duration=${duration.toFixed(1)}m`,
      `risk=${risk.toFixed(2)}`,
      `success=${success.toFixed(2)}`
    ];
    if (worldState.systemHealth !== 'healthy') insights.push('system_health_penalty_applied');
    if (intensity > 0.7) insights.push('high_resource_intensity');
    return insights;
  }

  private async persistBatch(outcomes: SimulatedOutcome[], worldState: WorldStateSnapshot): Promise<void> {
    await this.memory.rememberShortTerm('world_model:last_outcomes', {
      timestamp: new Date().toISOString(),
      app: worldState.currentApplication,
      outcomes: outcomes.map(o => ({
        scenarioId: o.scenarioId,
        strategy: o.strategyName,
        success: o.predictedSuccessProbability,
        risk: o.predictedRisk
      }))
    }, ['world_model', 'simulation']);
  }
}
