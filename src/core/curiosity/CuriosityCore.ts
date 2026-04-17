import { MemorySystem } from '../memory/MemorySystem';
import { WorldModel } from '../world/WorldModel';
import { KnowledgeGapDetector } from './KnowledgeGapDetector';
import { QuestionGenerator } from './QuestionGenerator';
import { CuriosityProtocolStack } from './CuriosityProtocolStack';

/**
 * [PIXI] Curiosity Engine Core
 */
export class CuriosityCore {
  private detector: KnowledgeGapDetector;
  private generator: QuestionGenerator;
  private protocols: CuriosityProtocolStack;
  private isRunning: boolean = false;
  private cycleInterval: number = 30 * 60 * 1000; // 30 minutes

  constructor(private memory: MemorySystem, private worldModel: WorldModel, private bus: any) {
    this.detector = new KnowledgeGapDetector(memory, worldModel);
    this.generator = new QuestionGenerator(memory);
    this.protocols = new CuriosityProtocolStack(memory, worldModel);
  }

  public async start(): Promise<void> {
    if (this.isRunning) return;
    this.isRunning = true;
    this.runCycle();
  }

  public stop(): void {
    this.isRunning = false;
  }

  public async runCycle(focusDomains: string[] = []): Promise<void> {
    try {
      this.bus.publish({ topic: "curiosity.cycle.start", payload: { triggered_at: new Date().toISOString() } });

      // 1. Detect Gaps
      const report = await this.detector.detect(focusDomains, 5);
      if (report.gaps.length === 0) {
        this.completeCycle("no_gaps_found");
        return;
      }

      // 2. Generate Questions
      const questionsReport = await this.generator.generate(report.gaps, 3, 2);
      
      // 3. Process Questions (Research -> Summarize -> Learn)
      for (const q of questionsReport.questions) {
        const research = await this.protocols.gather(q);
        const summary = await this.protocols.summarize(q, research);
        await this.protocols.learn(summary);

        this.bus.publish({ 
          topic: "curiosity.learned", 
          payload: { question_id: q.question_id, domain: q.domain, confidence: summary.confidence } 
        });
      }

      this.completeCycle("completed");
    } catch (error: any) {
      this.bus.publish({ topic: "curiosity.cycle.error", payload: { error: error.message } });
    } finally {
      if (this.isRunning) {
        setTimeout(() => this.runCycle(), this.cycleInterval);
      }
    }
  }

  private completeCycle(status: string): void {
    this.bus.publish({ topic: "curiosity.cycle.end", payload: { status, finished_at: new Date().toISOString() } });
  }
}
