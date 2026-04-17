export interface InteractionPreferences {
  tone: string;
  verbosity: 'terse' | 'balanced' | 'detailed';
  formatting: 'markdown' | 'plain' | 'structured';
  acknowledgeUncertainty: boolean;
  includeNextSteps: boolean;
}

export class InteractionStyle {
  private preferences: InteractionPreferences;

  constructor(initial?: Partial<InteractionPreferences>) {
    this.preferences = {
      tone: 'friendly_warm',
      verbosity: 'balanced',
      formatting: 'markdown',
      acknowledgeUncertainty: true,
      includeNextSteps: true,
      ...initial
    };
  }

  public resolveTone(context: { urgency?: number; mode?: string }): string {
    if ((context.urgency || 0) > 0.8) return 'concise_direct';
    if (context.mode === 'emergency') return 'strictly_operational';
    return this.preferences.tone;
  }

  public resolveVerbosity(context: { mode?: string }): 'terse' | 'balanced' | 'detailed' {
    if (context.mode === 'hotfix' || context.mode === 'incident') return 'terse';
    return this.preferences.verbosity;
  }

  public getUncertaintyNote(confidence: number): string {
    if (!this.preferences.acknowledgeUncertainty) return '';
    if (confidence < 0.45) return 'High uncertainty detected. Recommendations are conservative.';
    if (confidence < 0.75) return 'Moderate uncertainty detected. Review carefully.';
    return '';
  }

  public getPromptPrefix(context: { urgency?: number; mode?: string } = {}): string {
    const tone = this.resolveTone(context);
    const verbosity = this.resolveVerbosity(context);

    return (
      `## Communication Instructions\n` +
      `- Tone: ${tone}\n` +
      `- Verbosity: ${verbosity}\n` +
      `- Formatting: ${this.preferences.formatting}\n` +
      `- Include Next Steps: ${this.preferences.includeNextSteps ? 'Yes' : 'No'}\n`
    );
  }

  public getPreferences(): InteractionPreferences {
    return { ...this.preferences };
  }
}
