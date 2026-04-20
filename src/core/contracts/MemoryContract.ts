/**
 * PIXI V0 [SINGULARITY] [PIXI] Memory Entry Contract
 * 
 * Capability:
 * - Knowledge Atomization.
 * - Importance Weighted Storage.
 * - Memory Category Enforcement.
 */

export type MemoryType = 'short_term' | 'long_term' | 'semantic' | 'episodic';

export interface MemoryEntry {
  entry_id: string;
  key: string;
  value: any;
  memory_type: MemoryType;
  source: string;
  timestamp: string;
  tags: string[];
  importance?: number; // 0.0 to 1.0
  metadata?: Record<string, any>;
}

export const MEMORY_REQUIRED_FIELDS = [
  'entry_id',
  'key',
  'value',
  'memory_type',
  'source',
  'timestamp',
  'tags'
];

/**
 * Validates memory entry payload schema.
 * REIFIED PIXI VALIDATION validate_memory_entry_contract()
 */
export function validateMemoryEntry(payload: any): { valid: boolean; reasons: string[] } {
  const reasons: string[] = [];

  if (!payload || typeof payload !== 'object') {
    return { valid: false, reasons: ['Memory payload must be an object'] };
  }

  for (const field of MEMORY_REQUIRED_FIELDS) {
    if (!(field in payload)) {
      reasons.push(`missing required field: ${field}`);
    }
  }

  const memory_type = String(payload.memory_type || '').toLowerCase();
  const allowedTypes: MemoryType[] = ['short_term', 'long_term', 'semantic', 'episodic'];
  if (!allowedTypes.includes(memory_type as MemoryType)) {
    reasons.push(`invalid memory_type='${memory_type}'`);
  }

  if (payload.tags && !Array.isArray(payload.tags)) {
    reasons.push('tags must be an array');
  }

  if (payload.importance !== undefined) {
    if (typeof payload.importance !== 'number') {
      reasons.push('importance must be numeric when provided');
    } else if (payload.importance < 0.0 || payload.importance > 1.0) {
      reasons.push('importance must be in range [0.0, 1.0]');
    }
  }

  return { valid: reasons.length === 0, reasons };
}

/**
 * Ensures memory entry adheres to contract.
 */
export function ensureMemoryEntry(payload: any): MemoryEntry {
  const { valid, reasons } = validateMemoryEntry(payload);
  if (!valid) {
    throw new Error(`[CONTRACT:MEMORY] Validation failed: ${reasons.join('; ')}`);
  }
  return payload as MemoryEntry;
}

/**
 * [PIXI] Memory Entry Contract Namespace
 */
export class MemoryContract {
  public static validate = validateMemoryEntry;
  public static enforce = ensureMemoryEntry;
}

