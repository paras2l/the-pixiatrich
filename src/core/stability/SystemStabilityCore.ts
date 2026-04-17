// Complete SystemStabilityCore with getHealthStatus
import { ResourceMonitor, ResourceSnapshot, ThrottleRecommendation } from './ResourceMonitor';
import { RateLimiter } from './RateLimiter';
import { FailureRecovery } from './FailureRecovery';
import { SystemBus } from '../event_bus';

export interface StabilityConfig {
  checkIntervalMs: number;
  enableThrottling: boolean;
  enableHealthChecks: boolean;
  enableAutoRecovery: boolean;
} 

export class SystemStabilityCore {
  private resourceMonitor: ResourceMonitor;
  private rateLimiter: RateLimiter;
  private failureRecovery: FailureRecovery;
  private loopInterval?: NodeJS.Timeout;
  
  constructor(
    private bus: SystemBus,
    private config: StabilityConfig = {
      checkIntervalMs: 2000,
      enableThrottling: true,
      enableHealthChecks: true,
      enableAutoRecovery: true
    }
  ) {
    this.resourceMonitor = new ResourceMonitor();
    this.rateLimiter = new RateLimiter();
    this.failureRecovery = new FailureRecovery();
  }

  public getHealthStatus(): { overall_status: string; reasons: string[]; timestamp: string } {
    // [PIXI V15] REIFIED HEALTH SAMPLING
    const snapshot = this.resourceMonitor.sample({ apiCallsPerMinute: 0, taskExecutionsPerMinute: 0 });
    const status = snapshot.reasons.length > 0 ? 'degraded' : 'healthy';
    
    return { 
      overall_status: status,
      reasons: snapshot.reasons, 
      timestamp: snapshot.timestamp
    };
  }

  // [PIXI V15] REIFIED STABILITY ROUTINES
  runOnce() { 
    const health = this.getHealthStatus();
    if (health.overall_status !== 'healthy') {
        console.warn(`⚠️ [PIXI:STABILITY] System health is ${health.overall_status}: ${health.reasons.join(', ')}`);
    }
  }

  diagnostics() { 
    return this.resourceMonitor.diagnostics(); 
  }
}

export const systemStabilityCore = new SystemStabilityCore(null as any);

