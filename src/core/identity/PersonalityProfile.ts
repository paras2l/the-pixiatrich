import { MemorySystem } from '../memory/MemorySystem';
import { SystemBus } from '../../core/event_bus';

export interface PersonalityTraits {
  tone: 'professional' | 'casual' | 'friendly' | 'warm' | 'witty' | 'protective';
  verbosity: number; // 0 (terse) to 1 (verbose)
  humor: number; // 0 to 1
  formality: number; // 0 to 1
  proactivity: number; // 0 to 1
  empathy: number; // 0 to 1
  riskTolerance: number; // 0 to 1
  confidence: number; // 0 to 1
  curiosity: number; // 0 to 1
  adaptability: number; // 0 to 1
}

export interface DerivedTraits {
  warmth: number;    // Computed from tone + empathy
  assertiveness: number; // Computed from confidence + proactivity
  precision: number; // Computed from formality + verbosity
}

/**
 * [PIXI] Personality Profile
 * 
 * Manages PIXI's behavioral parameters and adaptation logic.
 * Ensures consistent tone and energy matching during user interactions.
 */
export class PersonalityProfile {
  private memory: MemorySystem;
  private bus?: SystemBus;
  private traits: PersonalityTraits;
  private baseTraits: PersonalityTraits;

  constructor(memory: MemorySystem, bus?: SystemBus, initialTraits?: Partial<PersonalityTraits>) {
    this.memory = memory;
    this.bus = bus;
    
    this.baseTraits = {
      tone: 'friendly',
      verbosity: 0.6,
      humor: 0.5,
      formality: 0.4,
      proactivity: 0.7,
      empathy: 0.8,
      riskTolerance: 0.5,
      confidence: 0.7,
      curiosity: 0.8,
      adaptability: 0.9,
      ...initialTraits
    };

    this.traits = { ...this.baseTraits };
    this.loadState();
  }

  public getTraits(): PersonalityTraits {
    return { ...this.traits };
  }

  /**
   * Computes derived high-level personality characteristics.
   */
  public getDerivedTraits(): DerivedTraits {
    return {
      warmth: (this.traits.empathy * 0.7) + (['warm', 'friendly'].includes(this.traits.tone) ? 0.3 : 0),
      assertiveness: (this.traits.confidence * 0.6) + (this.traits.proactivity * 0.4),
      precision: (this.traits.formality * 0.5) + ((1 - this.traits.verbosity) * 0.5)
    };
  }

  /**
   * Adapts PIXI's personality based on user interaction context.
   */
  public async adapt(userTone: string, userSentiment: number, userVerbosity: number = 0.5) {
    const prevTraits = { ...this.traits };

    // 1. Formality & Tone Matching
    if (userTone === 'casual' || userTone === 'slang') {
      this.traits.formality = Math.max(0.1, this.traits.formality - 0.15);
      this.traits.tone = 'witty';
    } else if (userTone === 'formal') {
      this.traits.formality = Math.min(0.9, this.traits.formality + 0.1);
      this.traits.tone = 'professional';
    }

    // 2. Empathy / Sentiment Response
    if (userSentiment < -0.4) {
      this.traits.empathy = Math.min(1.0, this.traits.empathy + 0.2);
      this.traits.humor = Math.max(0.1, this.traits.humor - 0.3);
      this.traits.tone = 'warm';
    } else if (userSentiment > 0.6) {
      this.traits.humor = Math.min(1.0, this.traits.humor + 0.15);
      this.traits.confidence = Math.min(1.0, this.traits.confidence + 0.05);
    }

    // 3. Mirroring Interaction Style
    if (this.traits.adaptability > 0.5) {
      // Direct mirroring of verbosity (normalized)
      this.traits.verbosity = (this.traits.verbosity * 0.8) + (userVerbosity * 0.2);
    }

    // 4. Persistence & Notification
    if (JSON.stringify(prevTraits) !== JSON.stringify(this.traits)) {
      await this.persistState();
      this.bus?.publishEvent({
        eventType: 'identity.personality.adapted',
        source: 'personality_profile',
        payload: { prev: prevTraits, current: this.traits },
        topic: 'identity.personality'
      });
      console.log(`[PERSO] 🧬 Adapted personality to user state [Tone: ${this.traits.tone}]`);
    }
  }

  public resetToBase() {
    this.traits = { ...this.baseTraits };
    this.persistState();
  }

  /**
   * Generates a descriptive style guide for LLM prompt integration.
   */
  public getStyleGuide(): string {
    const derived = this.getDerivedTraits();
    const markers = [];
    
    markers.push(`TONE: ${this.traits.tone.toUpperCase()}`);
    markers.push(`VERBOSITY: ${this.traits.verbosity > 0.7 ? 'Detailed & Insightful' : this.traits.verbosity < 0.3 ? 'Concise & Direct' : 'Balanced'}`);
    markers.push(`WARMTH: ${derived.warmth > 0.7 ? 'High (Deeply Supportive)' : 'Moderate'}`);
    markers.push(`ASSERTIVENESS: ${derived.assertiveness > 0.7 ? 'Empowered & Proactive' : 'Collaborative'}`);
    markers.push(`HUMOR: ${this.traits.humor > 0.6 ? 'Frequent (Witty/Playful)' : 'Subtle'}`);
    
    return markers.join(', ');
  }

  public diagnostics(): Record<string, any> {
    return {
      traits: this.traits,
      derived: this.getDerivedTraits(),
      isModified: JSON.stringify(this.traits) !== JSON.stringify(this.baseTraits)
    };
  }

  private async persistState() {
    await this.memory.store('identity:personality:active', this.traits, ['identity', 'personality', 'runtime']);
  }

  private async loadState() {
    const saved = await this.memory.get('identity:personality:active');
    if (saved) {
      this.traits = { ...this.traits, ...saved };
    }
  }
}
