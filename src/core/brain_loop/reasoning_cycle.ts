import { v4 as uuidv4 } from 'uuid';
import { ReasoningCore, GoalInferenceResult, ReasoningDecision } from '../reasoning_engine';

export interface ReasoningRecord {
  reasoningId: string;
  timestamp: string;
  inference: GoalInferenceResult;
  decision: ReasoningDecision;
  planningPayload: any;
  notes: string[];
}

export class ReasoningCycle {
  engine: ReasoningCore;
  lastReasoning: ReasoningRecord | null = null;
  history: ReasoningRecord[] = [];
  historyLimit = 300;

  constructor() {
    this.engine = new ReasoningCore();
  }

  public async run(observationSummary: any, context: any): Promise<ReasoningRecord> {
    const userText = context.user_message || '';
    const worldSignals = observationSummary.signals || {};
    
    // 1. Infer Goals
    const inference = this.engine.inferGoals(userText, context, [], worldSignals);
    
    // 2. Perform Constraint Analysis
    const constraintReport = this.engine.analyzeConstraints(context);
    
    // 3. Make Decision (Strategies would be passed here in a full integration)
    const reifiedStrategies = [
      { strategy_id: 'standard', name: 'Standard Execution', quality_score: 0.8, speed_score: 0.7, risk_score: 0.2 },
      { strategy_id: 'fast', name: 'Rapid Response', quality_score: 0.6, speed_score: 0.9, risk_score: 0.4 }
    ];
    
    const decision = this.engine.makeDecision(
      inference, 
      constraintReport.constraints, 
      reifiedStrategies, 
      context, 
      worldSignals
    );

    const record: ReasoningRecord = {
      reasoningId: `reason-${uuidv4().slice(0, 12)}`,
      timestamp: new Date().toISOString(),
      inference,
      decision,
      planningPayload: {
          objective: decision.objective,
          strategyId: decision.selectedStrategyId,
          urgency: inference.urgency
      },
      notes: [
        `Selected strategy: ${decision.selectedStrategyName}`,
        `Reasoning confidence: ${decision.confidence.toFixed(2)}`
      ]
    };

    this.lastReasoning = record;
    this._append(record);
    return record;
  }

  public summarize(record?: ReasoningRecord): Record<string, any> {
    const rec = record || this.lastReasoning;
    if (!rec) return { available: false, reason: 'no_reasoning' };

    return {
      available: true,
      reasoning_id: rec.reasoningId,
      timestamp: rec.timestamp,
      objective: rec.decision.objective,
      strategy: rec.decision.selectedStrategyName,
      confidence: rec.decision.confidence,
      planningPayload: {
          objective: rec.decision.objective,
          strategyId: rec.decision.selectedStrategyId,
          urgency: rec.inference.urgency
      }
    };
  }

  public diagnostics(): Record<string, any> {
    return {
      history_count: this.history.length,
      latest: this.summarize()
    };
  }

  private _append(record: ReasoningRecord) {
    this.history.push(record);
    if (this.history.length > this.historyLimit) {
      this.history = this.history.slice(-this.historyLimit);
    }
  }
}
