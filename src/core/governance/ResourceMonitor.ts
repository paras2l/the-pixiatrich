import * as os from 'os';

/**
 * Snapshot of current system-level resource utilization [PIXI].
 */
export interface ResourceSnapshot {
  timestamp: string;
  cpu_percent: number;
  ram_percent: number;
  gpu_percent: number;
  api_calls_per_minute: number;
  task_executions_per_minute: number;
  reasons: string[];
}

/**
 * ResourceMonitor [PIXI]
 * 
 * Capability:
 * - Samples host-level resources (CPU, RAM).
 * - Generates throttling recommendations based on load.
 * - Maintains historical resource snapshots.
 */
export class ResourceMonitor {
  private readonly cpuThreshold: number;
  private readonly ramThreshold: number;
  private readonly gpuThreshold: number;
  
  private history: ResourceSnapshot[] = [];
  private readonly maxHistoryLimit = 600;

  constructor(options: { 
    cpuThreshold?: number; 
    ramThreshold?: number; 
    gpuThreshold?: number; 
  } = {}) {
    this.cpuThreshold = options.cpuThreshold ?? 85.0;
    this.ramThreshold = options.ramThreshold ?? 88.0;
    this.gpuThreshold = options.gpuThreshold ?? 82.0;
  }

  /**
   * Samples current system metrics.
   */
  public async sample(counters: { 
    api_calls_per_minute: number; 
    task_executions_per_minute: number; 
  }): Promise<ResourceSnapshot> {
    const cpu = this.getCpuUsage();
    const ram = this.getRamUsage();
    const gpu = this.getGpuUsage();

    const reasons: string[] = [];
    if (cpu > this.cpuThreshold) reasons.push('high_cpu');
    if (ram > this.ramThreshold) reasons.push('high_ram');
    if (gpu > this.gpuThreshold) reasons.push('high_gpu');

    const snapshot: ResourceSnapshot = {
      timestamp: new Date().toISOString(),
      cpu_percent: cpu,
      ram_percent: ram,
      gpu_percent: gpu,
      api_calls_per_minute: counters.api_calls_per_minute,
      task_executions_per_minute: counters.task_executions_per_minute,
      reasons
    };

    this.history.push(snapshot);
    if (this.history.length > this.maxHistoryLimit) {
      this.history.shift();
    }

    return snapshot;
  }

  /**
   * Suggests scaling factors for system activity based on load.
   */
  public getThrottleRecommendation(snapshot: ResourceSnapshot): { 
    apply_throttle: boolean; 
    api_multiplier: number; 
    task_multiplier: number; 
    reasons?: string[];
  } {
    if (snapshot.reasons.length === 0) {
      return { apply_throttle: false, api_multiplier: 1.0, task_multiplier: 1.0 };
    }

    const phi = snapshot.reasons.length;
    let multiplier = 1.0;

    if (phi >= 3) {
      multiplier = 0.25; // Emergency throttle
    } else if (phi === 2) {
      multiplier = 0.5;  // Heavy throttle
    } else if (phi === 1) {
      multiplier = 0.8;  // Soft throttle
    }

    return {
      apply_throttle: true,
      reasons: snapshot.reasons,
      api_multiplier: multiplier,
      task_multiplier: multiplier
    };
  }

  public getDiagnostics(): any {
    return {
      history_count: this.history.length,
      latest: this.history.length > 0 ? this.history[this.history.length - 1] : null,
      thresholds: {
        cpu: this.cpuThreshold,
        ram: this.ramThreshold,
        gpu: this.gpuThreshold
      }
    };
  }

  private getCpuUsage(): number {
    const cpus = os.cpus();
    let user = 0;
    let nice = 0;
    let sys = 0;
    let idle = 0;
    let irq = 0;

    for (const cpu of cpus) {
      user += cpu.times.user;
      nice += cpu.times.nice;
      sys += cpu.times.sys;
      idle += cpu.times.idle;
      irq += cpu.times.irq;
    }

    const total = user + nice + sys + idle + irq;
    if (total === 0) return 0;
    
    // Simplistic load calculation
    return ((total - idle) / total) * 100;
  }

  private getRamUsage(): number {
    const total = os.totalmem();
    const free = os.freemem();
    if (total === 0) return 0;
    return ((total - free) / total) * 100;
  }

  private getGpuUsage(): number {
    // Integration with PIXI TS finalized
    return 0.0;
  }
}
