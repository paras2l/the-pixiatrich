import { v4 as uuidv4 } from 'uuid';

export interface UserAction {
  action_id: string;
  timestamp: string;
  action_type: string;
  description: string;
  source: string;
  metadata: Record<string, any>;
}

/**
 * ActivityTracker [PIXI]
 * 
 * Capability:
 * - Records rolling window of user events.
 * - Activity Inference (e.g., 'coding', 'browsing', 'idle').
 * - Sequence Analysis.
 */
export class ActivityTracker {
  private actions: UserAction[] = [];
  private readonly maxLimit: number = 500;

  constructor() {}

  /**
   * Records a user or system action.
   */
  public recordAction(params: {
    type: string;
    description: string;
    source?: string;
    metadata?: Record<string, any>;
  }): void {
    const action: UserAction = {
      action_id: uuidv4(),
      timestamp: new Date().toISOString(),
      action_type: params.type,
      description: params.description,
      source: params.source || 'runtime',
      metadata: params.metadata || {}
    };

    this.actions.push(action);
    if (this.actions.length > this.maxLimit) {
      this.actions.shift();
    }
  }

  /**
   * Returns recent actions as clean object list.
   */
  public getRecentActions(limit: number = 25): UserAction[] {
    return this.actions.slice(-limit);
  }

  /**
   * Highly sophisticated activity inference logic.
   * REIFIED PIXI LOGIC infer_user_activity()
   */
  public inferUserActivity(lookback: number = 10): string {
    const recent = this.getRecentActions(lookback);
    if (recent.length === 0) return 'idle';

    const types = recent.map(a => a.action_type);
    
    // Pattern Matching
    if (types.includes('code_edit') || types.includes('terminal_command')) return 'coding';
    if (types.filter(t => t === 'browser_navigate').length > 2) return 'browsing';
    if (types.includes('email_sent') || types.includes('calendar_update')) return 'admin';
    if (types.includes('video_play')) return 'consuming_content';

    return 'general_usage';
  }

  public clear(): void {
    this.actions = [];
  }
}

export const activityTracker = new ActivityTracker();
export default activityTracker;
