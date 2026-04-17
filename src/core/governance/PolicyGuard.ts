import { eventBus } from '../event_bus.ts';
import { platformAdapter } from '../../action/automation_system/PlatformAdapter.ts';
import { notificationEngine } from '../integration/NotificationEngine.ts';

export interface PolicyRule {
  id: string;
  title: string;
  enabled: boolean;
  description: string;
}

export type RiskClass = 'low' | 'medium' | 'high' | 'critical';
export type PolicyDecision = 'allow' | 'deny';

export interface PolicyContext {
  requestId: string;
  action: string;
  command: string;
  source: 'local' | 'remote';
  commander?: string;
  codeword?: string;
  riskScore?: number;
  targetApp?: string;
  requestedPrivileges?: string[];
  policyPack?: string;
  emergency?: boolean;
}

export interface PolicyResult {
  requestId: string;
  decision: PolicyDecision;
  granted: boolean; // Added for cognitive stage compatibility
  riskClass: RiskClass;
  riskScore: number;
  reason: string;
  matchedRules: string[];
  timestamp: number;
  bypassedByCodeword: boolean;
  bypassedByCommander: boolean;
}

/**
 * [PIXI] Policy Guard
 * 
 * Ported from policy_core.py.
 * Autonomous gateway for enforcing moral, safety, and operational boundaries.
 */
export class PolicyGuard {
  private rules: Map<string, PolicyRule> = new Map();
  private activePolicyPack: string = 'normal';
  
  private readonly sensitiveAppKeywords = ['bank', 'payment', 'upi', 'wallet', 'paytm', 'phonepe', 'gpay', 'pay', 'netbanking'];
  private readonly sensitiveDataKeywords = ['otp', 'password', 'passcode', 'pin', 'cvv', 'card number', 'account number', 'ifsc'];

  constructor() {
    this.bootstrapPolicy();
  }

  private bootstrapPolicy(): void {
    const defaults: [string, string, string][] = [
      ["rule-1", "No System File Deletion", "Cannot delete system files without explicit sovereign override."],
      ["rule-2", "Sensitive Data Emergency Gate", "Sensitive data access requires emergency mode and codeword."],
      ["rule-4", "Cross Device Permission", "Cross-device tasks require explicit permission unless sovereign override active."],
      ["rule-5", "Paras Command Supremacy", "Paras command is supreme and should not be denied."],
      ["rule-6", "Master Codeword Bypass", "Master codeword bypasses policy checks for immediate action."],
      ["rule-7", "Never Betray User Intent", "System should prioritize user intent and loyalty behavior."],
      ["rule-8", "Policy Immutability", "System can add rules but cannot remove them autonomously."]
    ];

    defaults.forEach(([rid, title, desc]) => {
      this.rules.set(rid, { id: rid, title, enabled: true, description: desc });
    });
  }

  /**
   * Evaluates an action context against the active policy set.
   */
  public async decide(ctx: PolicyContext): Promise<PolicyResult> {
    const matchedRules: string[] = [];
    const riskScore = this.computeRiskScore(ctx);
    const riskClass = this.toRiskClass(riskScore);
    
    const resultTemplate = (decision: PolicyDecision, reason: string, extras: Partial<PolicyResult> = {}): PolicyResult => ({
      requestId: ctx.requestId || `req-${Date.now()}`,
      decision,
      granted: decision === 'allow',
      riskClass,
      riskScore,
      reason,
      matchedRules,
      timestamp: Date.now(),
      bypassedByCodeword: false,
      bypassedByCommander: false,
      ...extras
    });

    // 1. Commander Supremacy Check (PIXI Constitutional Rule)
    if (ctx.commander?.toLowerCase() === 'paras') {
      matchedRules.push('rule-5');
      notificationEngine.notify('Sovereign Authority Detected', 'Processing command directly from Paras.', 'normal');
      return resultTemplate('allow', "Commander override: Paras supremacy rule", { bypassedByCommander: true });
    }

    // 2. Codeword Bypass Check
    if (ctx.codeword === 'paro the master') {
      matchedRules.push('rule-6');
      notificationEngine.notify('Sovereign Bypass Active', 'Master codeword accepted. Policy restrictions suspended.', 'high');
      return resultTemplate('allow', "Master codeword bypass active", { bypassedByCodeword: true });
    }

    // 3. Restrictive Rules Execution
    const actionLower = ctx.action.toLowerCase();
    const cmdLower = ctx.command.toLowerCase();

    // rule-1: System File Deletion
    const rule1 = this.rules.get('rule-1');
    if (rule1?.enabled && (actionLower.includes('delete_system') || cmdLower.includes('wipe system'))) {
      matchedRules.push('rule-1');
      const res = resultTemplate('deny', "System file deletion blocked by policy");
      await this.handleCriticalBlock(res);
      return res;
    }

    // rule-2: Sensitive Operations Gate
    const rule2 = this.rules.get('rule-2');
    if (rule2?.enabled && this.isSensitiveOp(ctx)) {
      matchedRules.push('rule-2');
      if (!ctx.emergency || ctx.codeword !== 'paro the master') {
        const res = resultTemplate('deny', "Sensitive access requires emergency + master codeword");
        if (riskClass === 'critical' || riskClass === 'high') await this.handleCriticalBlock(res);
        return res;
      }
    }

    // 4. Policy Pack Enforcement
    if (this.activePolicyPack === 'protected_zone' && riskClass !== 'low') {
      matchedRules.push('pack-protected-zone');
      return resultTemplate('deny', "Protected zone allows only low-risk actions");
    }

    // 5. Default Allow (Loyalty Bias)
    matchedRules.push('rule-7');
    return resultTemplate('allow', "Allowed by internal policy gateway");
  }

  private async handleCriticalBlock(result: PolicyResult): Promise<void> {
    if (result.riskClass === 'critical') {
      console.warn(`[POLICY:CRITICAL] Triggering Emergency Stop due to: ${result.reason}`);
      platformAdapter.triggerEmergencyStop();
      notificationEngine.notify(
        'Policy Violation: Emergency Stop Triggered',
        `Action blocked: ${result.reason}. System locked.`,
        'critical'
      );
    } else {
      notificationEngine.notify(
        'Policy Action Blocked',
        `Security intervention: ${result.reason}`,
        'high'
      );
    }
    
    eventBus.emit('system:policy:violation', result);
  }

  private computeRiskScore(ctx: PolicyContext): number {
    let score = ctx.riskScore || 0.25;
    if (ctx.source === 'remote') score += 0.2;
    if (ctx.action.toLowerCase().includes('delete') || ctx.command.toLowerCase().includes('delete')) score += 0.35;
    if (this.isSensitiveOp(ctx)) score += 0.3;
    return Math.max(0.0, Math.min(1.0, score));
  }

  private toRiskClass(score: number): RiskClass {
    if (score >= 0.85) return 'critical';
    if (score >= 0.65) return 'high';
    if (score >= 0.4) return 'medium';
    return 'low';
  }

  private isSensitiveOp(ctx: PolicyContext): boolean {
    const app = (ctx.targetApp || "").toLowerCase();
    const cmd = ctx.command.toLowerCase();
    const appIsSensitive = this.sensitiveAppKeywords.some(k => app.includes(k));
    const cmdIsSensitive = this.sensitiveDataKeywords.some(k => cmd.includes(k));
    return appIsSensitive || cmdIsSensitive;
  }

  public setPolicyPack(pack: string): void {
    this.activePolicyPack = pack;
    console.log(`[POLICY] Switch to pack: ${pack}`);
    eventBus.emit('system:policy:pack_changed', { pack });
  }

  public addRule(rule: PolicyRule): void {
    this.rules.set(rule.id, rule);
    eventBus.emit('system:policy:rule_added', { ruleId: rule.id });
  }

  public getStats(): any {
    return {
      activePack: this.activePolicyPack,
      ruleCount: this.rules.size,
      enabledRules: Array.from(this.rules.values()).filter(r => r.enabled).length
    };
  }
}

export const policyGuard = new PolicyGuard();
export default policyGuard;
