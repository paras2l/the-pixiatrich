// @ts-nocheck
import { commandNormalizer } from './command_normalizer.ts';
import { entityExtractor } from './entity_extraction.ts';
import { intentDetector, SovereignIntent } from './intent_detection.ts';
import { eventBus } from '../core/event_bus.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] NLP Orchestrator
 * 
 * Capability:
 * - Sensory Input Unification
 * - Sequential Processing Pipeline
 * - Real-time Intent Emission
 */

export class NLPOrchestrator {
  /**
   * Processes raw input through the complete NLP pipeline.
   */
  public processInput(raw: string): SovereignIntent {
    console.log(`[NLP:ORCHESTRATOR] Processing raw input: "${raw.slice(0, 30)}..."`);

    // 1. Sanitize & Normalize
    const normalized = commandNormalizer.normalize(raw);

    // 2. Identify Intent & Extract Entities
    const intent = intentDetector.detect(normalized);
    const entities = entityExtractor.extract(normalized);

    // Sync entities into intent params if not already present
    intent.params = { ...intent.params, ...entities };

    // 3. Emit structured intent to the System Bus
    eventBus.emit('nlp:intent_matched', {
      original: raw,
      normalized,
      domain: intent.domain,
      action: intent.action,
      confidence: intent.confidence,
      params: intent.params
    });

    console.log(`[NLP:ORCHESTRATOR] Success -> Domain: ${intent.domain}, Action: ${intent.action}`);
    return intent;
  }
}

export const nlpOrchestrator = new NLPOrchestrator();
export default nlpOrchestrator;

