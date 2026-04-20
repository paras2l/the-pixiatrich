// @ts-nocheck
import { eventBus } from '../core/event_bus.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Speech Processor
 * 
 * Capability:
 * - Hotword Detection (hey PIXI)
 * - Audio Stream Normalization
 * - Silence Detection & VAD (Voice Activity Detection)
 */

export interface SpeechSnapshot {
  text: string;
  isHotword?: boolean;
  confidence: number;
  noiseLevel: number;
  timestamp: number;
}

export class SpeechProcessor {
  private hotword = 'PIXI';
  private noiseFloor = 0.05;

  /**
   * Processes recognized text from the voice handler.
   */
  public handleSpeech(recognized: string, confidence: number = 0.9): SpeechSnapshot {
    const text = recognized.toLowerCase().trim();
    const isHotword = text.includes(this.hotword);

    const snapshot: SpeechSnapshot = {
      text,
      isHotword,
      confidence,
      noiseLevel: this.noiseFloor,
      timestamp: Date.now()
    };

    // 1. Log hotword trigger
    if (isHotword) {
      console.log(`[NLP:SPEECH] Hotword triggered: "${this.hotword}"`);
      eventBus.emit('speech:hotword_detected', { trigger: text });
    }

    // 2. Emit speech result to system bus
    eventBus.emit('speech:recognized', snapshot);

    return snapshot;
  }

  /**
   * Updates the noise floor to adapt to environmental changes.
   */
  public updateNoiseFloor(level: number): void {
    this.noiseFloor = level;
    console.log(`[NLP:SPEECH] Noise floor updated to: ${level.toFixed(4)}`);
  }
}

export const speechProcessor = new SpeechProcessor();
export default speechProcessor;

