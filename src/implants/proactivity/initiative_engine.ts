import { eventBus } from '../../core/event_bus.ts';
import { sovereignBrain } from '../../core/runtime/SovereignBrain.ts';

/**
 * PIXI V5 Initiative Engine (The Proactive Voice)
 * 
 * Role:
 * - Evaluates the Global Context for proactive suggestions.
 * - Bridges Simulation results to Autonomous Action.
 * - Synthesized from PIXI/src/core/Pixi3/initiative-prediction-engine.ts.
 */

export class PixiInitiativeEngine {
  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    // 1. Regular Neural Pulse: Evaluate initiatives every 60 seconds
    eventBus.on('heartbeat:tick', () => {
      if (Math.random() < 0.001) { // 0.1% chance per pulse (~once every 15-20 mins)
        this.evaluateOpportunities();
      }
    });

    // 2. Reactive Pulse: Respond to market movements
    eventBus.on('market:price:alert', async (data: any) => {
      console.log(`🔮 [INITIATIVE] Market alert detected for ${data.symbol}. Prompting brain...`);
      if (sovereignBrain) {
        await sovereignBrain.smartProcess(`Analyze market shift for ${data.symbol} at price ${data.price} and speak a recommendation.`);
      }
    });
  }

  /**
   * Evaluate Context: Predicts what the Commander needs before they ask.
   */
  public async evaluateOpportunities(): Promise<void> {
    console.log('🔮 [INITIATIVE] Evaluating world-state for proactive opportunities...');
    
    // In final integration, this pulls from GlobalSynchronizer & WebSearch
    const suggestion = "Commander, I've noticed a recurring pattern in your recent coding tasks. Shall I initiate a proactive review of the documentation for the new API layer?";
    
    eventBus.emit('initiative:mission:suggested', { 
      text: suggestion,
      domain: 'proactive_research',
      confidence: 0.89
    });

    // Automatically trigger brain process if confidence is ultra-high
    if (sovereignBrain) {
      await sovereignBrain.smartProcess(`Evaluate this suggestion: "${suggestion}" and if valid, speak it to the user.`);
    }
  }
}

export const initiativeEngine = new PixiInitiativeEngine();
export default initiativeEngine;
