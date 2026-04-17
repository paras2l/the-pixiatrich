/**
 * Simulation Types - Core interfaces for the predictive simulation engine.
 */

export enum ScenarioType {
  OPTIMISTIC = 'optimistic',
  PESSIMISTIC = 'pessimistic',
  REALISTIC = 'realistic',
  ALTERNATIVE = 'alternative'
}

export interface Scenario {
  scenarioId: string;
  scenarioType: ScenarioType;
  timelineDays: number;
  probability: number;
  worldStateChanges: Record<string, any>;
  keyEvents: ScenarioEvent[];
  assumptions: string[];
  createdAt: string;
}

export interface ScenarioEvent {
  eventId: string;
  day: number;
  type: 'market_shift' | 'opportunity' | 'risk' | 'catalyst';
  description: string;
  impact: {
    severity: 'low' | 'medium' | 'high';
    affectedAreas: string[];
  };
}

export interface SimulatedStep {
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
  success: boolean;
  stepsCompleted: number;
  stepsFailed: number;
  totalDurationDays: number;
  finalState: Record<string, any>;
  bottlenecks: string[];
  milestones: Array<{
    step: string;
    day: number;
    stateUpdate: Record<string, any>;
  }>;
}

export interface OutcomePrediction {
  predictionId: string;
  strategyId: string;
  scenarioId: string;
  successProbability: number;
  outcomeValue: number;
  timeToCompletion: number;
  confidence: number;
  reasoning: string;
}

export interface RiskFactor {
  riskId: string;
  riskName: string;
  riskCategory: 'market' | 'technical' | 'operational' | 'strategic';
  probability: number;
  impact: number;
  severity: number;
  mitigation: string;
  triggeringFactors: string[];
}

export interface SimulationResult {
  simulationId: string;
  strategyId: string;
  timestamp: string;
  scenarios: Scenario[];
  executions: SimulationExecution[];
  predictions: {
    individual: OutcomePrediction[];
    overallSuccessRate: number;
    expectedOutcomeValue: number;
    expectedTimeDays: number;
    overallConfidence: number;
    bestCase: number;
    worstCase: number;
    mostLikely: number;
  };
  risks: {
    totalRisk: number;
    criticalRisks: RiskFactor[];
    averageSeverity: number;
    risksByCategory: Record<string, number>;
    mitigations: Array<{
      riskId: string;
      riskName: string;
      category: string;
      mitigation: string;
      priority: 'critical' | 'high' | 'medium';
    }>;
  };
}

export interface SimulationRecord {
  recordId: string;
  simulationId: string;
  timestamp: string;
  worldStateSnapshot: Record<string, any>;
  strategiesTested: string[];
  bestStrategy: string;
  actualOutcome?: Record<string, any>;
  predictedOutcome: any;
  predictionAccuracy: number;
  learningInsights: string[];
}
