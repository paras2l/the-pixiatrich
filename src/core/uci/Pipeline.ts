import { IntentClassifier, IntentClassification } from './Intelligence';
import { v4 as uuidv4 } from 'uuid';

export interface CommandAction {
  actionId: string;
  rawText: string;
  verb: string;
  target: string;
  intent: string;
  confidence: number;
  parameters: Record<string, any>;
  requiresConfirmation: boolean;
}

export interface ParsedCommand {
  commandId: string;
  originalText: string;
  normalizedText: string;
  primaryIntent: string;
  actions: CommandAction[];
  confidence: number;
  createdAt: string;
}

export interface CommandRoute {
  routeId: string;
  actionId: string;
  intent: string;
  subsystem: string;
  executor: 'skill' | 'agent' | 'device';
  skillName?: string;
  priority: number;
  requiresConfirmation: boolean;
}

/**
 * [PIXI] Command Parser
 */
export class CommandParser {
  private classifier: IntentClassifier;
  private readonly CONNECTOR_PATTERN = /\s+(?:and then|then|followed by|after that|next|also)\s+|[;,]/gi;

  constructor() {
    this.classifier = new IntentClassifier();
  }

  public parse(text: string): ParsedCommand {
    const normalized = text.trim();
    const segments = this.splitSegments(normalized);
    const actions = segments.map(s => this.parseAction(s));
    
    const primaryIntent = actions.length > 0 ? actions[0].intent : 'system_control';
    const totalConfidence = actions.reduce((acc, a) => acc + a.confidence, 0);

    return {
      commandId: `cmd-${uuidv4().substring(0, 8)}`,
      originalText: text,
      normalizedText: normalized,
      primaryIntent,
      actions,
      confidence: actions.length > 0 ? totalConfidence / actions.length : 0,
      createdAt: new Date().toISOString()
    };
  }

  private splitSegments(text: string): string[] {
    const parts = text.split(this.CONNECTOR_PATTERN).map(p => p.trim()).filter(p => !!p);
    return parts.length > 0 ? parts : [text];
  }

  private parseAction(text: string): CommandAction {
    const classification = this.classifier.classify(text);
    const words = text.split(' ');
    const verb = words[0].toLowerCase();
    const target = words.slice(1).join(' ');

    return {
      actionId: `act-${uuidv4().substring(0, 8)}`,
      rawText: text,
      verb,
      target,
      intent: classification.intent,
      confidence: classification.confidence,
      parameters: { target },
      requiresConfirmation: classification.requiresConfirmation
    };
  }
}

/**
 * [PIXI] Command Router
 */
export class CommandRouter {
  private readonly INTENT_SUBSYSTEM: Record<string, string> = {
    system_control: 'desktop',
    web_search: 'web',
    messaging: 'mobile',
    automation: 'desktop',
    api_call: 'api',
    content_creation: 'desktop'
  };

  public route(parsed: ParsedCommand): CommandRoute[] {
    return parsed.actions.map(action => {
      const subsystem = this.INTENT_SUBSYSTEM[action.intent] || 'orchestrator';
      const skillName = this.resolveSkill(action.intent);
      
      return {
        routeId: `route-${uuidv4().substring(0, 8)}`,
        actionId: action.actionId,
        intent: action.intent,
        subsystem,
        executor: skillName ? 'skill' : 'agent',
        skillName,
        priority: this.getPriority(action.intent),
        requiresConfirmation: action.requiresConfirmation
      };
    });
  }

  private resolveSkill(intent: string): string | undefined {
    const map: Record<string, string> = {
      web_search: 'research_snapshot',
      content_creation: 'synthesize_response',
      automation: 'workflow_builder'
    };
    return map[intent];
  }

  private getPriority(intent: string): number {
    if (intent === 'system_control') return 90;
    if (intent === 'automation') return 70;
    return 50;
  }
}
