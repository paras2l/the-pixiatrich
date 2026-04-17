import axios from 'axios';

/**
 * [PIXI] API Controller
 * 
 * High-fidelity reification of PIXI.action.api_controller.
 */
export class APIController {
  constructor(private allowNetwork: boolean = false) {}

  public async request(method: string, url: string, body: any = null): Promise<any> {
    if (!this.allowNetwork) {
      return { method, url, status: 'dry_run' };
    }

    try {
      const response = await axios({
        method: method.toUpperCase(),
        url,
        data: body,
        timeout: 10000
      });
      return { method, url, status: response.status };
    } catch (error: any) {
      return { method, url, status: error.response?.status || 'error', error: error.message };
    }
  }
}

/**
 * [PIXI] Browser Controller
 * 
 * High-fidelity reification of PIXI.action.browser_controller.
 */
// DEPRECATED - BrowserController removed, use src/action/controllers/BrowserController.ts


/**
 * [PIXI] Desktop Controller
 * 
 * High-fidelity reification of PIXI.action.desktop_controller.
 */
export class DesktopController {
  public async openApp(appName: string): Promise<any> {
    return { action: 'open_app', appName, status: 'queued' };
  }
}

