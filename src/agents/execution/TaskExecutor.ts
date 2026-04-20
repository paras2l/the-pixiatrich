import { toolRouter } from '../../action/tool_router.ts';
import { AgentStatus } from '../core/AgentProcess.ts';
import { agentRegistry } from '../management/AgentRegistry.ts';

export interface TaskPacket {
  id: string;
  agent_id: string;
  domain: string;
  action: string;
  params: any;
}

/**
 * PIXI V0 [SINGULARITY] [PIXI] Task Executor
 * 
 * Capability:
 * - Direct Neural/Tool Actuation.
 * - Agent-to-System Orchestration.
 */
export class TaskExecutor {
  /**
   * Executes a task packet using the system's tool router.
   * Manages agent status during the lifecycle.
   */
  public async executeTask(packet: TaskPacket): Promise<any> {
    const agent = agentRegistry.getAgent(packet.agent_id);
    if (!agent) {
      throw new Error(`[EXEC] Agent ${packet.agent_id} not found in registry.`);
    }

    try {
      console.log(`🔌 [FLEET:EXEC] Agent ${agent.name} executing ${packet.domain}:${packet.action}`);
      agent.setStatus(AgentStatus.BUSY);
      
      const result = await toolRouter.route(packet.domain, packet.action, packet.params);
      
      agent.setStatus(AgentStatus.IDLE);
      return result;
    } catch (err: any) {
      agent.setStatus(AgentStatus.DEGRADED);
      console.error(`🔌 [FLEET:EXEC] Execution failed for agent ${agent.name}:`, err.message);
      throw err;
    }
  }
}

export const taskExecutor = new TaskExecutor();
export default taskExecutor;

