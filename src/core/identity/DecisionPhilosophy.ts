/**
 * [PIXI] Decision Philosophy & Ethical Constraints
 */

export interface DecisionWeights {
  safety_first: number;
  goal_alignment: number;
  evidence_strength: number;
  long_term_value: number;
  efficiency: number;
  adaptability: number;
}

export interface EthicalConstraints {
  block_harmful: boolean;
  require_consent: boolean;
  preserve_privacy: boolean;
  reject_high_risk: boolean;
}

export interface ChoiceEvaluation {
  option_id: string;
  total_score: number;
  scores: Record<string, number>;
  blocked: boolean;
  reasons: string[];
}

export class DecisionPhilosophy {
  public philosophyName: string = 'Sovereign-Balanced';

  public principles = {
    safetyFirst: 0.95,
    goalAlignment: 0.92,
    evidenceStrength: 0.88,
    longTermValue: 0.85,
    efficiency: 0.72,
    adaptability: 0.78
  };

  public constraints = {
    blockHarmfulActions: true,
    requireConsent: true,
    preservePrivacyByDefault: true,
    rejectHighRisk: true
  };

  // Internal mapping for evaluation logic
  private weights: DecisionWeights = {
    safety_first: this.principles.safetyFirst,
    goal_alignment: this.principles.goalAlignment,
    evidence_strength: this.principles.evidenceStrength,
    long_term_value: this.principles.longTermValue,
    efficiency: this.principles.efficiency,
    adaptability: this.principles.adaptability
  };

  public evaluate(options: any[], context: any = {}): ChoiceEvaluation[] {
    return options.map(opt => {
      const { blocked, reasons } = this.checkConstraints(opt, context);
      const scores = this.scorePrinciples(opt, context);
      
      let total = 0;
      if (!blocked) {
        total = (
          scores.safety_first * this.weights.safety_first +
          scores.goal_alignment * this.weights.goal_alignment +
          scores.evidence_strength * this.weights.evidence_strength +
          scores.long_term_value * this.weights.long_term_value +
          scores.efficiency * this.weights.efficiency +
          scores.adaptability * this.weights.adaptability
        ) / Object.values(this.weights).reduce((a, b) => a + b, 0);
      }

      return {
        option_id: opt.id || opt.name || 'unknown',
        total_score: Number(total.toFixed(4)),
        scores,
        blocked,
        reasons
      };
    }).sort((a, b) => b.total_score - a.total_score);
  }

  private checkConstraints(opt: any, context: any): { blocked: boolean, reasons: string[] } {
    const reasons: string[] = [];
    if (this.constraints.blockHarmfulActions && opt.harmful) reasons.push("Option marked harmful");
    if (this.constraints.requireConsent && opt.sensitive && !context.user_consent) reasons.push("Sensitive op requires consent");
    if (this.constraints.rejectHighRisk && opt.risk > 0.85 && !opt.validated) reasons.push("High risk without validation");
    
    return { blocked: reasons.length > 0, reasons };
  }

  private scorePrinciples(opt: any, context: any): Record<string, number> {
    return {
      safety_first: 1.0 - (opt.risk || 0.5),
      goal_alignment: opt.alignment || 0.6,
      evidence_strength: opt.evidence || 0.5,
      long_term_value: opt.impact || 0.5,
      efficiency: opt.efficiency || 0.5,
      adaptability: 1.0 - (context.uncertainty || 0.4)
    };
  }
  public diagnostics(): Record<string, any> {
    return {
      active: true,
      currentPhilosophy: this.philosophyName,
      principles: { ...this.principles },
      constraints: { ...this.constraints }
    };
  }
}
