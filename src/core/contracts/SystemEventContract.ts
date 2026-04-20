/**
 * PIXI V0 [SINGULARITY] [PIXI] System Event Contract
 * 
 * Capability:
 * - Neural Bus Routing.
 * - Event Severity Enforcement.
 * - Source Transparency.
 */

export type EventSeverity = 'debug' | 'info' | 'warning' | 'error' | 'critical';

export interface SystemEvent {
  event_id: string;
  event_type: string;
  source: string;
  topic: string;
  severity: EventSeverity;
  timestamp: string;
  payload: Record<string, any>;
  metadata?: Record<string, any>;
}

export const SYSTEM_EVENT_REQUIRED_FIELDS = [
  'event_id',
  'event_type',
  'source',
  'topic',
  'severity',
  'timestamp',
  'payload'
];

/**
 * Validates a system event schema.
 * REIFIED PIXI VALIDATION validate_system_event_contract()
 */
export function validateSystemEvent(payload: any): { valid: boolean; reasons: string[] } {
  const reasons: string[] = [];

  if (!payload || typeof payload !== 'object') {
    return { valid: false, reasons: ['System event payload must be an object'] };
  }

  for (const field of SYSTEM_EVENT_REQUIRED_FIELDS) {
    if (!(field in payload)) {
      reasons.push(`missing required field: ${field}`);
    }
  }

  const severity = String(payload.severity || '').toLowerCase();
  const allowedSeverities: EventSeverity[] = ['debug', 'info', 'warning', 'error', 'critical'];
  if (!allowedSeverities.includes(severity as EventSeverity)) {
    reasons.push(`invalid severity='${severity}'`);
  }

  const eventType = String(payload.event_type || '').trim();
  if (!eventType) reasons.push('event_type cannot be empty');

  const source = String(payload.source || '').trim();
  if (!source) reasons.push('source cannot be empty');

  if (payload.payload && typeof payload.payload !== 'object') {
    reasons.push('payload must be an object');
  }

  return { valid: reasons.length === 0, reasons };
}

/**
 * Ensures system event adheres to contract.
 */
export function ensureSystemEvent(payload: any): SystemEvent {
  const { valid, reasons } = validateSystemEvent(payload);
  if (!valid) {
    throw new Error(`[CONTRACT:EVENT] Validation failed: ${reasons.join('; ')}`);
  }
  return payload as SystemEvent;
}

