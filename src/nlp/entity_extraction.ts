// @ts-nocheck
/**
 * PIXI NLP: Entity Extraction
 * 
 * Capability:
 * - Isolate application names
 * - Extract search queries
 * - Parse file paths and system operations
 */

export interface SystemEntities {
  app?: string;
  query?: string;
  path?: string;
  operation?: string;
  content?: string;
  scope?: 'desktop' | 'web';
  ref?: string;
}

export class EntityExtractor {
  /**
   * Extracts parameters from normalized text based on common patterns.
   */
  public extract(text: string): SystemEntities {
    const entities: SystemEntities = {};

    // 1. App Extraction (Open/Close)
    const appMatch = text.match(/(?:open|launch|start|run|close|quit|stop)\s+(?:the\s+)?(?:app\s+)?(.+)$/i);
    if (appMatch) {
      entities.app = appMatch[1].replace(/\b(on|in|using|please|now)\b.*$/i, '').trim();
    }

    // 2. Search Query Extraction
    const searchMatch = text.match(/(?:search|find|look up|google|bing|query)\s+(?:for\s+)?(.+)$/i);
    if (searchMatch) {
      entities.query = searchMatch[1].trim();
    }

    // 3. File Path Extraction (Read/Write/Delete)
    const fileMatch = text.match(/(?:read|write|delete|remove)\s+file\s+(.+?)(?:\s+with|$)/i);
    if (fileMatch) {
      entities.path = fileMatch[1].trim();
    }

    // 4. Reference Extraction (UI Elements)
    const refMatch = text.match(/(?:click|tap|type|enter|on)\s+(?:ref\s+)?(.+)$/i);
    if (refMatch) {
      entities.ref = refMatch[1].trim();
    }

    // 5. System Operations
    const systemOps = ['shutdown', 'restart', 'sleep', 'lock', 'mute', 'volume up', 'volume down'];
    const matchedOp = systemOps.find(op => text.includes(op));
    if (matchedOp) {
      entities.operation = matchedOp;
    }

    return entities;
  }
}

export const entityExtractor = new EntityExtractor();
export default entityExtractor;

