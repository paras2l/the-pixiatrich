import { CommandParser, CommandRouter, ParsedCommand, CommandRoute } from './Pipeline';
import { DeviceManager } from './Intelligence';
import { SystemBus } from '../event_bus';

export interface ExecutionResult {
  executionId: string;
  commandId: string;
  success: boolean;
  summary: string;
  routes: CommandRoute[];
  timestamp: string;
}

/**
 * [PIXI] Unified Command Execution Engine
 * 
 * Orchestrates the full lifecycle of a command: Parse -> Route -> Execute.
 */
export class ExecutionEngine {
  private parser: CommandParser;
  private router: CommandRouter;
  private deviceManager: DeviceManager;

  constructor(private bus: SystemBus) {
    this.parser = new CommandParser();
    this.router = new CommandRouter();
    this.deviceManager = new DeviceManager();
  }

  public async execute(text: string): Promise<ExecutionResult> {
    const executionId = `exe-${Math.random().toString(36).substring(7)}`;
    
    // 1. Parse
    const parsed = this.parser.parse(text);
    this.bus.publish({
      topic: 'uci.command_parsed',
      source: 'execution_engine',
      payload: parsed
    });

    // 2. Route
    const routes = this.router.route(parsed);
    
    // 3. Orchestrate Execution
    // In this phase, we publish to the bus for backends (Agents/Skills) to pick up.
    for (const route of routes) {
      this.bus.publish({
        topic: `execution.target.${route.subsystem}`,
        source: 'execution_engine',
        payload: { 
          route,
          executionId,
          parameters: parsed.actions.find(a => a.actionId === route.actionId)?.parameters
        },
        priority: route.priority
      });
    }

    const result: ExecutionResult = {
      executionId,
      commandId: parsed.commandId,
      success: true,
      summary: `Dispatched ${routes.length} actions for ${parsed.primaryIntent}.`,
      routes,
      timestamp: new Date().toISOString()
    };

    this.bus.publish({
      topic: 'uci.execution_completed',
      source: 'execution_engine',
      payload: result
    });

    return result;
  }

  public getParser(): CommandParser { return this.parser; }
  public getRouter(): CommandRouter { return this.router; }
}

/**
 * [PIXI] Unified Command Interface Facade
 */
export class UnifiedCommandInterface {
  private engine: ExecutionEngine;

  constructor(bus: SystemBus) {
    this.engine = new ExecutionEngine(bus);
  }

  public async execute(text: string): Promise<ExecutionResult> {
    return this.engine.execute(text);
  }

  public async submit(text: string): Promise<ExecutionResult> {
    return this.execute(text);
  }
}
