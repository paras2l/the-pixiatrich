import { ExecutionPlan, PlanStep } from '../../contracts/domain_contracts.ts';
import { WorldStateSnapshot } from './world_model_core.ts';

/**
 * [PIXI] Scenario Step
 * 
 * REIFIED PIXI ScenarioStep.
 */
export interface ScenarioStep {
  stepId: string;
  description: string;
  agentRole: string;
  skillName: string;
  estimatedMinutes: number;
  riskWeight: number;
}

/**
 * [PIXI] Scenario
 * 
 * REIFIED PIXI Scenario.
 */
export interface Scenario {
  scenarioId: string;
  strategyName: string;
  rationale: string;
  steps: ScenarioStep[];
  assumptions: string[];
  metadata: Record<string, any>;
}

/**
 * [PIXI] Scenario Generator
 * 
 * REIFIED PIXI ScenarioGenerator.
 * Generates strategy scenarios from an execution plan for modeling.
 */
export class ScenarioGenerator {
  private counter = 0;

  constructor() {}

  /**
   * Generates multiple strategy variants from a base execution plan.
   */
  public generate(
    plan: ExecutionPlan,
    worldState: WorldStateSnapshot,
    maxScenarios = 5
  ): Scenario[] {
    const base = this.baselineScenario(plan, worldState);
    const candidates: Scenario[] = [base];

    candidates.push(this.riskControlScenario(plan, worldState));
    candidates.push(this.speedOptimizedScenario(plan, worldState));
    candidates.push(this.parallelExecutionScenario(plan, worldState));
    candidates.push(this.memoryGuidedScenario(plan, worldState));

    // Optional exploratory strategy when uncertainty is high.
    if (worldState.confidence < 0.65) {
      candidates.push(this.exploratoryScenario(plan, worldState));
    }

    return candidates.slice(0, Math.max(1, maxScenarios));
  }

  /**
   * Converts a scenario back to a formal ExecutionPlan for orchestration.
   */
  public toExecutionPlan(goal: string, scenario: Scenario): ExecutionPlan {
    const steps: PlanStep[] = scenario.steps.map(step => ({
      stepId: step.stepId,
      description: step.description,
      agentRole: step.agentRole as any,
      skillName: step.skillName,
    }));
    return { 
      planId: `plan-sim-${Date.now()}`,
      goal, 
      steps,
      rationale: scenario.rationale 
    };
  }

  private baselineScenario(plan: ExecutionPlan, worldState: WorldStateSnapshot): Scenario {
    const steps = this.convertSteps(plan.steps, 0, 1.0);
    return this.mk({
      strategyName: "baseline",
      rationale: "Execute planner sequence with minimal transformation.",
      steps,
      assumptions: ["planner_order_is_reasonable"],
      metadata: { health: worldState.systemHealth }
    });
  }

  private riskControlScenario(plan: ExecutionPlan, worldState: WorldStateSnapshot): Scenario {
    const steps = this.convertSteps(plan.steps, 3, 0.8);

    // In high-stakes contexts, prepend validation checkpoint.
    if (worldState.constraints.includes("high_stakes_domain")) {
      const checkpoint: ScenarioStep = {
        stepId: `rchk-${steps.length + 1}`,
        description: "Risk checkpoint: verify assumptions before high-impact actions.",
        agentRole: "orchestrator", // Mapped from SafetyAgent
        skillName: "request_approval",
        estimatedMinutes: 5,
        riskWeight: 0.2,
      };
      steps.unshift(checkpoint);
    }

    return this.mk({
      strategyName: "risk_control",
      rationale: "Favor safer execution with additional validation overhead.",
      steps,
      assumptions: ["risk_reduction_improves_outcome", "accept_longer_timeline"],
      metadata: { constraintCount: worldState.constraints.length }
    });
  }

  private speedOptimizedScenario(plan: ExecutionPlan, worldState: WorldStateSnapshot): Scenario {
    const steps = this.convertSteps(plan.steps, -2, 1.2);
    if (steps.length > 0) {
      steps[0].description += " [fast-start]";
    }
    return this.mk({
      strategyName: "speed_optimized",
      rationale: "Minimize completion time, accepting moderate risk increase.",
      steps,
      assumptions: ["time_to_value_is_priority", "rework_cost_is_acceptable"],
      metadata: { opportunities: worldState.opportunities }
    });
  }

  private parallelExecutionScenario(plan: ExecutionPlan, worldState: WorldStateSnapshot): Scenario {
    const steps = this.convertSteps(plan.steps, -1, 1.05);

    // Reorder to execute research/design adjacent to enable parallelism by role.
    // Grouping by agent role.
    const grouped = [...steps].sort((a, b) => a.agentRole.localeCompare(b.agentRole));
    for (const step of grouped) {
      step.description += " [parallel-track]";
    }

    return this.mk({
      strategyName: "parallel_execution",
      rationale: "Increase throughput by grouping role-compatible work for parallel runs.",
      steps: grouped,
      assumptions: ["agent_capacity_available", "coordination_overhead_is_low"],
      metadata: { parallelCandidate: true }
    });
  }

  private memoryGuidedScenario(plan: ExecutionPlan, worldState: WorldStateSnapshot): Scenario {
    const steps = this.convertSteps(plan.steps, -1, 0.95);

    if (worldState.memoryKnowledge && worldState.memoryKnowledge.length > 0) {
      const top = worldState.memoryKnowledge[0];
      steps.unshift({
        stepId: `mem-${steps.length + 1}`,
        description: `Memory priming: leverage prior insight ${top.docId} before execution.`,
        agentRole: "researcher", // Mapped from ResearchAgent
        skillName: "collect_context",
        estimatedMinutes: 4,
        riskWeight: 0.35,
      });
    }

    return this.mk({
      strategyName: "memory_guided",
      rationale: "Use similar historical knowledge to reduce uncertainty and improve efficiency.",
      steps,
      assumptions: ["memory_hits_are_relevant"],
      metadata: { knowledgeHits: worldState.memoryKnowledge.length }
    });
  }

  private exploratoryScenario(plan: ExecutionPlan, worldState: WorldStateSnapshot): Scenario {
    const steps = this.convertSteps(plan.steps, 1, 1.1);
    steps.unshift({
      stepId: `exp-${steps.length + 1}`,
      description: "Exploratory probe: run lightweight discovery pass before committing full plan.",
      agentRole: "researcher",
      skillName: "research_topic",
      estimatedMinutes: 7,
      riskWeight: 0.55,
    });

    return this.mk({
      strategyName: "exploratory",
      rationale: "Low-confidence world state suggests testing assumptions first.",
      steps,
      assumptions: ["unknowns_are_significant", "probe_will_reduce_uncertainty"],
      metadata: { worldConfidence: worldState.confidence }
    });
  }

  private convertSteps(steps: PlanStep[], minuteBias: number, riskMultiplier: number): ScenarioStep[] {
    return steps.map((step, idx) => {
      const estimate = Math.max(3, 12 + minuteBias + idx);
      const risk = Math.min(1.0, Math.max(0.05, (0.3 + idx * 0.04) * riskMultiplier));
      return {
        stepId: step.stepId,
        description: step.description,
        agentRole: step.agentRole,
        skillName: step.skillName,
        estimatedMinutes: estimate,
        riskWeight: parseFloat(risk.toFixed(3))
      };
    });
  }

  private mk(options: {
    strategyName: string;
    rationale: string;
    steps: ScenarioStep[];
    assumptions: string[];
    metadata: Record<string, any>;
  }): Scenario {
    this.counter++;
    return {
      scenarioId: `scn-${this.counter}`,
      strategyName: options.strategyName,
      rationale: options.rationale,
      steps: options.steps,
      assumptions: options.assumptions,
      metadata: {
        generatedAt: new Date().toISOString(),
        ...options.metadata
      }
    };
  }
}

export const scenarioGenerator = new ScenarioGenerator();
export default scenarioGenerator;
