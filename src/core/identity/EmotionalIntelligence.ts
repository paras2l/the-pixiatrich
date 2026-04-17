import { SystemBus } from '../event_bus';
import { MemorySystem } from '../memory/MemorySystem';

export type EmotionLabel = 'neutral' | 'happy' | 'sad' | 'angry' | 'surprised' | 'relaxed' | 'fear';

export type ReactionStyle = 
  | 'calm_supportive'
  | 'warm_enthusiastic'
  | 'gentle_reassuring'
  | 'firm_precise'
  | 'alert_brief'
  | 'steady_balanced';

export interface EmotionSnapshot {
  emotion: EmotionLabel;
  confidence: number;
  intensity: number;
  valence: number;
  arousal: number;
  reactionStyle: ReactionStyle;
  decayMs: number;
  source: 'text' | 'voice' | 'hybrid';
  detectedAt: number;
}

export interface EmotionTurn {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface EmotionReactionPolicy {
  trend: 'escalating' | 'cooling' | 'stable' | 'volatile';
  styleBias: 'deescalate' | 'reassure' | 'energize' | 'steady';
  responsePacing: 'brief' | 'balanced' | 'detailed';
  carryOverMs: number;
}

export interface ResolvedEmotionState {
  snapshot: EmotionSnapshot;
  policy: EmotionReactionPolicy;
}

interface EmotionProfile {
  emotion: EmotionLabel;
  valence: number;
  arousal: number;
  baseReactionStyle: ReactionStyle;
  decayMs: number;
}

const PROFILES: Record<EmotionLabel, EmotionProfile> = {
  neutral: { emotion: 'neutral', valence: 0.0, arousal: 0.35, baseReactionStyle: 'steady_balanced', decayMs: 7000 },
  happy: { emotion: 'happy', valence: 0.85, arousal: 0.72, baseReactionStyle: 'warm_enthusiastic', decayMs: 9000 },
  sad: { emotion: 'sad', valence: -0.65, arousal: 0.28, baseReactionStyle: 'gentle_reassuring', decayMs: 12000 },
  angry: { emotion: 'angry', valence: -0.75, arousal: 0.82, baseReactionStyle: 'firm_precise', decayMs: 8000 },
  surprised: { emotion: 'surprised', valence: 0.1, arousal: 0.9, baseReactionStyle: 'alert_brief', decayMs: 5000 },
  relaxed: { emotion: 'relaxed', valence: 0.55, arousal: 0.22, baseReactionStyle: 'calm_supportive', decayMs: 11000 },
  fear: { emotion: 'fear', valence: -0.8, arousal: 0.76, baseReactionStyle: 'gentle_reassuring', decayMs: 7000 },
};

const EMOTION_KEYWORDS: Record<EmotionLabel, string[]> = {
  neutral: ['okay', 'fine', 'normal', 'alright'],
  happy: ['happy', 'great', 'awesome', 'nice', 'love', 'excited', 'amazing', 'good'],
  sad: ['sad', 'down', 'upset', 'low', 'hurt', 'disappointed', 'lonely', 'tired'],
  angry: ['angry', 'mad', 'annoyed', 'frustrated', 'hate', 'wtf', 'broken', 'stupid'],
  surprised: ['wow', 'what', 'unexpected', 'surprised', 'really', 'seriously', 'omg'],
  relaxed: ['calm', 'chill', 'relaxed', 'peaceful', 'slow', 'steady'],
  fear: ['afraid', 'scared', 'fear', 'anxious', 'worry', 'panic', 'unsafe'],
};

/**
 * [PIXI] Emotional Intelligence Core
 * 
 * Analyzes interaction sentiment and manages the system's emotional state
 * to ensure empathetic and contextually appropriate responses.
 */
export class EmotionalIntelligence {
  private lastResolved: EmotionSnapshot | null = null;
  private memory: MemorySystem;
  private bus?: SystemBus;

  constructor(memory: MemorySystem, bus?: SystemBus) {
    this.memory = memory;
    this.bus = bus;
  }

  /**
   * Performs keyword-based emotion detection on a string of text.
   */
  public analyzeText(text: string, source: 'text' | 'voice' | 'hybrid' = 'text'): EmotionSnapshot {
    const tokens = this.tokenize(text);
    const scores: Record<EmotionLabel, number> = {
      neutral: 0, happy: 0, sad: 0, angry: 0, surprised: 0, relaxed: 0, fear: 0
    };

    for (const [label, keywords] of Object.entries(EMOTION_KEYWORDS)) {
      for (const kw of keywords) {
        if (tokens.includes(kw)) {
          scores[label as EmotionLabel]++;
        }
      }
    }

    const totalHits = Object.values(scores).reduce((a, b) => a + b, 0);
    const ranked = (Object.entries(scores) as [EmotionLabel, number][]).sort((a, b) => b[1] - a[1]);
    const [topEmotion, topScore] = ranked[0];

    // Compute confidence
    const dominance = totalHits > 0 ? topScore / totalHits : 0;
    const confidence = totalHits > 0 ? this.clamp(0.42 + dominance * 0.52, 0.32, 0.97) : 0.32;
    
    const resolvedLabel = confidence < 0.45 ? 'neutral' : topEmotion;
    
    // Compute intensity
    const density = tokens.length > 0 ? topScore / tokens.length : 0;
    const intensity = resolvedLabel === 'neutral' ? 0.3 : this.clamp(0.35 + density * 2.1, 0.2, 1);
    
    const profile = PROFILES[resolvedLabel];

    return {
      emotion: resolvedLabel,
      confidence,
      intensity,
      valence: profile.valence,
      arousal: profile.arousal,
      reactionStyle: this.pickReactionStyle(resolvedLabel, intensity),
      decayMs: profile.decayMs,
      source,
      detectedAt: Date.now() / 1000
    };
  }

  /**
   * Resolves the current state by mixing the current capture with decayed historical turns.
   */
  public resolveWithDecay(base: EmotionSnapshot, recentTurns: EmotionTurn[] = []): ResolvedEmotionState {
    const now = Date.now() / 1000;
    const previousEmotion = this.lastResolved?.emotion || 'none';
    const userTurns = recentTurns.filter(t => t.role === 'user').slice(-6);

    if (userTurns.length === 0) {
      const policy = this.buildReactionPolicy(base, this.lastResolved);
      this.lastResolved = base;
      return { snapshot: base, policy };
    }

    const scores: Record<EmotionLabel, number> = {
      neutral: 0, happy: 0, sad: 0, angry: 0, surprised: 0, relaxed: 0, fear: 0
    };

    let totalWeight = 1.4;
    let weightedValence = base.valence * totalWeight;
    let weightedArousal = base.arousal * totalWeight;
    let weightedIntensity = base.intensity * totalWeight;
    let weightedConfidence = base.confidence * totalWeight;
    
    scores[base.emotion] += totalWeight * Math.max(0.2, base.confidence);

    for (const turn of userTurns) {
      const inferred = this.analyzeText(turn.content);
      const ageMs = Math.max(0, (now - turn.timestamp) * 1000);
      const weight = Math.pow(Math.E, -ageMs / Math.max(1000, inferred.decayMs));
      
      totalWeight += weight;
      weightedValence += inferred.valence * weight;
      weightedArousal += inferred.arousal * weight;
      weightedIntensity += inferred.intensity * weight;
      weightedConfidence += inferred.confidence * weight;
      scores[inferred.emotion] += weight * Math.max(0.2, inferred.confidence);
    }

    const dominant = (Object.entries(scores) as [EmotionLabel, number][]).sort((a, b) => b[1] - a[1])[0][0];
    const confidence = this.clamp(weightedConfidence / totalWeight, 0.32, 0.97);
    const resolvedLabel = confidence < 0.45 ? 'neutral' : dominant;
    const profile = PROFILES[resolvedLabel];

    const resolved: EmotionSnapshot = {
      emotion: resolvedLabel,
      confidence,
      intensity: this.clamp(weightedIntensity / totalWeight, 0.2, 1),
      valence: this.clamp(weightedValence / totalWeight, -1, 1),
      arousal: this.clamp(weightedArousal / totalWeight, 0, 1),
      reactionStyle: this.pickReactionStyle(resolvedLabel, this.clamp(weightedIntensity / totalWeight, 0.2, 1)),
      decayMs: profile.decayMs,
      source: base.source,
      detectedAt: now
    };

    const policy = this.buildReactionPolicy(resolved, this.lastResolved);
    this.lastResolved = resolved;
    
    if (this.bus) {
      this.bus.publish({
        topic: 'identity.emotion_shift',
        source: 'EmotionalIntelligence',
        payload: { from: previousEmotion, to: resolved.emotion, intensity: resolved.intensity }
      });
    }

    return { snapshot: resolved, policy };
  }

  private buildReactionPolicy(current: EmotionSnapshot, previous: EmotionSnapshot | null): EmotionReactionPolicy {
    if (!previous) {
      let styleBias: EmotionReactionPolicy['styleBias'] = 'steady';
      if (current.emotion === 'happy') styleBias = 'energize';
      else if (['sad', 'fear'].includes(current.emotion)) styleBias = 'reassure';
      
      let responsePacing: EmotionReactionPolicy['responsePacing'] = 'balanced';
      if (current.arousal > 0.78) responsePacing = 'brief';
      else if (current.emotion === 'sad') responsePacing = 'detailed';

      return {
        trend: 'stable',
        styleBias,
        responsePacing,
        carryOverMs: current.decayMs
      };
    }

    const arousalDelta = current.arousal - previous.arousal;
    const valenceDelta = current.valence - previous.valence;
    const emotionShifted = current.emotion !== previous.emotion;
    const volatility = Math.abs(arousalDelta) + (emotionShifted ? 0.35 : 0);

    let trend: EmotionReactionPolicy['trend'] = 'stable';
    if (volatility > 0.6) trend = 'volatile';
    else if (arousalDelta > 0.1 || valenceDelta < -0.15) trend = 'escalating';
    else if (arousalDelta < -0.1 || valenceDelta > 0.15) trend = 'cooling';

    let styleBias: EmotionReactionPolicy['styleBias'] = 'steady';
    if (['angry', 'fear'].includes(current.emotion) || trend === 'escalating') styleBias = 'deescalate';
    else if (current.emotion === 'sad') styleBias = 'reassure';
    else if (current.emotion === 'happy' && current.intensity > 0.55) styleBias = 'energize';

    let responsePacing: EmotionReactionPolicy['responsePacing'] = 'balanced';
    if (trend === 'volatile' || current.arousal > 0.82) responsePacing = 'brief';
    else if (['sad', 'fear'].includes(current.emotion)) responsePacing = 'detailed';

    return {
      trend,
      styleBias,
      responsePacing,
      carryOverMs: Math.floor((current.decayMs + previous.decayMs) / 2)
    };
  }

  private pickReactionStyle(emotion: EmotionLabel, intensity: number): ReactionStyle {
    const profile = PROFILES[emotion];
    if (emotion === 'sad' && intensity > 0.65) return 'calm_supportive';
    if (emotion === 'angry' && intensity > 0.65) return 'firm_precise';
    if (emotion === 'surprised' && intensity > 0.7) return 'alert_brief';
    return profile.baseReactionStyle;
  }

  private tokenize(text: string): string[] {
    return text.toLowerCase().match(/\w+/g) || [];
  }

  private clamp(val: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, val));
  }

  public diagnostics(): Record<string, any> {
    return {
      active: this.lastResolved !== null,
      currentEmotion: this.lastResolved?.emotion || 'neutral',
      intensity: this.lastResolved?.intensity || 0
    };
  }
}
