/**
 * PIXI V0 [SINGULARITY] [PIXI] API Transport Contract
 * 
 * Capability:
 * - Transport Envelope Logic.
 * - Multi-Protocol (REST, WS, Internal) Validation.
 */

export type TransportType = 'rest' | 'websocket' | 'internal';
export type MessageDirection = 'request' | 'response' | 'event';

export interface TransportMessage {
  transport: TransportType;
  direction: MessageDirection;
  message_type: string;
  timestamp: string;
  payload: Record<string, any>;
  metadata?: Record<string, any>;
}

export const BASE_REQUIRED_FIELDS = [
  'transport',
  'direction',
  'message_type',
  'timestamp',
  'payload'
];

/**
 * Validates a generic transport message envelope.
 * REIFIED PIXI VALIDATION validate_transport_message_contract()
 */
export function validateTransportMessage(payload: any): { valid: boolean; reasons: string[] } {
  const reasons: string[] = [];

  if (!payload || typeof payload !== 'object') {
    return { valid: false, reasons: ['Transport payload must be an object'] };
  }

  for (const field of BASE_REQUIRED_FIELDS) {
    if (!(field in payload)) {
      reasons.push(`missing required field: ${field}`);
    }
  }

  const transport = String(payload.transport || '').toLowerCase();
  const direction = String(payload.direction || '').toLowerCase();

  const allowedTransports: TransportType[] = ['rest', 'websocket', 'internal'];
  if (!allowedTransports.includes(transport as TransportType)) {
    reasons.push(`invalid transport='${transport}'`);
  }

  const allowedDirections: MessageDirection[] = ['request', 'response', 'event'];
  if (!allowedDirections.includes(direction as MessageDirection)) {
    reasons.push(`invalid direction='${direction}'`);
  }

  if (payload.payload && typeof payload.payload !== 'object') {
    reasons.push('payload must be an object');
  }

  // Protocol-Specific Validation
  if (transport === 'rest') {
    if (direction === 'request') {
      if (!String(payload.method || '').trim()) reasons.push('REST request requires method');
      if (!String(payload.path || '').trim()) reasons.push('REST request requires path');
    }
    if (direction === 'response') {
      if (typeof payload.status_code !== 'number') reasons.push('REST response requires status_code');
      if (typeof payload.success !== 'boolean') reasons.push('REST response requires boolean success');
    }
  }

  if (transport === 'websocket') {
    if (!String(payload.channel || '').trim()) reasons.push('WebSocket message requires channel');
  }

  if (transport === 'internal') {
    if (!String(payload.topic || '').trim()) reasons.push('Internal message requires topic');
    if (!String(payload.source || '').trim()) reasons.push('Internal message requires source');
  }

  return { valid: reasons.length === 0, reasons };
}

/**
 * Ensures transport message adheres to contract.
 */
export function ensureTransportMessage(payload: any): TransportMessage {
  const { valid, reasons } = validateTransportMessage(payload);
  if (!valid) {
    throw new Error(`[CONTRACT:API] Validation failed: ${reasons.join('; ')}`);
  }
  return payload as TransportMessage;
}

