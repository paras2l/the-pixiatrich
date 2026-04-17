import { MemorySystem, memorySystem } from '../core/memory/MemorySystem';

export interface SwarmTask {
  taskId: string;
  runId: string;
  title: string;
  objective: string;
  roleHint: string;
  priority: number;
  dependencies: string[];
  constraints: Record<string, any>;
  metadata: Record<string, any>;
}

export interface DivisionPlan {
  runId: string;
  generatedAt: string;
  rootProblem: string;
  tasks: SwarmTask[];
  summary: Record<string, any>;
}

interface CandidateUnit {
  kind: string;
  title: string;
  objective: string;
}

export class TaskDivider {
  private memory = memorySystem;

  constructor() {
    // Memory initialized from singleton
  }

  divide({ runId, problem, roles, maxTasks = 18 }: { runId: string; problem: string; roles: Iterable<string>; maxTasks?: number; }): DivisionPlan {
    const roleList = Array.from(roles).map((item) => String(item).trim().toLowerCase()).filter(Boolean) || ['research', 'planner', 'critic', 'synthesizer'];

    const candidateUnits = this._extractUnits(problem);
    const tasks: SwarmTask[] = [];

    for (let idx = 0; idx < candidateUnits.length; idx++) {
      const unit = candidateUnits[idx];
      const role = roleList[idx % roleList.length];
      const priority = Math.max(30, 95 - idx * 4);
      let dependencies: string[] = [];
      if (role === 'synthesizer') {
        dependencies = tasks.slice(0, Math.min(4, tasks.length)).map(t => t.taskId);
      }

      tasks.push({
        taskId: `swarm-task-${runId}-${idx + 1}`,
        runId,
        title: unit.title,
        objective: unit.objective,
        roleHint: role,
        priority,
        dependencies,
        constraints: {
          max_execution_seconds: 60,
          max_external_calls: 5,
          no_recursive_swarm: true,
        },
        metadata: {
          unit_kind: unit.kind,
          created_at: new Date().toISOString(),
        },
      });

      if (tasks.length >= Math.max(1, maxTasks)) break;
    }

    const plan: DivisionPlan = {
      runId,
      generatedAt: new Date().toISOString(),
      rootProblem: problem,
      tasks,
      summary: this._summarize(tasks),
    };

    this._persist(plan);
    return plan;
  }

  private _extractUnits(problem: string): CandidateUnit[] {
    let stripped = problem.trim();
    if (!stripped) {
      return [
        { kind: 'goal', title: 'Define objective', objective: 'Clarify target outcomes and constraints.' },
        { kind: 'analysis', title: 'Gather evidence', objective: 'Collect evidence and baseline assumptions.' },
        { kind: 'synthesis', title: 'Propose solution', objective: 'Synthesize best solution from findings.' },
      ];
    }

    let parts = stripped.replace(/;/g, '.').split('.').map(p => p.trim()).filter(Boolean);
    if (parts.length < 3) {
      parts = stripped.split(',').map(p => p.trim()).filter(Boolean);
    }

    const units: CandidateUnit[] = [];
    for (let idx = 0; idx < Math.min(parts.length, 12); idx++) {
      let part = parts[idx];
      let kind = 'analysis';
      const lowered = part.toLowerCase();
      if (['design', 'plan', 'architecture', 'roadmap'].some(t => lowered.includes(t))) kind = 'planning';
      else if (['risk', 'constraint', 'security', 'failure'].some(t => lowered.includes(t))) kind = 'risk';
      else if (['implement', 'code', 'build', 'integration'].some(t => lowered.includes(t))) kind = 'implementation';
      else if (['validate', 'test', 'verify'].some(t => lowered.includes(t))) kind = 'validation';

      units.push({
        kind,
        title: `Subtask ${idx + 1}: ${part.substring(0, 70)}`,
        objective: part,
      });
    }

    // Ensure synthesis task
    units.push({
      kind: 'synthesis',
      title: 'Synthesize multi-agent output',
      objective: 'Compare alternatives, resolve conflicts, and produce a final strategy.',
    });
    return units;
  }

  private _summarize(tasks: SwarmTask[]): Record<string, any> {
    const counts: Record<string, number> = {};
    for (const row of tasks) {
      counts[row.roleHint] = (counts[row.roleHint] || 0) + 1;
    }
    return {
      task_count: tasks.length,
      role_distribution: counts,
      max_priority: Math.max(...tasks.map(row => row.priority), 0),
      dependency_edges: tasks.reduce((sum, row) => sum + row.dependencies.length, 0),
    };
  }

  private _persist(plan: DivisionPlan): void {
    const payload = {
      run_id: plan.runId,
      generated_at: plan.generatedAt,
      root_problem: plan.rootProblem,
      summary: plan.summary,
      tasks: plan.tasks.map(row => ({
        task_id: row.taskId,
        title: row.title,
        role_hint: row.roleHint,
        priority: row.priority,
        dependencies: row.dependencies,
      })),
    };
    this.memory.rememberShortTerm('swarm:last_division_plan', payload, ['swarm', 'division']);
    this.memory.rememberLongTerm(`swarm:division_plan:${plan.runId}`, payload, 'agent_swarm_lab.task_divider', 0.74, ['swarm', 'division']);
  }
}

// Singleton
export const taskDivider = new TaskDivider();
