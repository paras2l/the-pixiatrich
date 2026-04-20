import { GoalInferenceEngine, goalInferenceEngine, GoalInferenceResult } from './goal_inference.ts';
import { ConstraintAnalyzer, constraintAnalyzer, ConstraintAnalysisResult } from './constraint_analyzer.ts';
import { StrategyGenerator, strategyGenerator, StrategyGenerationResult } from './strategy_generator.ts';
import { ReasoningDecisionEngine, reasoningDecisionEngine, ReasoningDecision } from './decision_engine.ts';
import { ContextSnapshot } from '../../contracts/domain_contracts.ts';
import { WorldStateModel, WorldStateSnapshot } from '../world/world_model_core.ts';
import { eventBus } from '../../event_bus.ts';
import { MemorySystem, memorySystem } from '../../memory/MemorySystem';

/**
 * [PIXI] Reasoning Report
 * 
 * End-to-end reasoning output passed into the planning stage.
 * REIFIED PIXI ReasoningReport.
 */
export interface ReasoningReport {
  reasoningId: string;
  objective: string;
  planningGoal: string;
  confidence: number;
  inferred: GoalInferenceResult;
  constraints: ConstraintAnalysisResult;
  strategies: StrategyGenerationResult;
  decision: ReasoningDecision;
  worldState: WorldStateSnapshot;
  trace: string[];
  metadata: Record<string, any>;
}

/**
 * [PIXI] Reasoning Core
 * 
 * REIFIED PIXI ReasoningCore.
 * Central coordinator for the PIXI reasoning pipeline.
 */
export class ReasoningCore {
  private cycleCount = 0;
  private worldStateModel: WorldStateModel;

  private goalInference: GoalInferenceEngine;
  private constraintAnalyzer: ConstraintAnalyzer;
  private strategyGenerator: StrategyGenerator;
  private decisionEngine: ReasoningDecisionEngine;

  constructor(
    worldStateModelInstance?: WorldStateModel,
    goalInferenceInstance?: GoalInferenceEngine,
    constraintAnalyzerInstance?: ConstraintAnalyzer,
    strategyGeneratorInstance?: StrategyGenerator,
    decisionEngineInstance?: ReasoningDecisionEngine
  ) {
    this.worldStateModel = worldStateModelInstance || new WorldStateModel();
    this.goalInference = goalInferenceInstance || goalInferenceEngine;
    this.constraintAnalyzer = constraintAnalyzerInstance || constraintAnalyzer;
    this.strategyGenerator = strategyGeneratorInstance || strategyGenerator;
    this.decisionEngine = decisionEngineInstance || reasoningDecisionEngine;
  }

  /**
   * Run full reasoning pipeline and return report for planner handoff.
   */
  public async reason(
    objectiveText: string,
    context: ContextSnapshot,
    options: {
      queuedGoals?: any[];
      objectiveMetadata?: Record<string, any>;
    } = {}
  ): Promise<ReasoningReport> {
    this.cycleCount++;
    const reasoningId = `reason-${this.cycleCount}-${Math.random().toString(36).slice(2, 10)}`;
    const metadata = { ...(options.objectiveMetadata || {}) };

    // 1. Refresh world state
    const worldState = await this.worldStateModel.refresh(context);
    const systemSignals = this.composeSystemSignals(context, worldState, metadata);

    // 2. Goal Inference
    const inferred = await this.goalInference.infer(
      objectiveText,
      context,
      options.queuedGoals || [],
      systemSignals
    );

    // 3. Constraint Analysis
    const constraints = await this.constraintAnalyzer.analyze(
      inferred,
      context,
      {
        worldState,
        systemSignals
      }
    );

    // 4. Strategy Generation
    const strategies = await this.strategyGenerator.generate(
      inferred,
      constraints,
      context,
      worldState,
      6
    );

    // 5. Decision Selection
    const decision = await this.decisionEngine.decide(
      inferred,
      constraints,
      strategies,
      context,
      worldState
    );

    const trace = this.buildTrace(reasoningId, inferred, constraints, decision);

    const report: ReasoningReport = {
      reasoningId,
      objective: inferred.inferredGoal,
      planningGoal: decision.planningGoal,
      confidence: decision.confidence,
      inferred,
      constraints,
      strategies,
      decision,
      worldState,
      trace,
      metadata: {
        generatedAt: new Date().toISOString(),
        cycle: this.cycleCount,
        ...metadata
      }
    };

    await this.persistReport(report);
    this.publishEvent("reasoning.completed", {
      reasoningId: report.reasoningId,
      objective: report.objective,
      planningGoal: report.planningGoal,
      confidence: report.confidence
    });

    return report;
  }

  /**
   * Run reasoning in proactive mode when explicit objective is absent.
   */
  public async reasonFromContext(
    context: ContextSnapshot,
    options: {
      queuedGoals?: any[];
      metadata?: Record<string, any>;
    } = {}
  ): Promise<ReasoningReport> {
    const worldState = await this.worldStateModel.refresh(context);
    const systemSignals = this.composeSystemSignals(context, worldState, options.metadata || {});
    const inferred = await this.goalInference.inferFromSignals(context, systemSignals);

    return this.reason(
      inferred.inferredGoal,
      context,
      {
        queuedGoals: options.queuedGoals,
        objectiveMetadata: options.metadata
      }
    );
  }

  public getPlanningPayload(report: ReasoningReport): Record<string, any> {
    return {
      goal: report.planningGoal,
      reasoningId: report.reasoningId,
      objective: report.objective,
      confidence: report.confidence,
      selectedStrategy: report.decision.selectedStrategyId,
      selectedStyle: report.decision.selectedStyle,
      horizon: report.inferred.horizon,
      urgency: report.inferred.urgency,
      constraintsMode: report.constraints.recommendedMode,
      worldHealth: report.worldState.systemHealth,
      trace: report.trace.slice(0, 10)
    };
  }

  private composeSystemSignals(
    context: ContextSnapshot,
    worldState: WorldStateSnapshot,
    metadata: Record<string, any>
  ): Record<string, any> {
    const signals: Record<string, any> = { ...(context.signals || {}) };

    const metrics = signals.system_metrics || {};
    const cpu = parseFloat(metrics.cpu_percent || 0);
    const mem = parseFloat(metrics.memory_percent || 0);
    signals.resource_hot = cpu > 85 || mem > 85;

    signals.system_health = worldState.systemHealth;
    signals.high_stakes_domain = worldState.constraints.some(c => c.toLowerCase().includes('high_stakes'));
    signals.deadline_detected = worldState.constraints.some(c => c.toLowerCase().includes('deadline'));
    
    const pendingNotifications = Array.isArray(signals.pending_notifications) 
      ? signals.pending_notifications.length 
      : parseInt(metadata.pending_notifications || 0);
    signals.pending_notifications = pendingNotifications;

    if (String(metadata.mode || "").toLowerCase().includes('emergency')) {
      signals.emergency_mode = true;
    }

    return signals;
  }

  private buildTrace(
    reasoningId: string,
    inferred: GoalInferenceResult,
    constraints: ConstraintAnalysisResult,
    decision: ReasoningDecision
  ): string[] {
    const trace = [
      `reasoning_id=${reasoningId}`,
      `inferred_goal=${inferred.inferredGoal}`,
      `objective_type=${inferred.objectiveType}`,
      `inference_confidence=${inferred.confidence}`,
      `constraint_mode=${constraints.recommendedMode}`,
      `constraint_feasibility=${constraints.overallFeasibility}`,
      `strategy_selected=${decision.selectedStrategyId}`,
      `decision_confidence=${decision.confidence}`
    ];
    if (decision.scores && decision.scores.length > 0) {
      trace.push("scoreboard=" + decision.scores.slice(0, 4).map(s => `${s.strategyId}:${s.total.toFixed(3)}`).join(","));
    }
    return trace;
  }

  private async persistReport(report: ReasoningReport): Promise<void> {
    const payload = { ...report };

    await memorySystem.rememberLongTerm(
      `reasoning:report:${report.reasoningId}`,
      payload,
      ['reasoning', 'pipeline']
    );

    // Record for pattern recognition
    eventBus.publishEvent('brain:knowledge:store', {
      content: `Reasoning report generated for ${report.objective}. Strategy: ${report.decision.selectedStrategyName}, Confidence: ${report.confidence}`,
      domain: 'agent',
      importance: 0.5,
      tags: ['reasoning', 'cycle-report'],
      source: 'reasoning_core'
    });
  }

  private publishEvent(topic: string, payload: Record<string, any>): void {
    eventBus.publishEvent(topic, {
      source: 'reasoning_engine',
      payload,
      timestamp: Date.now()
    });
  }
}

// [PIXI V0 [SINGULARITY]] REIFIED REASONING ENGINE SINGLETON
export const reasoningCore = new ReasoningCore();
export default reasoningCore;
