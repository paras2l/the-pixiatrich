// @ts-nocheck
import { eventBus } from '../core/event_bus.ts';
import { osCommandRunner } from './system_control/os_command_runner.ts';
import { arduinoBridge } from './system_control/ArduinoBridge.ts';
import { platformAdapter } from './automation_system/PlatformAdapter.ts';
import { desktopController } from './controllers/DesktopController.ts';
import { browserController } from './controllers/BrowserController.ts';
import { commandExecutor } from './controllers/CommandExecutor.ts';
import { apiController } from './controllers/ApiController.ts';
import { workspaceState } from '../workspace/workspace_state.ts';
import { inferenceRouter } from '../models/inference_router.ts';
import { hallucinationAuditor } from '../models/hallucination_auditor.ts';
import { riskFilter } from '../security/risk_filter.ts';
import { workflowPlanner } from '../planning/workflow_planner.ts';
import { priorityScheduler } from '../planning/priority_scheduler.ts';
import { cacheManager } from '../storage/cache_manager.ts';
import { databaseManager } from '../storage/database_manager.ts';
import { deviceStateMonitor } from '../perception/sensors/device_state_monitor.ts';
import { contextResolver } from '../nlp/context_resolver.ts';
import { textParser } from '../perception/text/text_parser.ts';
import { sandboxExecutor } from '../security/sandbox_executor.ts';
import { permissionManager } from '../security/permission_manager.ts';
import { skillLibrary } from '../memory/procedural_memory/skill_library.ts';
import { conversationTracker } from '../nlp/conversation_tracker.ts';
import { wealthLink } from '../tools/finance/wealth_link.ts';
import type { ToolResponse } from '../types/global.d.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Tool Router
 * 
 * Capability:
 * - Dynamic Negotiation: Checks system health and connectivity before routing.
 * - Semantic Translation: Normalizes raw tool outputs into high-fidelity data.
 */
export class PixiToolRouter {
  /**
   * Routes an action to the most capable system tool.
   * Negotiates based on current OS state.
   */
  public async route(domain: string, action: string, params: any): Promise<ToolResponse> {
    console.log(`🧠 [ACTION:ROUTER] Routing request: ${domain}:${action}...`);

    // 1. Dynamic Negotiation: Pre-check environmental constraints
    const state = workspaceState.getState();
    if (state.health.status === 'critical' && action !== 'system_repair') {
      throw new Error(`[ROUTER] System health critical. Refusing to execute tool: ${action}`);
    }

    try {
      let result: any;

      // 2. Execution & Dispatch: Multi-Domain Routing
      switch (domain) {
        case 'os':
          result = await commandExecutor.execute(params.command);
          break;
        case 'app':
          result = await platformAdapter.launchApp(params.appName || params.target, params.targetPlatform);
          break;
        case 'browser':
          if (action === 'navigate') result = await browserController.navigate(params.url);
          else if (action === 'click') result = await browserController.clickElement(params.selector);
          else if (action === 'vision') result = await browserController.captureScreen();
          break;
        case 'desktop':
          if (action === 'click') result = await desktopController.clickAt(params.x, params.y, params.button);
          else if (action === 'type') result = await desktopController.typeText(params.text);
          break;
        case 'web':
          if (action === 'request') result = await apiController.request(params);
          break;
        case 'model':
          if (action === 'route') result = await inferenceRouter.routeInference(params.prompt, params.options);
          else if (action === 'audit') result = await hallucinationAuditor.audit(params.logic);
          break;
        case 'security':
          if (action === 'safe_exec') result = await sandboxExecutor.executeInSandbox(params.code);
          else if (action === 'audit') result = await riskFilter.analyzeOperation(params.operation);
          else if (action === 'check_perm') result = await permissionManager.checkPermission(params.id, params.perm);
          break;
        case 'planning':
          if (action === 'swarm') result = await workflowPlanner.synthesizePlan(params.goal);
          else if (action === 'schedule') result = await priorityScheduler.schedule(params.task);
          break;
        case 'storage':
          if (action === 'cache_get') result = cacheManager.getRecentlyUsed();
          else if (action === 'db_query') result = await databaseManager.queryGlobal(params.query);
          else if (action === 'skill_get') result = skillLibrary.getSkill(params.id);
          break;
        case 'perception':
          if (action === 'vitals_sense') result = await platformAdapter.getMetrics();
          else if (action === 'context_resolve') result = await contextResolver.resolveContext(params.input);
          else if (action === 'text_parse') result = await textParser.parse(params.text);
          break;
        case 'nlp':
          if (action === 'track_conv') result = await conversationTracker.trackTurn(params.input, params.output);
          else if (action === 'set_vibe') result = conversationTracker.setVibe(params.vibe);
          break;
        case 'finance':
          if (action === 'check_wealth') result = await wealthLink.checkBalance();
          break;
        case 'hardware':
          if (action === 'signal' || action === 'control') result = await arduinoBridge.sendSignal(params.type, params.action, params.value);
          break;
        default:
          throw new Error(`[ROUTER] Unknown tool domain: ${domain}`);
      }

      // 3. Semantic Translation: Normalize the output
      return this.formatResponse(result, domain);
    } catch (err: any) {
      console.error(`🧠 [ACTION:ROUTER] Execution failed:`, err.message);
      return {
        success: false,
        data: null,
        raw: String(err),
        source: domain,
        timestamp: Date.now()
      };
    }
  }

  /**
   * Normalizes disparate tool outputs into a unified PIXI format.
   */
  private formatResponse(rawResult: any, source: string): ToolResponse {
    return {
      success: true,
      data: rawResult,
      raw: JSON.stringify(rawResult),
      source,
      timestamp: Date.now()
    };
  }
}

export const toolRouter = new PixiToolRouter();
export default toolRouter;

