// Robust TypeScript reification of PIXI ObservationCycle
import { v4 as uuidv4 } from 'uuid';
import { ContextSnapshot } from '../contracts/domain_contracts';

export interface ObservationRecord {
  observationId: string;
  timestamp: string;
  context: ContextSnapshot;
  worldState: any;
  signals: Record<string, any>;
  notes: string[];
}

export class ObservationCycle {
  memory: any;
  worldModel: any;
  lastObservation: ObservationRecord | null = null;
  history: ObservationRecord[] = [];
  historyLimit = 300;

  constructor(memory: any, worldModel: any) {
    this.memory = memory;
    this.worldModel = worldModel;
  }

  observe(perceptionContext: ContextSnapshot, metadata: Record<string, any> = {}): ObservationRecord {
    const worldState = this.worldModel.refresh(perceptionContext);
    const signals = this._composeSignals(perceptionContext, worldState, metadata);
    const notes = this._deriveNotes(perceptionContext, worldState, signals);
    const record: ObservationRecord = {
      observationId: `obs-${uuidv4().slice(0, 12)}`,
      timestamp: new Date().toISOString(),
      context: perceptionContext,
      worldState,
      signals,
      notes,
    };
    this.lastObservation = record;
    this._append(record);
    this._persist(record);
    return record;
  }

  summarize(record?: ObservationRecord): Record<string, any> {
    const rec = record || this.lastObservation;
    if (!rec) {
      return { available: false, reason: 'no_observation' };
    }
    return {
      available: true,
      observation_id: rec.observationId,
      timestamp: rec.timestamp,
      app: rec.context.currentApplication,
      activity: rec.context.userActivity,
      time_of_day: rec.context.timeOfDay,
      system_health: rec.worldState.system_health,
      confidence: rec.worldState.confidence,
      notes: [...rec.notes],
      signals: { ...rec.signals },
      constraints: rec.worldState.constraints ? [...rec.worldState.constraints] : [],
      opportunities: rec.worldState.opportunities ? [...rec.worldState.opportunities] : [],
    };
  }

  diagnostics(): Record<string, any> {
    return {
      history_count: this.history.length,
      latest: this.summarize(),
    };
  }

  private _append(record: ObservationRecord) {
    this.history.push(record);
    if (this.history.length > this.historyLimit) {
      this.history = this.history.slice(-this.historyLimit);
    }
  }

  private _composeSignals(context: ContextSnapshot, worldState: any, metadata: Record<string, any>): Record<string, any> {
    const signals: Record<string, any> = {
      current_application: context.currentApplication,
      user_activity: context.userActivity,
      time_of_day: context.timeOfDay,
      system_health: worldState.system_health,
      world_confidence: worldState.confidence,
      metadata: { ...metadata },
      risk_factors: this.worldModel.riskFactors ? this.worldModel.riskFactors() : [],
      action_constraints: this.worldModel.actionConstraints ? this.worldModel.actionConstraints() : {},
    };
    if (typeof context.signals === 'object') {
      signals.perception_signals = { ...context.signals };
      for (const [key, value] of Object.entries(context.signals)) {
        if (!(key in signals)) signals[key] = value;
      }
    }
    signals.high_attention = worldState.system_health === 'degraded' || worldState.system_health === 'critical';
    signals.stable_window = worldState.system_health === 'healthy';
    return signals;
  }

  private _deriveNotes(context: ContextSnapshot, worldState: any, signals: Record<string, any>): string[] {
    const notes: string[] = [];
    if (["degraded", "critical"].includes(worldState.system_health)) {
      notes.push("System health requires cautious reasoning.");
    }
    if ((context.currentApplication || '').toLowerCase() === 'tradingview' || (context.currentApplication || '').toLowerCase() === 'mt5') {
      notes.push("High-stakes domain detected in current application.");
    }
    if (worldState.opportunities && worldState.opportunities.length > 0) {
      notes.push(`Detected ${worldState.opportunities.length} opportunities for action.`);
    }
    if (signals.high_attention) {
      notes.push("Elevated attention required for next cycle.");
    }
    return notes;
  }

  private _persist(record: ObservationRecord) {
    const payload = {
      observation_id: record.observationId,
      timestamp: record.timestamp,
      summary: this.summarize(record),
    };
    if (this.memory && this.memory.rememberShortTerm) {
      this.memory.rememberShortTerm('brain_loop:last_observation', payload, ['brain_loop', 'observation']);
    }
    if (this.memory && this.memory.rememberLongTerm) {
      this.memory.rememberLongTerm(`brain_loop:observation:${record.observationId}`, payload, 'brain_loop.observation_cycle', 0.7, ['brain_loop', 'observation']);
    }
  }
}

