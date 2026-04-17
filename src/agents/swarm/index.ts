import { SwarmController } from './SwarmController';
import { TaskDivider } from './TaskDivider';
import { AgentSpawner } from './AgentSpawner';
import { AgentExecutor } from './AgentExecutor';
import { ResultCollector } from './ResultCollector';
import { ConsensusEngine } from './ConsensusEngine';
import { SwarmMemory } from './SwarmMemory';

const divider = new TaskDivider();
const spawner = new AgentSpawner();
const executor = new AgentExecutor();
const collector = new ResultCollector();
const consensus = new ConsensusEngine();
const memory = new SwarmMemory();

/**
 * PIXI SOVEREIGN SWARM CONTROLLER [SINGLETON]
 */
export const swarmController = new SwarmController(
    divider,
    spawner,
    executor,
    collector,
    consensus,
    memory
);

export default swarmController;
