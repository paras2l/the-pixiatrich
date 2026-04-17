// Execution engine for the PIXI Unified Command Interface (TypeScript)

export interface RouteExecutionResult {
  route_id: string;
  success: boolean;
  executor: string;
  summary: string;
  output?: any;
  metadata: Record<string, any>;
}

export interface ExecutionResult {
  execution_id: string;
  command_id: string;
  success: boolean;
  summary: string;
  parsed_command: Record<string, any>;
  routing_plan: Record<string, any>;
  route_results: RouteExecutionResult[];
  created_at: string;
  metadata: Record<string, any>;
}

import { ParsedCommand } from './command_parser.ts';
import { RoutingPlan } from './command_router.ts';
import { OSCommandRunner } from '../action/system_control/os_command_runner.ts';
import { CommandGuard, SovereignPermissionLevel, SecurityContext } from './CommandGuard.ts';

export class ExecutionEngine {
  private osRunner = new OSCommandRunner();

  async execute(command: ParsedCommand, plan: RoutingPlan, context?: SecurityContext): Promise<ExecutionResult> {
    console.log(`🚀 [PIXI_UCI] Executing Unified Plan: ${command.command_id}`);
    
    // Default security context if none provided (Universe Standard - OPERATOR)
    const security = context || {
      authorId: 'system_root',
      permissionLevel: SovereignPermissionLevel.OPERATOR,
      sourceModule: 'PIXI_UCI_CORE'
    };

    const route_results: RouteExecutionResult[] = [];

    for (const route of plan.routes) {
        // [SOVEREIGN V8] SECURITY GATEWAY
        const validation = CommandGuard.validate(command.normalized_text, security);
        
        if (!validation.allowed) {
          console.error(`🔱 [SECURITY] Command Blocked: ${validation.reason}`);
          route_results.push({
            route_id: route.route_id,
            success: false,
            executor: route.executor,
            summary: `BLOCKED: ${validation.reason}`,
            metadata: { security_fault: true }
          });
          continue;
        }

        // [PIXI MOTOR BRIDGE] Physical Execution
        const result = await this.osRunner.executePhysical(command.normalized_text);
        
        route_results.push({
            route_id: route.route_id,
            success: result.code === 0,
            executor: route.executor,
            summary: result.code === 0 ? 'Success' : 'Execution Fault',
            output: result.stdout || result.stderr,
            metadata: { code: result.code }
        });
    }

    const success = route_results.every(r => r.success);

    return {
      execution_id: `exec_${Date.now()}`,
      command_id: command.command_id,
      success,
      summary: success ? 'UCI Sequence Succeeded' : 'UCI Sequence Encountered Faults',
      parsed_command: command as any,
      routing_plan: plan as any,
      route_results,
      created_at: new Date().toISOString(),
      metadata: {},
    };
  }
}

