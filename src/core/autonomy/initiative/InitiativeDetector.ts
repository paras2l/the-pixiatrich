import { ContextSnapshot } from '../../contracts/Domain';
import { BehaviorModel } from './BehaviorModel';
import { PredictionEngine } from './PredictionEngine';
import { SuggestionGenerator, InitiativeSuggestion } from './SuggestionGenerator';

export interface InitiativeDecision {
  should_trigger: boolean;
  reason: string;
  confidence: number;
}

/**
 * [PIXI] Initiative Detector
 * 
 * High-fidelity reification of PIXI.autonomy.initiative_engine.initiative_detector.
 */
export class InitiativeDetector {
  private lastTriggerTs = 0;
  private stopFlag = false;

  constructor(
    private contextEngine: any,
    private memory: any,
    private behaviorModel: BehaviorModel,
    private predictionEngine: PredictionEngine,
    private suggestionGenerator: SuggestionGenerator,
    private threshold: number = 0.65,
    private cooldown: number = 20000 // 20s in ms
  ) {}

  public async evaluateOnce(autoExecution: boolean = false): Promise<any> {
    const context = await this.contextEngine.collect();
    await this.behaviorModel.ingestContext(context);
    const profile = await this.behaviorModel.rebuildProfile();

    const decision = this.shouldTrigger(context, profile.confidence);
    if (!decision.should_trigger) {
      return { triggered: false, decision, context };
    }

    const predictions = await this.predictionEngine.predict(context);
    const filtered = predictions.filter(p => p.confidence >= this.threshold);
    const suggestions = await this.suggestionGenerator.generate(context, filtered, autoExecution);

    this.lastTriggerTs = Date.now();
    await this.persistDetection(context, filtered, suggestions, decision);

    return {
      triggered: true,
      decision,
      context,
      predictions: filtered,
      suggestions
    };
  }

  private shouldTrigger(context: ContextSnapshot, behaviorConfidence: number): InitiativeDecision {
    const now = Date.now();
    if ((now - this.lastTriggerTs) < this.cooldown) {
      return { should_trigger: false, reason: 'cooldown_active', confidence: 0 };
    }

    const app = context.currentApplication.toLowerCase();
    const activity = context.userActivity.toLowerCase();

    let base = 0.3;
    let reason = 'baseline';

    if (['tradingview', 'mt5', 'terminal', 'trading'].some(t => app.includes(t))) {
      base += 0.35;
      reason = 'high_value_app';
    }

    if (['analysis', 'research', 'development'].includes(activity)) {
      base += 0.15;
    }

    if (['morning', 'evening'].includes(context.timeOfDay.toLowerCase())) {
      base += 0.05;
    }

    base += behaviorConfidence * 0.25;
    const confidence = Number(Math.min(1.0, base).toFixed(3));

    return {
      should_trigger: confidence >= this.threshold,
      reason,
      confidence
    };
  }

  private async persistDetection(context: ContextSnapshot, predictions: any[], suggestions: InitiativeSuggestion[], decision: InitiativeDecision): Promise<void> {
    const payload = {
      timestamp: new Date().toISOString(),
      decision,
      context,
      predictions: predictions.map(p => ({ intent: p.intent, confidence: p.confidence })),
      suggestions: suggestions.map(s => ({ title: s.title, confidence: s.confidence, auto: s.auto_executable }))
    };

    await this.memory.rememberShortTerm('initiative:last_detection', payload, ['initiative', 'detector']);
  }
}

