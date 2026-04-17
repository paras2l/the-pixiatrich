import { v4 as uuidv4 } from 'uuid';
import { taskExecutor } from '../../action/task_executor';

export interface ActionRecord {
  actionId: string;
  timestamp: string;
  payload: any;
  result: any;
  notes: string[];
}

export class ActionCycle {
  lastAction: ActionRecord | null = null;
  history: ActionRecord[] = [];
  historyLimit = 300;

  constructor() {}

  public async run(planningPayload: any): Promise<ActionRecord> {
    const actionId = `act-${uuidv4().slice(0, 12)}`;
    const timestamp = new Date().toISOString();
    
    console.log(`🚀 [BRAIN:ACTION] Executing mission step via TaskExecutor...`);
    
    // In a reified loop, we hand off the planning payload to the executor
    let result = { status: 'idle', details: 'No action payload provided.' };
    
    if (planningPayload && planningPayload.objective) {
      // Functional handoff to task_executor.ts
      // For this bridge, we assume the executor handles the missionId creation
      result = await taskExecutor.executeTask({
          title: planningPayload.objective,
          description: planningPayload.objective,
          priority: planningPayload.urgency > 0.7 ? 'High' : 'Medium'
      });
    }

    const record: ActionRecord = {
      actionId,
      timestamp,
      payload: planningPayload,
      result,
      notes: [
          `Execution status: ${result.status}`
      ]
    };

    this.lastAction = record;
    this._append(record);
    return record;
  }

  public summarize(record?: ActionRecord): Record<string, any> {
    const rec = record || this.lastAction;
    if (!rec) return { available: false, reason: 'no_action' };

    return {
      available: true,
      action_id: rec.actionId,
      timestamp: rec.timestamp,
      status: rec.result.status,
      plannerFeedback: {
          failed: rec.result.status === 'failed' ? 1 : 0,
          completed: rec.result.status === 'success' ? 1 : 0
      }
    };
  }

  public diagnostics(): Record<string, any> {
    return {
      history_count: this.history.length,
      latest: this.summarize()
    };
  }

  private _append(record: ActionRecord) {
    this.history.push(record);
    if (this.history.length > this.historyLimit) {
      this.history = this.history.slice(-this.historyLimit);
    }
  }
}
