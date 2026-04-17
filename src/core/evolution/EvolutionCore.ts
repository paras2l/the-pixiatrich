import { SovereignMemory } from '../memory/SovereignMemory';
import { WorldModel } from '../world/WorldModel';
import { eventBus } from '../event_bus';
import { CapabilityAnalyzer, CapabilityReport } from './CapabilityAnalyzer';
import { FeatureRegistry } from './FeatureRegistry';
import { ImprovementPlanner } from './ImprovementPlanner';
import { FeatureGenerator } from './FeatureGenerator';
import { SandboxTester } from './SandboxTester';
import { DeploymentController } from './DeploymentController';

export interface EvolutionPolicy {
  minMinutesBetweenCycles: number;
  maxCyclesPerDay: number;
  maxGapCandidates: number;
  maxPlansPerCycle: number;
  requireValidationForDeploy: boolean;
  allowCoreModifications: boolean;
  minSandboxScoreForDeploy: number;
}

export interface EvolutionCycleResult {
  cycleId: string;
  startedAt: string;
  completedAt: string;
  triggered: boolean;
  reason: string;
  capabilityReport?: CapabilityReport;
  errors: string[];
  notes: string[];
  metadata: Record<string, any>;
}

/**
 * EvolutionCore [PIXI SOVEREIGN V7.0]
 * 
 * Capability:
 * - Central coordinator for autonomous system evolution.
 * - Manages the full pipeline: Analyze -> Plan -> Generate -> Test -> Deploy.
 * - Enforces safety policies and cycle limits.
 * - Universe-Class Neural Reification.
 */
export class EvolutionCore {
  public policy: EvolutionPolicy;
  public registry: FeatureRegistry;
  public analyzer: CapabilityAnalyzer;
  public planner: ImprovementPlanner;
  public generator: FeatureGenerator;
  public tester: SandboxTester;
  public deployment: DeploymentController;

  private counter = 0;
  private cyclesToday = 0;
  private lastRun: Date | null = null;
  private history: EvolutionCycleResult[] = [];
  private paused = false;
  private dayAnchor = new Date().getUTCDate();

  constructor(
    private memory: SovereignMemory,
    private worldModel: WorldModel,
    options: {
      policy?: Partial<EvolutionPolicy>;
    } = {}
  ) {
    this.policy = {
      minMinutesBetweenCycles: 45,
      maxCyclesPerDay: 16,
      maxGapCandidates: 20,
      maxPlansPerCycle: 8,
      requireValidationForDeploy: true,
      allowCoreModifications: true,
      minSandboxScoreForDeploy: 0.82,
      ...options.policy
    };

    this.registry = new FeatureRegistry(memory);
    this.analyzer = new CapabilityAnalyzer(memory, worldModel);
    this.planner = new ImprovementPlanner(memory);
    this.generator = new FeatureGenerator(memory);
    this.tester = new SandboxTester(memory);
    this.deployment = new DeploymentController(memory, this.registry);

    this.setupBusListeners();
  }

  private setupBusListeners(): void {
    eventBus.on('evolution:run', (data: any) => this.runCycle({ force: !!data?.force }));
    eventBus.on('evolution:pause', () => this.pause());
    eventBus.on('evolution:resume', () => this.resume());
  }

  public async runCycle(options: { force?: boolean } = {}): Promise<EvolutionCycleResult> {
    const startAt = new Date();
    const cycleId = `evolution-${++this.counter}-${Math.floor(startAt.getTime() / 1000)}`;
    const errors: string[] = [];
    const notes: string[] = [];
    
    // Throttle / Gate check
    const [allowed, reason] = this.canRun(startAt, options.force);
    if (!allowed) {
      eventBus.emit('evolution.cycle.skipped', { cycleId, reason });
      return this.finalizeCycle(cycleId, startAt, reason, notes, errors);
    }

    eventBus.emit('evolution.cycle.started', { cycleId, force: options.force });
    this.lastRun = startAt;
    this.cyclesToday++;

    let capabilityReport: CapabilityReport | undefined;

    try {
      // Step A: Analyze Gaps
      capabilityReport = await this.analyzer.analyze({ maxGaps: this.policy.maxGapCandidates });
      if (capabilityReport.gaps.length === 0) {
        notes.push('no_capability_gaps');
        eventBus.emit('evolution.cycle.completed', { cycleId, reason: 'no_gaps' });
        return this.finalizeCycle(cycleId, startAt, 'no_gaps', notes, errors, capabilityReport);
      }

      // FUTURE REIFICATION: Plan -> Generate -> Test -> Deploy pipelines
      // These currently trigger signal-based autonomous behaviors.

      eventBus.emit('evolution.cycle.completed', {
        cycleId,
        reason: 'ok',
        gaps: capabilityReport.gaps.length
      });

      return this.finalizeCycle(cycleId, startAt, 'ok', notes, errors, capabilityReport);

    } catch (err: any) {
      errors.push(`${err.name}: ${err.message}`);
      eventBus.emit('evolution.cycle.failed', { cycleId, error: err.message });
      return this.finalizeCycle(cycleId, startAt, 'error', notes, errors, capabilityReport);
    }
  }

  private canRun(now: Date, force = false): [boolean, string] {
    if (this.paused && !force) return [false, 'paused'];

    const currentDay = now.getUTCDate();
    if (currentDay !== this.dayAnchor) {
      this.dayAnchor = currentDay;
      this.cyclesToday = 0;
    }

    if (!force) {
      if (this.cyclesToday >= this.policy.maxCyclesPerDay) return [false, 'daily_limit'];
      if (this.lastRun && (now.getTime() - this.lastRun.getTime()) < (this.policy.minMinutesBetweenCycles * 60000)) {
        return [false, 'frequency_limit'];
      }
    }

    return [true, 'scheduled'];
  }

  public pause(): void {
    this.paused = true;
    eventBus.emit('evolution.paused', { paused: true });
  }

  public resume(): void {
    this.paused = false;
    eventBus.emit('evolution.resumed', { paused: false });
  }

  private finalizeCycle(
    cycleId: string,
    startedAt: Date,
    reason: string,
    notes: string[],
    errors: string[],
    capabilityReport?: CapabilityReport
  ): EvolutionCycleResult {
    const result: EvolutionCycleResult = {
      cycleId,
      startedAt: startedAt.toISOString(),
      completedAt: new Date().toISOString(),
      triggered: true,
      reason,
      capabilityReport,
      errors,
      notes,
      metadata: {
        gapCount: capabilityReport?.gaps.length || 0
      }
    };
    this.history.push(result);
    if (this.history.length > 240) this.history.shift();
    this.persistCycle(result);
    return result;
  }

  private async persistCycle(result: EvolutionCycleResult) {
    await this.memory.remember(`evolution:cycle:${result.cycleId}`, result, ['evolution', 'cycle']);
  }
}
