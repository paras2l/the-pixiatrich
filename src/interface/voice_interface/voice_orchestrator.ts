// @ts-nocheck
import { eventBus } from '../../core/event_bus.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Voice Orchestrator (Voice Interface)
 * 
 * Capability:
 * - Conversation Pacing: Manages turn-taking and dialogue flow for voice-first interactions.
 * - Intent Mediation: Bridges wake-word triggers to cognitive mission planning.
 */
export class PixiVoiceOrchestrator {
  private isListening: boolean = false;

  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    // 1. Listen for wake word triggers
    eventBus.on('voice:wake_word:detected', () => {
      this.activateVoiceSession();
    });

    // 2. Listen for text-to-speech completion
    eventBus.on('voice:output:finished', () => {
      this.paveWayForNextTurn();
    });
  }

  public activateVoiceSession(): void {
    this.isListening = true;
    console.log(`🎤 [VOICE:ORCHESTRATOR] Voice Session ACTIVE. Listening for intent...`);
    
    // Play sound cue or trigger dashboard HUD
    eventBus.emit('ui:voice:listening_start');
  }

  public paveWayForNextTurn(): void {
    this.isListening = false;
    console.log(`🎤 [VOICE:ORCHESTRATOR] Voice Output finished. Idle.`);
    eventBus.emit('ui:voice:listening_stop');
  }
}

export const voiceOrchestrator = new PixiVoiceOrchestrator();
export default voiceOrchestrator;

