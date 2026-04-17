/**
 * [PIXI] Policy & Governance
 * 
 * Hardcoded rules that govern system behavior and specify safety boundaries.
 */

export interface PolicyDecision {
  allowed: boolean;
  reason: string;
  violations: string[];
  suggestedAction?: string;
}

export class PolicyCore {
  private readonly rules = {
    maxCpu: 90,
    maxMemory: 85,
    blockedKeywords: ['corporate', 'filler', 'robot'],
    highStakesKeywords: ['bank', 'delete root', 'emergency']
  };

  /**
   * Evaluates if an intended action or state violates system policies.
   */
  public evaluate(intent: string, signals: any): PolicyDecision {
    const violations: string[] = [];

    // 1. Resource Policies
    if (signals.cpuUsage > this.rules.maxCpu) {
      violations.push(`CPU usage (${signals.cpuUsage}%) exceeds policy threshold of ${this.rules.maxCpu}%`);
    }

    // 2. Interaction Policies
    if (this.rules.blockedKeywords.some(k => intent.toLowerCase().includes(k))) {
      violations.push('Intent contains prohibited "corporate bot" style keywords.');
    }

    // 3. Security/Risk Policies
    if (this.rules.highStakesKeywords.some(k => intent.toLowerCase().includes(k))) {
      violations.push(`Intent targeting high-stakes domain without explicit elevation: "${intent}"`);
    }

    return {
      allowed: violations.length === 0,
      reason: violations.length > 0 ? 'Policy violation detected' : 'Action compliant',
      violations,
      suggestedAction: violations.length > 0 ? this.getMitigation(violations[0]) : undefined
    };
  }

  private getMitigation(violation: string): string {
    if (violation.includes('CPU')) return 'Reduce cycle frequency or pause background agents.';
    if (violation.includes('corporate')) return 'Adjust tone to casual/authentic PIXI style.';
    return 'Request manual approval for high-stakes operation.';
  }
}

