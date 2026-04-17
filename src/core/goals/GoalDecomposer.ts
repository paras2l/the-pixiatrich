import { eventBus } from '../event_bus.ts';
import { GoalRecord, GoalStatus } from './GoalRegistry.ts';

export interface MilestoneRecord {
  milestoneId: string;
  goalId: string;
  title: string;
  objective: string;
  order: number;
  priority: number;
  status: GoalStatus;
  dependsOn: string[];
  tags: string[];
  metadata: Record<string, any>;
}

export interface GoalDecompositionResult {
  goalId: string;
  milestones: MilestoneRecord[];
  decompositionStyle: string;
  estimatedCycles: number;
  metadata: Record<string, any>;
}

/**
 * [PIXI] Goal Decomposer
 * 
 * Ported from goal_decomposer.py.
 * Breaks abstract objectives into measurable milestones with dependencies.
 */
export class GoalDecomposer {
  
  /**
   * Main entry point for breaking down a goal.
   */
  public decompose(goal: GoalRecord, reasoning?: any): GoalDecompositionResult {
    const objective = goal.objective.toLowerCase();
    const style = reasoning?.decision?.selectedStyle || 'balanced';

    let milestones: MilestoneRecord[];

    if (this.looksLikeTrading(objective)) {
      milestones = this.tradingMilestones(goal, style);
    } else if (this.looksLikeResearch(objective)) {
      milestones = this.researchMilestones(goal, style);
    } else if (this.looksLikeSoftware(objective)) {
      milestones = this.softwareMilestones(goal, style);
    } else if (this.looksLikeCreative(objective)) {
      milestones = this.creativeMilestones(goal, style);
    } else {
      milestones = this.genericMilestones(goal, style);
    }

    this.applyReasoningAdjustments(milestones, reasoning);

    return {
      goalId: goal.goalId,
      milestones,
      decompositionStyle: style,
      estimatedCycles: Math.max(1, milestones.length * 2), // Legacy heuristic
      metadata: {
        generatedAt: Date.now(),
        objectiveType: goal.objectiveType,
        style
      }
    };
  }

  private applyReasoningAdjustments(milestones: MilestoneRecord[], reasoning?: any): void {
    if (!reasoning) return;

    const style = reasoning.decision?.selectedStyle;
    const risk = reasoning.constraints?.riskScore || 0;

    // High risk / Cautious mode → Inject safety checkpoint
    if (style === 'cautious' || risk > 0.72) {
      const guard: MilestoneRecord = {
        milestoneId: `mil_guard_${Math.random().toString(36).substring(2, 7)}`,
        goalId: milestones[0]?.goalId || '',
        title: 'Risk Review Checkpoint',
        objective: 'Perform explicit risk review and adjust execution constraints.',
        order: 2,
        priority: 85,
        status: 'pending',
        dependsOn: milestones.length > 0 ? [milestones[0].milestoneId] : [],
        tags: ['safety', 'risk', 'cautious'],
        metadata: {}
      };

      // Rewire dependencies
      if (milestones.length > 1) {
        for (let i = 1; i < milestones.length; i++) {
          milestones[i].dependsOn = Array.from(new Set([guard.milestoneId, ...milestones[i].dependsOn]));
        }
      }

      milestones.splice(1, 0, guard);
      this.reorder(milestones);
    }
  }

  private tradingMilestones(goal: GoalRecord, style: string): MilestoneRecord[] {
    const m = (t: string, o: string, ord: number, p: number) => this.mk(goal, t, o, ord, p);
    const rows = [
      m('Research Strategy Space', 'Research proven trading strategy families and constraints.', 1, 88),
      m('Simulate Candidate Strategies', 'Build simulations and compare candidate strategy behavior.', 2, 84),
      m('Backtest Selected Strategy', 'Backtest selected candidate strategy across multiple periods.', 3, 82),
      m('Optimize Parameters', 'Tune parameters with risk-aware optimization constraints.', 4, 78),
      m('Finalize Execution Playbook', 'Produce final strategy playbook with risk controls.', 5, 76),
    ];
    this.chain(rows);
    rows.forEach(r => r.tags.push('trading', 'long_running', style));
    return rows;
  }

  private researchMilestones(goal: GoalRecord, style: string): MilestoneRecord[] {
    const m = (t: string, o: string, ord: number, p: number) => this.mk(goal, t, o, ord, p);
    const rows = [
      m('Define Research Scope', 'Define scope, assumptions, and success criteria.', 1, 80),
      m('Gather Sources', 'Collect high-quality sources and evidence.', 2, 77),
      m('Analyze Findings', 'Analyze findings and identify key patterns.', 3, 76),
      m('Publish Research Brief', 'Create practical summary and next actions.', 4, 74),
    ];
    this.chain(rows);
    return rows;
  }

  private softwareMilestones(goal: GoalRecord, style: string): MilestoneRecord[] {
    const m = (t: string, o: string, ord: number, p: number) => this.mk(goal, t, o, ord, p);
    const rows = [
      m('Clarify Requirements', 'Extract implementation requirements and constraints.', 1, 84),
      m('Implement Core Changes', 'Build core system changes for target objective.', 2, 82),
      m('Validate and Test', 'Run validations and address failures.', 3, 80),
      m('Ship and Document', 'Finalize and document delivery status.', 4, 76),
    ];
    this.chain(rows);
    return rows;
  }

  private creativeMilestones(goal: GoalRecord, style: string): MilestoneRecord[] {
    const m = (t: string, o: string, ord: number, p: number) => this.mk(goal, t, o, ord, p);
    const rows = [
      m('Research References', 'Collect references, tone, and visual direction.', 1, 78),
      m('Create Draft Output', 'Produce initial creative draft.', 2, 76),
      m('Refine Output', 'Refine weak sections and consistency.', 3, 74),
      m('Finalize Deliverable', 'Prepare final polished deliverable.', 4, 72),
    ];
    this.chain(rows);
    return rows;
  }

  private genericMilestones(goal: GoalRecord, style: string): MilestoneRecord[] {
    const m = (t: string, o: string, ord: number, p: number) => this.mk(goal, t, o, ord, p);
    const rows = [
      m('Objective Framing', 'Frame objective and acceptance criteria.', 1, 74),
      m('Execution Phase', 'Execute primary objective workflow.', 2, 72),
      m('Quality and Completion', 'Validate outcomes and complete objective.', 3, 70),
    ];
    this.chain(rows);
    return rows;
  }

  private chain(milestones: MilestoneRecord[]): void {
    for (let i = 1; i < milestones.length; i++) {
      milestones[i].dependsOn = [milestones[i-1].milestoneId];
    }
  }

  private reorder(milestones: MilestoneRecord[]): void {
    milestones.forEach((m, i) => m.order = i + 1);
  }

  private mk(goal: GoalRecord, title: string, objective: string, order: number, priority: number): MilestoneRecord {
    return {
      milestoneId: `mil_${Math.random().toString(36).substring(2, 8)}`,
      goalId: goal.goalId,
      title,
      objective,
      order,
      priority: Math.max(1, Math.min(100, priority)),
      status: 'pending',
      dependsOn: [],
      tags: [goal.objectiveType, goal.horizon],
      metadata: {}
    };
  }

  private looksLikeTrading(text: string): boolean {
    return (text.includes('trading') && text.includes('strategy')) || text.includes('profitable trading');
  }

  private looksLikeResearch(text: string): boolean {
    return ['research', 'study', 'investigate', 'analyze'].some(k => text.includes(k));
  }

  private looksLikeSoftware(text: string): boolean {
    return ['build', 'code', 'refactor', 'debug', 'deploy'].some(k => text.includes(k));
  }

  private looksLikeCreative(text: string): boolean {
    return ['video', 'creative', 'script', 'content', 'visual'].some(k => text.includes(k));
  }
}

export const goalDecomposer = new GoalDecomposer();
export default goalDecomposer;
