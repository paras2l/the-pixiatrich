import { v4 as uuidv4 } from 'uuid';
import { ToolLearningCore } from '../learning/ToolLearningCore';
import { SystemBus } from '../event_bus';

export interface LearningRecord {
  learningId: string;
  timestamp: string;
  reflectionSummary: any;
  reasoningSummary: any;
  adjustments: string[];
  confidenceAdjustment: number;
}

export class LearningCycle {
  engine?: ToolLearningCore;
  lastLearning: LearningRecord | null = null;
  history: LearningRecord[] = [];
  historyLimit = 300;

  constructor(bus?: SystemBus) {
    if (bus) {
      this.engine = new ToolLearningCore(bus);
    }
  }

  public async run(reflectionSummary: any, reasoningSummary: any): Promise<LearningRecord> {
    const learningId = `learn-${uuidv4().slice(0, 12)}`;
    const timestamp = new Date().toISOString();
    
    console.log(`🌀 [BRAIN:LEARNING] Driving capability evolution...`);
    
    // In a reified loop, we adjust confidence based on reflection
    let confidenceAdjustment = 0;
    const adjustments: string[] = [];

    if (reflectionSummary.available && reflectionSummary.reflectionScore < 0.6) {
        confidenceAdjustment = -0.05;
        adjustments.push('Reducing reasoning priority due to efficiency gap.');
    } else if (reflectionSummary.available && reflectionSummary.reflectionScore > 0.9) {
        confidenceAdjustment = 0.02;
        adjustments.push('Reinforcing successful strategy pattern.');
    }

    // Functional learning probe: Search for missing tools in the reasoning objective
    if (reasoningSummary.available && this.engine) {
        // [PIXI V0 [SINGULARITY]] REIFIED NEURAL PROBE
        // Search objective for patterns indicating missing tools
        const detector = this.engine.getDetector();
        const missionResult = { 
            missionId: reasoningSummary.reasoning_id, 
            status: reflectionSummary.available && reflectionSummary.reflectionScore < 0.5 ? 'failed' : 'success',
            notes: reflectionSummary.notes || []
        };

        const need = detector.detectFromTaskResult(missionResult);
        if (need && need.confidence > 0.8) {
            adjustments.push(`Detected missing capability: ${need.toolName}. Triggering acquisition.`);
            // In a full reification, we would call this.engine.learn(need);
        }
    }

    const record: LearningRecord = {
      learningId,
      timestamp,
      reflectionSummary,
      reasoningSummary,
      adjustments,
      confidenceAdjustment
    };

    this.lastLearning = record;
    this._append(record);
    return record;
  }

  public summarize(record?: LearningRecord): Record<string, any> {
    const rec = record || this.lastLearning;
    if (!rec) return { available: false, reason: 'no_learning' };

    return {
      available: true,
      learning_id: rec.learningId,
      timestamp: rec.timestamp,
      confidenceAdjustment: rec.confidenceAdjustment,
      adjustments: [...rec.adjustments]
    };
  }

  public diagnostics(): Record<string, any> {
    return {
      history_count: this.history.length,
      latest: this.summarize()
    };
  }

  private _append(record: LearningRecord) {
    this.history.push(record);
    if (this.history.length > this.historyLimit) {
      this.history = this.history.slice(-this.historyLimit);
    }
  }
}
