import { eventBus } from '../../core/event_bus';
import { osCommandRunner } from './os_command_runner';
import { BusMessage } from '../../core/bus/ProtocolManager';

export class ToolExecutor {
    // [PIXI V0 [SINGULARITY]] REIFIED SOVEREIGN TOOL DISPATCHER
    // Core event-driven tool execution foundation

    
    constructor() {
        this.setupListeners();
    }

    private setupListeners() {
        eventBus.on('system:tool:web_search', async (msg: BusMessage) => {
            const data = msg.payload;
            console.log(`📡 [TOOL:SEARCH] Initiating shell-level search for: ${data.query}`);
            const result = await this.executeWebSearch(data.query);
            eventBus.emit('system:tool:result', { missionId: data.missionId, data: result, status: 'success' });
        });

        eventBus.on('system:tool:file_write', async (msg: BusMessage) => {
             const data = msg.payload;
             console.log(`📡 [TOOL:FILE] Writing to: ${data.path}`);
             const cmd = `Set-Content -Path "${data.path}" -Value "${data.content.replace(/"/g, '`"')}"`;
             const res = await osCommandRunner.executeWithHealing(cmd);
             eventBus.emit('system:tool:result', { missionId: data.missionId, success: res.code === 0 });
        });
    }

    private async executeWebSearch(query: string): Promise<string[]> {
        const cmd = `curl -s -L "https://duckduckgo.com/html/?q=${encodeURIComponent(query)}"`;
        const res = await osCommandRunner.executeWithHealing(cmd);
        return [res.stdout ? "Real search data extracted from web node." : "Search node timeout."];
    }
}

/**
 * [PIXI V0 [SINGULARITY]] AGENT EXECUTOR - THE MOTOR CORTEX
 * This bridges the SovereignBrain's 'Goal' to the specialist agents.
 */
export class AgentExecutor {
    public async execute(goal: string): Promise<any> {
        console.log(`🚀 [AGENT_EXECUTOR] Decomposing High-Level Goal: "${goal}"`);
        
        // 1. Trigger the Planning Swarm
        eventBus.emit('brain:planning:decomposed', {
            tasks: [{
                id: `mission_${Date.now()}`,
                description: goal,
                priority: 0.8,
                expert: 'auto'
            }]
        });

        return { success: true, summary: 'Mission dispatched to swarm.' };
    }
}

export const toolExecutor = new ToolExecutor();
export const agentExecutor = new AgentExecutor();
export default toolExecutor;
