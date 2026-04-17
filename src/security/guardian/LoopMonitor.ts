import { SovereignMemory } from '../../core/memory/SovereignMemory';
import { SystemBus } from '../../core/event_bus';
import * as crypto from 'crypto';

export interface LoopSignal {
  signalId: string;
  timestamp: string;
  loopType: 'reasoning' | 'planning' | 'agent_spawn' | 'hallucination';
  sourceModule: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
  fingerprint: string;
  summary: string;
  metadata: Record<string, any>;
}

export interface LoopGuardDecision {
  allow: boolean;
  reason: string;
  cooldownSeconds: number;
  maxDepthAllowed: number;
}

/**
 * [PIXI] Loop Monitor
 * 
 * Detects recursive logic cycles, hallucination loops, and runaway agent spawns.
 * Prevents execution redundancy and resource exhaustion.
 */
export class LoopMonitor {
  private memory: SovereignMemory;
  private bus: SystemBus | null;
  private maxStateHistory: number;
  private repetitionThreshold: number;
  private maxAgentSpawnDepth: number;
  private guardCooldownSeconds: number;

  private stateHistory: any[] = [];
  private signals: LoopSignal[] = [];
  private blockedFingerprints: Map<string, string> = new Map();

  constructor(
    memory: SovereignMemory,
    bus: SystemBus | null = null,
    options: {
      maxStateHistory?: number;
      repetitionThreshold?: number;
      maxAgentSpawnDepth?: number;
      guardCooldownSeconds?: number;
    } = {}
  ) {
    this.memory = memory;
    this.bus = bus;
    this.maxStateHistory = options.maxStateHistory || 3000;
    this.repetitionThreshold = options.repetitionThreshold || 6;
    this.maxAgentSpawnDepth = options.maxAgentSpawnDepth || 2;
    this.guardCooldownSeconds = options.guardCooldownSeconds || 45;
  }

  /**
   * Records reasoning progress and checks for repetitive logic cycles.
   */
  public recordReasoningState(cycleId: string, objective: string, trace: string[], depth: number): LoopSignal[] {
    const fingerprint = this.fingerprint('reasoning', objective, trace.slice(-5).join('|'));
    return this.recordAndEvaluate({
      loopType: 'reasoning',
      sourceModule: 'reasoning_engine',
      fingerprint,
      metadata: { cycleId, depth, traceTail: trace.slice(-5), objective: objective.substring(0, 300) }
    });
  }

  /**
   * Tracks planning iterations to prevent plan hallucination / cycles.
   */
  public recordPlanningState(goalId: string, planSignature: string, iteration: number): LoopSignal[] {
    const fingerprint = this.fingerprint('planning', goalId, planSignature);
    return this.recordAndEvaluate({
      loopType: 'planning',
      sourceModule: 'planning_system',
      fingerprint,
      metadata: { goalId, planSignature, iteration }
    });
  }

  /**
   * Monitors agent spawning to prevent fork-bombs or recursive child loops.
   */
  public recordAgentSpawnChain(runId: string, parentAgentId: string, childAgentId: string, depth: number): LoopSignal[] {
    const fingerprint = this.fingerprint('spawn', runId, parentAgentId, childAgentId);
    const signals = this.recordAndEvaluate({
      loopType: 'agent_spawn',
      sourceModule: 'agent_system',
      fingerprint,
      metadata: { runId, parentAgentId, childAgentId, depth }
    });

    if (depth > this.maxAgentSpawnDepth) {
      signals.push(this.emitSignal({
        loopType: 'agent_spawn',
        sourceModule: 'agent_system',
        severity: 'critical',
        fingerprint,
        summary: `Critical spawn depth (${depth}) exceeded limit of ${this.maxAgentSpawnDepth}`,
        metadata: { runId, depth }
      }));
    }
    return signals;
  }

  /**
   * Checks if a specific execution path is currently throttled due to detected loops.
   */
  public shouldAllowExecution(loopType: string, fingerprintHint: string, currentDepth: number): LoopGuardDecision {
    const blockedUntil = this.blockedFingerprints.get(fingerprintHint);
    if (blockedUntil) {
      const untilDate = new Date(blockedUntil);
      const now = new Date();
      if (now < untilDate) {
        const remaining = Math.max(1, Math.floor((untilDate.getTime() - now.getTime()) / 1000));
        return {
          allow: false,
          reason: 'loop_throttled',
          cooldownSeconds: remaining,
          maxDepthAllowed: this.maxAgentSpawnDepth
        };
      } else {
        this.blockedFingerprints.delete(fingerprintHint);
      }
    }

    if (loopType === 'agent_spawn' && currentDepth > this.maxAgentSpawnDepth) {
      return {
        allow: false,
        reason: 'spawn_depth_limit',
        cooldownSeconds: this.guardCooldownSeconds,
        maxDepthAllowed: this.maxAgentSpawnDepth
      };
    }

    return { allow: true, reason: 'ok', cooldownSeconds: 0, maxDepthAllowed: this.maxAgentSpawnDepth };
  }

  private recordAndEvaluate(input: {
    loopType: LoopSignal['loopType'];
    sourceModule: string;
    fingerprint: string;
    metadata: Record<string, any>;
  }): LoopSignal[] {
    const now = new Date();
    const state = {
      timestamp: now.toISOString(),
      ...input
    };

    this.stateHistory.push(state);
    if (this.stateHistory.length > this.maxStateHistory) this.stateHistory.shift();

    // Loop detection window: 2 minutes [PIXI standard]
    const windowStart = new Date(now.getTime() - 120000); 
    const repeats = this.stateHistory.filter(h => 
      h.fingerprint === input.fingerprint && 
      new Date(h.timestamp) >= windowStart
    );

    const signals: LoopSignal[] = [];
    if (repeats.length >= this.repetitionThreshold) {
      const severity = repeats.length >= (this.repetitionThreshold * 2) ? 'critical' : 'warning';
      const signal = this.emitSignal({
        loopType: input.loopType,
        sourceModule: input.sourceModule,
        severity,
        fingerprint: input.fingerprint,
        summary: `Cycle detected in ${input.loopType} - repetitive fingerprint [${repeats.length} hits]`,
        metadata: { ...input.metadata, repeatCount: repeats.length }
      });
      signals.push(signal);
      
      const cooldownDate = new Date(now.getTime() + (this.guardCooldownSeconds * 1000));
      this.blockedFingerprints.set(input.fingerprint, cooldownDate.toISOString());
    }

    return signals;
  }

  private emitSignal(input: {
    loopType: LoopSignal['loopType'];
    sourceModule: string;
    severity: LoopSignal['severity'];
    fingerprint: string;
    summary: string;
    metadata: Record<string, any>;
  }): LoopSignal {
    const signal: LoopSignal = {
      signalId: `loop-${crypto.randomBytes(6).toString('hex')}`,
      timestamp: new Date().toISOString(),
      ...input
    };

    this.signals.push(signal);
    if (this.signals.length > 500) this.signals.shift();

    // Persist to memory
    this.memory.remember(`guardian:loop:last:${signal.loopType}`, signal, ['guardian', 'loop', 'health']);
    
    // Broadcast via SystemBus
    this.bus?.publishEvent({
      type: `guardian.loop_detected.${signal.loopType}`,
      source: 'loop_monitor',
      payload: signal,
      severity: signal.severity,
      topic: 'guardian.loop'
    });

    console.warn(`[LOOP] 🔄 Loop detected in ${signal.sourceModule} [Type: ${signal.loopType}] [Severity: ${signal.severity}]`);

    return signal;
  }

  public diagnostics(): Record<string, any> {
    return {
      historySize: this.stateHistory.length,
      signalsEmitted: this.signals.length,
      blockedFingerprints: this.blockedFingerprints.size,
      recentSignals: this.signals.slice(-10)
    };
  }

  private fingerprint(...parts: any[]): string {
    const raw = parts.map(p => String(p)).join('|');
    return crypto.createHash('sha1').update(raw).digest('hex').substring(0, 20);
  }
}
