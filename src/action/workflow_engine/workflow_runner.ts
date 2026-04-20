// @ts-nocheck
import { eventBus } from '../../core/event_bus.ts';
import { toolRouter } from '../tool_router.ts';
import type { CompensatableStep } from '../../types/global.d.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Workflow Runner
 * 
 * Capability:
 * - Transactional Logic: Supports undo/rollback steps on failure.
 * - Reactive Pivoting: Can pause and request new tactical plans from the brain.
 */
export class PixiWorkflowRunner {
  private executionStack: CompensatableStep[] = [];
  private isPaused: boolean = false;

  constructor() {
    this.setupInterruptionHandlers();
  }

  private setupInterruptionHandlers(): void {
    // Listens for external blocks (e.g., UI popups detected by Screen Analyzer)
    eventBus.on('system:interruption', async (event) => {
      console.warn(`🔄 [WORKFLOW] Interruption detected: ${event.payload.reason}. Pausing...`);
      this.isPaused = true;
      eventBus.emit('logic:pivot:requested', { 
        reason: event.payload.reason,
        currentStep: this.executionStack[this.executionStack.length - 1]
      });
    });

    eventBus.on('logic:pivot:completed', (event) => {
      console.log(`🔄 [WORKFLOW] Pivot resolved. Resuming with new instructions.`);
      this.isPaused = false;
    });
  }

  /**
   * Executes a multi-step workflow with transactional safety.
   */
  public async executeWorkflow(steps: CompensatableStep[]): Promise<boolean> {
    console.log(`🧬 [WORKFLOW] Initiating sequence (${steps.length} steps)...`);
    this.executionStack = [];

    try {
      for (const step of steps) {
        // Handle Reactive Pausing
        while (this.isPaused) {
          await new Promise(r => setTimeout(r, 500));
        }

        console.log(`🧬 [WORKFLOW] Running Step: ${step.id} (${step.action})`);
        
        const response = await toolRouter.route('os', step.action, step.params);
        
        if (!response.success) {
          throw new Error(`Step ${step.id} failed: ${response.raw}`);
        }

        // Record for potential rollback
        this.executionStack.push(step);
      }

      console.log(`🧬 [WORKFLOW] Sequence completed optimally.`);
      return true;
    } catch (err) {
      console.error(`🧬 [WORKFLOW] Sequence failure! Initiating ROLLLBACK...`, err);
      await this.rollback();
      return false;
    }
  }

  /**
   * Undoes the cumulative state changes of the current workflow.
   */
  private async rollback(): Promise<void> {
    const reverseStack = [...this.executionStack].reverse();
    
    for (const step of reverseStack) {
      if (step.undoAction) {
        console.log(`🔙 [WORKFLOW] Swapping state: Rolling back ${step.id}...`);
        try {
          await toolRouter.route('os', step.undoAction, step.undoParams || {});
        } catch (rollbackErr) {
          console.error(`🔙 [WORKFLOW] Rollback critical failure:`, rollbackErr);
        }
      }
    }
    
    this.executionStack = [];
  }
}

export const workflowRunner = new PixiWorkflowRunner();
export default workflowRunner;

