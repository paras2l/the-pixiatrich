/**
 * HealthSnapshot [PIXI]
 * Consolidated system health snapshot.
 */
export interface HealthSnapshot {
  timestamp: string;
  overall_status: string; // healthy | warning | critical
  error_rate: number;
  agent_health: Record<string, any>;
  dispatcher_health: Record<string, any>;
  memory_health: Record<string, any>;
  simulation_health: Record<string, any>;
  evolution_health: Record<string, any>;
  warnings: string[];
}

/**
 * SystemHealthMonitor [PIXI]
 * 
 * Capability:
 * - Aggregates status from various managers and engines.
 * - Monitors error rates over a sliding window.
 * - Categorizes overall system health based on warnings and error thresholds.
 */
export class SystemHealthMonitor {
  private history: HealthSnapshot[] = [];
  private readonly historyLimit: number;

  constructor(options: { historyLimit?: number } = {}) {
    this.historyLimit = options.historyLimit ?? 100;
  }

  /**
   * Query various subsystems and summarize high-level health state.
   */
  public collectSnapshot(options: {
    agent_manager?: any;
    task_dispatcher?: any;
    memory_system?: any;
    simulation_engine?: any;
    self_improvement_manager?: any;
    recent_errors: { timestamp: string; [key: string]: any }[];
  }): HealthSnapshot {
    const warnings: string[] = [];
    const errorRate = this.calculateErrorRate(options.recent_errors);

    const agent_health = this.checkAgentManager(options.agent_manager, warnings);
    const dispatcher_health = this.checkTaskDispatcher(options.task_dispatcher, warnings);
    const memory_health = this.checkMemorySystem(options.memory_system, warnings);
    const simulation_health = this.checkSimulation(options.simulation_engine, warnings);
    const evolution_health = this.checkEvolution(options.self_improvement_manager, warnings);

    let status = 'healthy';
    if (errorRate > 0.15 || warnings.length > 6) {
      status = 'critical';
    } else if (errorRate > 0.05 || warnings.length > 2) {
      status = 'warning';
    }

    const snapshot: HealthSnapshot = {
      timestamp: new Date().toISOString(),
      overall_status: status,
      error_rate: errorRate,
      agent_health,
      dispatcher_health,
      memory_health,
      simulation_health,
      evolution_health,
      warnings
    };

    this.history.push(snapshot);
    if (this.history.length > this.historyLimit) {
      this.history.shift();
    }

    return snapshot;
  }

  public getDiagnostics(): any {
    return {
      history_count: this.history.length,
      latest: this.history.length > 0 ? this.history[this.history.length - 1] : null
    };
  }

  private calculateErrorRate(errors: { timestamp: string; [key: string]: any }[]): number {
    if (errors.length === 0) return 0.0;
    
    const now = Date.now();
    // 5 minutes window (300,000 ms)
    const recent = errors.filter(e => (now - new Date(e.timestamp).getTime()) < 300000);
    
    // Heuristic: 20 errors in 5 min is a high rate (1.0)
    return Math.min(1.0, recent.length / 20.0);
  }

  private checkAgentManager(manager: any, warnings: string[]): Record<string, any> {
    if (!manager) return { status: 'inactive' };
    
    const registry = manager.registry;
    const agents = (registry && typeof registry.getAllAgents === 'function') 
      ? registry.getAllAgents() 
      : [];
      
    if (agents.length === 0) {
      warnings.push('agent_manager_no_agents');
    }
    
    return { status: 'active', agent_count: agents.length };
  }

  private checkTaskDispatcher(dispatcher: any, warnings: string[]): Record<string, any> {
    if (!dispatcher) return { status: 'inactive' };
    
    let queueLen = 0;
    if (dispatcher.queue && typeof dispatcher.queue.length === 'number') {
      queueLen = dispatcher.queue.length;
    } else if (dispatcher.getQueueDepth && typeof dispatcher.getQueueDepth === 'function') {
      queueLen = dispatcher.getQueueDepth();
    }
    
    if (queueLen > 50) {
      warnings.push('high_task_queue_depth');
    }
    
    return { status: 'active', queue_depth: queueLen };
  }

  private checkMemorySystem(memory: any, warnings: string[]): Record<string, any> {
    if (!memory) {
      warnings.push('memory_system_disconnected');
      return { status: 'disconnected' };
    }
    return { status: 'active' };
  }

  private checkSimulation(engine: any, _warnings: string[]): Record<string, any> {
    if (!engine) return { status: 'inactive' };
    return { status: 'active' };
  }

  private checkEvolution(manager: any, _warnings: string[]): Record<string, any> {
    if (!manager) return { status: 'inactive' };
    return { status: 'active' };
  }
}
