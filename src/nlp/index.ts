// @ts-nocheck
import intentDetector from './intent/intent_detector.ts';
import missionPlanner from './planning/mission_planner.ts';
import sovereignLexiconV2 from './response/sovereign_lexicon_v2.ts';
import { eventBus } from '../core/event_bus.ts';

/**
 * PIXI V0 [SINGULARITY] Language Layer (The PIXI Mind Nexus)
 */

export const LanguageLayer = {
  intent: intentDetector,
  planner: missionPlanner,
  lexicon: sovereignLexiconV2,

  /**
   * The Cognitive Core: Processes raw input into a mission plan.
   */
  async think(input: string): Promise<any> {
    console.log(`🧠 [MIND] Processing input: "${input}"`);

    // 1. Detect Intent
    const intent = intentDetector.detectIntent(input);
    
    // 2. Sentient Feedback (Upgraded V2)
    const initialFeedback = sovereignLexiconV2.generate('mission:started', { goal: input });
    sovereignLexiconV2.speak(initialFeedback);

    // 3. Decompose Goal into Steps
    const plan = missionPlanner.createPlan(input, intent.domain);

    // 4. Dispatch to Swarm via EventBus
    eventBus.emit('nlp:plan:created', { intent, plan });

    return { intent, plan };
  }
};

export default LanguageLayer;

