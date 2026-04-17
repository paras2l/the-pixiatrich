import { SovereignMemory } from '../../core/memory/SovereignMemory';

export interface HealthSnapshot {
  timestamp: string;
  status: 'healthy' | 'degraded' | 'critical';
  score: number;
  anomalies: string[];
  metrics: {
    cpu: number;
    memory: number;
    agentCount: number;
    errorRate: number;
  };
}

export interface MetricEntry {
  timestamp: string;
  cpuPct: number;
  memoryPct: number;
  agentCount: number;
  apiRate: number;
  pressure: number;
}

export class SystemHealthMonitor {
  private memory: SovereignMemory;
  private history: MetricEntry[] = [];
  private historyLimit = 2000;

  constructor(memory: SovereignMemory) {
    this.memory = memory;
  }

  public recordMetrics(metrics: {
    cpuPct: number;
    memoryPct: number;
    agentCount: number;
    apiRatePerMin?: number;
    computeBudgetPressure?: number;
  }) {
    const entry: MetricEntry = {
      timestamp: new Date().toISOString(),
      cpuPct: metrics.cpuPct,
      memoryPct: metrics.memoryPct,
      agentCount: metrics.agentCount,
      apiRate: metrics.apiRatePerMin || 0,
      pressure: metrics.computeBudgetPressure || 0
    };

    this.history.push(entry);
    if (this.history.length > this.historyLimit) this.history.shift();
  }

  public createSnapshot(): HealthSnapshot {
    const now = new Date().toISOString();
    const recent = this.history.slice(-10);
    
    if (recent.length === 0) {
      return {
        timestamp: now,
        status: 'healthy',
        score: 1.0,
        anomalies: [],
        metrics: { cpu: 0, memory: 0, agentCount: 0, errorRate: 0 }
      };
    }

    const avgCpu = recent.reduce((s, r) => s + r.cpuPct, 0) / recent.length;
    const avgMem = recent.reduce((s, r) => s + r.memoryPct, 0) / recent.length;
    const last = recent[recent.length - 1];

    const anomalies: string[] = [];
    let score = 1.0;

    if (avgCpu > 90) {
      score -= 0.4;
      anomalies.push('critical_cpu_sustained');
    } else if (avgCpu > 75) {
      score -= 0.15;
      anomalies.push('high_cpu_pressure');
    }

    if (avgMem > 92) {
      score -= 0.45;
      anomalies.push('critical_memory_sustained');
    } else if (avgMem > 80) {
      score -= 0.2;
      anomalies.push('high_memory_pressure');
    }

    let status: HealthSnapshot['status'] = 'healthy';
    if (score < 0.4) status = 'critical';
    else if (score < 0.8) status = 'degraded';

    return {
      timestamp: now,
      status,
      score: Math.max(0, Number(score.toFixed(4))),
      anomalies,
      metrics: {
        cpu: last.cpuPct,
        memory: last.memoryPct,
        agentCount: last.agentCount,
        errorRate: 0 // Injected from SystemMonitor in actual use
      }
    };
  }

  public getHistory(limit = 100): MetricEntry[] {
    return this.history.slice(-limit);
  }
}
