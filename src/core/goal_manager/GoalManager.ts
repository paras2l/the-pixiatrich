import { v4 as uuidv4 } from 'uuid';

/**
 * [PIXI] Goal Models
 */
export type GoalStatus = 'pending' | 'active' | 'paused' | 'completed' | 'failed' | 'cancelled';
export type MilestoneStatus = 'pending' | 'in_progress' | 'completed' | 'failed';

export interface MilestoneRecord {
  milestoneId: string;
  goalId: string;
  title: string;
  objective: string;
  order: number;
  priority: number;
  status: MilestoneStatus;
  dependsOn: string[];
  metadata: Record<string, any>;
}

export interface GoalRecord {
  goalId: string;
  title: string;
  objective: string;
  status: GoalStatus;
  priority: number;
  horizon: string;
  objectiveType: string;
  milestoneIds: string[];
  createdAt: string;
  metadata: Record<string, any>;
}

/**
 * [PIXI] Goal Manager
 * 
 * The strategic brain that decomposes high-level objectives into actionable milestones.
 */
export class GoalManager {
  private goals: Map<string, GoalRecord> = new Map();
  private milestones: Map<string, MilestoneRecord> = new Map();

  constructor(private memory: any, private bus: any) {}

  public createGoal(title: string, objective: string, type = 'generic', priority = 60): GoalRecord {
    const goalId = `goal-${uuidv4().substring(0, 8)}`;
    const goal: GoalRecord = {
      goalId,
      title,
      objective,
      status: 'pending',
      priority,
      horizon: 'medium',
      objectiveType: type,
      milestoneIds: [],
      createdAt: new Date().toISOString(),
      metadata: {}
    };

    const decomposition = this.decompose(goal);
    goal.milestoneIds = decomposition.map(m => m.milestoneId);
    
    this.goals.set(goalId, goal);
    decomposition.forEach(m => this.milestones.set(m.milestoneId, m));

    this.bus.publish({
      topic: 'goal.created',
      source: 'goal_manager',
      payload: { goalId, title, milestones: decomposition.length }
    });

    return goal;
  }

  public getActiveGoals(): GoalRecord[] {
    return Array.from(this.goals.values()).filter(g => g.status === 'active' || g.status === 'pending');
  }

  public updateMilestone(milestoneId: string, status: MilestoneStatus, summary: string): void {
    const milestone = this.milestones.get(milestoneId);
    if (!milestone) return;

    milestone.status = status;
    milestone.metadata.lastResult = summary;

    this.checkGoalProgress(milestone.goalId);
  }

  private decompose(goal: GoalRecord): MilestoneRecord[] {
    const obj = goal.objective.toLowerCase();
    
    // Simple heuristic-based decomposition
    if (obj.includes('research') || obj.includes('study')) {
      return this.generateMilestones(goal.goalId, [
        { title: 'Define Scope', objective: 'Establish boundaries and keywords' },
        { title: 'Data Gathering', objective: 'Collect sources and evidence' },
        { title: 'Synthesis', objective: 'Create final summary report' }
      ]);
    }

    if (obj.includes('build') || obj.includes('code') || obj.includes('implement')) {
      return this.generateMilestones(goal.goalId, [
        { title: 'Requirements', objective: 'Clarify constraints and API' },
        { title: 'Core Implementation', objective: 'Write primary logic' },
        { title: 'Validation', objective: 'Run tests and fix bugs' }
      ]);
    }

    return this.generateMilestones(goal.goalId, [
      { title: 'Setup', objective: 'Prepare environment and objective framing' },
      { title: 'Execution', objective: 'Perform primary task work' },
      { title: 'Completion', objective: 'Verify output and close goal' }
    ]);
  }

  private generateMilestones(goalId: string, templates: {title: string, objective: string}[]): MilestoneRecord[] {
    const milestones: MilestoneRecord[] = [];
    
    for (let i = 0; i < templates.length; i++) {
        const t = templates[i];
        const id = `mil-${uuidv4().substring(0, 8)}`;
        
        milestones.push({
            milestoneId: id,
            goalId,
            title: t.title,
            objective: t.objective,
            order: i + 1,
            priority: 80 - (i * 5),
            status: 'pending',
            dependsOn: i > 0 ? [milestones[i - 1].milestoneId] : [], // [PIXI V0 [SINGULARITY]] REIFIED DEPENDENCY
            metadata: {}
        });
    }
    
    return milestones;
  }

  private checkGoalProgress(goalId: string): void {
    const goal = this.goals.get(goalId);
    if (!goal) return;

    const ms = goal.milestoneIds.map(id => this.milestones.get(id)).filter(Boolean) as MilestoneRecord[];
    const allCompleted = ms.every(m => m.status === 'completed');
    const anyFailed = ms.some(m => m.status === 'failed');

    if (allCompleted) {
      goal.status = 'completed';
      this.bus.publish({ topic: 'goal.completed', source: 'goal_manager', payload: { goalId: goal.goalId } });
    } else if (anyFailed) {
      goal.status = 'failed';
    } else {
      goal.status = 'active';
    }
  }
}
