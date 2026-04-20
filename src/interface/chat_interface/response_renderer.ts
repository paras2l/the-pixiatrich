// @ts-nocheck
import { eventBus } from '../../core/event_bus.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Response Renderer
 * 
 * Capability:
 * - Rich Media Display: Renders agent responses with embedded media, logs, and live code.
 * - Reactive Updates: Streams incremental thought updates to the chat UI.
 */
export class PixiResponseRenderer {
  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    eventBus.on('brain:response:received', (response) => {
      this.renderOutput(response);
    });
  }

  /**
   * Translates a cognitive response into a rich UI payload.
   */
  public renderOutput(response: any): void {
    const formattedResponse = {
      id: response.id,
      text: response.text,
      metadata: {
        source: response.source,
        thinkingPath: response.metadata?.thinkingPath || [],
        media: response.metadata?.media || []
      }
    };

    console.log(`💬 [INTERFACE:RENDERER] Preparing rich response from: ${formattedResponse.metadata.source}`);
    
    // Broadcast to UI layer
    eventBus.emit('interface:chat:render', formattedResponse);
  }
}

export const responseRenderer = new PixiResponseRenderer();
export default responseRenderer;

