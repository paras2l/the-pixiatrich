export interface RatePolicy {
  key: string;
  maxCalls: number;
  periodSeconds: number;
  burstLimit: number;
}

export interface RateDecision {
  allowed: boolean;
  key: string;
  waitSeconds: number;
  reason: string;
  remaining: number;
}

class Window {
  public timestamps: number[] = [];
}

/**
 * [PIXI] Rate Limiter
 * 
 * Provides sliding-window rate limiting across multiple channels.
 * Supports dynamic scaling via global multipliers.
 */
export class RateLimiter {
  private policies: Map<string, RatePolicy> = new Map();
  private windows: Map<string, Window> = new Map();

  public registerPolicy(policy: RatePolicy): void {
    this.policies.set(policy.key, { ...policy });
    if (!this.windows.has(policy.key)) {
      this.windows.set(policy.key, new Window());
    }
  }

  public allow(key: string): RateDecision {
    const policy = this.policies.get(key);
    if (!policy) {
      return { allowed: true, key, waitSeconds: 0, reason: 'no_policy', remaining: 999999 };
    }

    const window = this.windows.get(key)!;
    const now = Date.now() / 1000;

    this.evictOld(window, now, policy.periodSeconds);

    const allowedCalls = policy.maxCalls + Math.max(0, policy.burstLimit);

    if (window.timestamps.length >= allowedCalls) {
      const oldest = window.timestamps[0];
      const waitFor = Math.max(0, policy.periodSeconds - (now - oldest));
      return {
        allowed: false,
        key,
        waitSeconds: parseFloat(waitFor.toFixed(3)),
        reason: 'rate_exceeded',
        remaining: 0
      };
    }

    window.timestamps.push(now);
    const remaining = Math.max(0, allowedCalls - window.timestamps.length);
    return {
      allowed: true,
      key,
      waitSeconds: 0,
      reason: 'allowed',
      remaining
    };
  }

  public refund(key: string, count = 1): void {
    const window = this.windows.get(key);
    if (!window) return;
    for (let i = 0; i < Math.max(0, count); i++) {
      if (window.timestamps.length === 0) break;
      window.timestamps.pop();
    }
  }

  public applyGlobalMultiplier(multiplier: number): void {
    const safe = Math.max(0.05, Math.min(3.0, multiplier));
    for (const [key, policy] of this.policies.entries()) {
      const scaled = Math.max(1, Math.floor(policy.maxCalls * safe));
      this.policies.set(key, { ...policy, maxCalls: scaled });
    }
  }

  private evictOld(window: Window, current: number, periodSeconds: number): void {
    const boundary = current - periodSeconds;
    while (window.timestamps.length > 0 && window.timestamps[0] <= boundary) {
      window.timestamps.shift();
    }
  }

  public diagnostics() {
    const channels: Record<string, any> = {};
    const now = Date.now() / 1000;

    for (const [key, policy] of this.policies.entries()) {
      const window = this.windows.get(key)!;
      this.evictOld(window, now, policy.periodSeconds);
      channels[key] = {
        maxCalls: policy.maxCalls,
        periodSeconds: policy.periodSeconds,
        burstLimit: policy.burstLimit,
        inWindow: window.timestamps.length,
        remaining: Math.max(0, (policy.maxCalls + policy.burstLimit) - window.timestamps.length)
      };
    }

    return { timestamp: new Date().toISOString(), channels };
  }
}
