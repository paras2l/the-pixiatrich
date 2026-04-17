import { UnifiedIntentClassifier } from './IntentClassifier';

// CommandAction type moved to ../types/uci.ts
export type CommandAction = import('../../types/uci').ParsedAction;



// ParsedCommand type moved to ../../types/uci.ts
export type ParsedCommand = import('../../types/uci').ParsedCommand;



/**
 * Convert natural language instructions into structured command objects.
 */
export class UnifiedCommandParser {
  private static readonly CONNECTOR_PATTERN = /(?:\s+(?:and then|then|followed by|after that|next|also)\s+|[;,])/gi;
  private static readonly CHAIN_VERB_PATTERN = /\band\s+(?=(open|launch|start|search|find|send|message|email|close|quit|type|write|create|generate|set|turn|fetch|browse|download|upload|sync|run|play|pause|click|tap|api|call)\b)/gi;

  private static readonly VERB_MAP: Record<string, string> = {
    open: 'open_application',
    launch: 'open_application',
    start: 'open_application',
    close: 'close_application',
    quit: 'close_application',
    search: 'web_search',
    find: 'web_search',
    browse: 'web_browse',
    send: 'send_message',
    message: 'send_message',
    email: 'send_message',
    mail: 'send_message',
    type: 'type_text',
    write: 'type_text',
    create: 'create_content',
    generate: 'create_content',
    summarize: 'summarize_content',
    automate: 'automation',
    schedule: 'automation',
    sync: 'automation',
    fetch: 'api_request',
    call: 'api_request',
    api: 'api_request',
    click: 'ui_click',
    tap: 'ui_click',
    set: 'system_setting',
    turn: 'system_setting',
    play: 'media_control',
    pause: 'media_control',
    resume: 'media_control'
  };

  private classifier: UnifiedIntentClassifier;
  private counter: number = 0;

  constructor(classifier?: UnifiedIntentClassifier) {
    this.classifier = classifier || new UnifiedIntentClassifier();
  }

  public parse(text: string): ParsedCommand {
    const normalized = this.normalize(text);
    const segments = this.splitSegments(normalized);
    const actions = segments.map(seg => this.parseAction(seg)).filter(a => !!a);
    
    const primaryIntent = this.selectPrimaryIntent(actions, normalized);
    const confidence = this.selectConfidence(actions, primaryIntent);

    return {
      command_id: this.nextId(),
      original_text: text,
      normalized_text: normalized,
      primary_intent: primaryIntent,
      confidence,
      actions,
      metadata: {
        segment_count: actions.length,
        has_compound_actions: actions.length > 1
      },
      created_at: new Date().toISOString()
    };
  }

  public parseMany(texts: string[]): ParsedCommand[] {
    return texts.map(t => this.parse(t));
  }

  private parseAction(text: string): CommandAction {
    const classification = this.classifier.classify(text);
    const verb = this.extractVerb(text);
    const target = this.extractTarget(text, verb);
    const parameters = this.extractParameters(text, verb, target);

    return {
      action_id: this.nextId('act'),
      raw_text: text,
      verb,
      target,
      intent: classification.intent,
      confidence: classification.confidence,
      device_hint: classification.device_kind,
      requires_confirmation: classification.requires_confirmation,
      parameters,
      tags: [...classification.tags],
      metadata: { reasons: classification.reasons }
    };
  }

  private splitSegments(text: string): string[] {
    const chained = text.replace(UnifiedCommandParser.CHAIN_VERB_PATTERN, ' | ');
    const parts = chained.split(UnifiedCommandParser.CONNECTOR_PATTERN).map(p => p.trim()).filter(p => !!p);
    return parts.length > 0 ? parts : [text];
  }

  private extractVerb(text: string): string {
    const first = text.split(/\s+/)[0].toLowerCase();
    return UnifiedCommandParser.VERB_MAP[first] || (first || 'command');
  }

  private extractTarget(text: string, verb: string): string {
    const lowered = text.toLowerCase().trim();
    const strippingMap: Record<string, string[]> = {
      open_application: ['open', 'launch', 'start'],
      close_application: ['close', 'quit'],
      web_search: ['search', 'find', 'browse', 'google'],
      send_message: ['send', 'message', 'email', 'mail'],
      type_text: ['type', 'write', 'enter'],
      create_content: ['create', 'generate', 'draft'],
      api_request: ['fetch', 'call', 'api', 'request'],
      ui_click: ['click', 'tap'],
      system_setting: ['set', 'turn']
    };

    const wordsToStrip = strippingMap[verb];
    if (wordsToStrip) {
      return this.stripLeadingWords(lowered, wordsToStrip);
    }
    return lowered;
  }

  private extractParameters(text: string, verb: string, target: string): Record<string, any> {
    const params: Record<string, any> = {};
    const lower = text.toLowerCase();

    switch (verb) {
      case 'web_search':
        params['query'] = this.stripLeadingWords(lower, ['search', 'find', 'browse', 'google']);
        break;
      case 'open_application':
        params['app'] = target;
        break;
      case 'send_message':
        params['message'] = this.stripLeadingWords(lower, ['send', 'message', 'email', 'mail']);
        break;
      case 'type_text':
        params['text'] = this.stripLeadingWords(lower, ['type', 'write', 'enter']);
        break;
      case 'create_content':
        params['topic'] = target;
        break;
      case 'api_request':
        params['endpoint_or_subject'] = target;
        break;
      case 'system_setting':
        params['setting'] = target;
        break;
    }

    const urlMatch = text.match(/https?:\/\/\S+/i);
    if (urlMatch) params['url'] = urlMatch[0];

    const percMatch = lower.match(/(\d{1,3})%/);
    if (percMatch) params['percentage'] = parseInt(percMatch[1], 10);

    return params;
  }

  private selectPrimaryIntent(actions: CommandAction[], normalized: string): string {
    if (actions.length === 0) {
      return this.classifier.classify(normalized).intent;
    }
    const weights: Record<string, number> = {};
    actions.forEach(a => {
      weights[a.intent] = (weights[a.intent] || 0) + a.confidence;
    });

    return Object.entries(weights).sort((a, b) => b[1] - a[1])[0][0];
  }

  private selectConfidence(actions: CommandAction[], primaryIntent: string): number {
    if (actions.length === 0) return 0.0;
    const scores = actions.filter(a => a.intent === primaryIntent).map(a => a.confidence);
    const finalScores = scores.length > 0 ? scores : actions.map(a => a.confidence);
    return Number((finalScores.reduce((a, b) => a + b, 0) / finalScores.length).toFixed(3));
  }

  private normalize(text: string): string {
    return text.trim().replace(/\s+/g, ' ');
  }

  private stripLeadingWords(text: string, words: string[]): string {
    let result = text.trim();
    for (const word of words) {
      if (result.startsWith(`${word} `)) {
        return result.substring(word.length + 1).trim();
      }
    }
    return result;
  }

  private nextId(prefix: string = 'cmd'): string {
    this.counter++;
    return `${prefix}-${this.counter}`;
  }
}
