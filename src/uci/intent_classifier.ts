// Intent classifier for the PIXI Unified Command Interface (TypeScript)

export interface IntentClassification {
  intent: string;
  confidence: number;
  device_kind: string;
  requires_confirmation: boolean;
  tags: string[];
  reasons: string[];
  metadata: Record<string, any>;
}

export class UnifiedIntentClassifier {
  private static INTENT_KEYWORDS: Record<string, string[]> = {
    system_control: [
      'open', 'launch', 'close', 'quit', 'lock', 'sleep', 'restart', 'shutdown', 'volume', 'clipboard',
    ],
    web_search: [
      'search', 'find', 'browse', 'google', 'news', 'web', 'website', 'browser',
    ],
    messaging: [
      'message', 'send', 'email', 'mail', 'text', 'reply', 'whatsapp', 'slack', 'teams',
    ],
    automation: [
      'automate', 'workflow', 'schedule',
    ],
  };

  classify(text: string): IntentClassification {
    const lower = text.toLowerCase();
    for (const [intent, keywords] of Object.entries(UnifiedIntentClassifier.INTENT_KEYWORDS)) {
      for (const kw of keywords) {
        if (lower.includes(kw)) {
          return {
            intent,
            confidence: 0.9,
            device_kind: 'desktop',
            requires_confirmation: false,
            tags: [intent],
            reasons: [`matched keyword: ${kw}`],
            metadata: {},
          };
        }
      }
    }
    return {
      intent: 'unknown',
      confidence: 0.1,
      device_kind: 'desktop',
      requires_confirmation: false,
      tags: [],
      reasons: ['no match'],
      metadata: {},
    };
  }
}

