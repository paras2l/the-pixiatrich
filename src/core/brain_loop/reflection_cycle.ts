import { v4 as uuidv4 } from 'uuid';
import { taskReflection } from '../../learning/reflection_engine/task_reflection';

export interface ReflectionRecord {
  reflectionId: string;
  timestamp: string;
  actionSummary: any;
  reasoningSummary: any;
  score: number;
  notes: string[];
}

export class ReflectionCycle {
  lastReflection: ReflectionRecord | null = null;
  history: ReflectionRecord[] = [];
  historyLimit = 300;

  constructor() {}

  public async run(actionSummary: any, reasoningSummary: any): Promise<ReflectionRecord> {
    const reflectionId = `refl-${uuidv4().slice(0, 12)}`;
    const timestamp = new Date().toISOString();
    
    console.log(`🧠 [BRAIN:REFLECTION] Analyzing cycle efficiency...`);
    
    // In a reified loop, we reflect on the gap between reasoning and action
    let score = 1.0;
    
    if (actionSummary.available && actionSummary.status === 'failed') {
        score = 0.3; // Major penalty for failure
    } else if (actionSummary.available && actionSummary.status === 'success') {
        score = 0.95;
    }

    // Trigger functional reflection in the learning layer
    if (actionSummary.action_id) {
        // Handoff to task_reflection.ts
        // In this reification, we pass the "MissionID" if available
        await taskReflection.reflectOnMission(actionSummary.action_id);
    }

    const record: ReflectionRecord = {
      reflectionId,
      timestamp,
      actionSummary,
      reasoningSummary,
      score,
      notes: [
          `Reflection score: ${score.toFixed(2)}`,
          `Status: ${score > 0.7 ? 'optimal' : 'requires_refinement'}`
      ]
    };

    this.lastReflection = record;
    this._append(record);
    return record;
  }

  public summarize(record?: ReflectionRecord): Record<string, any> {
    const rec = record || this.lastReflection;
    if (!rec) return { available: false, reason: 'no_reflection' };

    return {
      available: true,
      reflection_id: rec.reflectionId,
      timestamp: rec.timestamp,
      reflectionScore: rec.score,
      notes: [...rec.notes]
    };
  }

  public diagnostics(): Record<string, any> {
    return {
      history_count: this.history.length,
      latest: this.summarize()
    };
  }

  private _append(record: ReflectionRecord) {
    this.history.push(record);
    if (this.history.length > this.historyLimit) {
      this.history = this.history.slice(-this.historyLimit);
    }
  }
}
