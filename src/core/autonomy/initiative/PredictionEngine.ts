import { v4 as uuidv4 } from 'uuid';
import { ContextSnapshot } from '../../contracts/Domain';
import { BehaviorModel, BehaviorProfile } from './BehaviorModel';

export interface InitiativePrediction {
  prediction_id: string;
  intent: string;
  confidence: number;
  rationale: string;
  proposed_actions: string[];
  metadata: Record<string, any>;
}

/**
 * [PIXI] Prediction Engine
 * 
 * High-fidelity reification of PIXI.autonomy.initiative_engine.prediction_engine.
 * Maps context + behavior into likely intents.
 */
export class PredictionEngine {
  private counter = 0;

  constructor(private memory: any, private behaviorModel: BehaviorModel) {}

  public async predict(context: ContextSnapshot): Promise<InitiativePrediction[]> {
    const profile = this.behaviorModel.getProfile();
    let predictions: InitiativePrediction[] = [];

    // Rule 1: Application-specific proactive assistance
    predictions = predictions.concat(this.predictFromActiveApplication(context, profile));

    // Rule 2: Routine-based suggestions
    predictions = predictions.concat(this.predictFromBehaviorAlignment(context, profile));

    // Rule 3: Semantic memory hints
    predictions = predictions.concat(await this.predictFromMemory(context));

    const merged = this.deduplicate(predictions);
    const ranked = merged.sort((a, b) => b.confidence - a.confidence);
    
    await this.persistPredictions(context, ranked);
    return ranked;
  }

  private predictFromActiveApplication(context: ContextSnapshot, profile: BehaviorProfile): InitiativePrediction[] {
    const app = context.currentApplication.toLowerCase();
    const out: InitiativePrediction[] = [];

    if (app.includes('trading') || ['tradingview', 'mt5', 'terminal'].includes(app)) {
      out.push(this.mk({
        intent: 'fetch_market_news',
        confidence: 0.88,
        rationale: 'User is in trading environment; market context likely needed.',
        actions: ['Fetch latest headlines', 'Summarize top movers', 'Highlight risk events'],
        metadata: { trigger: 'application', app: context.currentApplication }
      }));
    }

    if (['vscode', 'cursor', 'pycharm', 'vs code'].includes(app)) {
      out.push(this.mk({
        intent: 'offer_code_assist',
        confidence: 0.74,
        rationale: 'Development app active; likely coding support opportunity.',
        actions: ['Check task status', 'Suggest next implementation step'],
        metadata: { trigger: 'application', app: context.currentApplication }
      }));
    }

    if (['browser', 'chrome', 'edge', 'firefox'].includes(app) && context.userActivity === 'research') {
      out.push(this.mk({
        intent: 'summarize_research',
        confidence: 0.71,
        rationale: 'Research activity detected in browser.',
        actions: ['Capture key findings', 'Generate summary notes'],
        metadata: { trigger: 'application_activity', app: context.currentApplication }
      }));
    }

    return out;
  }

  private predictFromBehaviorAlignment(context: ContextSnapshot, profile: BehaviorProfile): InitiativePrediction[] {
    const score = this.behaviorModel.scoreAlignment(context);
    const out: InitiativePrediction[] = [];

    if (score >= 0.8 && profile.command_topics.length > 0) {
      const topic = profile.command_topics[0];
      out.push(this.mk({
        intent: `prepare_${topic}_workspace`,
        confidence: Number(Math.min(0.92, 0.6 + score * 0.35).toFixed(3)),
        rationale: 'Current context match historical usage patterns.',
        actions: [`Preload resources for ${topic}`, 'Draft proactive checklist'],
        metadata: { trigger: 'behavior_alignment', alignment: score }
      }));
    }

    if (profile.preferred_time_blocks.includes(context.timeOfDay.toLowerCase()) && profile.preferences.routine_review) {
      out.push(this.mk({
        intent: 'routine_review',
        confidence: 0.67,
        rationale: 'Preferred time block and routine_review preference detected.',
        actions: ['Show routine dashboard', 'Surface pending follow-ups'],
        metadata: { trigger: 'time_preference', time_of_day: context.timeOfDay }
      }));
    }

    return out;
  }

  private async predictFromMemory(context: ContextSnapshot): Promise<InitiativePrediction[]> {
    const query = `${context.currentApplication} ${context.userActivity} ${context.timeOfDay}`;
    const hits = await this.memory.semanticSearch(query, 5);
    if (hits.length === 0) return [];

    const strongest = hits[0];
    const confidence = Number(Math.min(0.8, 0.45 + strongest.score * 0.45).toFixed(3));
    return [this.mk({
      intent: 'continue_recent_work',
      confidence,
      rationale: 'Semantic memory indicates related previous work.',
      actions: ['Recall relevant notes', 'Suggest continuation plan'],
      metadata: { trigger: 'semantic_memory', top_doc: strongest.doc_id }
    })];
  }

  private deduplicate(rows: InitiativePrediction[]): InitiativePrediction[] {
    const byIntent: Record<string, InitiativePrediction> = {};
    for (const row of rows) {
      const current = byIntent[row.intent];
      if (!current || row.confidence > current.confidence) {
        byIntent[row.intent] = row;
      }
    }
    return Object.values(byIntent);
  }

  private async persistPredictions(context: ContextSnapshot, predictions: InitiativePrediction[]): Promise<void> {
    if (predictions.length === 0) return;
    await this.memory.rememberShortTerm('initiative:last_predictions', {
      context,
      predictions: predictions.slice(0, 5),
      created_at: new Date().toISOString()
    }, ['initiative', 'prediction']);
  }

  private mk(args: { intent: string, confidence: number, rationale: string, actions: string[], metadata: any }): InitiativePrediction {
    this.counter++;
    return {
      prediction_id: `pred-${this.counter}`,
      intent: args.intent,
      confidence: Number(Math.max(0, Math.min(1, args.confidence)).toFixed(3)),
      rationale: args.rationale,
      proposed_actions: args.actions,
      metadata: args.metadata
    };
  }
}

