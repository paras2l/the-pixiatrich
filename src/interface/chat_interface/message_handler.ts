// @ts-nocheck
import { eventBus } from '../../core/event_bus.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Chat Message Handler
 * 
 * Capability:
 * - Multimodal Sensory Bridge: Automatically routes media (images/audio) to perception agents.
 * - Intent Extraction: Primes the cognitive swarm with user goals.
 */
export class PixiMessageHandler {
  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    eventBus.on('chat:message:received', (message) => {
      this.processIncomingMessage(message);
    });
  }

  /**
   * Translates raw user input into a cognitive payload.
   */
  public async processIncomingMessage(message: any): Promise<void> {
    console.log(`💬 [INTERFACE:CHAT] Processing incoming signal: ${message.id}`);

    // Multimodal Bridge: Check for attachments
    if (message.attachments?.length > 0) {
      console.log(`💬 [INTERFACE:CHAT] Sensory input detected. Routing to perception...`);
      eventBus.emit('perception:input:received', {
        id: message.id,
        items: message.attachments,
        context: 'user_direct_upload'
      });
    }

    // Goal extraction
    eventBus.emit('brain:goal:received', {
      id: message.id,
      goal: message.text,
      timestamp: Date.now()
    });
  }
}

export const messageHandler = new PixiMessageHandler();
export default messageHandler;

