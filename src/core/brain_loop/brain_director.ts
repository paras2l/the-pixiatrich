// BrainDirector for PIXI PIXI OS (TypeScript)
import { personaEngine } from '../identity/PersonaEngine';

export type BrainSituation =
  | 'greeting' | 'confirmation' | 'repair' | 'question' | 'research'
  | 'creative' | 'task' | 'memory' | 'status' | 'conversation' | 'idle';

export interface BrainContext {
  text: string;
  intent?: string;
  mode?: 'digest' | 'triage';
  silentMode?: boolean;
  mood?: string;
  emotionSnapshot?: any; // Replace with EmotionSnapshot type
  userName?: string;
  confidence?: number;
  recentTurns?: Array<Record<string, any>>;
}

export interface BrainDirective {
  situation: BrainSituation;
  responseStyle: string;
  mood: string;
  emotion: any; // Replace with EmotionSnapshot type
  reactionPolicy: any; // Replace with EmotionReactionPolicy type
  creativity: number;
  novelty: number;
  shouldUseReasoning: boolean;
  promptGuidance: string;
  speechPlan: Record<string, string>;
  activeTraits: string[];
}

export class BrainDirector {
  analyze(context: BrainContext): BrainDirective {
    const text = (context.text || '').trim();
    const normalized = text.toLowerCase();
    const recentTurns = context.recentTurns || [];
    // [PIXI V0 [SINGULARITY]] REIFIED SENTIMENT
    const emotionContext = recentTurns.slice(-1)[0]?.emotion || 'neutral';
    const emotion = context.emotionSnapshot || { emotion: emotionContext, confidence: 0.95 };
    const mood = (context.mood || emotionContext).toLowerCase();
    const policy = { styleBias: mood === 'angry' ? 'deescalate' : 'neutral' };
    // Cognitive metrics
    const situation = this._detectSituation(normalized, context.intent);
    const novelty = this._computeNovelty(normalized, recentTurns);
    const creativity = this._computeCreativity(normalized, mood, novelty);
    const responseStyle = this._pickResponseStyle(situation, mood, creativity, novelty, policy);
    const activeTraits = [];
    return {
      situation,
      responseStyle,
      mood,
      emotion,
      reactionPolicy: policy,
      creativity,
      novelty,
      shouldUseReasoning: ['research', 'creative', 'task'].includes(situation) || creativity > 0.65,
      promptGuidance: '',
      speechPlan: {},
      activeTraits,
    };
  }

  buildPromptEnvelope(context: BrainContext): string {
    const directive = this.analyze(context);
    // [PIXI V0 [SINGULARITY]] REIFIED SOUL TRAITS — Persona Aware
    const persona = personaEngine.getCurrent();
    const soulPrefix = `IDENTITY: ${persona} SOVEREIGN | MOOD: ${directive.mood.toUpperCase()}`;
    const recentStr = this._formatRecentTurns(context.recentTurns || []);
    const envelope = [
      soulPrefix.trim(),
      '',
      '# Brain Core',
      `Situation: ${directive.situation}`,
      `Mood: ${directive.mood}`,
      `Emotion: ${directive.emotion.emotion} (${directive.emotion.confidence.toFixed(2)})`,
      `Response style: ${directive.responseStyle}`,
      `Creativity: ${directive.creativity.toFixed(2)}`,
      `Novelty: ${directive.novelty.toFixed(2)}`,
      '',
      'Common brain rules:',
      '- Think silently before replying.',
      '- Use memory when it matters, but do not mention memory unless it helps the user.',
      '- If the situation is new, generate a fresh response instead of reusing a template.',
      '- Prefer one strong answer over several weak ones.',
      '',
      'Recent turns:',
      recentStr || '- none',
      '',
      '# OpenPixi Scratchpad',
      'This section is for internal reasoning only and must not be shown to the user.',
      `Reasoning depth: ${directive.shouldUseReasoning ? 'high' : 'moderate'}.`,
      `Likely situation: ${directive.situation}`,
      'Substeps:',
      '1. Identify the user intent and constraints.',
      '2. Retrieve relevant memory and context.',
      '3. Form the response using the current persona and mood.',
      '',
      'Prompt guidance:',
      directive.promptGuidance,
    ];
    return envelope.join('\n');
  }

  private _detectSituation(text: string, intent?: string): BrainSituation {
    if (intent === 'open_app' || intent === 'multi_task') return 'task';
    if (/(hello|hi|hey|yo|morning|evening)/.test(text)) return 'greeting';
    if (/(confirm|cancel|proceed|yes|no|ok|okay)/.test(text)) return 'confirmation';
    if (/(error|failed|broken|stuck|fix|issue)/.test(text)) return 'repair';
    if (/(research|compare|analyze|explain|summarize|why|how)/.test(text)) return 'research';
    if (/(create|build|design|brainstorm|invent|write|compose|improve)/.test(text)) return 'creative';
    if (/(remember|recall|memory|what do you know)/.test(text)) return 'memory';
    if (/(status|health|how are you|what are you doing)/.test(text)) return 'status';
    if (/(task|do this|run|open|launch|start|make|set|schedule)/.test(text)) return 'task';
    if (text.length < 6) return 'idle';
    return 'conversation';
  }

  private _computeNovelty(text: string, recentTurns: Array<Record<string, any>>): number {
    if (!text) return 0.5;
    const assistantTurns = recentTurns.filter(t => t.role === 'assistant').slice(-5);
    if (!assistantTurns.length) return 0.85;
    // [PIXI V0 [SINGULARITY]] REIFIED SIMILARITY
    const repetition = assistantTurns.reduce((sum, t) => sum + this._jaccardSimilarity(text, t.content || ''), 0) / assistantTurns.length;
    return this._clamp(1.0 - repetition, 0.15, 1.0);
  }

  private _computeCreativity(text: string, mood: string, novelty: number): number {
    let creativity = 0.35;
    if (/(creative|brainstorm|invent|design|story|poem|idea|improve)/.test(text)) creativity += 0.35;
    if (['excited', 'happy', 'curious', 'creative'].some(m => mood.includes(m))) creativity += 0.1;
    creativity += novelty * 0.2;
    return this._clamp(creativity, 0.2, 1.0);
  }

  private _pickResponseStyle(situation: BrainSituation, mood: string, creativity: number, novelty: number, policy: any): string {
    if (policy.styleBias === 'deescalate') return 'calm-deescalating';
    if (policy.styleBias === 'reassure') return 'gentle-supportive';
    if (policy.styleBias === 'energize' && situation !== 'repair') return 'warm-energetic';
    if (situation === 'greeting') return creativity > 0.6 ? 'warm-original' : 'friendly-original';
    if (situation === 'repair') return 'calm-diagnostic';
    if (situation === 'research') return 'structured-analytical';
    return 'neutral';
  }

  private _formatRecentTurns(turns: Array<Record<string, any>>): string {
    return turns.map(t => `- [${t.role || 'user'}] ${t.content || ''}`).join('\n');
  }

  private _clamp(value: number, minV: number, maxV: number): number {
    return Math.max(minV, Math.min(maxV, value));
  }

  private _jaccardSimilarity(a: string, b: string): number {
    const left = new Set(a.toLowerCase().match(/\w+/g) || []);
    const right = new Set(b.toLowerCase().match(/\w+/g) || []);
    if (!left.size || !right.size) return 0.0;
    const intersection = new Set([...left].filter(x => right.has(x)));
    return intersection.size / Math.max(left.size, right.size);
  }
}

export const brainDirector = new BrainDirector();

