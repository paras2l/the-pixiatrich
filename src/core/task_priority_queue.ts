// Advanced Task Priority Queue for large-scale agent orchestration
// SOVEREIGN PIXI Logic PIXI.core_advanced.task_priority_queue

import { v4 as uuidv4 } from 'uuid';
import { eventBus } from './event_bus.ts';

/**
 * PriorityLevel [PIXI]
 * Urgency levels for autonomous tasks.
 */
export enum PriorityLevel {
  HIGH = 0,
  MEDIUM = 1,
  LOW = 2,
}

export interface ScheduledTask {
  taskId: string;
  title: string;
  payload: Record<string, any>;
  capability: string;
  priority: PriorityLevel;
  createdAt: string;
  readyAt: string;
  deadlineAt: string;
  attempts: number;
  maxRetries: number;
  status: string;
  tags: string[];
  metadata: Record<string, any>;
}

export class ScheduledTaskImpl implements ScheduledTask {
  taskId: string;
  title: string;
  payload: Record<string, any>;
  capability: string;
  priority: PriorityLevel;
  createdAt: string;
  readyAt: string;
  deadlineAt: string;
  attempts: number;
  maxRetries: number;
  status: string;
  tags: string[];
  metadata: Record<string, any>;

  constructor(init: Partial<ScheduledTask>) {
    this.taskId = init.taskId || `task-${uuidv4().substring(0, 12)}`;
    this.title = init.title || 'Untitled Task';
    this.payload = init.payload || {};
    this.capability = init.capability || 'general';
    this.priority = init.priority ?? PriorityLevel.MEDIUM;
    this.createdAt = init.createdAt || new Date().toISOString();
    this.readyAt = init.readyAt || new Date().toISOString();
    this.deadlineAt = init.deadlineAt || '';
    this.attempts = init.attempts || 0;
    this.maxRetries = init.maxRetries ?? 2;
    this.status = init.status || 'queued';
    this.tags = init.tags || [];
    this.metadata = init.metadata || {};
  }

  isReady(now: Date): boolean {
    try {
      const readyTime = new Date(this.readyAt);
      return now >= readyTime;
    } catch {
      return true;
    }
  }

  isOverdue(now: Date): boolean {
    if (!this.deadlineAt) return false;
    try {
      const deadline = new Date(this.deadlineAt);
      return now > deadline;
    } catch {
      return false;
    }
  }
}

export interface QueueStats {
  total: number;
  queued: number;
  running: number;
  completed: number;
  failed: number;
  delayed: number;
  high: number;
  medium: number;
  low: number;
}

/**
 * TaskPriorityQueue [PIXI]
 * 
 * Capability:
 * - Scalable priority queue for dozens of concurrent agents.
 * - Supports delayed scheduling, retries with backoff, and starvation prevention (aging).
 * - Emits events to SystemBus for global observability.
 */
export class TaskPriorityQueue {
  private tasks: Map<string, ScheduledTaskImpl> = new Map();
  private heap: Array<[number, number, number, string]> = [];
  private sequence = 0;
  private completed: string[] = [];
  private failed: string[] = [];
  private historyLimit = 3000;

  constructor() {
    console.log('⚡ [PIXI] TaskPriorityQueue initialized');
  }

  public enqueue(
    title: string,
    payload: Record<string, any>,
    capability: string,
    priority: PriorityLevel = PriorityLevel.MEDIUM,
    options: {
      delaySeconds?: number;
      maxRetries?: number;
      tags?: string[];
      metadata?: Record<string, any>;
      deadlineSeconds?: number;
    } = {}
  ): ScheduledTaskImpl {
    const now = new Date();
    const readyAt = new Date(now.getTime() + (options.delaySeconds || 0) * 1000).toISOString();
    const deadlineAt = options.deadlineSeconds ? new Date(now.getTime() + options.deadlineSeconds * 1000).toISOString() : '';
    
    const task = new ScheduledTaskImpl({
      title,
      payload,
      capability,
      priority,
      readyAt,
      deadlineAt,
      maxRetries: options.maxRetries,
      tags: options.tags,
      metadata: options.metadata
    });

    this.tasks.set(task.taskId, task);
    this.pushToHeap(task);
    
    eventBus.emit('task:queued', { taskId: task.taskId, priority: task.priority, capability: task.capability });
    return task;
  }

  public enqueueExisting(task: ScheduledTaskImpl): void {
    this.tasks.set(task.taskId, task);
    this.pushToHeap(task);
    eventBus.emit('task:queued', { taskId: task.taskId, priority: task.priority, capability: task.capability });
  }

  public dequeue(): ScheduledTaskImpl | null {
    const now = new Date();
    const notReady: Array<[number, number, number, string]> = [];
    let result: ScheduledTaskImpl | null = null;

    // Use a simple sorted pop simulation for now (optimized relative to shift/push)
    while (this.heap.length > 0) {
      const top = this.heap[0];
      const [, , , taskId] = top;
      this.heap.shift(); // Remove top

      const task = this.tasks.get(taskId);
      if (!task || task.status !== 'queued') continue;

      if (!task.isReady(now)) {
        notReady.push(top);
        continue;
      }

      task.status = 'running';
      task.attempts += 1;
      task.metadata['started_at'] = now.toISOString();
      result = task;
      eventBus.emit('task:started', { taskId: task.taskId, agentId: task.metadata.agentId });
      break;
    }

    if (notReady.length > 0) {
      this.heap.push(...notReady);
      this.heap.sort(this.heapSortFn);
    }
    
    return result;
  }

  public peek(): ScheduledTaskImpl | null {
    const now = new Date();
    for (const [, , , taskId] of this.heap) {
      const task = this.tasks.get(taskId);
      if (!task || task.status !== 'queued') continue;
      if (task.isReady(now)) return task;
    }
    return null;
  }

  public markCompleted(taskId: string, output: any = ''): boolean {
    const task = this.tasks.get(taskId);
    if (!task) return false;

    task.status = 'completed';
    task.metadata['completed_at'] = new Date().toISOString();
    if (output) task.metadata['output'] = output;
    
    this.completed.push(taskId);
    this.trimHistory();
    
    eventBus.emit('task:completed', { taskId, output });
    return true;
  }

  public markFailed(taskId: string, error: string = ''): boolean {
    const task = this.tasks.get(taskId);
    if (!task) return false;

    task.status = 'failed';
    task.metadata['failed_at'] = new Date().toISOString();
    if (error) task.metadata['error'] = error;
    
    this.failed.push(taskId);
    this.trimHistory();
    
    eventBus.emit('task:failed', { taskId, error });
    return true;
  }

  public retryOrFail(taskId: string, error: string = '', backoffSeconds: number = 0.4): boolean {
    const task = this.tasks.get(taskId);
    if (!task) return false;

    if (task.attempts <= task.maxRetries) {
      const delay = backoffSeconds * Math.max(1, task.attempts);
      task.status = 'queued';
      task.readyAt = new Date(Date.now() + delay * 1000).toISOString();
      if (error) task.metadata['last_error'] = error;
      
      this.pushToHeap(task);
      eventBus.emit('task:retrying', { taskId, attempt: task.attempts, delay });
      return true;
    }

    return this.markFailed(taskId, error);
  }

  public applyAging(thresholdSeconds: number = 15.0): number {
    let promoted = 0;
    const now = Date.now();
    for (const task of this.tasks.values()) {
      if (task.status !== 'queued') continue;
      
      const created = new Date(task.createdAt).getTime();
      const waited = (now - created) / 1000;
      
      if (waited >= thresholdSeconds) {
        if (task.priority === PriorityLevel.LOW) {
          task.priority = PriorityLevel.MEDIUM;
          promoted++;
        } else if (task.priority === PriorityLevel.MEDIUM) {
          task.priority = PriorityLevel.HIGH;
          promoted++;
        }
        
        if (promoted) {
          this.pushToHeap(task);
        }
      }
    }
    return promoted;
  }

  public stats(): QueueStats {
    const rows = Array.from(this.tasks.values());
    const now = new Date();
    
    return {
      total: rows.length,
      queued: rows.filter(t => t.status === 'queued').length,
      running: rows.filter(t => t.status === 'running').length,
      completed: rows.filter(t => t.status === 'completed').length,
      failed: rows.filter(t => t.status === 'failed').length,
      delayed: rows.filter(t => t.status === 'queued' && !t.isReady(now)).length,
      high: rows.filter(t => t.priority === PriorityLevel.HIGH && t.status === 'queued').length,
      medium: rows.filter(t => t.priority === PriorityLevel.MEDIUM && t.status === 'queued').length,
      low: rows.filter(t => t.priority === PriorityLevel.LOW && t.status === 'queued').length,
    };
  }

  private pushToHeap(task: ScheduledTaskImpl): void {
    let readyTs: number;
    try {
      readyTs = new Date(task.readyAt).getTime() / 1000;
    } catch {
      readyTs = Date.now() / 1000;
    }
    
    const row: [number, number, number, string] = [task.priority, readyTs, this.sequence++, task.taskId];
    this.heap.push(row);
    this.heap.sort(this.heapSortFn);
  }

  private heapSortFn(a: [number, number, number, string], b: [number, number, number, string]): number {
    if (a[0] !== b[0]) return a[0] - b[0]; // Priority
    if (a[1] !== b[1]) return a[1] - b[1]; // Ready timestamp
    return a[2] - b[2]; // Sequence
  }

  private trimHistory(): void {
    while (this.completed.length > this.historyLimit) this.completed.shift();
    while (this.failed.length > this.historyLimit) this.failed.shift();
  }
}

