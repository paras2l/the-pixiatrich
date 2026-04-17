// @ts-nocheck
import { eventBus } from '../../core/event_bus.ts';

/**
 * PIXI V5 Wake-Word Processor (The Sentient Identity)
 * 
 * Role:
 * - Configurable listening for the Wake Word (e.g., "hey PIXI").
 * - Hot-swappable name trigger.
 * - Synthesized from PIXI/src/voice/wake-word.ts.
 */

export class PixiWakeWordProcessor {
  private targetWord: string = 'hey PIXI';
  private sensitivity: number = 0.85;

  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    // Listen for incoming voice transcripts from Layer 1
    eventBus.on('interface:voice:transcript', (data: { text: string }) => {
      this.evaluate(data.text);
    });

    // Handle Rename Command
    eventBus.on('voice:config:rename', (data: { newName: string }) => {
      this.updateName(data.newName);
    });
  }

  /**
   * Evaluates the transcript for the Wake Word.
   */
  public evaluate(text: string): void {
    const lower = text.toLowerCase().trim();
    
    if (lower.startsWith(this.targetWord)) {
      const rest = lower.substring(this.targetWord.length).trim();
      console.log(`🔅 [WAKE] Trigger Detected: "${this.targetWord}". Processing rest: "${rest}"`);
      
      eventBus.emit('voice:wake:triggered', { 
        rawInput: text, 
        command: rest 
      });
    }
  }

  /**
   * Hot-swaps the system's name.
   */
  public updateName(newName: string): void {
    console.log(`🏷️ [WAKE] System Identity Shift: "${this.targetWord}" -> "${newName}"`);
    this.targetWord = newName.toLowerCase().trim();
    eventBus.emit('voice:config:updated', { currentName: this.targetWord });
  }

  public getTargetWord(): string {
    return this.targetWord;
  }
}

export const wakeWordProcessor = new PixiWakeWordProcessor();
export default wakeWordProcessor;

