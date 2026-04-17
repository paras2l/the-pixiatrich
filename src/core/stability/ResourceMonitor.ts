import * as os from 'os';
import { execSync } from 'child_process';

export interface ResourceSnapshot {
  timestamp: string;
  cpuPercent: number;
  ramPercent: number;
  gpuPercent: number;
  apiCallsPerMinute: number;
  taskExecutionsPerMinute: number;
  reasons: string[];
}

export interface ThrottleRecommendation {
  applyThrottle: boolean;
  reasons: string[];
  apiMultiplier: number;
  taskMultiplier: number;
}

/**
 * [PIXI] Resource Monitor
 * 
 * samples host-level resources and generates throttling recommendations.
 * Uses 'staged degradation' to preserve system health.
 */
export class ResourceMonitor {
  private history: ResourceSnapshot[] = [];
  private readonly MAX_HISTORY = 600;

  constructor(
    private cpuThreshold = 85.0,
    private ramThreshold = 88.0,
    private gpuThreshold = 82.0
  ) {}

  public sample(counters: { apiCallsPerMinute: number; taskExecutionsPerMinute: number }): ResourceSnapshot {
    const cpu = this.getCpuUsage();
    const ram = this.getRamUsage();
    const gpu = this.getGpuUsage();

    const reasons: string[] = [];
    if (cpu > this.cpuThreshold) reasons.push('high_cpu');
    if (ram > this.ramThreshold) reasons.push('high_ram');
    if (gpu > this.gpuThreshold) reasons.push('high_gpu');

    const snapshot: ResourceSnapshot = {
      timestamp: new Date().toISOString(),
      cpuPercent: cpu,
      ramPercent: ram,
      gpuPercent: gpu,
      apiCallsPerMinute: counters.apiCallsPerMinute,
      taskExecutionsPerMinute: counters.taskExecutionsPerMinute,
      reasons
    };

    this.history.push(snapshot);
    if (this.history.length > this.MAX_HISTORY) this.history.shift();

    return snapshot;
  }

  public getThrottleRecommendation(snapshot: ResourceSnapshot): ThrottleRecommendation {
    if (snapshot.reasons.length === 0) {
      return { applyThrottle: false, reasons: [], apiMultiplier: 1.0, taskMultiplier: 1.0 };
    }

    const phi = snapshot.reasons.length;
    let multiplier = 1.0;

    if (phi >= 3) multiplier = 0.25; // Emergency
    else if (phi === 2) multiplier = 0.5; // Heavy
    else if (phi === 1) multiplier = 0.8; // Soft

    return {
      applyThrottle: true,
      reasons: [...snapshot.reasons],
      apiMultiplier: multiplier,
      taskMultiplier: multiplier
    };
  }

  private getCpuUsage(): number {
    const cpus = os.cpus();
    let totalIdle = 0;
    let totalTick = 0;

    for (const cpu of cpus) {
      for (const type in cpu.times) {
        totalTick += (cpu.times as any)[type];
      }
      totalIdle += cpu.times.idle;
    }

    // [PIXI V15] REIFIED RESOURCE CALCULATION

    // In a real production loop, we'd compare two samples over an interval.
    // For now, mirroring the "instant" property of psutil in the loop context.
    return 100 - (100 * totalIdle / totalTick);
  }

  private getRamUsage(): number {
    const total = os.totalmem();
    const free = os.freemem();
    return ((total - free) / total) * 100;
  }

  private getGpuUsage(): number {
    try {
      // Basic nvidia-smi probe pre-approved for Windows/Linux
      const output = execSync('nvidia-smi --query-gpu=utilization.gpu --format=csv,noheader,nounits', { encoding: 'utf-8', timeout: 500 });
      return parseFloat(output.trim()) || 0.0;
    } catch {
      return 0.0; // Fail silent
    }
  }

  public diagnostics() {
    return {
      thresholds: { cpu: this.cpuThreshold, ram: this.ramThreshold, gpu: this.gpuThreshold },
      latest: this.history[this.history.length - 1],
      historyCount: this.history.length
    };
  }
}
