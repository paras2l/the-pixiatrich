import { globalWorkspace } from '../context/GlobalWorkspace.ts';
import { eventBus } from '../../core/event_bus.ts';

/**
 * [HuggingGPT Pattern] THE EXPERT DISPATCHER
 * Dynamically classifies goals and assigns specialized "Expert" sub-agents.
 */
export class ExpertDispatcher {
    public id = 'PIXI_EXPERT_DISPATCHER';
    public version = '1.0.0';
    public status = 'active';
    
    private workspace = globalWorkspace;

    // Mapping intents to agent expertise [PIXI V0 [SINGULARITY] Registry Alignment]
    private expertMap: Map<string, string> = new Map([
        ['CODE', 'PIXI_CODER'],
        ['IMAGE', 'PIXI_ARTIST'],
        ['RESEARCH', 'PIXI_RESEARCHER'],
        ['TRADING', 'PIXI_TRADER'],
        ['MESSAGE', 'PIXI_COMMUNICATOR'],
        ['MATH', 'PIXI_SYMBOLIC_ENGINE']
    ]);

    public async classifyAndDispatch(goal: string) {
        const intent = this.identifyExpertise(goal);
        const agent = this.expertMap.get(intent) || 'Generalist';

        console.log(`[PIXI_DISPATCH] Goal '${goal}' identified as ${intent}. Routing to ${agent}.`);

        eventBus.emit('brain:dispatch:agent', {
            agentId: agent,
            task: goal,
            priority: 'HIGH'
        });

        // Update Workspace state with active expert
        this.workspace.state.situation.activeApp = agent;
    }

    private identifyExpertise(goal: string): string {
        const lowerGoal = goal.toLowerCase();
        
        if (lowerGoal.includes('code') || lowerGoal.includes('script') || lowerGoal.includes('python')) return 'CODE';
        if (lowerGoal.includes('draw') || lowerGoal.includes('image') || lowerGoal.includes('design')) return 'IMAGE';
        if (lowerGoal.includes('market') || lowerGoal.includes('trade') || lowerGoal.includes('stock')) return 'TRADING';
        if (lowerGoal.includes('research') || lowerGoal.includes('find') || lowerGoal.includes('search')) return 'RESEARCH';
        if (lowerGoal.includes('message') || lowerGoal.includes('whatsapp') || lowerGoal.includes('email')) return 'MESSAGE';
        if (lowerGoal.includes('solve') || lowerGoal.includes('calculate')) return 'MATH';
        
        return 'REASONING';
    }
}
