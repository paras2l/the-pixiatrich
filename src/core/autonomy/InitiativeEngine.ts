import { v4 as uuidv4 } from 'uuid';
import { BehaviorModel } from './initiative/BehaviorModel';
import { PredictionEngine } from './initiative/PredictionEngine';
import { SuggestionGenerator } from './initiative/SuggestionGenerator';
import { InitiativeDetector } from './initiative/InitiativeDetector';

/**
 * [PIXI] Initiative Engine
 * 
 * High-fidelity reification of PIXI.autonomy.initiative_engine.
 * Coordinates proactive detection, behavioral learning, and intent prediction.
 */
export class InitiativeEngine {
  private behavior: BehaviorModel;
  private predictor: PredictionEngine;
  private generator: SuggestionGenerator;
  private detector: InitiativeDetector;

  constructor(private bus: any, memory: any, contextEngine: any) {
    this.behavior = new BehaviorModel(memory);
    this.predictor = new PredictionEngine(memory, this.behavior);
    this.generator = new SuggestionGenerator(memory);
    this.detector = new InitiativeDetector(
      contextEngine,
      memory,
      this.behavior,
      this.predictor,
      this.generator
    );
  }

  /**
   * Main entry point to run a proactivity evaluation cycle.
   */
  public async run(context: any): Promise<any> {
    const result = await this.detector.evaluateOnce(true); // Auto-execution enabled for simulation
    
    if (result.triggered) {
      this.bus.publish({
        topic: 'autonomy.initiative_triggered',
        source: 'initiative_engine',
        payload: {
          decision: result.decision,
          suggestions: result.suggestions
        }
      });
    }

    return result;
  }

  public registerCommand(command: string): void {
    this.behavior.ingestCommand(command);
  }

  public registerFeedback(label: string, score: number): void {
    this.behavior.ingestFeedback(label, score);
  }
}

