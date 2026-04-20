import { taskExecutor as agentExecutor } from '../action/task_executor';

/**
 * PIXI V0 [SINGULARITY] Action Layer (The PIXI Muscle Nexus)
 * 
 * Role:
 * - Unified entry point for agential execution and correction.
 * - Dispatches multi-step missions from the Language Mind to specialized agents.
 */

import { subAgentPool } from './swarm/sub_agent_pool';

export const ActionLayer = {
  /**
   * Dispatches a mission. If multistep, uses the swarm.
   */
  async dispatchMission(mission: any): Promise<any> {
    console.log(`🦾 [ACTION] Evaluating mission architecture...`);
    
    if (mission.isSwarmTask) {
        subAgentPool.enqueueTask(mission);
        return { status: 'DELEGATED_TO_SWARM', missionId: mission.id };
    }

    // Default to established TaskExecutor
    return await agentExecutor.execute(mission.goal || mission);
  },

  /**
   * Initializes the action nerve centers.
   */
  async initialize(): Promise<void> {
    console.log('🦾 [ACTION] Nerve centers pulsing. Agent Swarm coupled.');
  }
};

export default ActionLayer;

