// @ts-nocheck
import { eventBus } from '../../core/event_bus.ts';
import { workspaceState } from '../../workspace/workspace_state.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Chat Router
 * 
 * Capability:
 * - Hyper-Contextual Awareness: Automatically attaches system/workspace context to queries.
 * - Signal Routing: Decides which agent should handle specific chat topics.
 */
export class PixiChatRouter {
  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    eventBus.on('chat:request:outbound', (query) => {
      this.enrichAndRoute(query);
    });
  }

  /**
   * Enriches user queries with real-time context before routing to the brain.
   */
  public enrichAndRoute(query: any): void {
    const state = workspaceState.getState();
    
    // Hyper-Contextual Awareness: Attach current system pulse
    const contextualQuery = {
      ...query,
      context: {
        activeFile: state.attention_focus[0] || 'none',
        systemHealth: state.health.status,
        recentFiles: state.attention_focus,
        mode: 'sovereign_intelligence'
      }
    };

    console.log(`💬 [INTERFACE:ROUTER] Query enriched with context [${contextualQuery.context.activeFile}]`);
    
    // Route to brain
    eventBus.emit('brain:request:internal', contextualQuery);
  }
}

export const chatRouter = new PixiChatRouter();
export default chatRouter;

