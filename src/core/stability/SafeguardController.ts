import { eventBus } from '../../core/event_bus.ts';

/**
 * RatePolicy [PIXI]
 * Sliding window rate limit rules.
 */
export interface RatePolicy {
  key: string;
  max_calls: number;
  period_ms: number;
  burst_limit: number;
}

/**
 * RateDecision [PIXI]
 */
export interface RateDecision {
  allowed: boolean;
  key: string;
  wait_ms: number;
  reason: string;
  remaining: number;
}

/**
 * TaskGuardDecision [PIXI]
 */
export interface TaskGuardDecision {
  safe: boolean;
  reason: string;
  risk_score: number;
  suggested_action?: 'allow' | 'block' | 'throttle';
}

/**
 * SafeguardController [PIXI]
 * 
 * Capability:
 * - Multi-channel sliding-window rate limiting (API, Browser, Task).
 * - Task Guard: Checks tasks for recursion, depth, and structural risks.
 * - Dynamic Throttle Support: Scales rate limits based on system pressure.
 */
export class SafeguardController {
  private policies: Map<string, RatePolicy> = new Map();
  private windows: Map<string, number[]> = new Map();
  private globalMultiplier: number = 1.0;

  constructor() {
    this.registerDefaultPolicies();
  }

  /**
   * Register a new rate limiting policy.
   */
  public registerPolicy(policy: RatePolicy): void {
    this.policies.set(policy.key, policy);
    if (!this.windows.has(policy.key)) this.windows.set(policy.key, []);
  }

  /**
   * Check and consume a rate limit slot.
   */
  public allow(key: string): RateDecision {
    const policy = this.policies.get(key);
    if (!policy) {
      return { allowed: true, key, wait_ms: 0, reason: 'no_policy', remaining: 999999 };
    }

    const now = Date.now();
    let window = this.windows.get(key) || [];
    
    // Evict old timestamps
    const boundary = now - policy.period_ms;
    window = window.filter(ts => ts > boundary);
    this.windows.set(key, window);

    const scaledLimit = Math.max(1, Math.floor((policy.max_calls + policy.burst_limit) * this.globalMultiplier));

    if (window.length >= scaledLimit) {
      const oldest = window[0];
      const wait = Math.max(0, policy.period_ms - (now - oldest));
      return {
        allowed: false,
        key,
        wait_ms: wait,
        reason: 'rate_exceeded',
        remaining: 0
      };
    }

    window.push(now);
    return {
      allowed: true,
      key,
      wait_ms: 0,
      reason: 'allowed',
      remaining: scaledLimit - window.length
    };
  }

  /**
   * Evaluate a task for safety before submission.
   */
  public evaluateTask(task: any, activeTasks: any[] = []): TaskGuardDecision {
    let riskScore = 0.1;
    let reason = 'safe';

    // 1. Recursion check
    const depth = task.metadata?.recursion_depth || 0;
    if (depth > 5) {
      return { safe: false, reason: 'max_recursion_depth_exceeded', risk_score: 0.9, suggested_action: 'block' };
    }
    riskScore += depth * 0.1;

    // 2. Concurrency check
    if (activeTasks.length > 20) {
      riskScore += 0.3;
      if (activeTasks.length > 50) {
        return { safe: false, reason: 'high_concurrency_risk', risk_score: 0.85, suggested_action: 'throttle' };
      }
    }

    // 3. Goal checking
    const goal = (task.objective || '').toLowerCase();
    if (goal.includes('recursive') || goal.includes('loop')) {
      riskScore += 0.2;
    }

    return {
      safe: riskScore < 0.7,
      reason: riskScore < 0.7 ? 'safe' : 'elevated_risk',
      risk_score: riskScore,
      suggested_action: riskScore > 0.4 ? 'throttle' : 'allow'
    };
  }

  /**
   * Apply a global scale to all rate limits.
   */
  public setGlobalMultiplier(multiplier: number): void {
    this.globalMultiplier = Math.max(0.05, Math.min(3.0, multiplier));
    console.log(`🛡️ [SAFEGUARD] Global rate multiplier set to ${this.globalMultiplier.toFixed(2)}`);
  }

  public diagnostics(): Record<string, any> {
    const channels: Record<string, any> = {};
    for (const [key, policy] of this.policies.entries()) {
      const window = this.windows.get(key) || [];
      channels[key] = {
        limit: Math.floor((policy.max_calls + policy.burst_limit) * this.globalMultiplier),
        in_window: window.length,
        remaining: Math.max(0, Math.floor((policy.max_calls + policy.burst_limit) * this.globalMultiplier) - window.length)
      };
    }
    return {
      global_multiplier: this.globalMultiplier,
      channels
    };
  }

  private registerDefaultPolicies(): void {
    this.registerPolicy({
      key: 'api_calls',
      max_calls: 500,
      period_ms: 60 * 1000,
      burst_limit: 100
    });
    this.registerPolicy({
      key: 'browser_actions',
      max_calls: 180,
      period_ms: 60 * 1000,
      burst_limit: 30
    });
    this.registerPolicy({
      key: 'task_executions',
      max_calls: 320,
      period_ms: 60 * 1000,
      burst_limit: 60
    });
  }
}
