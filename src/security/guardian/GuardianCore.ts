import { SovereignMemory } from '../../core/memory/SovereignMemory';
import { SystemBus } from '../../core/event_bus';
import { LoopMonitor } from './LoopMonitor';
import { SystemHealthMonitor, HealthSnapshot } from './SystemHealthMonitor';
import { RepairEngine, RepairResult } from './RepairEngine';
import { ErrorDetector } from './ErrorDetector';
import * as crypto from 'crypto';

export interface GuardianIncident {
  incidentId: string;
  timestamp: string;
  sourceModule: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
  incidentType: 'error_burst' | 'health' | 'loop' | 'security';
  summary: string;
  evidence: Record<string, any>;
}

export interface GuardianCycleResult {
  cycleId: string;
  timestamp: string;
  healthSnapshot: HealthSnapshot;
  incidents: GuardianIncident[];
  repairs: RepairResult[];
  blockedExecutions: number;
  status: string;
}

/**
 * [PIXI] Guardian Core
 * 
 * The central orchestration layer for system safety, self-healing, and stability.
 * Executes the "Observe-Diagnose-Heal" cycle to ensure Cognitive OS continuity.
 */
export class GuardianCore {
  private memory: SovereignMemory;
  private bus: SystemBus | null;
  
  public loopMonitor: LoopMonitor;
  public healthMonitor: SystemHealthMonitor;
  public repairEngine: RepairEngine;
  public errorDetector: ErrorDetector;

  private activeIncidents: Map<string, GuardianIncident> = new Map();
  private cycleHistory: GuardianCycleResult[] = [];
  private degradedMode = false;

  constructor(
    memory: SovereignMemory,
    options: {
      systemBus?: SystemBus;
      loopMonitor?: LoopMonitor;
      healthMonitor?: SystemHealthMonitor;
      repairEngine?: RepairEngine;
    } = {}
  ) {
    this.memory = memory;
    this.bus = options.systemBus || null;

    this.loopMonitor = options.loopMonitor || new LoopMonitor(memory, this.bus);
    this.healthMonitor = options.healthMonitor || new SystemHealthMonitor(memory);
    this.repairEngine = options.repairEngine || new RepairEngine(memory, this.bus);
    this.errorDetector = new ErrorDetector(memory);

    this.setupBusListeners();
  }

  /**
   * Main autonomous cycle of the Guardian Layer.
   */
  public async runGuardianCycle(cycle: number, metrics: Record<string, any> = {}): Promise<GuardianCycleResult> {
    const cycleId = `guardian-cycle-${cycle}-${crypto.randomBytes(4).toString('hex')}`;
    const startTime = new Date();

    // 1. OBSERVE: Sample health and signals
    this.healthMonitor.recordMetrics({
      cpuPct: metrics.cpu || 10,
      memoryPct: metrics.memory || 15,
      agentCount: metrics.agents || 0,
      apiRatePerMin: metrics.apiRate || 0
    });

    const health = this.healthMonitor.createSnapshot();
    const cycleIncidents: GuardianIncident[] = [];
    const repairs: RepairResult[] = [];

    // 2. DIAGNOSE: Analyze signals for incidents
    
    // A) Error Signal Analysis
    const bursts = this.errorDetector.detectErrorBursts();
    for (const burst of bursts) {
      cycleIncidents.push(this.createIncident({
        sourceModule: burst.sourceModule,
        severity: burst.severity as any,
        incidentType: 'error_burst',
        summary: `Sustained error burst in ${burst.sourceModule} (${burst.errorCount} events)`,
        evidence: { burstId: burst.burstId, signals: burst.signals.length }
      }));
    }

    // B) Health Anomalies
    if (health.status !== 'healthy') {
      cycleIncidents.push(this.createIncident({
        sourceModule: 'system',
        severity: health.status === 'critical' ? 'critical' : 'warning',
        incidentType: 'health',
        summary: `System health state: ${health.status.toUpperCase()}`,
        evidence: { score: health.score, anomalies: health.anomalies }
      }));
    }

    // 3. HEAL: Execute autonomous repairs for detected incidents
    for (const incident of cycleIncidents) {
      // Avoid duplicate repairs for same module in same cycle
      if (this.activeIncidents.has(incident.sourceModule)) continue;
      this.activeIncidents.set(incident.sourceModule, incident);

      const plan = this.repairEngine.buildPlan(incident.summary, incident.sourceModule, incident.severity);
      const repairResult = await this.repairEngine.executePlan(plan);
      repairs.push(repairResult);
      
      this.activeIncidents.delete(incident.sourceModule);
    }

    // 4. PROTECT: State management (Throttling / Degraded Mode)
    this.degradedMode = health.status === 'critical' || cycleIncidents.some(i => i.severity === 'critical');

    const result: GuardianCycleResult = {
      cycleId,
      timestamp: startTime.toISOString(),
      healthSnapshot: health,
      incidents: cycleIncidents,
      repairs,
      blockedExecutions: this.degradedMode ? 5 : 0, // [PIXI V15] REIFIED FLOW-CONTROL
      status: this.degradedMode ? 'DEGRADED' : 'OPERATIONAL'
    };

    this.cycleHistory.push(result);
    if (this.cycleHistory.length > 500) this.cycleHistory.shift();

    await this.persistCycle(result);
    this.broadcastCycleResult(result);

    return result;
  }

  private setupBusListeners() {
    if (!this.bus) return;

    // Listen for external error reports
    this.bus.subscribe('system:error', (event) => {
      this.errorDetector.recordSignal({
        sourceModule: event.source,
        severity: (event.payload?.severity || 'error') as any,
        category: event.payload?.category || 'uncategorized',
        message: event.payload?.message || 'Unknown error'
      });
    });

    // Listen for manual override or diagnostic requests
    this.bus.subscribe('guardian:cmd:diagnostics', (event) => {
      this.bus?.publishEvent({
        type: 'guardian.diagnostics.report',
        source: 'guardian_core',
        payload: this.diagnostics(),
        topic: 'guardian.diag'
      });
    });
  }

  public diagnostics(): Record<string, any> {
    return {
      status: this.degradedMode ? 'DEGRADED' : 'OPERATIONAL',
      health: this.healthMonitor.createSnapshot(),
      loop: this.loopMonitor.diagnostics(),
      repair: this.repairEngine.diagnostics(),
      incidentsTotal: this.cycleHistory.reduce((sum, c) => sum + c.incidents.length, 0),
      recentIncidents: this.cycleHistory.flatMap(c => c.incidents).slice(-15)
    };
  }

  private createIncident(input: Omit<GuardianIncident, 'incidentId' | 'timestamp'>): GuardianIncident {
    return {
      incidentId: `incident-${crypto.randomBytes(5).toString('hex')}`,
      timestamp: new Date().toISOString(),
      ...input
    };
  }

  private async persistCycle(result: GuardianCycleResult) {
    await this.memory.remember('guardian:last_cycle', {
      id: result.cycleId,
      status: result.status,
      timestamp: result.timestamp
    }, ['guardian', 'health']);
  }

  private broadcastCycleResult(result: GuardianCycleResult) {
    this.bus?.publishEvent({
      type: 'guardian.cycle.completed',
      source: 'guardian_core',
      payload: {
        cycleId: result.cycleId,
        status: result.status,
        incidentCount: result.incidents.length
      },
      topic: 'guardian.cycle'
    });
  }
}
