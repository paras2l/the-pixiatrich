export interface IntentClassification {
  intent: string;
  confidence: number;
  device_kind: string;
  requires_confirmation: boolean;
  tags: string[];
  reasons: string[];
  metadata: Record<string, any>;
}

/**
 * Rule-based classifier for natural language command intents.
 */
export class UnifiedIntentClassifier {
  private static readonly INTENT_KEYWORDS: Record<string, string[]> = {
    system_control: [
      'open', 'launch', 'close', 'quit', 'lock', 'sleep', 'restart', 'shutdown', 'volume', 'clipboard'
    ],
    web_search: [
      'search', 'find', 'browse', 'google', 'news', 'web', 'website', 'browser'
    ],
    messaging: [
      'message', 'send', 'email', 'mail', 'text', 'reply', 'whatsapp', 'slack', 'teams'
    ],
    automation: [
      'automate', 'workflow', 'schedule', 'sync', 'download', 'upload', 'extract', 'transform', 'api'
    ],
    api_call: [
      'api', 'endpoint', 'fetch', 'request', 'webhook', 'integration'
    ],
    content_creation: [
      'write', 'create', 'draft', 'generate', 'summarize', 'script', 'document'
    ],
    multi_action: [
      'and then', 'then', 'after that', 'followed by'
    ]
  };

  private static readonly DEVICE_HINTS: Record<string, string> = {
    system_control: 'desktop',
    web_search: 'web',
    messaging: 'mobile',
    automation: 'desktop',
    api_call: 'api',
    content_creation: 'desktop',
    multi_action: 'desktop'
  };

  public classify(text: string, options?: { deviceHint?: string }): IntentClassification {
    const normalized = this.normalize(text);
    const scores = this.calculateScores(normalized);
    const { intent, score } = this.pickBestIntent(scores);

    if (options?.deviceHint && ['desktop', 'mobile', 'web', 'api'].includes(options.deviceHint)) {
      scores[intent] += 0.1;
    }

    const requiresConfirmation = ['system_control', 'messaging', 'automation', 'api_call'].includes(intent);
    let confidence = Number(Math.min(0.99, 0.35 + score / 8.0).toFixed(3));
    
    if (intent === 'multi_action') {
      confidence = Math.max(confidence, 0.72);
    }

    const reasons = this.generateReasons(scores, intent);
    const tags = [intent];
    if (requiresConfirmation) tags.push('confirmation');
    if (normalized.includes('search')) tags.push('search');
    if (normalized.includes('api')) tags.push('api');

    return {
      intent,
      confidence,
      device_kind: options?.deviceHint || UnifiedIntentClassifier.DEVICE_HINTS[intent] || 'desktop',
      requires_confirmation: requiresConfirmation,
      tags,
      reasons,
      metadata: { scores }
    };
  }

  public classifyMany(texts: string[], options?: { deviceHint?: string }): IntentClassification[] {
    return texts.map(t => this.classify(t, options));
  }

  public explain(text: string): string {
    const row = this.classify(text);
    return `intent=${row.intent} confidence=${row.confidence.toFixed(2)} device=${row.device_kind} reasons=${row.reasons.slice(0, 3).join('; ')}`;
  }

  private normalize(value: string): string {
    return value.toLowerCase().trim().replace(/\s+/g, ' ');
  }

  private calculateScores(text: string): Record<string, number> {
    const scores: Record<string, number> = {};
    Object.keys(UnifiedIntentClassifier.INTENT_KEYWORDS).forEach(intent => {
      scores[intent] = 0.0;
      UnifiedIntentClassifier.INTENT_KEYWORDS[intent].forEach(keyword => {
        if (text.includes(keyword)) {
          scores[intent] += 1.0 + Math.min(0.5, keyword.length / 20.0);
        }
      });
    });

    if (/(?: and | then | followed by | after that )/.test(text)) {
      scores['multi_action'] += 1.2;
    }
    if (/(?:chrome|browser|website)/.test(text)) {
      scores['web_search'] += 0.5;
    }
    if (/(?:desktop|computer|window|app)/.test(text)) {
      scores['system_control'] += 0.4;
    }
    if (/(?:mobile|phone|android|ios|sms)/.test(text)) {
      scores['messaging'] += 0.5;
    }
    return scores;
  }

  private pickBestIntent(scores: Record<string, number>): { intent: string, score: number } {
    const intents = ['multi_action', 'system_control', 'web_search', 'messaging', 'automation', 'api_call', 'content_creation'];
    let bestIntent = 'system_control';
    let bestScore = -1.0;

    intents.forEach(intent => {
      const score = scores[intent] || 0.0;
      if (score > bestScore) {
        bestIntent = intent;
        bestScore = score;
      }
    });

    return { intent: bestIntent, score: Math.max(0.0, bestScore) };
  }

  private generateReasons(scores: Record<string, number>, intent: string): string[] {
    const ordered = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    const top = ordered[0] || [intent, 0];
    const second = ordered[1] || [intent, 0];
    return [
      `highest score: ${top[0]}=${top[1].toFixed(2)}`,
      `runner-up: ${second[0]}=${second[1].toFixed(2)}`
    ];
  }
}
