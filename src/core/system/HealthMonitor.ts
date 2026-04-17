import { MemorySystem } from '../memory/MemorySystem';

/**
 * [PIXI] System Health Monitoring
 */

export interface HealthSnapshot {
  timestamp: string;
  score: number; // 0.0 - 1.0
  status: 'healthy' | 'degraded' | 'critical';
  metrics: {
    cpu: number;
    memory: number;
    agents: number;
    errors: number;
  };
  anomalies: string[];
}

export class HealthMonitor {
  private lastMetrics = { cpu: 0, memory: 0, agents: 0, errors: 0 };

  constructor(private memory: MemorySystem) {}

  public recordMetrics(m: { cpu?: number, memory?: number, agents?: number, errors?: number }): void {
    this.lastMetrics = { ...this.lastMetrics, ...m };
  }

  public createSnapshot(): HealthSnapshot {
    const anomalies: string[] = [];
    let score = 1.0;

    if (this.lastMetrics.cpu > 90) { anomalies.push("CPU_SATURATION"); score -= 0.3; }
    if (this.lastMetrics.memory > 85) { anomalies.push("MEM_EXHAUSTION"); score -= 0.2; }
    if (this.lastMetrics.errors > 5) { anomalies.push("ERROR_BURST"); score -= 0.4; }

    const status = score > 0.8 ? 'healthy' : score > 0.5 ? 'degraded' : 'critical';

    const snapshot: HealthSnapshot = {
      timestamp: new Date().toISOString(),
      score: Number(score.toFixed(2)),
      status,
      metrics: { ...this.lastMetrics },
      anomalies
    };

    this.memory.rememberShortTerm("guardian:health:current", snapshot, ["health"]);
    return snapshot;
  }
}
