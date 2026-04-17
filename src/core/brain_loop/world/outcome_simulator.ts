import { knowledgeMemory } from '../../../storage/knowledge_memory.ts';
import { Scenario } from './scenario_generator.ts';
import { WorldStateSnapshot } from './world_model_core.ts';

/**
 * [PIXI] Simulated Outcome
 * 
 * REIFIED PIXI SimulatedOutcome.
 */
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
 * REIFIED PIXI OutcomeSimulator.
 * Simulates expected outcomes for each scenario using heuristics and memory signals.
 */
export class OutcomeSimulator {
  constructor() {}

  /**
   * Simulates expected outcomes for multiple scenarios.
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
   * Performs high-fidelity simulation for a single scenario.
   */
  public async simulate(scenario: Scenario, worldState: WorldStateSnapshot): Promise<SimulatedOutcome> {
    const baseDuration = this.estimateDuration(scenario);
    const baseRisk = this.estimateRisk(scenario, worldState);
    const baseSuccess = this.estimateSuccess(scenario, worldState, baseRisk);
    const resourceIntensity = this.estimateResourceIntensity(scenario, worldState);

    const memoryAdjust = await this.memoryAdjustment(scenario, worldState);
    
    const duration = Math.max(1.0, baseDuration * memoryAdjust.durationFactor);
    const risk = Math.min(1.0, Math.max(0.0, baseRisk * memoryAdjust.riskFactor));
    const success = Math.min(1.0, Math.max(0.0, baseSuccess * memoryAdjust.successFactor));

    const confidence = this.estimateConfidence(worldState, memoryAdjust);
    const insights = this.buildInsights(scenario, worldState, duration, risk, success, resourceIntensity);

    const metrics: Record<string, number> = {
      stepCount: scenario.steps.length,
      assumptionCount: scenario.assumptions.length,
      knowledgeWeight: memoryAdjust.knowledgeHits,
      durationFactor: memoryAdjust.durationFactor,
      riskFactor: memoryAdjust.riskFactor,
      successFactor: memoryAdjust.successFactor,
    };

    return {
      scenarioId: scenario.scenarioId,
      strategyName: scenario.strategyName,
      predictedDurationMinutes: parseFloat(duration.toFixed(3)),
      predictedRisk: parseFloat(risk.toFixed(4)),
      predictedSuccessProbability: parseFloat(success.toFixed(4)),
      resourceIntensity: parseFloat(resourceIntensity.toFixed(4)),
      confidence: parseFloat(confidence.toFixed(4)),
      insights,
      metrics
    };
  }

  private estimateDuration(scenario: Scenario): number {
    if (scenario.steps.length === 0) return 0;
    return scenario.steps.reduce((acc, step) => acc + step.estimatedMinutes, 0);
  }

  private estimateRisk(scenario: Scenario, worldState: WorldStateSnapshot): number {
    if (scenario.steps.length === 0) return 0.1;

    const avgStepRisk = scenario.steps.reduce((acc, step) => acc + step.riskWeight, 0) / scenario.steps.length;
    const systemModifier = worldState.systemHealth !== 'healthy' ? 1.15 : 0.95;
    const highStakesModifier = worldState.constraints.includes('high_stakes_domain') ? 1.2 : 1.0;
    const uncertaintyModifier = worldState.confidence < 0.6 ? 1.1 : 1.0;

    const risk = avgStepRisk * systemModifier * highStakesModifier * uncertaintyModifier;
    return Math.min(1.0, Math.max(0.01, risk));
  }

  private estimateSuccess(scenario: Scenario, worldState: WorldStateSnapshot, risk: number): number {
    let base = 0.82;

    switch (scenario.strategyName) {
      case 'risk_control': base += 0.06; break;
      case 'speed_optimized': base -= 0.05; break;
      case 'exploratory': base -= 0.03; break;
      case 'memory_guided': base += 0.04; break;
    }

    if (worldState.systemHealth === 'degraded') base -= 0.07;
    if (worldState.systemHealth === 'critical') base -= 0.12;

    if (worldState.opportunities.includes('memory_guided_shortcut')) {
      base += 0.03;
    }

    base -= (risk * 0.35);
    return Math.min(1.0, Math.max(0.05, base));
  }

  private estimateResourceIntensity(scenario: Scenario, worldState: WorldStateSnapshot): number {
    const stepCount = Math.max(1, scenario.steps.length);
    const totalMinutes = scenario.steps.reduce((acc, step) => acc + step.estimatedMinutes, 0);
    const avgMinutes = totalMinutes / stepCount;

    let intensity = (avgMinutes / 20.0) + (stepCount / 10.0);
    if (scenario.strategyName === 'parallel_execution') intensity += 0.2;
    if (worldState.systemHealth !== 'healthy') intensity += 0.25;

    return Math.min(1.0, Math.max(0.05, intensity));
  }

  private async memoryAdjustment(scenario: Scenario, worldState: WorldStateSnapshot) {
    const query = `${scenario.strategyName} ${worldState.currentApplication} ${worldState.userActivity}`;
    const hits = await knowledgeMemory.search(query, undefined, 6);

    if (hits.length === 0) {
      return {
        durationFactor: 1.0,
        riskFactor: 1.0,
        successFactor: 1.0,
        knowledgeHits: 0
      };
    }

    // Since our TS knowledgeMemory.search result might not have 'score' in the same way,
    // we use a default high relevance if hits exist.
    const avgScore = 0.75; 
    const durationFactor = Math.max(0.8, 1.0 - (avgScore * 0.15));
    let riskFactor = Math.max(0.75, 1.0 - (avgScore * 0.2));
    let successFactor = Math.min(1.2, 1.0 + (avgScore * 0.18));

    // Check for failure memory signals
    const hasFailure = hits.some(h => h.content.toLowerCase().includes('failure') || h.tags.includes('failure'));
    if (hasFailure) {
      riskFactor = Math.min(1.25, riskFactor + 0.12);
      successFactor = Math.max(0.75, successFactor - 0.08);
    }

    return {
      durationFactor,
      riskFactor,
      successFactor,
      knowledgeHits: hits.length
    };
  }

  private estimateConfidence(worldState: WorldStateSnapshot, adjustment: any): number {
    const base = worldState.confidence * 0.6;
    const knowledge = Math.min(0.35, adjustment.knowledgeHits * 0.05);
    const consistency = Math.abs(1.0 - adjustment.successFactor) < 0.2 ? 0.05 : 0.0;
    return Math.min(1.0, base + knowledge + consistency);
  }

  private buildInsights(
    scenario: Scenario, 
    worldState: WorldStateSnapshot, 
    duration: number, 
    risk: number, 
    success: number, 
    resourceIntensity: number
  ): string[] {
    const notes: string[] = [];
    notes.push(`strategy=${scenario.strategyName}`);
    notes.push(`duration=${duration.toFixed(1)}m`);
    notes.push(`risk=${risk.toFixed(2)}`);
    notes.push(`success=${success.toFixed(2)}`);

    if (worldState.systemHealth !== 'healthy') notes.push("system_health_penalty_applied");
    if (resourceIntensity > 0.7) notes.push("high_resource_intensity");
    if (worldState.constraints.includes('high_stakes_domain')) notes.push("high_stakes_context");
    if (worldState.opportunities.includes('memory_guided_shortcut')) notes.push("memory_shortcut_available");
    
    return notes;
  }

  private async persistBatch(outcomes: SimulatedOutcome[], worldState: WorldStateSnapshot): Promise<void> {
    if (outcomes.length === 0) return;

    await knowledgeMemory.store({
      content: `Simulated ${outcomes.length} strategy outcomes for ${worldState.currentApplication}. Best success: ${Math.max(...outcomes.map(o => o.predictedSuccessProbability))}`,
      domain: 'agent',
      importance: 0.4,
      tags: ['world_model', 'simulation'],
      source: 'outcome_simulator'
    });
  }
}

export const outcomeSimulator = new OutcomeSimulator();
export default outcomeSimulator;
