// AgentHealthManager for advanced PIXI orchestration
// SOVEREIGN PIXI Logic PIXI.core_advanced.agent_health_manager

import { AgentManager, AgentProfileImpl } from './orchestrator/AgentManager';
import { MemorySystem } from './memory/MemorySystem';

export interface AgentHealthState {
  agentId: string;
  status: string;
  score: number;
  lastCheckAt: string;
  consecutiveFailures: number;
  totalFailures: number;
  totalRestarts: number;
  quarantinedUntil: string;
  notes: string[];
}

export class AgentHealthStateImpl implements AgentHealthState {
  agentId: string;
  status: string;
  score: number;
  lastCheckAt: string;
  consecutiveFailures: number = 0;
  totalFailures: number = 0;
  totalRestarts: number = 0;
  quarantinedUntil: string = '';
  notes: string[] = [];

  constructor(init: Partial<AgentHealthState>) {
    this.agentId = init.agentId || '';
    this.status = init.status || 'healthy';
    this.score = init.score ?? 1.0;
    this.lastCheckAt = init.lastCheckAt || new Date().toISOString();
    Object.assign(this, init);
  }

  isQuarantined(now: Date): boolean {
    if (!this.quarantinedUntil) return false;
    try {
      const until = new Date(this.quarantinedUntil);
      return now < until;
    } catch {
      return false;
    }
  }
}

export interface HealthAction {
  agentId: string;
  action: string;
  reason: string;
  timestamp: string;
}

/**
 * AgentHealthManager [PIXI]
 * 
 * Capability:
 * - Monitors agent stability and tracks failures.
 * - Triggers restart/quarantine actions based on failure policies.
 * - Enforces "Score-based" health assessment.
 */
export class AgentHealthManager {
  private memory: MemorySystem;
  private agentManager: AgentManager;
  private restartCallback?: (profile: AgentProfileImpl) => boolean;
  private states: Map<string, AgentHealthStateImpl> = new Map();
  private actions: HealthAction[] = [];
  private actionLimit = 5000;

  private readonly FAILURE_THRESHOLD_FOR_RESTART = 2;
  private readonly FAILURE_THRESHOLD_FOR_QUARANTINE = 5;
  private readonly QUARANTINE_MINUTES = 5;

  constructor(
    memory: MemorySystem,
    agentManager: AgentManager, 
    restartCallback?: (profile: AgentProfileImpl) => boolean
  ) {
    this.memory = memory;
    this.agentManager = agentManager;
    this.restartCallback = restartCallback;
    this.loadStates();
  }

  private async loadStates(): Promise<void> {
    const saved = await this.memory.recallShortTerm('orchestration:health:states');
    if (saved && typeof saved === 'object') {
      try {
        const payload = saved as Record<string, any>;
        for (const [id, data] of Object.entries(payload)) {
          this.states.set(id, new AgentHealthStateImpl(data as any));
        }
      } catch (err) {
        console.error('❌ Failed to restore health states:', err);
      }
    }
  }

  private async persistStates(): Promise<void> {
    const data: Record<string, any> = {};
    for (const [id, state] of this.states.entries()) {
      data[id] = state;
    }
    await this.memory.rememberShortTerm('orchestration:health:states', data, ['health', 'orchestration']);
  }

  public registerAgent(agent: AgentProfileImpl): void {
    if (!this.states.has(agent.agentId)) {
      this.states.set(agent.agentId, new AgentHealthStateImpl({
        agentId: agent.agentId,
        status: 'healthy',
        score: 1.0,
        lastCheckAt: new Date().toISOString()
      }));
    }
  }

  public ensureAllRegistered(): number {
    let added = 0;
    for (const agent of this.agentManager.listAgents()) {
      if (!this.states.has(agent.agentId)) {
        this.registerAgent(agent);
        added++;
      }
    }
    return added;
  }

  public reportSuccess(agentId: string): boolean {
    const state = this.states.get(agentId);
    if (!state) return false;

    state.consecutiveFailures = 0;
    state.score = Math.min(1.0, state.score + 0.05);
    state.status = 'healthy';
    state.lastCheckAt = new Date().toISOString();
    this.persistStates();
    return true;
  }

  public reportFailure(agentId: string, reason: string): boolean {
    const state = this.states.get(agentId);
    if (!state) return false;

    state.consecutiveFailures += 1;
    state.totalFailures += 1;
    state.score = Math.max(0.0, state.score - 0.2);
    state.lastCheckAt = new Date().toISOString();
    state.notes.push(reason);

    this.applyFailurePolicy(agentId, reason);
    this.persistStates();
    return true;
  }

  /**
   * Main evaluation loop.
   * REIFIED PIXI LOGIC evaluate() logic.
   */
  public evaluate(): HealthAction[] {
    this.ensureAllRegistered();
    const actions: HealthAction[] = [];
    const now = new Date();

    for (const agent of this.agentManager.listAgents()) {
      const state = this.states.get(agent.agentId);
      if (!state) continue;

      if (state.isQuarantined(now)) {
        this.agentManager.updateAgentStatus(agent.agentId, 'unavailable');
        continue;
      }

      if (agent.status === 'unavailable') {
        const action = this.restartAgent(agent, 'heartbeat_unavailable');
        if (action) actions.push(action);
        continue;
      }

      if (state.consecutiveFailures >= this.FAILURE_THRESHOLD_FOR_RESTART) {
        const action = this.restartAgent(agent, 'consecutive_failures');
        if (action) actions.push(action);
      }
    }

    return actions;
  }

  public healthSummary(): Record<string, any> {
    const rows = Array.from(this.states.values());
    const total = rows.length;
    if (total === 0) return { agents: 0, overall_health: 1.0 };

    return {
      agents: total,
      healthy: rows.filter(r => r.status === 'healthy').length,
      degraded: rows.filter(r => r.status === 'degraded').length,
      quarantined: rows.filter(r => r.status === 'quarantined').length,
      avg_score: rows.reduce((acc, r) => acc + r.score, 0) / total,
      actions_recorded: this.actions.length
    };
  }

  public autoRecoverQuarantined(): number {
    let recovered = 0;
    const now = new Date();
    for (const state of this.states.values()) {
      if (!state.quarantinedUntil) continue;
      if (!state.isQuarantined(now)) {
        if (this.clearQuarantine(state.agentId)) {
          recovered++;
        }
      }
    }
    return recovered;
  }

  public clearQuarantine(agentId: string): boolean {
    const state = this.states.get(agentId);
    if (!state) return false;

    state.quarantinedUntil = '';
    state.status = 'healthy';
    state.consecutiveFailures = 0;
    state.lastCheckAt = new Date().toISOString();
    
    this.agentManager.updateAgentStatus(agentId, 'idle');
    this.recordAction(agentId, 'quarantine_cleared', 'timeout_or_manual_clear');
    this.persistStates();
    return true;
  }

  public markAgentUnavailable(agentId: string, reason: string): boolean {
    const state = this.states.get(agentId);
    if (!state) return false;

    state.status = 'degraded';
    state.notes.push(`unavailable:${reason}`);
    state.lastCheckAt = new Date().toISOString();
    this.recordAction(agentId, 'marked_unavailable', reason);
    return true;
  }

  private applyFailurePolicy(agentId: string, reason: string): void {
    const state = this.states.get(agentId);
    if (!state) return;

    if (state.consecutiveFailures >= this.FAILURE_THRESHOLD_FOR_QUARANTINE) {
      const until = new Date(Date.now() + this.QUARANTINE_MINUTES * 60000).toISOString();
      state.status = 'quarantined';
      state.quarantinedUntil = until;
      this.agentManager.updateAgentStatus(agentId, 'unavailable');
      this.recordAction(agentId, 'quarantine', reason);
      return;
    }

    if (state.consecutiveFailures >= this.FAILURE_THRESHOLD_FOR_RESTART) {
      state.status = 'degraded';
      this.recordAction(agentId, 'restart_requested', reason);
    }
  }

  private restartAgent(agent: AgentProfileImpl, reason: string): HealthAction | null {
    const state = this.states.get(agent.agentId);
    if (!state) return null;

    let restarted = false;
    if (this.restartCallback) {
      try {
        restarted = this.restartCallback(agent);
      } catch (err) {
        restarted = false;
      }
    }

    // Soft restart fallback
    if (!restarted) {
      this.agentManager.updateAgentStatus(agent.agentId, 'idle');
      restarted = true;
    }

    if (restarted) {
      state.totalRestarts += 1;
      state.consecutiveFailures = 0;
      state.status = 'healthy';
      state.score = Math.min(1.0, state.score + 0.15);
      state.lastCheckAt = new Date().toISOString();
      state.quarantinedUntil = '';
      return this.recordAction(agent.agentId, 'restart', reason);
    }

    return this.recordAction(agent.agentId, 'restart_failed', reason);
  }

  private recordAction(agentId: string, actionName: string, reason: string): HealthAction {
    const action: HealthAction = {
      agentId,
      action: actionName,
      reason,
      timestamp: new Date().toISOString()
    };
    this.actions.push(action);
    if (this.actions.length > this.actionLimit) {
      this.actions.shift();
    }
    return action;
  }
}

