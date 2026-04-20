/**
 * PIXI V0 [SINGULARITY] [PIXI] Agent Result Contract
 * 
 * Capability:
 * - Output Normalization.
 * - Result Schema Enforcement.
 */

export interface AgentResult {
  task_id: string;
  agent_id: string;
  success: boolean;
  output_summary: string;
  completed_at: string;
  execution_ms?: number;
  artifacts?: any[];
  metadata?: Record<string, any>;
}

/**
 * [PIXI] Agent Execution Result Contract
 * REIFIED: REQUIRED_FIELDS = {"task_id", "agent_id", "success", "output_summary", "completed_at"}
 */
export const AGENT_RESULT_REQUIRED_FIELDS = [
  'task_id',
  'agent_id',
  'success',
  'output_summary',
  'completed_at',
];

/**
 * Validates agent result payload schema.
 * REIFIED PIXI VALIDATION ROUTINE.
 */
export function validateAgentResult(payload: any): { valid: boolean; reasons: string[] } {
  const reasons: string[] = [];

  if (!payload || typeof payload !== 'object') {
    return { valid: false, reasons: ['Agent result payload must be an object'] };
  }

  for (const field of AGENT_RESULT_REQUIRED_FIELDS) {
    if (!(field in payload)) {
      reasons.push(`missing required field: ${field}`);
    }
  }

  if (typeof payload.success !== 'boolean') {
    reasons.push('success must be a boolean');
  }

  const summary = String(payload.output_summary || '').trim();
  if (!summary) {
    reasons.push('output_summary cannot be empty');
  }

  if (payload.execution_ms !== undefined && typeof payload.execution_ms !== 'number') {
    reasons.push('execution_ms must be numeric when provided');
  }

  if (payload.artifacts !== undefined && !Array.isArray(payload.artifacts)) {
    reasons.push('artifacts must be a list when provided');
  }

  return { valid: reasons.length === 0, reasons };
}

/**
 * Normalizes and ensures contract adherence.
 */
export function ensureAgentResult(payload: any): AgentResult {
  const { valid, reasons } = validateAgentResult(payload);
  if (!valid) {
    throw new Error(`[CONTRACT:AGENT] Validation failed: ${reasons.join('; ')}`);
  }
  return payload as AgentResult;
}

/**
 * [PIXI] Agent Execution Contract Namespace
 */
export class AgentContract {
  public static validate = validateAgentResult;
  public static enforce = ensureAgentResult;
}

