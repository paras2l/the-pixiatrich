/**
 * PIXI V0 [SINGULARITY] [PIXI] Task Contract
 * 
 * Capability:
 * - Mission Packet Schema.
 * - Workflow Lifecycle Enforcement.
 * - Assignee Validation.
 */

export type TaskStatus = 
  | 'pending' 
  | 'assigned' 
  | 'in_progress' 
  | 'blocked' 
  | 'completed' 
  | 'failed' 
  | 'cancelled';

export interface TaskPacket {
  task_id: string;
  title: string;
  goal: string;
  status: TaskStatus;
  priority: number; // 1 to 100
  created_at: string;
  source_module: string;
  assignee_agent_id?: string;
  parent_task_id?: string;
  sub_task_ids?: string[];
  allocation_id?: string;
  params?: Record<string, any>;
  metadata?: Record<string, any>;
}

export const TASK_REQUIRED_FIELDS = [
  'task_id',
  'title',
  'goal',
  'status',
  'priority',
  'created_at',
  'source_module'
];

/**
 * Validates task payload contract.
 * REIFIED PIXI VALIDATION validate_task_contract()
 */
export function validateTask(payload: any): { valid: boolean; reasons: string[] } {
  const reasons: string[] = [];

  if (!payload || typeof payload !== 'object') {
    return { valid: false, reasons: ['Task payload must be an object'] };
  }

  for (const field of TASK_REQUIRED_FIELDS) {
    if (!(field in payload)) {
      reasons.push(`missing required field: ${field}`);
    }
  }

  const status = String(payload.status || '').toLowerCase();
  const allowedStatus: TaskStatus[] = [
    'pending', 'assigned', 'in_progress', 'blocked', 'completed', 'failed', 'cancelled'
  ];
  if (!allowedStatus.includes(status as TaskStatus)) {
    reasons.push(`invalid status='${status}'`);
  }

  if (typeof payload.priority !== 'number') {
    reasons.push('priority must be a number');
  } else if (payload.priority < 1 || payload.priority > 100) {
    reasons.push('priority must be between 1 and 100');
  }

  const taskId = String(payload.task_id || '').trim();
  if (!taskId) reasons.push('task_id cannot be empty');

  const title = String(payload.title || '').trim();
  if (!title) reasons.push('title cannot be empty');

  const source = String(payload.source_module || '').trim();
  if (!source) reasons.push('source_module cannot be empty');

  if (status === 'assigned' || status === 'in_progress') {
    const assignee = String(payload.assignee_agent_id || '').trim();
    if (!assignee) {
      reasons.push('assignee_agent_id is required when status is assigned/in_progress');
    }
  }

  return { valid: reasons.length === 0, reasons };
}

/**
 * Ensures task adheres to contract.
 */
export function ensureTask(payload: any): TaskPacket {
  const { valid, reasons } = validateTask(payload);
  if (!valid) {
    throw new Error(`[CONTRACT:TASK] Validation failed: ${reasons.join('; ')}`);
  }
  return payload as TaskPacket;
}

/**
 * [PIXI] Task Protocol Contract Namespace
 */
export class TaskContract {
  public static validate = validateTask;
  public static enforce = ensureTask;
}
