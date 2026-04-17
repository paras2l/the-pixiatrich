// AgentProfile, TaskAssignment, AgentManager for advanced PIXI orchestration
// SOVEREIGN PIXI Logic PIXI.core_advanced.agent_manager

import { ScheduledTaskImpl } from './task_priority_queue';
import { eventBus } from './event_bus.ts';

/**
 * AgentProfile [PIXI]
 * Describes one managed agent in the autonomous fleet.
 */
export interface AgentProfile {
  agentId: string;
  name: string;
  capabilities: string[];
  maxParallelTasks: number;
  currentTasks: number;
  status: string;
  host: string;
  weight: number;
  metadata: Record<string, any>;
  lastSeenAt: string;
}

export class AgentProfileImpl implements AgentProfile {
  agentId: string;
  name: string;
  capabilities: string[];
  maxParallelTasks: number;
  currentTasks: number = 0;
  status: string = 'idle';
  host: string;
  weight: number;
  metadata: Record<string, any>;
  lastSeenAt: string;

  constructor(init: Partial<AgentProfile>) {
    this.agentId = init.agentId || `agent-${Math.random().toString(36).substring(2, 12)}`;
    this.name = init.name || 'agent';
    this.capabilities = init.capabilities?.map(c => c.toLowerCase()) || [];
    this.maxParallelTasks = Math.max(1, init.maxParallelTasks || 2);
    this.host = init.host || 'local';
    this.weight = Math.max(0.1, init.weight || 1.0);
    this.metadata = init.metadata || {};
    this.lastSeenAt = init.lastSeenAt || new Date().toISOString();
    this.status = init.status || 'idle';
  }

  canAccept(): boolean {
    if (!['idle', 'busy'].includes(this.status)) return false;
    return this.currentTasks < this.maxParallelTasks;
  }

  loadRatio(): number {
    return Math.min(1.0, this.currentTasks / this.maxParallelTasks);
  }
}

export interface TaskAssignment {
  taskId: string;
  agentId: string;
  accepted: boolean;
  reason: string;
}

export interface AgentStats {
  totalAgents: number;
  idleAgents: number;
  busyAgents: number;
  unavailableAgents: number;
  assignments: number;
  rejectedAssignments: number;
}

/**
 * AgentManager [PIXI]
 * 
 * Capability:
 * - Manages an autonomous fleet of agents.
 * - Assigns tasks based on capability, weight, and load.
 * - Tracks heartbeats and staleness.
 * - Supports remote fallback and capacity rebalancing.
 */
export class AgentManager {
  private agents: Map<string, AgentProfileImpl> = new Map();
  private assignments: TaskAssignment[] = [];
  private historyLimit = 5000;
  private heartbeatTimeoutSeconds = 30.0;

  constructor() {
    console.log('🤖 [PIXI] AgentManager initialized');
  }

  public registerAgent(init: Partial<AgentProfile>): AgentProfileImpl {
    const profile = new AgentProfileImpl(init);
    this.agents.set(profile.agentId, profile);
    eventBus.emit('agent:registered', { agentId: profile.agentId, name: profile.name });
    return profile;
  }

  public unregisterAgent(agentId: string): boolean {
    if (this.agents.has(agentId)) {
      this.agents.delete(agentId);
      eventBus.emit('agent:unregistered', { agentId });
      return true;
    }
    return false;
  }

  public getAgent(agentId: string): AgentProfileImpl | undefined {
    return this.agents.get(agentId);
  }

  public listAgents(): AgentProfileImpl[] {
    return Array.from(this.agents.values()).sort((a, b) => {
      if (a.status !== b.status) return a.status.localeCompare(b.status);
      return a.name.localeCompare(b.name);
    });
  }

  public listAvailableAgents(capability?: string): AgentProfileImpl[] {
    const wanted = (capability || '').toLowerCase();
    const candidates = this.listAgents().filter(agent => {
      if (!agent.canAccept()) return false;
      if (wanted && !agent.capabilities.includes(wanted)) return false;
      return true;
    });

    return candidates.sort((a, b) => a.loadRatio() - b.loadRatio() || a.name.localeCompare(b.name));
  }

  public updateHeartbeat(agentId: string, status?: string): boolean {
    const agent = this.agents.get(agentId);
    if (!agent) return false;
    agent.lastSeenAt = new Date().toISOString();
    if (status) agent.status = status;
    return true;
  }

  public updateAgentStatus(agentId: string, status: string): boolean {
    const agent = this.agents.get(agentId);
    if (!agent) return false;
    agent.status = status;
    return true;
  }

  public markUnavailableStaleAgents(): number {
    let updated = 0;
    const now = Date.now();
    for (const agent of this.agents.values()) {
      const seen = new Date(agent.lastSeenAt).getTime();
      const age = (now - seen) / 1000;
      if (age > this.heartbeatTimeoutSeconds && agent.status !== 'unavailable') {
        agent.status = 'unavailable';
        updated++;
        eventBus.emit('agent:stale', { agentId: agent.agentId, age });
      }
    }
    return updated;
  }

  public assignTask(task: ScheduledTaskImpl): TaskAssignment {
    const capability = (task.capability || '').toLowerCase();
    const candidates = Array.from(this.agents.values()).filter(agent => 
      agent.canAccept() && (!capability || agent.capabilities.includes(capability))
    );

    if (candidates.length === 0) {
      const assignment = {
        taskId: task.taskId,
        agentId: '',
        accepted: false,
        reason: 'no_available_agent'
      };
      this.recordAssignment(assignment);
      return assignment;
    }

    // Sort by: loadRatio (asc), 1/weight (asc), name
    candidates.sort((a, b) => {
      const loadDiff = a.loadRatio() - b.loadRatio();
      if (Math.abs(loadDiff) > 0.001) return loadDiff;
      const weightDiff = (1.0 / b.weight) - (1.0 / a.weight);
      if (Math.abs(weightDiff) > 0.001) return weightDiff;
      return a.name.localeCompare(b.name);
    });

    const selected = candidates[0];
    selected.currentTasks += 1;
    selected.status = 'busy';
    selected.lastSeenAt = new Date().toISOString();

    const assignment = {
      taskId: task.taskId,
      agentId: selected.agentId,
      accepted: true,
      reason: 'assigned'
    };
    this.recordAssignment(assignment);
    eventBus.emit('agent:task_assigned', assignment);
    return assignment;
  }

  public releaseTask(agentId: string, success: boolean = true): boolean {
    const agent = this.agents.get(agentId);
    if (!agent) return false;

    agent.currentTasks = Math.max(0, agent.currentTasks - 1);
    if (agent.status !== 'unavailable') {
      agent.status = agent.currentTasks === 0 ? 'idle' : 'busy';
    }
    
    if (!success) {
      const failures = (agent.metadata.recent_failures || 0) + 1;
      agent.metadata.recent_failures = failures;
    }
    
    agent.lastSeenAt = new Date().toISOString();
    eventBus.emit('agent:task_released', { agentId, success });
    return true;
  }

  public pauseAgent(agentId: string, reason: string = ''): boolean {
    const agent = this.agents.get(agentId);
    if (!agent) return false;
    agent.status = 'paused';
    if (reason) agent.metadata.pause_reason = reason;
    eventBus.emit('agent:paused', { agentId, reason });
    return true;
  }

  public resumeAgent(agentId: string): boolean {
    const agent = this.agents.get(agentId);
    if (!agent) return false;
    agent.status = agent.currentTasks === 0 ? 'idle' : 'busy';
    delete agent.metadata.pause_reason;
    eventBus.emit('agent:resumed', { agentId });
    return true;
  }

  public setParallelCapacity(agentId: string, capacity: number): boolean {
    const agent = this.agents.get(agentId);
    if (!agent) return false;
    agent.maxParallelTasks = Math.max(1, capacity);
    return true;
  }

  public updateWeight(agentId: string, weight: number): boolean {
    const agent = this.agents.get(agentId);
    if (!agent) return false;
    agent.weight = Math.max(0.1, weight);
    return true;
  }

  public rebalanceCapacities(targetParallelism: number): number {
    const target = Math.max(1, targetParallelism);
    let changed = 0;
    for (const agent of this.agents.values()) {
      if (agent.status !== 'unavailable' && agent.maxParallelTasks !== target) {
        agent.maxParallelTasks = target;
        changed++;
      }
    }
    return changed;
  }

  public chooseRemoteFallback(capability: string): AgentProfileImpl | undefined {
    const wanted = capability.toLowerCase();
    const candidates = Array.from(this.agents.values()).filter(agent => 
      agent.host === 'remote' && agent.canAccept() && agent.capabilities.includes(wanted)
    );
    if (candidates.length === 0) return undefined;
    
    candidates.sort((a, b) => a.loadRatio() - b.loadRatio());
    return candidates[0];
  }

  public stats(): AgentStats {
    const agents = Array.from(this.agents.values());
    return {
      totalAgents: agents.length,
      idleAgents: agents.filter(a => a.status === 'idle').length,
      busyAgents: agents.filter(a => a.status === 'busy').length,
      unavailableAgents: agents.filter(a => a.status === 'unavailable').length,
      assignments: this.assignments.length,
      rejectedAssignments: this.assignments.filter(a => !a.accepted).length
    };
  }

  private recordAssignment(assignment: TaskAssignment): void {
    this.assignments.push(assignment);
    if (this.assignments.length > this.historyLimit) {
      this.assignments.shift();
    }
  }
}

