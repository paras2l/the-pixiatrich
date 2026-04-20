import { AgentProcess, AgentStatus } from '../core/AgentProcess.ts';
import { agentRegistry } from './AgentRegistry.ts';
import { databaseManager } from '../../storage/database_manager.ts';
import { eventBus } from '../../core/event_bus.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Agent Fleet Manager
 * 
 * Capability:
 * - Workforce Autoscaling (Heuristic-driven).
 * - Fleet Health Pulse Monitoring.
 * - Global Snapshot Persistence.
 */
export class AgentFleetManager {
  private minAgents: number = 1;
  private maxAgents: number = 24;
  private autoscaleEnabled: boolean = true;

  constructor() {}

  /**
   * Initializes the core hierarchical workforce (Symmetry-Ready).
   * Roles aligned with PlanningEngine for 1:1 Execution Parity.
   */
  public async initializeDefaultAgents(): Promise<void> {
    console.log('🚀 [FLEET:MANAGER] Bootstrapping PIXI OS v4.0 Hierarchical Workforce...');
    
    const coreRoles = [
      { name: 'Manager Agent', role: 'orchestrator', caps: [{ name: 'task_execution', proficiency: 0.95, tags: ['orchestration'] }] },
      { name: 'Automation Agent', role: 'browser', caps: [{ name: 'screen_control', proficiency: 0.9, tags: ['automation'] }] },
      { name: 'Research Agent', role: 'researcher', caps: [{ name: 'web_research', proficiency: 0.9, tags: ['api_integration'] }] },
      { name: 'Developer Agent', role: 'coder', caps: [{ name: 'software_eng', proficiency: 0.95, tags: ['coding'] }] },
      { name: 'Terminal Agent', role: 'shell', caps: [{ name: 'cli_execution', proficiency: 0.9, tags: ['terminal'] }] },
      { name: 'Vision Agent', role: 'vision', caps: [{ name: 'ocr', proficiency: 0.85, tags: ['vision_analysis'] }] },
      { name: 'Sensing Agent', role: 'sensing', caps: [{ name: 'context_awareness', proficiency: 0.9, tags: ['system_monitoring'] }] }
    ];

    for (const spec of coreRoles) {
      if (agentRegistry.getAgentsByRole(spec.role).length > 0) continue;

      const agent = AgentProcess.create({
        name: spec.name,
        role: spec.role,
        capabilities: spec.caps,
        metadata: { origin: 'sovereign_init', core_tier: 'H1' }
      });
      agentRegistry.registerAgent(agent);
    }

    await this.persistRegistry();
  }

  /**
   * Heuristic Scaling Engine.
   * Logic SOVEREIGN PIXI Logic: if queue >= max(3, total * 2) -> SCALE OUT.
   */
  public async scaleIfNeeded(): Promise<void> {
    if (!this.autoscaleEnabled) return;

    const agents = agentRegistry.allAgents();
    const total = agents.length;
    const totalQueue = agents.reduce((acc, a) => acc + a.task_queue.length, 0);
    const busyCount = agents.filter(a => a.status === AgentStatus.BUSY).length;

    const utilization = total > 0 ? busyCount / total : 0;

    // Scale Out logic
    if (totalQueue >= Math.max(3, total * 2) && total < this.maxAgents) {
      console.log('📈 [FLEET:MANAGER] High queue detected. Scaling out generalist agent...');
      await this.spawnAutoAgent('orchestrator');
    } 
    // Scale In logic
    else if (totalQueue === 0 && utilization < 0.2 && total > this.minAgents) {
      console.log('📉 [FLEET:MANAGER] Low utilization. Scaling in idle agent...');
      this.reapIdleAgent();
    }
  }

  private async spawnAutoAgent(role: string): Promise<void> {
    const agent = AgentProcess.create({
      name: `Auto ${role.toUpperCase()} Agent`,
      role: role,
      capabilities: [{ name: role, proficiency: 0.75, tags: ['autoscaled'] }],
      metadata: { autoscaled: true }
    });
    agentRegistry.registerAgent(agent);
    await this.persistRegistry();
    eventBus.emit('fleet:scaled_out', { agent_id: agent.agent_id, role });
  }

  private reapIdleAgent(): void {
    const idleAgents = agentRegistry.allAgents().filter(a => a.status === AgentStatus.IDLE && a.metadata.autoscaled);
    if (idleAgents.length > 0) {
      const target = idleAgents[0];
      agentRegistry.unregisterAgent(target.agent_id);
      eventBus.emit('fleet:scaled_in', { agent_id: target.agent_id });
    }
  }

  /**
   * Global Persistence for Symmetry Dashboard.
   */
  private async persistRegistry(): Promise<void> {
    const snapshot = agentRegistry.registrySnapshot();
    try {
      await databaseManager.queryGlobal(`
        insert into public.neural_fleet_state (snapshot_data, updated_at)
        values ('${JSON.stringify(snapshot)}', '${new Date().toISOString()}')
      `);
    } catch (err) {
      console.warn('⚠️ [FLEET:MANAGER] Could not persist snapshot to global DB.');
    }
  }
}

export const fleetManager = new AgentFleetManager();
export default fleetManager;

