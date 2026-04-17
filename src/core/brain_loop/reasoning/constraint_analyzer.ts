import { GoalInferenceResult } from './goal_inference.ts';

/**
 * [PIXI] Constraint Item
 * 
 * A single constraint signal with quantified severity.
 * REIFIED PIXI ConstraintItem.
 */
export interface ConstraintItem {
  name: string;
  category: string;
  severity: number;
  hard: boolean;
  description: string;
  mitigation: string;
  evidence: string[];
}

/**
 * [PIXI] Constraint Analysis Result
 * 
 * Aggregated constraint profile for the current reasoning cycle.
 * REIFIED PIXI ConstraintAnalysisResult.
 */
export interface ConstraintAnalysisResult {
  hardConstraints: ConstraintItem[];
  softConstraints: ConstraintItem[];
  capabilityScore: number;
  riskScore: number;
  timePressure: number;
  resourcePressure: number;
  overallFeasibility: number;
  recommendedMode: string;
  metadata: Record<string, any>;
}

/**
 * [PIXI] Constraint Analyzer
 * 
 * REIFIED PIXI ConstraintAnalyzer.
 * Evaluates capability, risk, timing, and resource limits.
 */
export class ConstraintAnalyzer {
  constructor() {}

  /**
   * Analyze constraints for inferred objective under current runtime state.
   */
  public analyze(
    inference: GoalInferenceResult,
    context: any,
    options: {
      worldState?: any;
      systemSignals?: Record<string, any>;
    } = {}
  ): ConstraintAnalysisResult {
    const signals = { ...(options.systemSignals || {}) };
    
    const hard = this.collectHardConstraints(inference, context, options.worldState, signals);
    const soft = this.collectSoftConstraints(inference, context, options.worldState, signals);

    const capability = this.computeCapabilityScore(inference, context, options.worldState, hard, soft);
    const risk = this.computeRiskScore(inference, options.worldState, hard, soft);
    const timePressure = this.computeTimePressure(inference, context, options.worldState, signals);
    const resourcePressure = this.computeResourcePressure(context, options.worldState, signals);

    const feasibility = this.computeFeasibility(capability, risk, timePressure, resourcePressure, hard);
    const mode = this.recommendedMode(risk, timePressure, resourcePressure, hard);

    return {
      hardConstraints: hard,
      softConstraints: soft,
      capabilityScore: capability,
      riskScore: risk,
      timePressure: timePressure,
      resourcePressure: resourcePressure,
      overallFeasibility: feasibility,
      recommendedMode: mode,
      metadata: {
        generatedAt: new Date().toISOString(),
        objectiveType: inference.objectiveType,
        horizon: inference.horizon,
      }
    };
  }

  public summarize(result: ConstraintAnalysisResult): Record<string, any> {
    return {
      hard: result.hardConstraints.map(row => row.name),
      soft: result.softConstraints.slice(0, 6).map(row => row.name),
      capability: result.capabilityScore,
      risk: result.riskScore,
      time_pressure: result.timePressure,
      resource_pressure: result.resourcePressure,
      feasibility: result.overallFeasibility,
      mode: result.recommendedMode,
    };
  }

  private collectHardConstraints(
    inference: GoalInferenceResult,
    context: any,
    worldState: any | undefined,
    signals: Record<string, any>
  ): ConstraintItem[] {
    const out: ConstraintItem[] = [];

    if (inference.objectiveType === "execution" && inference.confidence < 0.5) {
      out.push({
        name: "low_intent_confidence",
        category: "intent",
        severity: 0.75,
        hard: true,
        description: "Objective inference confidence is too low for autonomous execution.",
        mitigation: "Request explicit clarification or execute a safe preview path.",
        evidence: [`confidence=${inference.confidence}`]
      });
    }

    if (this.getWorldHealth(worldState) === "critical") {
      out.push({
        name: "critical_system_health",
        category: "resource",
        severity: 0.88,
        hard: true,
        description: "Runtime system health is critical and may fail heavy operations.",
        mitigation: "Use lightweight strategy, defer heavy tasks, or degrade gracefully.",
        evidence: ["world_state.system_health=critical"]
      });
    }

    if (signals.emergency_mode === true) {
      out.push({
        name: "emergency_mode_active",
        category: "safety",
        severity: 0.96,
        hard: true,
        description: "Emergency mode blocks non-essential autonomous behaviors.",
        mitigation: "Only execute stop/restore/safety primitives.",
        evidence: ["system_signals.emergency_mode=true"]
      });
    }

    if (this.isHighStakesDomain(inference, worldState) && inference.urgency > 0.9) {
      out.push({
        name: "high_stakes_requires_guardrail",
        category: "safety",
        severity: 0.8,
        hard: true,
        description: "High-stakes objective under extreme urgency requires conservative control path.",
        mitigation: "Force risk-controlled strategy with explicit checkpoints.",
        evidence: ["objective_domain=high_stakes", `urgency=${inference.urgency}`]
      });
    }

    return out;
  }

  private collectSoftConstraints(
    inference: GoalInferenceResult,
    context: any,
    worldState: any | undefined,
    signals: Record<string, any>
  ): ConstraintItem[] {
    const out: ConstraintItem[] = [];

    if (["immediate", "short_term"].includes(inference.horizon)) {
      out.push({
        name: "limited_time_window",
        category: "time",
        severity: 0.58,
        hard: false,
        description: "The objective appears time-sensitive and favors shorter sequences.",
        mitigation: "Prefer fast strategy variants and defer optional steps.",
        evidence: []
      });
    }

    const tod = String(context.timeOfDay || "").toLowerCase();
    if (["night", "late_night"].includes(tod)) {
      out.push({
        name: "low_energy_window",
        category: "time",
        severity: 0.42,
        hard: false,
        description: "Late-day execution may reduce quality for long cognitive tasks.",
        mitigation: "Use concise output paths or split execution into phases.",
        evidence: []
      });
    }

    if (this.getWorldHealth(worldState) === "degraded") {
      out.push({
        name: "degraded_system_health",
        category: "resource",
        severity: 0.53,
        hard: false,
        description: "System health is degraded; intensive workflows may slow down.",
        mitigation: "Avoid heavy parallel workloads.",
        evidence: ["world_state.system_health=degraded"]
      });
    }

    const pending = parseInt(signals.pending_notifications || 0);
    if (pending > 3) {
      out.push({
        name: "high_notification_noise",
        category: "attention",
        severity: 0.35,
        hard: false,
        description: "High interrupt noise can lower execution reliability.",
        mitigation: "Use shorter checkpoints and explicit state persistence.",
        evidence: []
      });
    }

    if (inference.objectiveType === "creative" && inference.urgency > 0.75) {
      out.push({
        name: "quality_speed_tradeoff",
        category: "quality",
        severity: 0.47,
        hard: false,
        description: "Creative tasks under urgency may require depth-speed tradeoffs.",
        mitigation: "Deliver draft-first then refinement pass.",
        evidence: []
      });
    }

    return out;
  }

  private computeCapabilityScore(
    inference: GoalInferenceResult,
    context: any,
    worldState: any | undefined,
    hard: ConstraintItem[],
    soft: ConstraintItem[]
  ): number {
    let score = 0.72;
    score += (inference.confidence - 0.5) * 0.2;

    const app = String(context.currentApplication || "").toLowerCase();
    if (app.includes("vscode") && inference.objectiveType === "delivery") score += 0.05;
    if (app.includes("trading") && inference.objectiveType === "analysis") score += 0.04;

    const health = this.getWorldHealth(worldState);
    if (health === "degraded") score -= 0.06;
    if (health === "critical") score -= 0.12;

    score -= hard.reduce((acc, h) => acc + h.severity, 0) * 0.06;
    score -= soft.reduce((acc, s) => acc + s.severity, 0) * 0.02;

    return parseFloat(Math.min(0.99, Math.max(0.05, score)).toFixed(4));
  }

  private computeRiskScore(
    inference: GoalInferenceResult,
    worldState: any | undefined,
    hard: ConstraintItem[],
    soft: ConstraintItem[]
  ): number {
    let risk = 0.28;
    if (this.isHighStakesDomain(inference, worldState)) risk += 0.22;
    risk += inference.urgency * 0.12;
    risk += hard.reduce((acc, h) => acc + h.severity, 0) * 0.18;
    risk += soft.reduce((acc, s) => acc + s.severity, 0) * 0.05;
    return parseFloat(Math.min(0.99, Math.max(0.01, risk)).toFixed(4));
  }

  private computeTimePressure(
    inference: GoalInferenceResult,
    context: any,
    worldState: any | undefined,
    signals: Record<string, any>
  ): number {
    let pressure = 0.25;
    pressure += inference.urgency * 0.5;
    if (inference.horizon === "immediate") pressure += 0.14;
    if (signals.deadline_detected) pressure += 0.2;
    
    const tod = String(context.timeOfDay || "").toLowerCase();
    if (["night", "late_night"].includes(tod)) pressure += 0.04;
    
    if (this.getWorldHealth(worldState) === "critical") pressure += 0.05;
    
    return parseFloat(Math.min(0.99, Math.max(0.05, pressure)).toFixed(4));
  }

  private computeResourcePressure(
    context: any,
    worldState: any | undefined,
    signals: Record<string, any>
  ): number {
    let pressure = 0.22;
    const metrics = (context.signals?.system_metrics) || {};
    const cpu = parseFloat(metrics.cpu_percent || 0);
    const mem = parseFloat(metrics.memory_percent || 0);

    pressure += Math.min(0.35, cpu / 300.0);
    pressure += Math.min(0.35, mem / 280.0);

    const health = this.getWorldHealth(worldState);
    if (health === "degraded") pressure += 0.15;
    if (health === "critical") pressure += 0.3;

    if (signals.active_tasks) {
      pressure += Math.min(0.1, parseFloat(signals.active_tasks) * 0.02);
    }

    return parseFloat(Math.min(0.99, Math.max(0.02, pressure)).toFixed(4));
  }

  private computeFeasibility(
    capability: number,
    risk: number,
    timePressure: number,
    resourcePressure: number,
    hard: ConstraintItem[]
  ): number {
    let feasibility = capability * 0.55 + (1.0 - risk) * 0.2 + (1.0 - timePressure) * 0.15 + (1.0 - resourcePressure) * 0.1;
    if (hard.length > 0) {
      feasibility -= 0.12 + Math.min(0.2, hard.length * 0.05);
    }
    return parseFloat(Math.min(0.99, Math.max(0.01, feasibility)).toFixed(4));
  }

  private recommendedMode(risk: number, timePressure: number, resourcePressure: number, hard: ConstraintItem[]): string {
    if (hard.length > 0 || risk > 0.72) return "cautious";
    if (timePressure > 0.72 && resourcePressure < 0.62) return "aggressive";
    if (resourcePressure > 0.75) return "resource_saving";
    return "balanced";
  }

  private getWorldHealth(worldState: any | undefined): string {
    return String(worldState?.systemHealth || "unknown").toLowerCase();
  }

  private isHighStakesDomain(inference: GoalInferenceResult, worldState: any | undefined): boolean {
    const text = `${inference.inferredGoal} ${inference.objectiveType}`.toLowerCase();
    const keywords = ["trade", "market", "financial", "transfer", "delete"];
    if (keywords.some(k => text.includes(k))) return true;

    const constraints = (worldState?.constraints as any[]) || [];
    return constraints.some(c => String(c).toLowerCase().includes('high_stakes'));
  }
}

export const constraintAnalyzer = new ConstraintAnalyzer();
export default constraintAnalyzer;
