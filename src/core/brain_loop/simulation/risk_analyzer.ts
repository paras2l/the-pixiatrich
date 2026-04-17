import { v4 as uuidv4 } from 'uuid';
import { 
  RiskFactor, 
  Scenario, 
  ScenarioType 
} from './types';

/**
 * RiskAnalyzer - Evaluates risk factors and uncertainty in predicted outcomes.
 * SOVEREIGN PIXI Logic.
 */
export class RiskAnalyzer {
  private readonly riskCategories = {
    market: { description: 'Market and external factors', triggers: ['demand', 'competition', 'trends'] },
    operational: { description: 'Execution and resource risks', triggers: ['resources', 'timeline', 'complexity'] },
    technical: { description: 'Technical and implementation risks', triggers: ['complexity', 'unknowns', 'dependencies'] },
    strategic: { description: 'Goal alignment and strategy risks', triggers: ['alignment', 'priorities', 'changes'] },
  };

  private readonly standardMitigations: Record<string, string[]> = {
    market: ['Monitor market trends continuously', 'Maintain flexibility in strategy', 'Develop contingency plans'],
    operational: ['Allocate sufficient resources', 'Create detailed timeline and checkpoints', 'Reduce complexity where possible'],
    technical: ['Prototype and test early', 'Manage dependencies carefully', 'Plan for skill gaps'],
    strategic: ['Maintain clear goal alignment', 'Regular review and adjustment', 'Stakeholder communication'],
  };

  /**
   * Analyze risks specific to a strategy and its simulated outcomes.
   */
  public analyzeStrategyRisks(
    strategy: Record<string, any>,
    scenarios: Scenario[],
    outcomes: any
  ): {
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
  } {
    const risks: RiskFactor[] = [];
    
    // Identify risks based on strategy characteristics
    for (const scenario of scenarios) {
      risks.push(...this.identifyScenarioRisks(strategy, scenario));
    }

    // Identify risks from outcomes
    const executionRisk = this.assessExecutionRisk(outcomes);
    if (executionRisk) risks.push(executionRisk);

    const uncertaintyRisk = this.assessOutcomeUncertainty(outcomes);
    if (uncertaintyRisk) risks.push(uncertaintyRisk);

    // Aggregate by category
    const risksByCategory: Record<string, number[]> = {};
    for (const risk of risks) {
      if (!risksByCategory[risk.riskCategory]) risksByCategory[risk.riskCategory] = [];
      risksByCategory[risk.riskCategory].push(risk.severity);
    }

    const categoryAverages: Record<string, number> = {};
    for (const [cat, severities] of Object.entries(risksByCategory)) {
      categoryAverages[cat] = severities.reduce((a, b) => a + b, 0) / severities.length;
    }

    const totalRisk = risks.length > 0 ? risks.reduce((a, b) => a + b.severity, 0) / risks.length : 0;

    return {
      totalRisk,
      criticalRisks: risks.filter(r => r.severity > 0.6),
      averageSeverity: totalRisk,
      risksByCategory: categoryAverages,
      mitigations: this.recommendMitigations(risks),
    };
  }

  private identifyScenarioRisks(strategy: Record<string, any>, scenario: Scenario): RiskFactor[] {
    const risks: RiskFactor[] = [];

    // Check scenario type
    if (scenario.scenarioType === ScenarioType.PESSIMISTIC) {
      risks.push({
        riskId: uuidv4(),
        riskName: 'Adverse Experimental Conditions',
        riskCategory: 'market',
        probability: 0.7,
        impact: 0.8,
        severity: 0.56,
        mitigation: 'Plan for contingency scenarios and maintain flexibility',
        triggeringFactors: ['external_volatility'],
      });
    }

    // Strategy complexity check
    const complexity = strategy.complexity || 50;
    if (complexity > 70) {
      risks.push({
        riskId: uuidv4(),
        riskName: 'High Complexity Execution Risk',
        riskCategory: 'technical',
        probability: 0.6,
        impact: 0.7,
        severity: 0.42,
        mitigation: 'Break down into smaller milestones with regular reviews',
        triggeringFactors: ['logic_depth'],
      });
    }

    return risks;
  }

  private assessExecutionRisk(outcomes: any): RiskFactor | null {
    const successRate = outcomes.overallSuccessRate || 0.5;
    if (successRate < 0.6) {
      const probability = 1.0 - successRate;
      return {
        riskId: uuidv4(),
        riskName: 'Execution Failure Risk',
        riskCategory: 'operational',
        probability,
        impact: 0.8,
        severity: probability * 0.8,
        mitigation: 'Increase resources or refine strategy parameters',
        triggeringFactors: ['simulation_failure_rate'],
      };
    }
    return null;
  }

  private assessOutcomeUncertainty(outcomes: any): RiskFactor | null {
    const confidence = outcomes.overallConfidence || 0.5;
    if (confidence < 0.5) {
      const probability = 1.0 - confidence;
      return {
        riskId: uuidv4(),
        riskName: 'Predictive Uncertainty',
        riskCategory: 'strategic',
        probability,
        impact: 0.6,
        severity: probability * 0.6,
        mitigation: 'Gather more data or perform localized testing',
        triggeringFactors: ['low_confidence_score'],
      };
    }
    return null;
  }

  private recommendMitigations(risks: RiskFactor[]): any[] {
    const mitigations: any[] = [];
    const seenCategories = new Set<string>();

    const sorted = [...risks].sort((a, b) => b.severity - a.severity);

    for (const risk of sorted.slice(0, 5)) {
      if (!seenCategories.has(risk.riskCategory)) {
        mitigations.push({
          riskId: risk.riskId,
          riskName: risk.riskName,
          category: risk.riskCategory,
          mitigation: risk.mitigation || (this.standardMitigations[risk.riskCategory] ? this.standardMitigations[risk.riskCategory][0] : 'Generic mitigation'),
          priority: risk.severity > 0.7 ? 'critical' : risk.severity > 0.4 ? 'high' : 'medium',
        });
        seenCategories.add(risk.riskCategory);
      }
    }

    return mitigations;
  }
}
