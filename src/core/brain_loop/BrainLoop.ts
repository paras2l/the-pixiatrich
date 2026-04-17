import { SystemBus } from '../event_bus';
import { ContextManager } from '../context/ContextManager';
import { ObservationCycle, ReasoningCycle, ActionCycle, LearningCycle } from './Cycles';
import { ContextSnapshot } from '../contracts/domain_contracts.ts';

export interface BrainLoopReport {
  cycleId: string;
  timestamp: string;
  observation: any;
  reasoning: any;
  action: any;
  learning: any;
  notes: string[];
}

/**
 * [PIXI] Brain Loop Core
 * 
 * The central orchestrator that sequences all cognitive cycles in a continuous loop.
 */
export class BrainLoopCore {
  private observation: ObservationCycle;
  private reasoning: ReasoningCycle;
  private action: ActionCycle;
  private learning: LearningCycle;
  
  private interval: NodeJS.Timeout | null = null;
  private counter = 0;
  private running = false;

  constructor(
    private bus: SystemBus,
    private contextManager: ContextManager,
    private cycleInterval = 1500
  ) {
    this.observation = new ObservationCycle();
    this.reasoning = new ReasoningCycle();
    this.action = new ActionCycle();
    this.learning = new LearningCycle();
  }

  public async start(): Promise<void> {
    if (this.running) return;
    this.running = true;
    this.interval = setInterval(() => this.runCycle(), this.cycleInterval);
    await this.runCycle();
  }

  public stop(): void {
    this.running = false;
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  private async runCycle(): Promise<void> {
    if (!this.running) return;

    try {
      const context = this.contextManager.getContext();
      if (!context) return;

      this.counter++;
      const cycleId = `brain-${this.counter}-${Date.now()}`;

      // 1. Observe
      const obs = this.observation.observe(context);
      const obsSum = this.observation.summarize(obs);

      // 2. Reason
      const res = this.reasoning.run(obsSum, context);

      // 3. Act
      const act = this.action.run(res.planningPayload);

      // 4. Learn
      const learn = this.learning.run(act);

      const report: BrainLoopReport = {
        cycleId,
        timestamp: new Date().toISOString(),
        observation: obsSum,
        reasoning: res,
        action: act,
        learning: learn,
        notes: res.notes || []
      };

      this.bus.publish({
        topic: 'brain_loop.cycle_completed',
        source: 'brain_loop',
        payload: report,
        tags: ['cognitive', 'pulse']
      });

    } catch (error) {
      this.bus.publish({
        topic: 'system.error',
        source: 'brain_loop',
        payload: { error: `Brain loop cycle failed: ${error}` }
      });
    }
  }
}
