export interface IntentClassification {
  intent: string;
  confidence: number;
  deviceKind: string;
  requiresConfirmation: boolean;
  tags: string[];
  reasons: string[];
}

/**
 * [PIXI] Intent Classifier
 * 
 * Rule-based classifier for natural language command intents.
 */
export class IntentClassifier {
  private readonly INTENT_KEYWORDS: Record<string, string[]> = {
    system_control: ['open', 'launch', 'close', 'quit', 'lock', 'sleep', 'restart', 'shutdown', 'volume'],
    web_search: ['search', 'find', 'browse', 'google', 'news', 'web', 'website'],
    messaging: ['message', 'send', 'email', 'mail', 'text', 'whatsapp', 'slack', 'teams'],
    automation: ['automate', 'workflow', 'schedule', 'sync', 'download', 'upload'],
    api_call: ['api', 'endpoint', 'fetch', 'request', 'webhook'],
    content_creation: ['write', 'create', 'draft', 'generate', 'summarize'],
    multi_action: ['and then', 'then', 'after that', 'followed by']
  };

  public classify(text: string, deviceHint?: string): IntentClassification {
    const normalized = text.toLowerCase().trim();
    const scores = this.calculateScores(normalized);
    const { intent, score } = this.pickBestIntent(scores);

    const requiresConfirmation = ['system_control', 'messaging', 'automation', 'api_call'].includes(intent);
    const confidence = parseFloat(Math.min(0.99, 0.35 + score / 8.0).toFixed(3));

    return {
      intent,
      confidence: intent === 'multi_action' ? Math.max(confidence, 0.72) : confidence,
      deviceKind: deviceHint || this.getDeviceHintForIntent(intent),
      requiresConfirmation,
      tags: [intent, ...(requiresConfirmation ? ['confirmation'] : [])],
      reasons: [`Highest score: ${intent} (${score.toFixed(2)})`]
    };
  }

  private calculateScores(text: string): Record<string, number> {
    const scores: Record<string, number> = {};
    for (const intent in this.INTENT_KEYWORDS) {
      scores[intent] = 0;
      for (const keyword of this.INTENT_KEYWORDS[intent]) {
        if (text.includes(keyword)) {
          scores[intent] += 1.0 + Math.min(0.5, keyword.length / 20.0);
        }
      }
    }
    return scores;
  }

  private pickBestIntent(scores: Record<string, number>): { intent: string; score: number } {
    let bestIntent = 'system_control';
    let bestScore = -1;
    const order = ['multi_action', 'system_control', 'web_search', 'messaging', 'automation', 'api_call', 'content_creation'];
    
    for (const intent of order) {
      if (scores[intent] > bestScore) {
        bestScore = scores[intent];
        bestIntent = intent;
      }
    }
    return { intent: bestIntent, score: Math.max(0, bestScore) };
  }

  private getDeviceHintForIntent(intent: string): string {
    const hints: Record<string, string> = {
      system_control: 'desktop',
      web_search: 'web',
      messaging: 'mobile',
      automation: 'desktop',
      api_call: 'api',
      content_creation: 'desktop'
    };
    return hints[intent] || 'desktop';
  }
}

/**
 * [PIXI] Device Manager
 */
export interface DeviceProfile {
  deviceId: string;
  name: string;
  kind: 'desktop' | 'mobile' | 'web' | 'api';
  status: 'online' | 'offline' | 'busy';
  capabilities: string[];
}

export class DeviceManager {
  private devices: Map<string, DeviceProfile> = new Map();

  constructor() {
    this.seedDefaults();
  }

  public registerDevice(profile: DeviceProfile): void {
    this.devices.set(profile.deviceId, profile);
  }

  public getBestDevice(kind: string): DeviceProfile | undefined {
    return Array.from(this.devices.values())
      .find(d => d.kind === kind && d.status === 'online');
  }

  private seedDefaults(): void {
    this.registerDevice({
      deviceId: 'desktop-local',
      name: 'Desktop Local',
      kind: 'desktop',
      status: 'online',
      capabilities: ['browser', 'file_system', 'automation']
    });
    this.registerDevice({
      deviceId: 'web-session',
      name: 'Web Session',
      kind: 'web',
      status: 'online',
      capabilities: ['browser', 'api']
    });
  }
}
