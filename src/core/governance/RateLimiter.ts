/**
 * RatePolicy [PIXI]
 * Per-channel token bucket style policy.
 */
export interface RatePolicy {
  key: string;
  max_calls: number;
  period_seconds: number;
  burst_limit: number;
}

/**
 * RateDecision [PIXI]
 * Result of rate limit check.
 */
export interface RateDecision {
  allowed: boolean;
  key: string;
  wait_seconds: number;
  reason: string;
  remaining: number;
}

interface Window {
  timestamps: number[];
}

/**
 * RateLimiter [PIXI]
 * 
 * Capability:
 * - Simple multi-channel sliding-window rate limiter.
 * - Supports policy registration and dynamic limit scaling.
 * - Handles burst limits and slot refunds.
 */
export class RateLimiter {
  private policies: Map<string, RatePolicy> = new Map();
  private windows: Map<string, Window> = new Map();

  constructor() {}

  /**
   * Registers a new rate policy for a specific channel.
   */
  public registerPolicy(policy: RatePolicy): void {
    this.policies.set(policy.key, policy);
    if (!this.windows.has(policy.key)) {
      this.windows.set(policy.key, { timestamps: [] });
    }
  }

  /**
   * Checks and reserves one operation slot for the specified key.
   */
  public allow(key: string, now?: number): RateDecision {
    const policy = this.policies.get(key);
    
    if (!policy) {
      // Unconfigured channels are treated permissively.
      return {
        allowed: true,
        key: key,
        wait_seconds: 0.0,
        reason: 'no_policy',
        remaining: 999999
      };
    }

    const window = this.getOrCreateWindow(key);
    const current = now ?? Date.now() / 1000;

    this.evictOld(window, current, policy.period_seconds);
    const allowedCalls = policy.max_calls + Math.max(0, policy.burst_limit);

    if (window.timestamps.length >= allowedCalls) {
      const oldest = window.timestamps[0];
      const waitFor = Math.max(0.0, policy.period_seconds - (current - oldest));
      return {
        allowed: false,
        key: key,
        wait_seconds: Number(waitFor.toFixed(3)),
        reason: 'rate_exceeded',
        remaining: 0
      };
    }

    window.timestamps.push(current);
    const remaining = Math.max(0, allowedCalls - window.timestamps.length);
    return {
      allowed: true,
      key: key,
      wait_seconds: 0.0,
      reason: 'allowed',
      remaining: remaining
    };
  }

  /**
   * Rollback consumed slots when operation was skipped.
   */
  public refund(key: string, count: number = 1): void {
    const window = this.windows.get(key);
    if (!window) return;

    for (let i = 0; i < Math.max(0, count); i++) {
      if (window.timestamps.length === 0) break;
      window.timestamps.pop();
    }
  }

  /**
   * Lower or increase throughput by scaling policy limits.
   */
  public applyGlobalMultiplier(multiplier: number): void {
    const safe = Math.max(0.05, Math.min(3.0, multiplier));
    
    this.policies.forEach((policy, key) => {
      const scaled = Math.max(1, Math.floor(policy.max_calls * safe));
      this.policies.set(key, {
        ...policy,
        max_calls: scaled
      });
    });
  }

  public getDiagnostics(): any {
    const now = Date.now() / 1000;
    const details: Record<string, any> = {};

    this.policies.forEach((policy, key) => {
      const window = this.getOrCreateWindow(key);
      this.evictOld(window, now, policy.period_seconds);
      details[key] = {
        max_calls: policy.max_calls,
        period_seconds: policy.period_seconds,
        burst_limit: policy.burst_limit,
        in_window: window.timestamps.length,
        remaining: Math.max(0, policy.max_calls + policy.burst_limit - window.timestamps.length)
      };
    });

    return {
      timestamp: new Date().toISOString(),
      channels: details
    };
  }

  private getOrCreateWindow(key: string): Window {
    let window = this.windows.get(key);
    if (!window) {
      window = { timestamps: [] };
      this.windows.set(key, window);
    }
    return window;
  }

  private evictOld(window: Window, current: number, periodSeconds: number): void {
    const boundary = current - periodSeconds;
    while (window.timestamps.length > 0 && window.timestamps[0] <= boundary) {
      window.timestamps.shift();
    }
  }
}
