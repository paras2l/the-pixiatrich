import { ContextSnapshot } from '../../contracts/Domain';
import { InitiativePrediction } from './PredictionEngine';

export interface InitiativeSuggestion {
  suggestion_id: string;
  title: string;
  details: string;
  confidence: number;
  suggestion_type: string;
  auto_executable: boolean;
  action_payload: Record<string, any>;
}

/**
 * [PIXI] Suggestion Generator
 * 
 * High-fidelity reification of PIXI.autonomy.initiative_engine.suggestion_generator.
 */
export class SuggestionGenerator {
  private counter = 0;

  constructor(private memory: any) {}

  public async generate(
    context: ContextSnapshot,
    predictions: InitiativePrediction[],
    auto_execution_enabled: boolean = false
  ): Promise<InitiativeSuggestion[]> {
    const suggestions: InitiativeSuggestion[] = predictions.map(p => this.fromPrediction(p, auto_execution_enabled));
    const ranked = suggestions.sort((a, b) => b.confidence - a.confidence);
    await this.persist(context, ranked);
    return ranked;
  }

  private fromPrediction(prediction: InitiativePrediction, auto_execution_enabled: boolean): InitiativeSuggestion {
    this.counter++;
    let type = 'assistive';
    let auto = false;
    let title = 'Suggested Action';
    const payload: Record<string, any> = { intent: prediction.intent, actions: prediction.proposed_actions };

    switch (prediction.intent) {
      case 'fetch_market_news':
        title = 'Fetch Market News Now';
        type = 'market_intel';
        auto = auto_execution_enabled;
        payload.news_scope = 'global_markets';
        payload.priority = 'high';
        break;
      case 'offer_code_assist':
        title = 'Offer Coding Assistance';
        type = 'developer_support';
        payload.mode = 'next_step';
        break;
      case 'summarize_research':
        title = 'Summarize Current Research';
        type = 'research_support';
        auto = auto_execution_enabled;
        payload.format = 'bulleted_summary';
        break;
      case 'continue_recent_work':
        title = 'Continue Recent Work';
        type = 'continuation';
        payload.mode = 'resume';
        break;
      default:
        if (prediction.intent.startsWith('prepare_')) {
          const topic = prediction.intent.replace('prepare_', '').replace('_workspace', '');
          title = `Prepare ${topic.charAt(0).toUpperCase() + topic.slice(1)} Workspace`;
          type = 'workspace_prep';
          auto = auto_execution_enabled;
          payload.topic = topic;
        }
        break;
    }

    return {
      suggestion_id: `s-${this.counter}`,
      title,
      details: prediction.rationale,
      confidence: prediction.confidence,
      suggestion_type: type,
      auto_executable: auto,
      action_payload: payload
    };
  }

  private async persist(context: ContextSnapshot, suggestions: InitiativeSuggestion[]): Promise<void> {
    await this.memory.rememberShortTerm('initiative:last_suggestions', {
      context,
      suggestions: suggestions.slice(0, 10),
      created_at: new Date().toISOString()
    }, ['initiative', 'suggestion']);
  }
}

