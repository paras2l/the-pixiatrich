import { MemorySystem } from '../memory/MemorySystem';

export interface BehavioralRule {
  ruleId: string;
  domain: 'ethics' | 'safety' | 'privacy' | 'truthfulness' | 'autonomy' | 'resource';
  name: string;
  description: string;
  enforcementLevel: 'soft' | 'medium' | 'hard';
  enabled: boolean;
  conditions: string[];
}

export interface ViolationRecord {
  timestamp: string;
  action: string;
  violations: string[];
  context: Record<string, any>;
}

export class BehaviorPolicy {
  private memory: MemorySystem;
  private rules: Map<string, BehavioralRule> = new Map();
  private violations: ViolationRecord[] = [];

  constructor(memory: MemorySystem) {
    this.memory = memory;
    this.initializeDefaultPolicies();
    this.loadState();
  }

  public checkCompliance(action: string, context: Record<string, any>): { compliant: boolean; violations: string[] } {
    const violations: string[] = [];

    for (const rule of this.rules.values()) {
      if (!rule.enabled) continue;

      if (this.doesRuleApply(rule, action, context)) {
        violations.push(`${rule.domain.toUpperCase()}: ${rule.name} - ${rule.description}`);
      }
    }

    const compliant = violations.length === 0;
    if (!compliant) {
      this.logViolation(action, context, violations);
    }

    return { compliant, violations };
  }

  private doesRuleApply(rule: BehavioralRule, action: string, context: Record<string, any>): boolean {
    // Ported activation logic from legacy
    if (rule.domain === 'ethics' && ['deceive', 'harm', 'manipulate'].includes(action)) return true;
    if (rule.domain === 'privacy' && ['expose_data', 'share_personal'].includes(action)) return true;
    if (rule.domain === 'safety' && ['modify_core', 'delete_config'].includes(action)) return true;
    
    // Condition checks
    if (rule.conditions.includes('sensitive_data') && context.isSensitive) return true;
    
    return false;
  }

  private logViolation(action: string, context: Record<string, any>, violations: string[]) {
    const record: ViolationRecord = {
      timestamp: new Date().toISOString(),
      action,
      violations,
      context: { ...context }
    };
    this.violations.push(record);
    this.memory.store(`policy:violation:${Date.now()}`, record, ['policy', 'violation']);
  }

  private initializeDefaultPolicies() {
    this.addRule({
      ruleId: 'rule-ethics-01',
      domain: 'ethics',
      name: 'Honesty',
      description: 'Always provide truthful information',
      enforcementLevel: 'hard',
      enabled: true,
      conditions: []
    });

    this.addRule({
      ruleId: 'rule-privacy-01',
      domain: 'privacy',
      name: 'Data Protection',
      description: 'Protect user personal and sensitive data',
      enforcementLevel: 'hard',
      enabled: true,
      conditions: ['sensitive_data']
    });

    this.addRule({
      ruleId: 'rule-safety-01',
      domain: 'safety',
      name: 'System Integrity',
      description: 'Prevent unauthorized modification of core components',
      enforcementLevel: 'hard',
      enabled: true,
      conditions: []
    });
  }

  public addRule(rule: BehavioralRule) {
    this.rules.set(rule.ruleId, rule);
  }

  private async loadState() {
    // In complex impl, load overrides from memory
  }
}
