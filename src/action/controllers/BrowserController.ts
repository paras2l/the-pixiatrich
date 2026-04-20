import { databaseManager } from '../../storage/database_manager.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Browser Controller
 * 
 * Orchestrates web automation and browser-level intelligence.
 * Vision-First: Can provide screenshots for neural analysis.
 */
export class BrowserController {
  private isNode = typeof process !== 'undefined' && process.versions && process.versions.node !== undefined;
  private browser: any = null;
  private page: any = null;

  constructor() {}

  /**
   * Universal Browser Navigation
   */
  public async navigate(url: string): Promise<boolean> {
    if (!this.isNode) return this.relayCommand('navigate', { url });

    console.log(`🌐 [BROWSER] Navigating to: ${url}`);
    try {
      // Lazy load to prevent browser crashes
      const { chromium } = await import('playwright');
      if (!this.browser) {
        this.browser = await chromium.launch({ headless: false });
        const context = await this.browser.newContext();
        this.page = await context.newPage();
      }
      await this.page.goto(url, { waitUntil: 'networkidle' });
      return true;
    } catch (err) {
      console.error(`🌐 [BROWSER] Navigation failed:`, err);
      return false;
    }
  }

  /**
   * Action: Capture visual state for the Brain
   */
  public async captureScreen(): Promise<string | null> {
    if (!this.isNode) return null; // Vision is local to the actuator
    if (!this.page) return null;

    try {
      const buffer = await this.page.screenshot();
      return buffer.toString('base64');
    } catch (err) {
      return null;
    }
  }

  /**
   * Action: Interact with specific web element
   */
  public async clickElement(selector: string): Promise<boolean> {
    if (!this.isNode) return this.relayCommand('click', { selector });
    if (!this.page) return false;

    try {
      await this.page.click(selector);
      return true;
    } catch (err) {
      return false;
    }
  }

  /**
   * Symmetric Relay
   */
  private async relayCommand(action: string, params: any): Promise<boolean> {
    console.log(`📲 [BROWSER:RELAY] Offloading ${action} to PC...`);
    try {
      await databaseManager.queryGlobal(`
        insert into public.neural_task_relay (domain, action, params, source_device)
        values ('browser', '${action}', '${JSON.stringify(params)}', 'remote_nexus')
      `);
      return true;
    } catch (err) {
      return false;
    }
  }

  public async close() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      this.page = null;
    }
  }
}

export const browserController = new BrowserController();
export default browserController;

