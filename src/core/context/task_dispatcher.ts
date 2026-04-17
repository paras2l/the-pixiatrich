// @ts-nocheck
import { eventBus } from '../core/event_bus.ts';

/**
 * PIXI V6.3 - Task Dispatcher [ROUTING LAYER]
 * 
 * Re-aligned to the PIXI V6 specialist naming and event protocol.
 * - Bridges V5 task requests to V6 specialist execution events.
 * - Ensures 100% neural wiring between the goal layer and the agent swarm.
 */
export class PixiTaskDispatcher {
  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    // 1. Listen for new tasks entering the system
    eventBus.on('workspace:task:ready', (task) => {
      this.dispatchTask(task);
    });
  }

  /**
   * Routes a task to the hardened PIXI V6 swarm experts.
   */
  public dispatchTask(task: any): void {
    const expert = this.determineOptimalAgent(task);
    console.log(`🧠 [PIXI:DISPATCH] Routing Neural Mission [${task.id}] to Expert: ${expert}`);

    // --- ALIGNED WIRING (PIXI V6) ---
    eventBus.emit(`agent:${expert.toLowerCase()}:execute`, {
      ...task,
      expert: expert
    });
  }

  private determineOptimalAgent(task: any): string {
    const type = (task.type || task.description || "").toLowerCase();
    
    if (type.includes('research') || type.includes('search') || type.includes('find')) return 'RESEARCHER';
    if (type.includes('code') || type.includes('fix') || type.includes('bug')) return 'CODER';
    if (type.includes('security') || type.includes('risk') || type.includes('protect')) return 'SECURITY_GUARD';
    if (type.includes('git') || type.includes('branch') || type.includes('push')) return 'GITHUB_AGENT';
    if (type.includes('design') || type.includes('draw') || type.includes('artist')) return 'ARTIST';
    if (type.includes('message') || type.includes('whatsapp') || type.includes('social')) return 'COMMUNICATOR';
    
    return 'RESEARCHER'; // Default cognitive fallback
  }
}

export const taskDispatcher = new PixiTaskDispatcher();
export default taskDispatcher;
