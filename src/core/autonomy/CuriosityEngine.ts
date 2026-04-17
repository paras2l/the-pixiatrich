import { v4 as uuidv4 } from 'uuid';

export interface CuriosityPolicy {
  minMinutesBetweenCycles: number;
  maxQuestionsPerCycle: number;
  minSummaryConfidence: number;
}

export interface CuriosityCycleResult {
  cycleId: string;
  triggered: boolean;
  reason: string;
  gapsDetected: number;
  questionsGenerated: any[];
  notes: string[];
}

/**
 * [PIXI] Curiosity Engine
 * 
 * Autonomous research scheduler. 
 * Detects gaps -> Generates Questions -> Gathers Info -> Summarizes -> Updates Memory.
 */
export class CuriosityEngine {
  private history: CuriosityCycleResult[] = [];
  private lastCycleAt: Date | null = null;
  private policy: CuriosityPolicy = {
    minMinutesBetweenCycles: 30,
    maxQuestionsPerCycle: 10,
    minSummaryConfidence: 0.6
  };

  constructor(private memory: any, private bus: any) {}

  public async runCycle(context: any, force: boolean = false): Promise<CuriosityCycleResult> {
    const now = new Date();
    const cycleId = `curiosity-${uuidv4().substring(0, 8)}`;

    // 1. Policy Gate
    if (!force && this.lastCycleAt) {
      const elapsed = (now.getTime() - this.lastCycleAt.getTime()) / 60000;
      if (elapsed < this.policy.minMinutesBetweenCycles) {
        return this.skip(cycleId, 'frequency_limit');
      }
    }

    // 2. Knowledge Gap Detection (Heuristic port from detector.py)
    const gaps = await this.detectGaps(context);
    if (gaps.length === 0) return this.skip(cycleId, 'no_gaps');

    // 3. Question Generation
    const questions = this.generateQuestions(gaps);

    // 4. Update Loop (Integration with ResearchAgent logic)
    const result: CuriosityCycleResult = {
      cycleId,
      triggered: true,
      reason: 'ok',
      gapsDetected: gaps.length,
      questionsGenerated: questions,
      notes: []
    };

    this.lastCycleAt = now;
    this.history.push(result);

    this.bus.publish({
      topic: 'curiosity.cycle_completed',
      source: 'curiosity_engine',
      payload: { cycleId, questions: questions.length }
    });

    await this.persist(result);
    return result;
  }

  private async detectGaps(context: any): Promise<any[]> {
    // Port logic from knowledge_gap_detector.py
    const gaps: any[] = [];
    
    // Scan context for novel domains
    if (context.currentApplication && !this.isDomainKnown(context.currentApplication)) {
      gaps.push({ domain: 'application_logic', title: `Unknown application: ${context.currentApplication}` });
    }

    return gaps;
  }

  private generateQuestions(gaps: any[]): any[] {
    return gaps.map(g => ({
      question: `What is the primary function and risk profile of ${g.title}?`,
      domain: g.domain
    })).slice(0, this.policy.maxQuestionsPerCycle);
  }

  private isDomainKnown(domain: string): boolean {
    // reified check; in reality, queries KnowledgeCore
    return false;
  }

  private skip(id: string, reason: string): CuriosityCycleResult {
    return {
      cycleId: id,
      triggered: false,
      reason,
      gapsDetected: 0,
      questionsGenerated: [],
      notes: [`Cycle skipped: ${reason}`]
    };
  }

  private async persist(result: CuriosityCycleResult): Promise<void> {
    await this.memory.rememberLongTerm(`curiosity:cycle:${result.cycleId}`, result, 'curiosity_engine', 0.82, ['curiosity']);
  }
}
