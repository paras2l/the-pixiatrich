// Core scheduler for autonomous PIXI research cycles [PIXI]
// SOVEREIGN PIXI Logic PIXI.curiosity_engine.curiosity_core

import { ContextSnapshot } from "../core/contracts/domain_contracts";
import { PlanningEngine as PlannerEngine } from "../core/planning/PlanningEngine";
import { KnowledgeGapDetector, KnowledgeGapReport, WorldStateModel } from './knowledge_gap_detector';
import { KnowledgeSummarizer, SummaryBatch } from './knowledge_summarizer';
import { LearningMemoryUpdater, UpdateBatch } from './learning_memory_updater';
import { QuestionGenerator, QuestionGenerationReport } from './question_generator';
import { ResearchAgent, ResearchBatch } from './research_agent';
import { SovereignMemory } from "../core/memory/SovereignMemory";
import { SystemBus } from "../core/event_bus";

/**
 * ReasoningCore Interface [PIXI]
 * Defines the shared cognitive footprint for curiosity-driven deduction.
 */
export interface ReasoningCore {
  deriveIntent?(context: any): Promise<string>;
}

export interface IBrainModule {
  id: string;
  version: string;
  initialize(context: any): Promise<void>;
  cycle(state: any): Promise<void>;
  shutdown(): Promise<void>;
}

export interface CuriosityPolicy {
  minMinutesBetweenCycles: number;
  maxCyclesPerDay: number;
  maxQuestionsPerCycle: number;
  maxQuestionsPerGap: number;
  maxHitsPerQuestion: number;
  maxResearchQuestionsPerCycle: number;
  minSummaryConfidence: number;
  maxConsecutiveIdleCycles: number;
  maxRepeatedFingerprint: number;
}

export interface CuriosityCycleResult {
  cycleId: string;
  startedAt: string;
  completedAt: string;
  triggered: boolean;
  reason: string;
  gapReport?: KnowledgeGapReport;
  questionReport?: QuestionGenerationReport;
  researchBatches?: ResearchBatch[];
  summaryBatch?: SummaryBatch;
  updateBatch?: UpdateBatch;
  notes: string[];
  metadata: Record<string, any>;
}

/**
 * Central autonomous research scheduler.
 * Implements a 5-stage pipeline: Detect -> Query -> Research -> Summarize -> Persist.
 */
export class CuriosityCore implements IBrainModule {
  public id = 'PIXI_CURIOSITY_SINGULARITY';
  public version = '0.0.0-singularity';
  private memory: SovereignMemory;
  private worldModel: WorldStateModel;
  private reasoning: ReasoningCore;
  private planner: PlannerEngine;
  private bus?: SystemBus;
  private policy: CuriosityPolicy;

  private detector: KnowledgeGapDetector;
  private questionGenerator: QuestionGenerator;
  private researchAgent: ResearchAgent;
  private summarizer: KnowledgeSummarizer;
  private updater: LearningMemoryUpdater;

  private cycleCounter = 0;
  private cyclesToday = 0;
  private dayAnchor = new Date().toDateString();
  private lastCycleAt?: Date;
  private isPaused = false;
  private recentFingerprints = new Map<string, number>();
  private idleStreak = 0;
  private history: CuriosityCycleResult[] = [];

  constructor(
    memory: SovereignMemory,
    worldModel: WorldStateModel,
    reasoning: ReasoningCore,
    planner: PlannerEngine,
    options: { systemBus?: SystemBus; policy?: Partial<CuriosityPolicy> } = {}
  ) {
    this.memory = memory;
    this.worldModel = worldModel;
    this.reasoning = reasoning;
    this.planner = planner;
    this.bus = options.systemBus;
    
    this.policy = {
      minMinutesBetweenCycles: 30,
      maxCyclesPerDay: 24,
      maxQuestionsPerCycle: 12,
      maxQuestionsPerGap: 2,
      maxHitsPerQuestion: 10,
      maxResearchQuestionsPerCycle: 8,
      minSummaryConfidence: 0.55,
      maxConsecutiveIdleCycles: 5,
      maxRepeatedFingerprint: 2,
      ...options.policy
    };

    this.detector = new KnowledgeGapDetector(memory, worldModel);
    this.questionGenerator = new QuestionGenerator(memory);
    this.researchAgent = new ResearchAgent(memory);
    this.summarizer = new KnowledgeSummarizer(memory);
    this.updater = new LearningMemoryUpdater(memory, worldModel as any);

    console.log('🧠 [PIXI] CuriosityCore initialized');
  }

  public async initialize(context: any): Promise<void> {
    console.log(`[PIXI_CURIOSITY] Research Nervous Loop Online. [ID: ${this.id}]`);
    this.setupBusListeners();
  }

  public async cycle(state: any): Promise<void> {
    if (Date.now() % 60000 < 100) {
        await this.maybeRun(state.context);
    }
  }

  public async shutdown(): Promise<void> {
    console.log(`[PIXI_CURIOSITY] Research Nervous Loop Hibernating.`);
  }

  private setupBusListeners(): void {
    if (!this.bus) return;
    this.bus.subscribe('curiosity:run', async (event) => {
      await this.runCycle({ 
        context: event.payload.context, 
        force: !!event.payload.force, 
        focusDomains: event.payload.focusDomains 
      });
    });
    this.bus.subscribe('curiosity:pause', () => this.pause());
    this.bus.subscribe('curiosity:resume', () => this.resume());
    this.bus.subscribe('curiosity:diagnostics', () => this.publishEvent('curiosity.diagnostics.report', this.getDiagnostics()));
  }

  public async runCycle(options: { context: ContextSnapshot; force?: boolean; focusDomains?: string[] }): Promise<CuriosityCycleResult> {
    const started = new Date();
    const cycleId = `curiosity-${this.cycleCounter + 1}-${Math.floor(started.getTime() / 1000)}`;
    const { context, force = false, focusDomains } = options;

    const [triggered, reason] = this.canRun(started, force);
    if (!triggered) {
      const result: CuriosityCycleResult = {
        cycleId,
        startedAt: started.toISOString(),
        completedAt: new Date().toISOString(),
        triggered: false,
        reason,
        notes: ['cycle_skipped'],
        metadata: { force }
      };
      this.recordResult(result);
      this.publishEvent('curiosity.cycle.skipped', { cycleId, reason });
      return result;
    }

    this.cycleCounter++;
    this.markCycleStarted(started);
    this.publishEvent('curiosity.cycle.started', { cycleId, force });

    const notes: string[] = [];
    
    const gapReport = await this.detector.detect({
      focusDomains,
      limit: Math.max(4, this.policy.maxQuestionsPerCycle)
    });

    if (gapReport.gaps.length === 0) {
      this.idleStreak++;
      notes.push('no_gaps_detected');
      const result = this.mkResult(cycleId, started, true, 'no_gaps', gapReport, undefined, [], undefined, undefined, notes);
      this.recordResult(result);
      this.publishEvent('curiosity.cycle.completed', { cycleId, reason: 'no_gaps', gapCount: 0 });
      return result;
    }

    const questionReport = await this.questionGenerator.generate(
      gapReport.gaps,
      this.policy.maxQuestionsPerCycle,
      this.policy.maxQuestionsPerGap
    );

    const fingerprint = this.calculateFingerprint(questionReport);
    const repeated = this.recentFingerprints.get(fingerprint) || 0;
    if (repeated >= this.policy.maxRepeatedFingerprint) {
      this.idleStreak++;
      notes.push('loop_guard_triggered');
      const result = this.mkResult(cycleId, started, true, 'loop_guard', gapReport, questionReport, [], undefined, undefined, notes);
      result.metadata = { ...result.metadata, fingerprint, repeated };
      this.recordResult(result);
      this.publishEvent('curiosity.cycle.blocked', { cycleId, reason: 'loop_guard', fingerprint });
      return result;
    }
    this.recentFingerprints.set(fingerprint, repeated + 1);

    const selectedQuestions = questionReport.questions.slice(0, this.policy.maxResearchQuestionsPerCycle);
    const researchBatches = await this.researchAgent.gatherMany(
      selectedQuestions,
      { 
        maxQuestions: this.policy.maxResearchQuestionsPerCycle, 
        hitsPerQuestion: this.policy.maxHitsPerQuestion 
      }
    );

    const summaryBatch = await this.summarizer.summarizeMany(selectedQuestions, researchBatches);

    const updateBatch = await this.updater.apply(summaryBatch, {
      minConfidence: this.policy.minSummaryConfidence,
      refreshContext: context
    });

    const storedCount = updateBatch.records.filter(r => r.stored).length;
    let finalReason = 'ok';
    if (storedCount === 0) {
      this.idleStreak++;
      notes.push('no_verified_updates_stored');
      finalReason = 'no_verified_updates';
    } else {
      this.idleStreak = 0;
    }

    this.emitIntegrations(context, gapReport, questionReport, updateBatch);

    const result = this.mkResult(cycleId, started, true, finalReason, gapReport, questionReport, researchBatches, summaryBatch, updateBatch, notes);
    result.metadata = {
      ...result.metadata,
      fingerprint,
      storedCount,
      questionCount: selectedQuestions.length,
      idleStreak: this.idleStreak
    };

    this.recordResult(result);
    this.publishEvent('curiosity.cycle.completed', {
      cycleId,
      reason: finalReason,
      gapCount: gapReport.gaps.length,
      questionCount: selectedQuestions.length,
      storedCount
    });

    return result;
  }

  public async maybeRun(context: ContextSnapshot, focusDomains?: string[]): Promise<CuriosityCycleResult> {
    return this.runCycle({ context, force: false, focusDomains });
  }

  public pause(): void {
    this.isPaused = true;
    this.publishEvent('curiosity.paused', { paused: true });
  }

  public resume(): void {
    this.isPaused = false;
    this.publishEvent('curiosity.resumed', { paused: false });
  }

  public getDiagnostics(): any {
    const latest = this.history[this.history.length - 1];
    return {
      paused: this.isPaused,
      cycleCounter: this.cycleCounter,
      cyclesToday: this.cyclesToday,
      lastCycleAt: this.lastCycleAt?.toISOString() || null,
      idleStreak: this.idleStreak,
      policy: { ...this.policy },
      latest: latest ? {
        cycleId: latest.cycleId,
        reason: latest.reason,
        gaps: latest.gapReport?.gaps.length || 0,
        updates: latest.updateBatch?.records.filter(r => r.stored).length || 0
      } : null
    };
  }

  private canRun(now: Date, force: boolean): [boolean, string] {
    if (this.isPaused && !force) return [false, 'paused'];

    const currentDay = now.getUTCDate();
    if (currentDay !== Number(this.dayAnchor)) {
      this.dayAnchor = String(currentDay);
      this.cyclesToday = 0;
    }

    if (!force) {
      if (this.cyclesToday >= this.policy.maxCyclesPerDay) return [false, 'daily_limit'];
      if (this.lastCycleAt) {
        const elapsedMinutes = (now.getTime() - this.lastCycleAt.getTime()) / 60000;
        if (elapsedMinutes < this.policy.minMinutesBetweenCycles) return [false, 'frequency_limit'];
      }
      if (this.idleStreak >= this.policy.maxConsecutiveIdleCycles) return [false, 'idle_streak_limit'];
    }

    return [true, 'scheduled'];
  }

  private markCycleStarted(now: Date): void {
    this.lastCycleAt = now;
    this.cyclesToday++;
  }

  private calculateFingerprint(report: QuestionGenerationReport): string {
    return report.questions.slice(0, 8).map(q => q.question.trim().toLowerCase()).sort().join('|');
  }

  private emitIntegrations(ctx: ContextSnapshot, gaps: KnowledgeGapReport, questions: QuestionGenerationReport, updates: UpdateBatch): void {
    this.memory.remember('curiosity:last_cycle_integration', {
      gapCount: gaps.gaps.length,
      questionCount: questions.questions.length,
      storedCount: updates.records.filter(r => r.stored).length,
      worldHealth: this.worldModel.current().systemHealth
    }, ['curiosity', 'integration']);

    if (this.bus) {
      const topDomains = Array.from(new Set(gaps.gaps.slice(0, 4).map(g => g.domain))).sort();
      this.bus.publishEvent({
        event_type: 'planning.curiosity_hint',
        source: 'curiosity_engine',
        payload: {
          planningGoal: this.suggestPlanningGoal(gaps),
          gapCount: gaps.gaps.length,
          topDomains
        },
        topic: 'planning.curiosity_hint',
        severity: 'info',
        tags: ['curiosity', 'planning']
      });
    }
  }

  private suggestPlanningGoal(gaps: KnowledgeGapReport): string {
    const top = gaps.gaps.slice(0, 1);
    if (top.length === 0) return 'Review recent curiosity updates and refine active plans.';
    const lead = top[0];
    return `Integrate new knowledge on ${lead.domain.replace(/_/g, ' ')} to reduce '${lead.title.toLowerCase()}' risk.`;
  }

  private mkResult(
    id: string, s: Date, triggered: boolean, reason: string,
    gapReport?: KnowledgeGapReport, qReport?: QuestionGenerationReport,
    researchBatches: ResearchBatch[] = [], sumBatch?: SummaryBatch,
    updBatch?: UpdateBatch, notes: string[] = []
  ): CuriosityCycleResult {
    return {
      cycleId: id,
      startedAt: s.toISOString(),
      completedAt: new Date().toISOString(),
      triggered,
      reason,
      gapReport,
      questionReport: qReport,
      researchBatches,
      summaryBatch: sumBatch,
      updateBatch: updBatch,
      notes,
      metadata: {}
    };
  }

  private recordResult(result: CuriosityCycleResult): void {
    this.history.push(result);
    if (this.history.length > 300) this.history.shift();

    const summary = {
      type: 'curiosity_cycle',
      ...result,
      counts: {
        gaps: result.gapReport?.gaps.length || 0,
        questions: result.questionReport?.questions.length || 0,
        research: result.researchBatches?.length || 0,
        summaries: result.summaryBatch?.records.length || 0,
        updates: result.updateBatch?.records.filter(r => r.stored).length || 0
      }
    };
    
    this.memory.remember('curiosity:last_cycle', summary, ['curiosity', 'cycle']);
  }

  private publishEvent(type: string, payload: any): void {
    this.bus?.publishEvent({
      event_type: type,
      source: 'curiosity_engine',
      payload,
      topic: type,
      severity: 'info',
      tags: ['curiosity', 'system_bus']
    });
  }
}
