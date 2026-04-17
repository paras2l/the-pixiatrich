// Route structured PIXI commands to the appropriate execution backend (TypeScript)

export interface CommandRoute {
  route_id: string;
  command_id: string;
  action_id: string;
  intent: string;
  subsystem: string;
  executor: string;
  device_id?: string;
  device_kind: string;
  agent_role: string;
  skill_name?: string;
  priority: number;
  requires_confirmation: boolean;
  reason: string;
  metadata: Record<string, any>;
}

export interface RoutingPlan {
  command_id: string;
  routes: CommandRoute[];
  created_at: string;
  metadata: Record<string, any>;
}

import { ParsedCommand } from './command_parser.ts';
import { CommandGuard, SovereignPermissionLevel } from './CommandGuard.ts';

export class UnifiedCommandRouter {
    /**
     * PIXI V8 - UNIFIED COMMAND ROUTER
     * 
     * Capability:
     * - Agent Dispatch: Maps terminal intents (research, trading, coding) to PIXI specialists.
     * - Device Selection: Directs actions to the local host OS.
     */
    public plan(command: ParsedCommand): RoutingPlan {
        console.log(`🧭 [PIXI_ROUTER] Drafting motor plan for Intent: ${command.primary_intent}`);
        
        const routes: CommandRoute[] = command.actions.map(action => {
            let executor = 'PIXI_RESEARCHER';
            
            // [SOVEREIGN V8] NEURAL DISPATCH MAPPING
            if (action.intent === 'trading') executor = 'PIXI_TRADER';
            if (action.intent === 'coding') executor = 'PIXI_CODER';
            if (action.intent === 'communication') executor = 'PIXI_COMMUNICATOR';

            return {
                route_id: `route_${Date.now()}`,
                command_id: command.command_id,
                action_id: action.action_id,
                intent: action.intent,
                subsystem: 'action_layer',
                executor,
                device_kind: 'host_os',
                agent_role: executor,
                priority: action.intent === 'critical' ? 10 : 1,
                requires_confirmation: action.requires_confirmation,
                reason: `Directing ${action.intent} request to specialized agent: ${executor}`,
                metadata: {}
            };
        });

        return {
            command_id: command.command_id,
            routes,
            created_at: new Date().toISOString(),
            metadata: {},
        };
    }
}

