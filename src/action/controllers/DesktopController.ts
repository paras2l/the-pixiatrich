import { databaseManager } from '../../storage/database_manager.ts';
declare global {
  var mouse: any;
  var keyboard: any;
  var Button: any;
  var Key: any;
}

/**
 * PIXI V0 [SINGULARITY] [PIXI] Desktop Controller
 * 
 * Provides "Muscular" control over the PC's desktop.
 * Uses nut.js for hardware-level emulation.
 */
export class DesktopController {
  private isNode = typeof process !== 'undefined' && process.versions && process.versions.node !== undefined;

  constructor() {
    this.configureNutJS();
  }

  private configureNutJS() {
    // Set mouse speed (higher = faster)
    mouse.config.mouseSpeed = 1000;
  }

  /**
   * Universal Move & Click
   * X and Y should be normalized (0 to 1) or absolute pixels.
   */
  public async clickAt(x: number, y: number, button: 'left' | 'right' = 'left'): Promise<boolean> {
    if (!this.isNode) return this.relayCommand('click', { x, y, button });

    try {
      await mouse.setPosition({ x, y });
      await mouse.click(button === 'left' ? Button.LEFT : Button.RIGHT);
      console.log(`🖱️ [DESKTOP] Clicked ${button} at (${x}, ${y})`);
      return true;
    } catch (err) {
      console.error(`🖱️ [DESKTOP] Click failed:`, err);
      return false;
    }
  }

  /**
   * Native Key Injection
   */
  public async typeText(text: string): Promise<boolean> {
    if (!this.isNode) return this.relayCommand('type', { text });

    if (typeof keyboard === 'undefined') {
      console.warn('keyboard not available in this environment');
      return false;
    }

    try {
      await (keyboard as any).type(text);
      console.log(`⌨️ [DESKTOP] Typed: ${text}`);
      return true;
    } catch (err) {
      console.error(`⌨️ [DESKTOP] Typing failed:`, err);
      return false;
    }
  }

  public async pressKey(keyName: string): Promise<boolean> {
    if (!this.isNode) return this.relayCommand('press', { keyName });

    if (typeof keyboard === 'undefined' || typeof Key === 'undefined') {
      console.warn('keyboard/Key not available');
      return false;
    }

    try {
      // [PIXI V0 [SINGULARITY]] REIFIED SOVEREIGN KEY MAPPER
      const keyUpper = keyName.toUpperCase();
      const mapping: Record<string, any> = {
          'ENTER': (Key as any).Enter,
          'SPACE': (Key as any).Space,
          'TAB': (Key as any).Tab,
          'ESCAPE': (Key as any).Escape,
          'BACKSPACE': (Key as any).Backspace,
          'UP': (Key as any).Up,
          'DOWN': (Key as any).Down,
          'LEFT': (Key as any).Left,
          'RIGHT': (Key as any).Right,
          'CONTROL': (Key as any).Control,
          'SHIFT': (Key as any).Shift,
          'ALT': (Key as any).Alt
      };

      if (mapping[keyUpper]) {
          await (keyboard as any).pressKey(mapping[keyUpper]);
      } else {
          console.warn(`[DESKTOP] Key mapping unavailable for: ${keyName}. Falling back to typeText injection.`);
          await (keyboard as any).type(keyName);
      }
      return true;
    } catch (err) {
      return false;
    }
  }

  /**
   * Relay to the PC Anchor if running on the Web/Mobile.
   */
  private async relayCommand(action: string, params: any): Promise<boolean> {
    console.log(`📲 [DESKTOP:RELAY] Offloading ${action} to PC...`);
    try {
      await databaseManager.queryGlobal(`
        insert into public.neural_task_relay (domain, action, params, source_device)
        values ('desktop', '${action}', '${JSON.stringify(params)}', 'remote_nexus')
      `);
      return true;
    } catch (err) {
      console.error(`📲 [DESKTOP:RELAY] Cloud dispatch failed:`, err);
      return false;
    }
  }
}

export const desktopController = new DesktopController();
export default desktopController;

