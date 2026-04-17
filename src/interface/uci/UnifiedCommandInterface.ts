import { SovereignMemory } from '../../core/memory/SovereignMemory';
import { SkillRegistry } from '../../skills/skill_registry';
import { SystemBus } from '../../core/event_bus';
import { UnifiedCommandParser, ParsedCommand } from './CommandParser';
import { UnifiedCommandRouter, RoutingPlan } from './CommandRouter';
import { DeviceManager } from './DeviceManager';
import { UnifiedCommandExecutionEngine, ExecutionResult } from './ExecutionEngine';

/**
 * Facade that exposes parse, route, preview, and execute entry points for the Unified Command Interface.
 */
export class UnifiedCommandInterface {
  private engine: UnifiedCommandExecutionEngine;

  constructor(params: {
    memory: SovereignMemory;
    skillRegistry: SkillRegistry;
    deviceManager?: DeviceManager;
    systemBus?: SystemBus;
    orchestrator?: any;
  }) {
    const deviceManager = params.deviceManager || new DeviceManager(params.memory);
    const parser = new UnifiedCommandParser();
    const router = new UnifiedCommandRouter(deviceManager, params.skillRegistry);
    
    this.engine = new UnifiedCommandExecutionEngine(
      params.memory,
      params.skillRegistry,
      deviceManager,
      parser,
      router,
      params.systemBus,
      params.orchestrator
    );
  }

  /**
   * Parse natural language into structured actions.
   */
  public parse(text: string): ParsedCommand {
    return this.engine.getParser().parse(text);
  }

  /**
   * Create a routing plan for the command.
   */
  public route(text: string): RoutingPlan {
    const parsed = this.parse(text);
    return this.engine.getRouter().route(parsed);
  }

  /**
   * Preview the parsing and routing for a command.
   */
  public async preview(text: string): Promise<Record<string, any>> {
    return this.engine.preview(text);
  }

  /**
   * Execute a natural language command.
   */
  public async execute(text: string, metadata?: Record<string, any>): Promise<ExecutionResult> {
    return this.engine.executeText(text, metadata);
  }

  /**
   * Submit a command for execution (alias for execute).
   */
  public async submit(text: string, metadata?: Record<string, any>): Promise<ExecutionResult> {
    return this.execute(text, metadata);
  }

  /**
   * Get the underlying execution engine.
   */
  public getEngine(): UnifiedCommandExecutionEngine {
    return this.engine;
  }
}

// Extension to the engine class to allow getting the parser and router if needed
// This is used by the facade for its public methods.
declare module './ExecutionEngine' {
  interface UnifiedCommandExecutionEngine {
    getParser(): UnifiedCommandParser;
    getRouter(): UnifiedCommandRouter;
  }
}

// Adding the getters to the engine prototype for the facade
(UnifiedCommandExecutionEngine.prototype as any).getParser = function() { return this.parser; };
(UnifiedCommandExecutionEngine.prototype as any).getRouter = function() { return this.router; };
