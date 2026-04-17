import { MemorySystem } from '../memory/MemorySystem';
import { HealthMonitor, HealthSnapshot } from './HealthMonitor';
import { ErrorDetector, ErrorSignal } from './ErrorDetector';
import { RepairEngine, RepairResult } from './RepairEngine';

/**
 * [PIXI] Guardian Layer Core: System Immunity
 */

export interface GuardianCycleResult {
  cycle_id: string;
  timestamp: string;
  status: string;
  health: HealthSnapshot;
  incidents: number;
  repairs: RepairResult[];
}

export class Guardian {
  private healthMonitor: HealthMonitor;
  private errorDetector: ErrorDetector;
  private repairEngine: RepairEngine;

  constructor(private bus: any, private memory: MemorySystem) {
    this.healthMonitor = new HealthMonitor(memory);
    this.errorDetector = new ErrorDetector(memory);
    this.repairEngine = new RepairEngine(bus);
  }

  public registerError(source: string, message: string, severity: ErrorSignal['severity']): void {
    this.errorDetector.registerError({
      timestamp: new Date().toISOString(),
      source,
      message,
      severity
    });
  }

  public monitorHealth(metrics: { cpuUsage: number, errorRate: number }): HealthSnapshot {
    // Adapter for legacy calls in index.ts
    this.healthMonitor.recordMetrics({ cpu: metrics.cpuUsage, errors: metrics.errorRate });
    return this.healthMonitor.createSnapshot();
  }

  public async runCycle(cycle: number): Promise<GuardianCycleResult> {
    const cycleId = `guardian-${cycle}-${Date.now()}`;
    const health = this.healthMonitor.createSnapshot();
    const bursts = this.errorDetector.detectBursts();
    
    const repairs: RepairResult[] = [];

    // Trigger repairs for bursts or poor health
    if (health.status !== 'healthy' || bursts.length > 0) {
      const target = bursts.length > 0 ? bursts[0].source : "system";
      const reason = bursts.length > 0 ? `Error burst: ${bursts[0].count} errors` : "Degraded health snapshot";
      
      const plan = this.repairEngine.buildPlan(target, reason, health.status === 'critical' ? 'critical' : 'high');
      const result = await this.repairEngine.executePlan(plan);
      repairs.push(result);
    }

    const cycleResult: GuardianCycleResult = {
      cycle_id: cycleId,
      timestamp: new Date().toISOString(),
      status: health.status,
      health,
      incidents: bursts.length,
      repairs
    };

    this.bus.publish({ topic: "guardian.cycle.complete", payload: cycleResult });
    return cycleResult;
  }
}
