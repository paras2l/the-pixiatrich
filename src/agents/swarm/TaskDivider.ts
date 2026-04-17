import { knowledgeMemory } from '../../storage/knowledge_memory.ts';

/**
 * SwarmTask [PIXI]
 * Decomposed subtask for a swarm agent.
 */
export interface SwarmTask {
  task_id: string;
  run_id: string;
  title: string;
  objective: string;
  role_hint: string;
  priority: number;
  dependencies: string[];
  constraints: Record<string, any>;
  metadata: Record<string, any>;
}

/**
 * DivisionPlan [PIXI]
 * Complete set of subtasks for a swarm run.
 */
export interface DivisionPlan {
  run_id: string;
  generated_at: string;
  root_problem: string;
  tasks: SwarmTask[];
  summary: Record<string, any>;
}

/**
 * TaskDivider [PIXI]
 * 
 * Capability:
 * - Decomposes complex problems into parallel subtasks.
 * - Map subtasks to specific agent roles.
 * - Manages task dependencies and execution ordering.
 */
export class TaskDivider {
  /**
   * Decomposes complex problems into parallel subtasks.
   */
  public divide(runId: string, problem: string, roles: string[], maxTasks: number = 18): DivisionPlan {
    const roleList = roles.length > 0 ? roles : ['research', 'planner', 'critic', 'synthesizer'];
    const candidateUnits = this.extractUnits(problem);
    const tasks: SwarmTask[] = [];

    for (let i = 0; i < candidateUnits.length; i++) {
        const unit = candidateUnits[i];
        const role = roleList[i % roleList.length];
        const priority = Math.max(30, 95 - i * 4);
        const dependencies: string[] = [];
        
        if (role === 'synthesizer' && tasks.length > 0) {
            dependencies.push(...tasks.slice(0, Math.min(4, tasks.length)).map(t => t.task_id));
        }

        tasks.push({
            task_id: `swarm-task-${runId}-${i + 1}`,
            run_id: runId,
            title: unit.title,
            objective: unit.objective,
            role_hint: role,
            priority,
            dependencies,
            constraints: {
                max_execution_seconds: 60,
                max_external_calls: 5,
                no_recursive_swarm: true
            },
            metadata: {
                unit_kind: unit.kind,
                created_at: new Date().toISOString()
            }
        });

        if (tasks.length >= maxTasks) break;
    }

    const plan: DivisionPlan = {
        run_id: runId,
        generated_at: new Date().toISOString(),
        root_problem: problem,
        tasks,
        summary: this.summarize(tasks)
    };

    this.persist(plan);
    return plan;
  }

  private extractUnits(problem: string): Array<{ kind: string; title: string; objective: string }> {
    const stripped = problem.trim();
    if (!stripped) {
        return [
            { kind: 'goal', title: 'Define objective', objective: 'Clarify target outcomes and constraints.' },
            { kind: 'analysis', title: 'Gather evidence', objective: 'Collect evidence and baseline assumptions.' },
            { kind: 'synthesis', title: 'Propose solution', objective: 'Synthesize best solution from findings.' }
        ];
    }

    let parts = stripped.replace(/;/g, '.').split('.').map(p => p.trim()).filter(p => p.length > 0);
    if (parts.length < 3) {
        parts = stripped.split(',').map(p => p.trim()).filter(p => p.length > 0);
    }

    const units: Array<{ kind: string; title: string; objective: string }> = [];
    for (let i = 0; i < Math.min(parts.length, 12); i++) {
        const part = parts[i];
        let kind = 'analysis';
        const lower = part.toLowerCase();

        if (['design', 'plan', 'architecture', 'roadmap'].some(t => lower.includes(t))) kind = 'planning';
        else if (['risk', 'constraint', 'security', 'failure'].some(t => lower.includes(t))) kind = 'risk';
        else if (['implement', 'code', 'build', 'integration'].some(t => lower.includes(t))) kind = 'implementation';
        else if (['validate', 'test', 'verify'].some(t => lower.includes(t))) kind = 'validation';

        units.push({
            kind,
            title: `Subtask ${i + 1}: ${part.substring(0, 70)}`,
            objective: part
        });
    }

    units.push({
        kind: 'synthesis',
        title: 'Synthesize multi-agent output',
        objective: 'Compare alternatives, resolve conflicts, and produce a final strategy.'
    });

    return units;
  }

  private summarize(tasks: SwarmTask[]): Record<string, any> {
    const counts: Record<string, number> = {};
    for (const t of tasks) {
        counts[t.role_hint] = (counts[t.role_hint] || 0) + 1;
    }

    return {
        task_count: tasks.length,
        role_distribution: counts,
        max_priority: tasks.length > 0 ? Math.max(...tasks.map(t => t.priority)) : 0,
        dependency_edges: tasks.reduce((sum, t) => sum + t.dependencies.length, 0)
    };
  }

  private persist(plan: DivisionPlan): void {
    const payload = {
        run_id: plan.run_id,
        generated_at: plan.generated_at,
        root_problem: plan.root_problem,
        summary: plan.summary,
        tasks: plan.tasks.map(t => ({
            task_id: t.task_id,
            title: t.title,
            role_hint: t.role_hint,
            priority: t.priority,
            dependencies: t.dependencies
        }))
    };

    knowledgeMemory.store({
        content: `[SWARM_DIVISION] Run: ${plan.run_id} Tasks: ${plan.tasks.length}`,
        domain: 'agent',
        importance: 0.74,
        tags: ['swarm', 'division'],
        summary: JSON.stringify(payload)
    });
  }
}
