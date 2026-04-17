import { eventBus } from '../event_bus.ts';
import { knowledgeMemory } from '../../storage/knowledge_memory.ts';

/**
 * Goal lifecycle states for long-horizon tracking.
 */
export type GoalStatus = 'pending' | 'active' | 'paused' | 'completed' | 'failed' | 'cancelled';

export interface GoalRecord {
  goalId: string;
  title: string;
  objective: string;
  status: GoalStatus;
  priority: number;
  createdAt: number;
  updatedAt: number;
  horizon: 'short_term' | 'long_term';
  objectiveType: string;
  confidence: number;
  reasoningId?: string;
  tags: string[];
  metadata: Record<string, any>;
  milestoneIds: string[];
  milestoneCount?: number;
  lastError: string;
}

/**
 * [PIXI] Goal Registry
 * 
 * Ported from goal_registry.py.
 * Manages the persistence and state indexing for PIXI's objectives.
 */
export class GoalRegistry {
  private goals: Map<string, GoalRecord> = new Map();

  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    // Proactive sync or initialization could go here
  }

  /**
   * Universal goal creation matching legacy parity.
   */
  public async createGoal(params: {
    title: string;
    objective: string;
    priority?: number;
    horizon?: 'short_term' | 'long_term';
    objectiveType?: string;
    confidence?: number;
    reasoningId?: string;
    tags?: string[];
    metadata?: Record<string, any>;
  }): Promise<GoalRecord> {
    const id = `goal_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const now = Date.now();
    
    const goal: GoalRecord = {
      goalId: id,
      title: params.title || params.objective.slice(0, 60),
      objective: params.objective,
      status: 'pending',
      priority: Math.max(1, Math.min(100, params.priority || 50)),
      createdAt: now,
      updatedAt: now,
      horizon: params.horizon || 'short_term',
      objectiveType: params.objectiveType || 'execution',
      confidence: params.confidence || 0.5,
      reasoningId: params.reasoningId,
      tags: params.tags || [],
      metadata: params.metadata || {},
      milestoneIds: [],
      milestoneCount: 0,
      lastError: ''
    };

    this.goals.set(id, goal);
    await this.persist(goal);

    eventBus.emit('system:goal:created', goal);
    return goal;
  }

  public get(goalId: string): GoalRecord | undefined {
    return this.goals.get(goalId);
  }

  public listGoals(includeTerminal = true): GoalRecord[] {
    let result = Array.from(this.goals.values());
    if (!includeTerminal) {
      result = result.filter(g => !['completed', 'failed', 'cancelled'].includes(g.status));
    }
    return result.sort((a, b) => b.priority - a.priority || b.createdAt - a.createdAt);
  }

  public async updateStatus(goalId: string, status: GoalStatus, reason: string = ''): Promise<boolean> {
    const goal = this.goals.get(goalId);
    if (!goal) return false;

    goal.status = status;
    goal.updatedAt = Date.now();
    if (reason) goal.lastError = reason.slice(0, 600);

    await this.persist(goal);
    eventBus.emit('system:goal:updated', { goalId, status, reason });
    return true;
  }

  public async updateMilestones(goalId: string, milestoneIds: string[], count: number): Promise<boolean> {
    const goal = this.goals.get(goalId);
    if (!goal) return false;

    goal.milestoneIds = milestoneIds;
    goal.milestoneCount = count;
    goal.updatedAt = Date.now();

    await this.persist(goal);
    return true;
  }

  public async annotate(goalId: string, metadata: Record<string, any>): Promise<boolean> {
    const goal = this.goals.get(goalId);
    if (!goal) return false;

    goal.metadata = { ...goal.metadata, ...metadata };
    goal.updatedAt = Date.now();

    await this.persist(goal);
    return true;
  }

  /**
   * Synchronizes the goal to PIXI's Knowledge Memory Store (Supabase).
   */
  private async persist(goal: GoalRecord): Promise<void> {
    try {
      await knowledgeMemory.store({
        id: goal.goalId,
        content: `[GOAL] ${goal.title}: ${goal.objective}`,
        summary: `Status: ${goal.status}, Priority: ${goal.priority}`,
        source: 'goal_registry',
        domain: 'agent',
        tags: ['goal', goal.status, ...goal.tags],
        importance: goal.priority / 100,
        metadata: { ...goal } // Original record in metadata
      });
    } catch (e) {
      console.error(`[GOAL] Persistence failure for ${goal.goalId}:`, e);
    }
  }
}

export const goalRegistry = new GoalRegistry();
export default goalRegistry;

