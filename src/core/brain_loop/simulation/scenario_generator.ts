import { v4 as uuidv4 } from 'uuid';
import { Scenario, ScenarioType, ScenarioEvent } from './types';

/**
 * ScenarioGenerator - Generates multiple possible future scenarios based on world state and context.
 */
export class ScenarioGenerator {
  private readonly scenarioTemplates = {
    market_conditions: ['stable', 'growing', 'declining', 'volatile'],
    resource_availability: ['abundant', 'adequate', 'constrained', 'scarce'],
    stakeholder_alignment: ['aligned', 'mixed', 'conflicted'],
  };

  /**
   * Generate multiple scenarios for simulation.
   */
  public generateScenarios(
    worldState: Record<string, any>,
    context: Record<string, any>,
    timelineDays: number = 30,
    numScenarios: number = 10
  ): Scenario[] {
    const scenarios: Scenario[] = [];

    if (numScenarios <= 0) return scenarios;

    // Determine scenario distribution
    const optimisticCount = Math.max(1, Math.floor(numScenarios / 4));
    const pessimisticCount = Math.max(1, Math.floor(numScenarios / 4));
    const realisticCount = Math.max(1, Math.floor(numScenarios / 2));

    // Generate each type
    scenarios.push(...this.generateTypeScenarios(worldState, context, timelineDays, ScenarioType.OPTIMISTIC, optimisticCount));
    scenarios.push(...this.generateTypeScenarios(worldState, context, timelineDays, ScenarioType.PESSIMISTIC, pessimisticCount));
    scenarios.push(...this.generateTypeScenarios(worldState, context, timelineDays, ScenarioType.REALISTIC, realisticCount));

    // If we still need more, add alternatives
    if (scenarios.length < numScenarios) {
      const additionalCount = numScenarios - scenarios.length;
      scenarios.push(...this.generateTypeScenarios(worldState, context, timelineDays, ScenarioType.ALTERNATIVE, additionalCount));
    }

    // Normalize probabilities so they sum to 1.0 (equally weighted within the set)
    const totalScenarios = scenarios.length;
    scenarios.forEach(s => {
      s.probability = 1.0 / totalScenarios;
    });

    return scenarios;
  }

  private generateTypeScenarios(
    worldState: Record<string, any>,
    context: Record<string, any>,
    timelineDays: number,
    scenarioType: ScenarioType,
    count: number
  ): Scenario[] {
    const scenarios: Scenario[] = [];

    for (let i = 0; i < count; i++) {
      const scenario = this.createScenario(worldState, context, timelineDays, scenarioType);
      scenarios.push(scenario);
    }

    return scenarios;
  }

  private createScenario(
    worldState: Record<string, any>,
    context: Record<string, any>,
    timelineDays: number,
    scenarioType: ScenarioType
  ): Scenario {
    const projectedState = this.projectWorldState(worldState, timelineDays, scenarioType);
    const keyEvents = this.generateKeyEvents(worldState, timelineDays, scenarioType);
    const assumptions = this.generateAssumptions(scenarioType);

    return {
      scenarioId: uuidv4(),
      scenarioType,
      timelineDays,
      probability: 0.25, // Default, will be normalized
      worldStateChanges: projectedState,
      keyEvents,
      assumptions,
      createdAt: new Date().toISOString(),
    };
  }

  private projectWorldState(
    worldState: Record<string, any>,
    timelineDays: number,
    scenarioType: ScenarioType
  ): Record<string, any> {
    const projected: Record<string, any> = {};

    for (const [key, value] of Object.entries(worldState)) {
      if (typeof value === 'number') {
        projected[key] = this.projectNumericValue(value, timelineDays, scenarioType);
      } else if (value && typeof value === 'object' && !Array.isArray(value)) {
        projected[key] = this.projectWorldState(value, timelineDays, scenarioType);
      } else {
        projected[key] = value;
      }
    }

    return projected;
  }

  private projectNumericValue(value: number, timelineDays: number, scenarioType: ScenarioType): number {
    const dailyChangeRate = 0.05 / 365; // 5% annual growth default

    const scenarioFactors: Record<ScenarioType, number> = {
      [ScenarioType.OPTIMISTIC]: 1.5,
      [ScenarioType.PESSIMISTIC]: 0.5,
      [ScenarioType.REALISTIC]: 1.0,
      [ScenarioType.ALTERNATIVE]: 0.8 + Math.random() * 0.4,
    };

    const factor = scenarioFactors[scenarioType] || 1.0;
    const change = value * dailyChangeRate * timelineDays * factor;

    // Add some randomness
    const variance = change * (0.1 * Math.random());
    return value + change + variance;
  }

  private generateKeyEvents(
    worldState: Record<string, any>,
    timelineDays: number,
    scenarioType: ScenarioType
  ): ScenarioEvent[] {
    const events: ScenarioEvent[] = [];

    const eventCounts: Record<ScenarioType, number> = {
      [ScenarioType.OPTIMISTIC]: Math.floor(Math.random() * 3) + 2, // 2-4
      [ScenarioType.PESSIMISTIC]: Math.floor(Math.random() * 3) + 3, // 3-5
      [ScenarioType.REALISTIC]: Math.floor(Math.random() * 2) + 2, // 2-3
      [ScenarioType.ALTERNATIVE]: Math.floor(Math.random() * 3) + 1, // 1-3
    };

    const numEvents = eventCounts[scenarioType] || 2;

    for (let i = 0; i < numEvents; i++) {
      const day = Math.floor(Math.random() * timelineDays) + 1;
      const type = ['market_shift', 'opportunity', 'risk', 'catalyst'][Math.floor(Math.random() * 4)] as any;
      
      events.push({
        eventId: uuidv4(),
        day,
        type,
        description: this.generateEventDescription(scenarioType),
        impact: {
          severity: ['low', 'medium', 'high'][Math.floor(Math.random() * 3)] as any,
          affectedAreas: this.getRandomSample(['market', 'operations', 'resources', 'timeline'], Math.floor(Math.random() * 2) + 1),
        },
      });
    }

    return events.sort((a, b) => a.day - b.day);
  }

  private generateEventDescription(scenarioType: ScenarioType): string {
    const optimisticEvents = [
      'Market demand increases',
      'Key partnership secured',
      'Resource availability improves',
      'Critical risk mitigates',
      'Competitive advantage emerges',
    ];

    const pessimisticEvents = [
      'Market downturn occurs',
      'Key supplier fails',
      'Resource shortage develops',
      'Critical risk materializes',
      'Unexpected competition emerges',
    ];

    const realisticEvents = [
      'Moderate market change',
      'New information available',
      'Schedule adjustment needed',
      'Minor resource constraint',
      'Stakeholder feedback received',
    ];

    const pools: Record<ScenarioType, string[]> = {
      [ScenarioType.OPTIMISTIC]: optimisticEvents,
      [ScenarioType.PESSIMISTIC]: pessimisticEvents,
      [ScenarioType.REALISTIC]: realisticEvents,
      [ScenarioType.ALTERNATIVE]: [...optimisticEvents, ...pessimisticEvents],
    };

    const pool = pools[scenarioType] || realisticEvents;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  private generateAssumptions(scenarioType: ScenarioType): string[] {
    const assumptions = [
      'Current market trends continue with scenario-appropriate modifications',
      'Stakeholder behavior follows historical patterns',
      'No unprecedented external shocks occur',
      'Resource availability remains consistent with projections',
    ];

    const specific: Record<ScenarioType, string[]> = {
      [ScenarioType.OPTIMISTIC]: [
        'Favorable conditions persist',
        'Key opportunities materialize',
        'Execution proceeds smoothly',
      ],
      [ScenarioType.PESSIMISTIC]: [
        'Unfavorable conditions develop',
        'Key risks materialize',
        'Execution faces obstacles',
      ],
      [ScenarioType.REALISTIC]: [
        'Conditions are mixed',
        'Some plans succeed, others face headwinds',
      ],
      [ScenarioType.ALTERNATIVE]: [
        'Unexpected conditions emerge',
        'Unusual but plausible events occur',
      ],
    };

    return [...assumptions, ...(specific[scenarioType] || [])];
  }

  private getRandomSample<T>(arr: T[], n: number): T[] {
    const shuffled = [...arr].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, n);
  }
}
