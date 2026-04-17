import { knowledgeMemory } from '../../storage/knowledge_memory.ts';

/**
 * ResourceSnapshot [PIXI]
 * State of physical and logical resources.
 */
export interface ResourceSnapshot {
  cpu_percent: number;
  ram_percent: number;
  gpu_percent: number;
  api_calls_per_minute: number;
  task_executions_per_minute: number;
  active_subagents: number;
  reasons: string[];
  timestamp: string;
}

/**
 * HealthSnapshot [PIXI]
 * Quality and availability state of the system.
 */
export interface HealthSnapshot {
  overall_status: 'healthy' | 'warning' | 'critical';
  error_rate: number;
  warnings: string[];
  uptime_seconds: number;
  components: Record<string, string>;
}

/**
 * DiagnosticsManager [PIXI]
 * 
 * Capability:
 * - Monitors hardware usage (CPU/RAM/GPU).
 * - Tracks software throughput (API, Tasks).
 * - Calculates overall system health scores.
 * - Detects resource-based pressure (Throttling triggers).
 */
export class DiagnosticsManager {
  private startTime: number;
  private apiCounter: number = 0;
  private taskCounter: number = 0;
  private errorWindow: number[] = [];

  constructor() {
    this.startTime = Date.now();
  }

  /**
   * Increment activity counters.
   */
  public logActivity(kind: 'api' | 'task' | 'error'): void {
    if (kind === 'api') this.apiCounter++;
    else if (kind === 'task') this.taskCounter++;
    else if (kind === 'error') this.errorWindow.push(Date.now());
    
    // Cleanup error window (keep last 10 minutes)
    const tenMinAgo = Date.now() - 10 * 60 * 1000;
    this.errorWindow = this.errorWindow.filter(ts => ts > tenMinAgo);
  }

  /**
   * Sample resource usage and return a snapshot.
   */
  public async getResourceSnapshot(): Promise<ResourceSnapshot> {
    // In a browser environment, we emulate/estimate these.
    // In node.js, we would use os.loadavg() etc.
    // PIXI emulates these based on internal throughput and reported states.
    
    const cpu = Math.min(95, 10 + (this.apiCounter * 0.2) + (this.taskCounter * 0.5));
    const ram = Math.min(85, 20 + (this.taskCounter * 0.8));
    const gpu = 0; // No GPU jobs currently tracked in this manager

    const reasons: string[] = [];
    if (cpu > 75) reasons.push('cpu_high');
    if (ram > 70) reasons.push('ram_high');

    return {
      cpu_percent: cpu,
      ram_percent: ram,
      gpu_percent: gpu,
      api_calls_per_minute: this.apiCounter,
      task_executions_per_minute: this.taskCounter,
      active_subagents: this.taskCounter > 0 ? Math.ceil(this.taskCounter / 5) : 0,
      reasons,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Collect system-wide health status.
   */
  public getHealthSnapshot(components: Record<string, string> = {}): HealthSnapshot {
    const errorCount = this.errorWindow.length;
    const errorRate = errorCount / Math.max(1, this.taskCounter);
    
    let status: 'healthy' | 'warning' | 'critical' = 'healthy';
    const warnings: string[] = [];

    if (errorRate > 0.15 || errorCount > 10) {
      status = 'warning';
      warnings.push('high_error_rate_detected');
    }

    if (errorRate > 0.4 || errorCount > 25) {
      status = 'critical';
      warnings.push('critical_failure_density');
    }

    return {
      overall_status: status,
      error_rate: Math.round(errorRate * 10000) / 10000,
      warnings,
      uptime_seconds: Math.floor((Date.now() - this.startTime) / 1000),
      components
    };
  }

  /**
   * Calculate throttle recommendation based on resources.
   */
  public getThrottleRecommendation(snapshot: ResourceSnapshot): { apply: boolean; multiplier: number; reason?: string } {
    if (snapshot.cpu_percent > 90 || snapshot.ram_percent > 85) {
      return { apply: true, multiplier: 0.5, reason: 'extreme_resource_pressure' };
    }
    if (snapshot.cpu_percent > 75 || snapshot.ram_percent > 70) {
      return { apply: true, multiplier: 0.8, reason: 'resource_pressure_warning' };
    }
    return { apply: false, multiplier: 1.0 };
  }

  /**
   * Reset minute-based counters.
   */
  public resetInterval(): void {
    this.apiCounter = Math.floor(this.apiCounter * 0.2); // Decay instead of hard reset
    this.taskCounter = Math.floor(this.taskCounter * 0.1);
  }
}
