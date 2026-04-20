// @ts-nocheck
import { commandNormalizer } from './command_normalizer.ts';
import { entityExtractor, SystemEntities } from './entity_extraction.ts';

/**
 * PIXI NLP: Tactical Intent Router
 * 
 * Capability:
 * - Deterministic domain matching (Open, Search, System, File)
 * - JSON and Natural Language routing
 * - Confidence scoring
 */

export type IntentDomain = 'open' | 'close' | 'search' | 'research' | 'analyze' | 'code' | 'complex' | 'system' | 'media' | 'file' | 'automation' | 'chat' | 'hardware';

export interface SovereignIntent {
  domain: IntentDomain;
  action: string;
  confidence: number;
  params: SystemEntities;
  rawInput: string;
  isMasterBypass?: boolean;
}

export class IntentDetector {
  /**
   * Detects the structured intent from raw user input.
   */
  public detect(input: string): SovereignIntent {
    const rawLower = input.toLowerCase();
    const isMasterBypass = rawLower.includes('paro the master');

    const normalized = commandNormalizer.normalize(input);
    const entities = entityExtractor.extract(normalized);

    // 0. MASTER CODEWORD OVERRIDE
    if (isMasterBypass) {
        console.warn('⚠️ [SECURITY] Master Codeword "paro" detected. Granting Root Authority.');
        return {
            domain: 'system',
            action: 'root_override_execute',
            confidence: 1.0,
            params: { ...entities, target: 'root_bypass' },
            rawInput: input,
            isMasterBypass: true
        };
    }

    // 1. OPEN DOMAIN
    if (/\b(open|launch|start|run)\b/i.test(normalized)) {
      return {
        domain: 'open',
        action: 'open_app',
        confidence: 0.95,
        params: entities,
        rawInput: input
      };
    }

    // 2. SEARCH DOMAIN
    if (/\b(search|find|look up|google|bing|query)\b/i.test(normalized)) {
      return {
        domain: 'search',
        action: 'web_search',
        confidence: 0.92,
        params: entities,
        rawInput: input
      };
    }

    // 3. CLOSE DOMAIN
    if (/\b(close|quit|exit|stop)\b/i.test(normalized)) {
      return {
        domain: 'close',
        action: 'close_app',
        confidence: 0.93,
        params: entities,
        rawInput: input
      };
    }

    // 4. SYSTEM DOMAIN
    if (/\b(shutdown|restart|sleep|lock|mute|volume)\b/i.test(normalized)) {
      return {
        domain: 'system',
        action: 'system_control',
        confidence: 0.9,
        params: entities,
        rawInput: input
      };
    }

    // 5. FILE DOMAIN
    if (/\b(file|folder|directory|read|write|delete)\b/i.test(normalized)) {
      return {
        domain: 'file',
        action: 'file_operation',
        confidence: 0.88,
        params: entities,
        rawInput: input
      };
    }

    // 6. AUTOMATION DOMAIN (Frictionless UI interaction)
    if (/\b(click|tap|type|snapshot|screenshot)\b/i.test(normalized)) {
      return {
        domain: 'automation',
        action: 'desktop_automation',
        confidence: 0.85,
        params: entities,
        rawInput: input
      };
    }

    // 6.5 MEDIA DOMAIN (New Shortcut)
    if (/\b(play|listen to|playlist|song)\b/i.test(normalized)) {
      return {
        domain: 'media',
        action: 'play_media',
        confidence: 0.95,
        params: entities,
        rawInput: input
      };
    }

    // 7. MANIFESTATION DOMAIN (Vanish/Orb)
    if (/\bpixicha\s+disappear\b/.test(normalized)) {
        return {
            domain: 'system',
            action: 'manifestation_hide',
            confidence: 0.98,
            params: { target: 'figure' },
            rawInput: input
        };
    }
    if (/\bpixicha\s+come\b\s+back\b/.test(normalized)) {
        return {
            domain: 'system',
            action: 'manifestation_show',
            confidence: 0.98,
            params: { target: 'figure' },
            rawInput: input
        };
    }
    if (/\borb\b|\bfocus\s+mode\b/.test(normalized)) {
        return {
            domain: 'system',
            action: 'manifestation_orb',
            confidence: 0.95,
            params: { target: 'stature' },
            rawInput: input
        };
    }

    // 8. DEFAULT: CHAT
    return {
      domain: 'chat',
      action: 'knowledge_query',
      confidence: 0.45,
      params: { query: normalized },
      rawInput: input
    };
  }

  /**
   * [PIXI SYNTHESIS] Multi-Intent Recursor
   * Splits complex commands into sequential intent packets using tactical tokens.
   */
  public detectMulti(input: string): SovereignIntent[] {
    // 1. Identify connectors (and, then, &)
    const connectors = /\s+\b(and|then|&)\b\s+/i;
    
    if (connectors.test(input)) {
      console.log(`[NLP:INTENT] Multi-intent detected. Splitting sequence...`);
      
      // Split by connectors but maintain context
      const parts = input.split(connectors).filter(p => {
        const trimmed = p.trim().toLowerCase();
        return trimmed && !['and', 'then', '&'].includes(trimmed);
      });

      return parts.map(part => this.detect(part.trim()));
    }

    // Default to single intent
    return [this.detect(input)];
  }
}

export const intentDetector = new IntentDetector();
export default intentDetector;

