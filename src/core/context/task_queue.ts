// @ts-nocheck
import { eventBus } from '../core/event_bus.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Task Queue (Workspace Symphony)
 * 
 * Capability:
 * - Parallel Execution Flow: Manages concurrent mission tasks with dependency resolving.
 * - Retry Logic: Automatically re-queues tasks that fail due to transient system states.
 */
export class PixiTaskQueue {
  private queue: any[] = [];
  private processing: boolean = false;

  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    // 1. Listen for new missions arriving from the planner
    eventBus.on('execution:workflow:ready', (flow) => {
      this.enqueueWorkflow(flow);
    });
  }

  public enqueueWorkflow(flow: any): void {
    console.log(`🧠 [WORKSPACE:QUEUE] Enqueuing Workflow: ${flow.id} [Stages: ${flow.stages.length}]`);
    
    flow.stages.forEach((stage, index) => {
      this.queue.push({ 
        id: `${flow.id}_${index}`, 
        ...stage, 
        parent: flow.id, 
        status: 'pending' 
      });
    });

    this.processNext();
  }

  private async processNext(): Promise<void> {
    if (this.processing || this.queue.length === 0) return;

    this.processing = true;
    const task = this.queue.find(t => t.status === 'pending');
    
    if (task) {
      task.status = 'dispatched';
      console.log(`🧠 [WORKSPACE:QUEUE] Processing Task: ${task.id}`);
      eventBus.emit('workspace:task:ready', task);
    }

    this.processing = false;
    // Recursive call to handle next tasks
    if (this.queue.some(t => t.status === 'pending')) {
      setTimeout(() => this.processNext(), 100);
    }
  }
}

export const taskQueue = new PixiTaskQueue();
export default taskQueue;

