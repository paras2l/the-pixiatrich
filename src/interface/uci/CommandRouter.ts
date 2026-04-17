import { SkillRegistry } from '../../skills/skill_registry';
import { CommandAction, ParsedCommand } from './CommandParser';
import { DeviceManager, DeviceProfile } from './DeviceManager';

export type CommandRoute = import('../../types/uci').CommandRoute;


export type RoutingPlan = import('../../types/uci').RoutingPlan;


/**
 * Choose the execution backend for each parsed command action.
 */
export class UnifiedCommandRouter {
  private static readonly INTENT_SUBSYSTEM: Record<string, string> = {
    system_control: 'desktop',
    automation: 'desktop',
    content_creation: 'desktop',
    web_search: 'web',
    web_browse: 'web',
    messaging: 'mobile',
    communication: 'mobile',
    api_call: 'api',
    data_fetch: 'api',
    multi_action: 'orchestrator'
  };

  private static readonly INTENT_AGENT_ROLE: Record<string, string> = {
    system_control: 'desktop-agent',
    automation: 'automation-agent',
    content_creation: 'content-agent',
    web_search: 'research-agent',
    web_browse: 'research-agent',
    messaging: 'mobile-agent',
    communication: 'mobile-agent',
    api_call: 'integration-agent',
    data_fetch: 'integration-agent',
    multi_action: 'planner-agent'
  };

  private static readonly PREFERRED_SKILLS: Record<string, string[]> = {
    web_search: ['research_snapshot', 'browser_research'],
    web_browse: ['browser_research', 'research_snapshot'],
    content_creation: ['synthesize_response', 'draft_content'],
    automation: ['automation_blueprint', 'workflow_builder'],
    api_call: ['integration_connector', 'api_proxy'],
    multi_action: ['task_planner', 'workflow_builder']
  };

  private routeCounter: number = 0;

  constructor(
    private deviceManager: DeviceManager,
    private skillRegistry?: SkillRegistry
  ) {}

  public route(parsedCommand: ParsedCommand): RoutingPlan {
    const routes = parsedCommand.actions.map(action => this.routeAction(parsedCommand, action));
    
    return {
      command_id: parsedCommand.command_id,
      routes,
      created_at: new Date().toISOString(),
      metadata: {
        primary_intent: parsedCommand.primary_intent,
        device_count: new Set(routes.map(r => r.device_id).filter(id => !!id)).size,
        action_count: routes.length
      }
    };
  }

  public routeMany(parsedCommands: ParsedCommand[]): RoutingPlan[] {
    return parsedCommands.map(c => this.route(c));
  }

  private routeAction(parsedCommand: ParsedCommand, action: CommandAction): CommandRoute {
    const subsystem = this.resolveSubsystem(action.intent, action.device_hint);
    const device = this.resolveDevice(subsystem, action);
    const skillName = this.resolveSkillName(action.intent);
    const executor = this.resolveExecutor(subsystem, skillName);
    const agentRole = UnifiedCommandRouter.INTENT_AGENT_ROLE[action.intent] || 'general-agent';
    const priority = this.getPriorityForIntent(action.intent);
    const reason = this.buildReason(action, subsystem, device, skillName);

    return {
      route_id: this.nextId(),
      command_id: parsedCommand.command_id,
      action_id: action.action_id,
      intent: action.intent,
      subsystem,
      executor,
      device_id: device?.device_id || null,
      device_kind: device?.device_kind || action.device_hint || subsystem,
      agent_role: agentRole,
      skill_name: skillName,
      priority,
      requires_confirmation: action.requires_confirmation,
      reason,
      metadata: {
        confidence: action.confidence,
        tags: [...action.tags],
        parameters: { ...action.parameters },
        target: action.target
      }
    };
  }

  private resolveSubsystem(intent: string, deviceHint: string): string {
    if (UnifiedCommandRouter.INTENT_SUBSYSTEM[intent]) {
      return UnifiedCommandRouter.INTENT_SUBSYSTEM[intent];
    }
    if (['desktop', 'mobile', 'web', 'api'].includes(deviceHint)) {
      return deviceHint;
    }
    return 'orchestrator';
  }

  private resolveDevice(subsystem: string, action: CommandAction): DeviceProfile | undefined {
    const preferredKind: any = ['desktop', 'mobile', 'web', 'api'].includes(action.device_hint) 
      ? action.device_hint 
      : subsystem;
    
    let device = this.deviceManager.getBestDevice(preferredKind);
    if (!device && subsystem !== preferredKind) {
      device = this.deviceManager.getBestDevice(subsystem);
    }
    return device;
  }

  private resolveSkillName(intent: string): string | null {
    const candidates = UnifiedCommandRouter.PREFERRED_SKILLS[intent] || [];
    if (!this.skillRegistry) {
      return candidates[0] || null;
    }

    const available = this.skillRegistry.list_skills(false);
    const availableNames = new Set(available.map(s => s.name));

    for (const candidate of candidates) {
      if (availableNames.has(candidate)) return candidate;
    }
    return candidates[0] || null;
  }

  private resolveExecutor(subsystem: string, skillName: string | null): string {
    if (skillName) return 'skill';
    if (['desktop', 'mobile', 'web', 'api'].includes(subsystem)) return 'device';
    return 'orchestrator';
  }

  private getPriorityForIntent(intent: string): number {
    if (['system_control', 'api_call'].includes(intent)) return 90;
    if (['automation', 'messaging'].includes(intent)) return 70;
    if (['web_search', 'web_browse'].includes(intent)) return 60;
    if (['content_creation', 'multi_action'].includes(intent)) return 50;
    return 40;
  }

  private buildReason(action: CommandAction, subsystem: string, device: DeviceProfile | undefined, skillName: string | null): string {
    const parts = [`intent=${action.intent}`, `subsystem=${subsystem}`];
    if (device) parts.push(`device=${device.device_id}`);
    if (skillName) parts.push(`skill=${skillName}`);
    if (action.requires_confirmation) parts.push('confirmation_required');
    return parts.join('; ');
  }

  private nextId(): string {
    this.routeCounter++;
    return `route-${this.routeCounter}`;
  }
}
