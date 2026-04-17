import { SovereignMemory } from '../../core/memory/SovereignMemory';
import { SkillRegistry } from '../../skills/skill_registry';
import { DeviceManager } from './DeviceManager';
import { UnifiedCommandParser, ParsedCommand, CommandAction as ParsedAction } from './CommandParser';
import { UnifiedCommandRouter, RoutingPlan, CommandRoute } from './CommandRouter';
import { SystemBus } from '../../core/event_bus';

export type RouteExecutionResult = import('../../types/uci').RouteExecutionResult;


export interface ExecutionResult {
  execution_id: string;
  command_id: string;
  success: boolean;
  summary: string;
  parsed_command: any;
  routing_plan: any;
  route_results: RouteExecutionResult[];
  created_at: string;
  metadata: Record<string, any>;
}

/**
 * Executes parsed PIXI commands across skills, agents, and devices.
 */
export class UnifiedCommandExecutionEngine {
  private execution_counter: number = 0;

  constructor(
    private memory: SovereignMemory,
    private skillRegistry: SkillRegistry,
    private deviceManager: DeviceManager,
    private parser: UnifiedCommandParser,
    private router: UnifiedCommandRouter,
    private bus?: SystemBus,
    private orchestrator?: any
  ) {}

  public async executeText(text: string, metadata?: Record<string, any>): Promise<ExecutionResult> {
    const parsed = this.parser.parse(text);
    this.publish('commands.received', { text, command_id: parsed.command_id });
    return this.executeParsed(parsed, metadata);
  }

  public async executeParsed(parsed: ParsedCommand, metadata?: Record<string, any>): Promise<ExecutionResult> {
    const routingPlan = this.router.route(parsed);
    const routeResults: RouteExecutionResult[] = [];

    for (const route of routingPlan.routes) {
      const action = this.findAction(parsed, route.action_id);
      routeResults.push(await this.executeRoute(route, action, metadata || {}));
    }

    const success = routeResults.length > 0 && routeResults.every(r => r.success);
    const summary = this.buildSummary(parsed, routingPlan, routeResults);
    
    const result: ExecutionResult = {
      execution_id: this.nextId(),
      command_id: parsed.command_id,
      success,
      summary,
      parsed_command: parsed,
      routing_plan: routingPlan,
      route_results: routeResults,
      created_at: new Date().toISOString(),
      metadata: { ...(metadata || {}) }
    };

    this.recordExecution(result);
    this.publish('commands.completed', { 
      execution_id: result.execution_id, 
      command_id: result.command_id, 
      success: result.success 
    });

    return result;
  }

  public preview(text: string): { parsed_command: ParsedCommand, routing_plan: RoutingPlan } {
    const parsed = this.parser.parse(text);
    const routing_plan = this.router.route(parsed);
    return { parsed_command: parsed, routing_plan };
  }

  public handleBusMessage(message: Record<string, any>): any {
    const topic = String(message.topic || '').toLowerCase();
    const payload = message.payload || {};

    if (['commands.request', 'uci.execute', 'command.execute'].includes(topic)) {
      const text = String(payload.text || payload.command || '');
      // This is async in nature, but the bus expects a handler response if possible
      // In TS, we return the promise or the execution result if we can wait.
      return this.executeText(text, payload.metadata || {});
    }

    if (['commands.preview', 'uci.preview'].includes(topic)) {
      const text = String(payload.text || payload.command || '');
      const parsed = this.parser.parse(text);
      const routing = this.router.route(parsed);
      return { parsed_command: parsed, routing_plan: routing };
    }

    return { status: 'ignored', topic };
  }

  private async executeRoute(route: CommandRoute, action: ParsedAction, metadata: Record<string, any>): Promise<RouteExecutionResult> {
    const payload: Record<string, any> = {
      ...(action.parameters || {}),
      action_text: action.raw_text || route.reason,
      intent: route.intent,
      target: route.metadata.target,
      route_id: route.route_id,
      command_id: route.command_id,
      ...metadata
    };

    try {
      if (route.executor === 'skill' && route.skill_name) {
        const output = await this.skillRegistry.execute_skill_raw(route.skill_name, payload);
        return {
          route_id: route.route_id,
          success: true,
          executor: route.executor,
          summary: `Skill '${route.skill_name}' executed for ${route.intent}.`,
          output,
          metadata: { skill_name: route.skill_name, device_id: route.device_id }
        };
      }

      if (route.executor === 'orchestrator' && this.orchestrator) {
        return this.executeWithOrchestrator(route, action, payload);
      }

      if (route.executor === 'device') {
        return this.executeOnDevice(route, action, payload);
      }

      if (route.executor === 'api') {
        return this.executeApiRoute(route, action, payload);
      }

      // Default to orchestrator if available
      if (this.orchestrator) {
        return this.executeWithOrchestrator(route, action, payload);
      }

      return {
        route_id: route.route_id,
        success: false,
        executor: route.executor,
        summary: `No executor available for '${route.executor}'.`,
        output: null,
        metadata: {}
      };

    } catch (err: any) {
      return {
        route_id: route.route_id,
        success: false,
        executor: route.executor,
        summary: `Execution failed: ${err.message || String(err)}`,
      output: { error: err.message || String(err), metadata: { route } },
        metadata: { route }
      };
    }
  }

  private async executeWithOrchestrator(route: CommandRoute, action: ParsedAction, payload: Record<string, any>): Promise<RouteExecutionResult> {
    if (!this.orchestrator) return this.executeOnDevice(route, action, payload);

    const task = {
      task_id: `uci-${route.route_id}`,
      title: action.verb || route.intent,
      description: action.raw_text || route.reason,
      metadata: { uci_route: route, payload }
    };

    const record = await this.orchestrator.executeTask(task);
    return {
      route_id: route.route_id,
      success: record.success,
      executor: 'orchestrator',
      summary: record.summary,
      output: record.artifacts,
      metadata: { 
        agent: record.selectedAgent, 
        confidence: record.confidence, 
        reason: record.reason 
      }
    };
  }

  private executeOnDevice(route: CommandRoute, action: ParsedAction, payload: Record<string, any>): RouteExecutionResult {
    const device = route.device_id ? this.deviceManager.getDevice(route.device_id) : null;
    const output = {
        device_id: route.device_id,
      device_kind: route.device_kind,
      status: device ? 'ready' : 'queued',
      device_name: device ? device.name : undefined,
      intent: route.intent,
      payload
    };

    return {
      route_id: route.route_id,
      success: true,
      executor: 'device',
      summary: `${route.device_kind} command prepared for '${action.raw_text || route.reason}'.`,
      output,
      metadata: { device_id: route.device_id, requires_confirmation: route.requires_confirmation }
    };
  }

  private executeApiRoute(route: CommandRoute, action: ParsedAction, payload: Record<string, any>): RouteExecutionResult {
    const output = {
      endpoint: payload.endpoint_or_subject || payload.url || route.reason,
      status: 'queued',
      payload
    };

    return {
      route_id: route.route_id,
      success: true,
      executor: 'api',
      summary: `API action prepared for ${action.raw_text || route.intent}.`,
      output,
      metadata: { targetDevice: route.device_id, skill_name: route.skill_name }
    };
  }

  private findAction(parsed: ParsedCommand, action_id: string): ParsedAction {
    const action = parsed.actions.find(a => a.action_id === action_id);
    if (!action) throw new Error(`Action ${action_id} not found in parsed command.`);
    return action;
  }

  private buildSummary(parsed: ParsedCommand, plan: RoutingPlan, results: RouteExecutionResult[]): string {
    const successes = results.filter(r => r.success).length;
    const total = results.length;
    const intents = Array.from(new Set(plan.routes.map(r => r.intent))).sort().join(', ') || parsed.primary_intent;
    return `Executed ${successes}/${total} route(s) for ${intents}.`;
  }

  private recordExecution(result: ExecutionResult): void {
    if (!this.memory) return;
    this.memory.remember('telemetry:uci:last_execution', {
      execution_id: result.execution_id,
      command_id: result.command_id,
      success: result.success,
      summary: result.summary,
      created_at: result.created_at
    }, ['uci', 'execution']);
  }

  private publish(topic: string, payload: Record<string, any>): void {
    if (!this.bus) return;
    this.bus.publishEvent({
      event_type: topic,
      source: 'command_interface',
      payload,
      topic,
      tags: ['commands', 'system_bus']
    });
  }

  private nextId(): string {
    this.execution_counter++;
    return `execution-${this.execution_counter}`;
  }
}

