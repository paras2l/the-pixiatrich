/**
 * PIXI V0 [SINGULARITY] [REIFIED] BRAIN LOOP CORE
 * Central orchestration for sensory, reasoning, and action cycles.
 */

import { EventEmitter } from 'events';
import { ContextSnapshot } from '../contracts/domain_contracts.ts';

export interface BrainLoopState {
  loopId: string;
  cycleCounter: number;
  lastCycleAt: string;
  lastObservationAt: string;
  lastReasoningAt: string;
  lastActionAt: string;
  lastReflectionAt: string;
  lastLearningAt: string;
  active: boolean;
}

export interface BrainLoopCycleReport {
  cycleId: string;
  timestamp: string;
  observation: Record<string, any>;
  reasoning: Record<string, any>;
  action: Record<string, any>;
  reflection: Record<string, any>;
  learning: Record<string, any>;
  stability: Record<string, any>;
  notes: string[];
}


import { ObservationCycle } from './observation_cycle';
import { ReasoningCycle } from './reasoning_cycle';
import { ActionCycle } from './action_cycle';
import { ReflectionCycle } from './reflection_cycle';
import { LearningCycle } from './learning_cycle';

// PIXI Core Integration

export class BrainLoopCore extends EventEmitter {
  observationCycle: ObservationCycle;
  reasoningCycle = new ReasoningCycle();
  actionCycle = new ActionCycle();
  reflectionCycle = new ReflectionCycle();
  learningCycle: LearningCycle;
  stabilityCore: any; // Bridged via factory
  state: BrainLoopState = {
    loopId: 'brain-loop',
    cycleCounter: 0,
    lastCycleAt: new Date().toISOString(),
    lastObservationAt: '',
    lastReasoningAt: '',
    lastActionAt: '',
    lastReflectionAt: '',
    lastLearningAt: '',
    active: false
  };
  loopIntervalSeconds = 1.5;
  maxHistory = 250;
  cycleHistory: BrainLoopCycleReport[] = [];

  constructor(memory?: any, worldModel?: any, bus?: any) {
    super();
    // Integrate robust ObservationCycle
    this.observationCycle = new ObservationCycle(memory, worldModel);
    this.learningCycle = new LearningCycle(bus);
  }

  private _running = false;
private _interval?: NodeJS.Timeout | number; // Browser compat

  start(): void {
    if (this._running) return;
    this._running = true;
    this.state.active = true;
    this._runForever();
    console.log('[BrainLoop] Started');
  }

  stop(timeoutSeconds = 3.0): void {
    this._running = false;
    this.state.active = false;
    if (this._interval) clearInterval(this._interval);
    this.stabilityCore.stopBackground();
    console.log('[BrainLoop] Stopped');
  }

  async runCycle(context: ContextSnapshot, metadata: Record<string, any> = {}): Promise<BrainLoopCycleReport> {
    this.state.cycleCounter++;
    const cycleId = `brain-${this.state.cycleCounter}-${Date.now()}`;
    const timestamp = new Date().toISOString();

    const stability = this.stabilityCore.runOnce();
    const observation = await this.observationCycle.observe(context, metadata);
    const reasoning = await this.reasoningCycle.run(this.observationCycle.summarize(observation), context);
    const action = await this.actionCycle.run(reasoning.planningPayload ?? {});
    const reflection = await this.reflectionCycle.run(
      this.actionCycle.summarize(action),
      this.reasoningCycle.summarize(reasoning)
    );
    const learning = await this.learningCycle.run(
      this.reflectionCycle.summarize(reflection),
      this.reasoningCycle.summarize(reasoning)
    );

    const report: BrainLoopCycleReport = {
      cycleId,
      timestamp,
      observation: this.observationCycle.summarize(observation),
      reasoning: this.reasoningCycle.summarize(reasoning),
      action: this.actionCycle.summarize(action),
      reflection: this.reflectionCycle.summarize(reflection),
      learning: this.learningCycle.summarize(learning),
      stability: this._stabilitySummary(stability),
      notes: this._deriveNotes(stability, observation, reasoning, action, reflection, learning)
    };

    this._updateState(report);
    this._append(report);
    this._persist(report);
    return report;
  }

  runForCycles(context: ContextSnapshot, cycleCount: number, metadata?: Record<string, any>): Promise<BrainLoopCycleReport[]> {
    // impl
    return Promise.resolve([]);
  }

  latestReport(): BrainLoopCycleReport | null {
    return this.cycleHistory[this.cycleHistory.length - 1] ?? null;
  }

  diagnostics(): Record<string, any> {
    const report = this.latestReport();
    return {
      state: this.state,
      latestReport: report,
      observation: this.observationCycle.diagnostics(),
      reasoning: this.reasoningCycle.diagnostics(),
      action: this.actionCycle.diagnostics(),
      reflection: this.reflectionCycle.diagnostics(),
      learning: this.learningCycle.diagnostics(),
      uptime: process.uptime()
    };
  }

  private _runForever(): void {
    this._interval = setInterval(async () => {
      if (!this._running) return;
      try {
        const context = this._buildContext();
        await this.runCycle(context, { mode: 'continuous' });
      } catch (exc) {
        this.stabilityCore.handleFailure(`brain_loop_cycle_error: ${exc}`);
      }
    }, this.loopIntervalSeconds * 1000);
  }

  private _buildContext(): ContextSnapshot {
    const latest = this.observationCycle.lastObservation;
    const timestamp = new Date().toISOString();
    
    if (latest) {
      const ctx = latest.context;
      return {
        timestamp,
        currentApplication: ctx.currentApplication,
        activeWindowTitle: ctx.activeWindowTitle || 'Brain Loop Process',
        userActivity: ctx.userActivity,
        timeOfDay: ctx.timeOfDay,
        systemBusy: ctx.systemBusy || false,
        environment: { ...ctx.environment },
        deviceState: { ...ctx.deviceState },
        signals: { ...ctx.signals }
      };
    }

    return {
      timestamp,
      currentApplication: 'unknown',
      activeWindowTitle: 'idle',
      userActivity: 'idle',
      timeOfDay: new Date().toLocaleTimeString(),
      systemBusy: false,
      environment: { 
        primaryApplication: 'none',
        activeApplications: [],
        systemMetrics: { cpuUsage: 0, memoryUsage: 0, timestamp, }
      },
      deviceState: { isBattery: false, batteryLevel: 100, isCharging: true },
      signals: { brain_loop: true }
    };
  }

  private _stabilitySummary(stability: any): Record<string, any> {
    return {
      timestamp: stability.timestamp,
      throttleApplied: stability.throttleApplied,
      resourceSnapshot: stability.resourceSnapshot,
      healthSnapshot: stability.healthSnapshot,
      notes: stability.notes
    };
  }

private _deriveNotes(
    stability: any,
    observation: any,
    reasoning: any,
    action: any,
    reflection: any,
    learning: any
  ): string[] {
    const notes: string[] = [];
    if ((stability as any).throttleApplied) {
      notes.push("Stability core applied throttling during cycle.");
    }
    if ((observation as any).worldState?.systemHealth && ['degraded', 'critical'].includes((observation as any).worldState.systemHealth)) {
      notes.push("Observation detected stressed environment.");
    }
    if ((reasoning as any).reasoningReport?.confidence && (reasoning as any).reasoningReport.confidence < 0.7) {
      notes.push("Reasoning confidence remained moderate.");
    }
    if ((action as any).plannerFeedback?.failed && parseInt((action as any).plannerFeedback.failed) > 0) {
      notes.push("Agent execution produced failures.");
    }
    if ((reflection as any).reflectionScore && (reflection as any).reflectionScore < 0.65) {
      notes.push("Reflection suggests cycle should become more conservative.");
    }
    if ((learning as any).confidenceAdjustment && (learning as any).confidenceAdjustment < 0) {
      notes.push("Learning reduced confidence for future cycles.");
    }
    return notes;
  }

  private _updateState(report: BrainLoopCycleReport): void {
    this.state.lastCycleAt = report.timestamp;
    this.state.lastObservationAt = report.observation.timestamp || report.timestamp;
    this.state.lastReasoningAt = report.reasoning.timestamp || report.timestamp;
    this.state.lastActionAt = report.action.timestamp || report.timestamp;
    this.state.lastReflectionAt = report.reflection.timestamp || report.timestamp;
    this.state.lastLearningAt = report.learning.timestamp || report.timestamp;
  }

  private _append(report: BrainLoopCycleReport): void {
    this.cycleHistory.push(report);
    if (this.cycleHistory.length > this.maxHistory) {
      this.cycleHistory = this.cycleHistory.slice(-this.maxHistory);
    }
  }

  private _persist(report: BrainLoopCycleReport): void {
    const stability = this.stabilityCore.memorySystem;
    if (!stability) return;
    // [PIXI V0 [SINGULARITY]] REIFIED PERSISTENCE
    const payload = { cycle: report.cycleId, timestamp: report.timestamp };
    localStorage.setItem('brain_loop:last_cycle', JSON.stringify(payload));
  }
}

// Singleton export
export const brainLoopCore = new BrainLoopCore();

