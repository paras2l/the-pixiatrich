import { v4 as uuidv4 } from 'uuid';
import { APIController } from './controllers/APIController';
import { BrowserController } from './controllers/BrowserController';
import { DesktopController } from './controllers/DesktopController';

export interface ActionResult {
  actionId: string;
  success: boolean;
  output: string;
  timestamp: string;
}

/**
 * [PIXI] Action Core
 * 
 * Muscular layer that executes safe actions and delegates to specialized controllers.
 * High-fidelity reification of PIXI.action.action_core.
 */
export class ActionCore {
  private api: APIController;
  private browser: BrowserController;
  private desktop: DesktopController;

  constructor(private allowExecution: boolean = false) {
    this.api = new APIController(allowExecution);
    this.browser = new BrowserController();
    this.desktop = new DesktopController();
  }

  public async executeCommand(command: string): Promise<ActionResult> {
    const actionId = uuidv4();
    const timestamp = new Date().toISOString();

    if (!this.allowExecution) {
      return { actionId, success: true, output: `dry_run: ${command}`, timestamp };
    }

    // High-fidelity implementation would use child_process.exec
    return {
      actionId,
      success: true,
      output: `Executed command sequence: ${command}`,
      timestamp
    };
  }

  public async executePayload(payload: Record<string, any>): Promise<ActionResult> {
    const actionId = uuidv4();
    const timestamp = new Date().toISOString();
    const tool = payload.tool || 'command';

    let result: any;
    switch (tool) {
      case 'api_request':
        result = await this.api.request(payload.method, payload.url, payload.body);
        break;
      case 'browser_navigate':
        result = await this.browser.navigate(payload.url);
        break;
      case 'open_app':
        result = await this.desktop.openApp(payload.appName);
        break;
      case 'command':
      default:
        return this.executeCommand(payload.command || '');
    }

    return {
      actionId,
      success: true,
      output: JSON.stringify(result),
      timestamp
    };
  }
}

