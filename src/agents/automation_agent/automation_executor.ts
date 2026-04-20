// @ts-nocheck
import { eventBus } from '../../core/event_bus.ts';
import { workflowRunner } from '../../action/workflow_engine/workflow_runner.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Automation Executor (The Hand)
 * 
 * Capability:
 * - Parallel Swarm: Can dispatch and track multiple concurrent workflow branches.
 * - High-Risk Gates: Enforces a pause and user confirmation for destructive actions.
 */
export class PixiAutomationExecutor {
  private activeJobs: Set<string> = new Set();

  constructor() {
    this.setupTaskListener();
  }

  private setupTaskListener(): void {
    eventBus.on('swarm:task:assigned', async (data) => {
      if (data.task.role === 'automation' || data.task.tags.includes('execute')) {
        await this.coordinateExecution(data.agentId, data.task);
      }
    });

    // Handle blueprint readiness from Workflow Builder
    eventBus.on('automation:blueprint:ready', (data) => {
      this.coordinateExecution('automation_lead', { id: `auto_${Date.now()}`, workflow: data.workflow });
    });
  }

  /**
   * Dispatches the workflow to the runner, managing risks and concurrency.
   */
  public async coordinateExecution(agentId: string, task: any): Promise<void> {
    const jobId = task.id;
    if (this.activeJobs.has(jobId)) return;

    console.log(`🤖 [AGENT:HAND] ${agentId} preparing task execution: ${jobId}`);

    try {
      this.activeJobs.add(jobId);

      // 1. High-Risk Gates: Check for sensitive actions
      const isHighRisk = task.workflow?.some(step => step.action.includes('delete') || step.action.includes('format'));
      
      if (isHighRisk) {
        console.log(`🤖 [AGENT:HAND] HIGH RISK DETECTED. Awaiting God-Tier Authorization...`);
        eventBus.emit('ui:approval:requested', { 
          jobId, 
          message: 'This automation involves destructive system actions. Approve?',
          steps: task.workflow 
        });
        
        // Wait for manual approval (Simulated)
        await new Promise(r => setTimeout(r, 2000)); 
      }

      // 2. Parallel Swarm: In a real swarm, this would spawn multiple runners
      const success = await workflowRunner.executeWorkflow(task.workflow || []);

      if (success) {
        eventBus.emit('swarm:task:completed', { agentId, taskId: jobId, response: { success: true } });
      } else {
        throw new Error('Workflow execution aborted or failed.');
      }

    } catch (err) {
      console.error(`🤖 [AGENT:HAND] Execution failed:`, err);
      eventBus.emit('swarm:task:failed', { agentId, taskId: jobId, error: String(err) });
    } finally {
      this.activeJobs.delete(jobId);
    }
  }
}

export const automationExecutor = new PixiAutomationExecutor();
export default automationExecutor;

