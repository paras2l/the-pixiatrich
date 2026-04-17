import { PersonalityProfile } from './PersonalityProfile';
import { DecisionPhilosophy } from './DecisionPhilosophy';

export interface BehaviorInfluenceSummary {
  reasoningModifiers: Record<string, any>;
  goalModifiers: Record<string, any>;
  planningModifiers: Record<string, any>;
  actionModifiers: Record<string, any>;
  interactionModifiers: Record<string, any>;
}

/**
 * [PIXI] Behavior Controller
 * 
 * Transforms subsystem policies according to personality and philosophy.
 * Acts as the bridge between identity specifications and runtime execution layers.
 */
export class BehaviorController {
  private profile: PersonalityProfile;
  private philosophy: DecisionPhilosophy;

  constructor(profile: PersonalityProfile, philosophy: DecisionPhilosophy) {
    this.profile = profile;
    this.philosophy = philosophy;
  }

  /**
   * Applies identity preferences to reasoning engine parameters.
   */
  public applyToReasoning(reasoningInput: Record<string, any>, context: Record<string, any> = {}): Record<string, any> {
    const traits = this.profile.getTraits();
    const derived = this.profile.getDerivedTraits();
    const payload = { ...reasoningInput };

    payload.reasoning_style = this.profile.getStyleGuide();
    payload.analysis_depth = derived.precision > 0.8 ? 'deep' : derived.precision > 0.5 ? 'medium' : 'light';
    payload.hypothesis_breadth = 2 + Math.floor(traits.curiosity * 4);
    payload.needs_evidence_threshold = Number((0.5 + derived.precision * 0.4).toFixed(3));
    payload.risk_tolerance = traits.riskTolerance;

    return payload;
  }

  /**
   * Tunes goal prioritization and decomposition style.
   */
  public applyToGoalManager(goalPayload: Record<string, any>, context: Record<string, any> = {}): Record<string, any> {
    const traits = this.profile.getTraits();
    const payload = { ...goalPayload };

    payload.prioritize_long_term = this.philosophy.principles.longTermValue >= 0.7;
    payload.goal_risk_budget = Number(traits.riskTolerance.toFixed(3));
    payload.decomposition_mode = traits.verbosity > 0.7 ? 'detailed' : 'hybrid';
    payload.milestone_granularity = traits.adaptability > 0.8 ? 'course' : 'fine';
    payload.goal_alignment_weight = this.philosophy.principles.goalAlignment;

    return payload;
  }

  /**
   * Applies planning-time identity controls.
   */
  public applyToPlanning(planningPayload: Record<string, any>, context: Record<string, any> = {}): Record<string, any> {
    const traits = this.profile.getTraits();
    const derived = this.profile.getDerivedTraits();
    const payload = { ...planningPayload };

    payload.planning_strategy = derived.precision > 0.7 ? 'conservative' : 'balanced';
    payload.include_alternative_paths = traits.curiosity > 0.6;
    payload.validation_depth = traits.formality > 0.7 ? 'high' : 'medium';
    payload.deadline_assertiveness = Number(derived.assertiveness.toFixed(3));
    
    return payload;
  }

  /**
   * Applies guardrails and execution behavior to the action layer.
   */
  public applyToAction(actionPayload: Record<string, any>, context: Record<string, any> = {}): Record<string, any> {
    const traits = this.profile.getTraits();
    const derived = this.profile.getDerivedTraits();
    
    // Starting with philosophy-level defaults
    const payload = { ...actionPayload };
    payload.must_preserve_privacy = this.philosophy.constraints.preservePrivacyByDefault;
    payload.block_harmful_actions = this.philosophy.constraints.blockHarmfulActions;

    payload.execution_aggressiveness = Number(Math.max(0, derived.assertiveness - (1 - traits.riskTolerance) * 0.4).toFixed(3));
    payload.retry_policy = {
      max_retries: traits.riskTolerance > 0.7 ? 2 : 1,
      backoff: traits.proactivity > 0.7 ? 'linear' : 'none'
    };

    return payload;
  }

  /**
   * Creates a compact signature of current policy influences.
   */
  public identitySignature(context: Record<string, any> = {}): Record<string, any> {
    const traits = this.profile.getTraits();
    const derived = this.profile.getDerivedTraits();
    
    return {
      philosophy: this.philosophy.philosophyName,
      riskTolerance: Number(traits.riskTolerance.toFixed(3)),
      assertiveness: Number(derived.assertiveness.toFixed(3)),
      warmth: Number(derived.warmth.toFixed(2))
    };
  }
}
