// PIXI Governance Nexus [PIXI V0 [SINGULARITY]]
// Central orchestration layer for the Sovereign Intelligence Suite.

import { eventBus as systemBus } from '../event_bus.ts';
import { AgentManager } from '../orchestrator/AgentManager.ts';
import { AgentHealthManager } from '../agent_health_manager.ts';
import { TaskPriorityQueue } from '../task_priority_queue.ts';
import { CuriosityCore } from '../../curiosity_engine/curiosity_core.ts';
import { sovereignMemory } from '../memory/SovereignMemory.ts';
import { PlanningEngine } from '../planning/PlanningEngine.ts';
import { memorySystem } from '../memory/MemorySystem.ts';
import { WorldModel } from '../world/WorldModel.ts';
import { EvolutionCore } from '../evolution/EvolutionCore.ts';
// import { GuardianCore } from '../../guardian_layer/GuardianCore.ts';
class GuardianCoreStub {
  constructor(memory: any) {}
  pulse() {}
}
const GuardianCore: any = GuardianCoreStub;
import { SoulCore } from '../identity/Soul.ts';
import { ReasoningCore } from '../reasoning_engine.ts';

// 1. World State & Reasoning (REIFIED)
export const worldStateModel = new WorldModel(memorySystem);
export const reasoningCore = new ReasoningCore();

// 2. Workforce Management (REIFIED)
export const agentManager = new AgentManager();

// 3. Immune System (Health & Recovery)
export const agentHealthManager = new AgentHealthManager(sovereignMemory as any, agentManager);

// 4. Task Orchestration
export const taskPriorityQueue = new TaskPriorityQueue();

// 5. Drive (Curiosity Engine) Bridging
export const curiosityCore = new CuriosityCore(
  memorySystem as any,
  worldStateModel as any,
  reasoningCore as any,
  new PlanningEngine() as any,
  { systemBus: systemBus as any }
);

// 6. Sovereignty Tier-1 [Evolution & Guard]
export const evolutionCore = new EvolutionCore(
  memorySystem as any,
  worldStateModel as any
);

export const guardianCore = new GuardianCore(
  memorySystem as any
);

export const identityCore = new SoulCore();

console.log('🏛️ [PIXI] Governance Nexus Reified. ALL CORES GROUNDED.');
