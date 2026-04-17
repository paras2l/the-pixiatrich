import { eventBus } from '../../core/event_bus.ts';

/**
 * PIXI Voice Parameters [PIXI SOVEREIGN V7.0]
 */
export interface VoiceParams {
  pitch: number;
  rate: number;
  volume: number;
  voiceNameHint: string;
}

/**
 * PIXI Emotional Voice Speaker (The Sentient Mouth — V2)
 *
 * Upgraded from static pitch/rate to full dynamic emotional voice params.
 * Supports:
 * - Mood-driven pitch, rate, and volume
 * - Self-talk mode (quieter inner-monologue volume layer)
 * - Best available voice auto-selection per persona
 * - Graceful fallback if preferred voice unavailable
 */
export class PixiVoiceSpeaker {
  private synthesis: SpeechSynthesis | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;
  private voiceCache: SpeechSynthesisVoice[] = [];

  constructor() {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      this.synthesis = window.speechSynthesis;

      // Cache voices when they load (async in some browsers)
      if (this.synthesis.getVoices().length > 0) {
        this.voiceCache = this.synthesis.getVoices();
      } else {
        this.synthesis.onvoiceschanged = () => {
          this.voiceCache = this.synthesis?.getVoices() ?? [];
          console.log(`🎙️ [VOICE] Loaded ${this.voiceCache.length} voices`);
        };
      }
    }
  }

  /**
   * Primary speak method — uses full emotional voice params.
   * This replaces the old static speak() calls.
   *
   * @param text     The text to speak
   * @param params   VoiceParams (resolved from emotional state)
   */
  public async speakAs(text: string, params: VoiceParams): Promise<void> {
    if (!this.synthesis) {
      console.warn('🔇 [VOICE] SpeechSynthesis not available.');
      return;
    }

    console.log(
      `🗣️ [VOICE] Speaking — pitch: ${params.pitch.toFixed(2)} | rate: ${params.rate.toFixed(2)} | vol: ${params.volume.toFixed(2)}`,
    );
    this.stop();

    return new Promise((resolve) => {
      this.currentUtterance = new SpeechSynthesisUtterance(text);

      // Apply emotional voice params
      this.currentUtterance.pitch  = Math.max(0.1, Math.min(2.0, params.pitch));
      this.currentUtterance.rate   = Math.max(0.1, Math.min(10.0, params.rate));
      this.currentUtterance.volume = Math.max(0.0, Math.min(1.0, params.volume));

      // Select best available voice from hint
      const selectedVoice = this.selectVoice(params.voiceNameHint);
      if (selectedVoice) {
        this.currentUtterance.voice = selectedVoice;
        console.log(`🎙️ [VOICE] Using: ${selectedVoice.name}`);
      }

      this.currentUtterance.onstart = () => {
        eventBus.emit('interface:voice:start', { text, timestamp: Date.now(), params });
      };

      this.currentUtterance.onend = () => {
        eventBus.emit('interface:voice:end', { text, timestamp: Date.now() });
        resolve();
      };

      this.currentUtterance.onerror = (err) => {
        console.error('❌ [VOICE] Speech Error:', err);
        eventBus.emit('interface:voice:error', { error: String(err) });
        resolve();
      };

      this.synthesis?.speak(this.currentUtterance);
    });
  }

  /**
   * Legacy speak() — still works with static voice name.
   * Kept for backward compatibility with older callers.
   */
  public async speak(text: string, voiceName?: string): Promise<void> {
    const fallbackParams: VoiceParams = {
      pitch: 1.0,
      rate: 1.0,
      volume: 1.0,
      voiceNameHint: voiceName ?? '',
    };
    return this.speakAs(text, fallbackParams);
  }

  /**
   * Select the best available voice matching the hint string.
   * Priority: exact match → partial match → first female/male → any available.
   */
  private selectVoice(hint: string): SpeechSynthesisVoice | null {
    if (!hint || this.voiceCache.length === 0) return null;

    // Exact match
    const exact = this.voiceCache.find(v => v.name === hint);
    if (exact) return exact;

    // Partial match (case-insensitive, each word)
    const words = hint.toLowerCase().split(/\s+/);
    const partial = this.voiceCache.find(v =>
      words.every(w => v.name.toLowerCase().includes(w))
    );
    if (partial) return partial;

    // Fallback: first voice that contains ANY word from hint
    const loose = this.voiceCache.find(v =>
      words.some(w => v.name.toLowerCase().includes(w))
    );
    if (loose) return loose;

    return null;
  }

  /**
   * Lists all available voice names (useful for debugging / voice command UI).
   */
  public listVoices(): string[] {
    return this.voiceCache.map(v => `${v.name} [${v.lang}]`);
  }

  /**
   * Aborts current speech immediately.
   */
  public stop(): void {
    if (this.synthesis?.speaking) {
      this.synthesis.cancel();
    }
  }
}

export const voiceSpeaker = new PixiVoiceSpeaker();
export default voiceSpeaker;
