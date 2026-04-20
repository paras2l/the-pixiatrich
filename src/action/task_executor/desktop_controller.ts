// @ts-nocheck
import { eventBus } from '../../core/event_bus.ts';
import { discoveryProtocol } from '../../agents/discovery_protocol.ts';

/**
 * PIXI V2 Desktop Controller (Phantom Hands)
 * 
 * Capability:
 * - IPC Bridge to Main Process for native automation.
 * - Human-like movement patterns delegated to Electron.
 */

export class DesktopController {
  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    // Mouse movement requests from System Bus
    eventBus.on('action:executing:mouse', async (command: string, args: any) => {
      if (command === 'move') await this.moveMouse(args.x, args.y);
      if (command === 'click') await this.clickMouse(args.button || 'left');
    });

    // Keyboard typing requests
    eventBus.on('action:executing:keyboard', async (text: string) => {
      await this.typeText(text);
    });
  }

  /**
   * Delegates mouse movement to the Main Process.
   */
  public async moveMouse(x: number, y: number): Promise<void> {
    console.log(`[HANDS:GUI] Requesting mouse move to ${x}, ${y}`);
    if ((window as any).electron) {
        (window as any).electron.ipcRenderer.send('action:desktop:control', { 
            method: 'move', 
            args: { x, y } 
        });
        eventBus.emit('action:result:mouse', 'success', { x, y });
    }
  }

  /**
   * Delegates mouse click to the Main Process.
   */
  public async clickMouse(button: 'left' | 'right' | 'middle'): Promise<void> {
    console.log(`[HANDS:GUI] Requesting ${button} click`);
    if ((window as any).electron) {
        (window as any).electron.ipcRenderer.send('action:desktop:control', { 
            method: 'click', 
            args: { button } 
        });
    }
  }

  /**
   * Moves the mouse using a humanoid Bezier path.
   * Delegated to Native Layer.
   */
  public async moveBezier(targetX: number, targetY: number): Promise<void> {
    console.log(`[ACTION:DESKTOP] Requesting natural movement to (${targetX}, ${targetY})...`);
    if ((window as any).electron) {
        (window as any).electron.ipcRenderer.send('action:desktop:control', { 
            method: 'moveBezier', 
            args: { x: targetX, y: targetY } 
        });
    }
  }

  /**
   * Types text naturally.
   */
  public async typeNaturally(text: string): Promise<void> {
    console.log(`[ACTION:DESKTOP] Requesting natural typing...`);
    if ((window as any).electron) {
        (window as any).electron.ipcRenderer.send('action:desktop:control', { 
            method: 'typeNaturally', 
            args: { text } 
        });
    }
  }

  public async click(x: number, y: number): Promise<void> {
    await this.moveBezier(x, y);
    await this.clickMouse('left');
  }

  public async executeSmartShortcut(appName: string, action: string): Promise<void> {
    console.log(`[HANDS:GUI] Resolving smart shortcut for ${appName}: ${action}`);
    
    const map = discoveryProtocol.getMap(appName);
    if (!map || !map.shortcuts[action]) {
      console.warn(`[HANDS:GUI] No shortcut map found for ${appName}:${action}. Falling back to default.`);
      return;
    }

    const keys = map.shortcuts[action];
    if ((window as any).electron) {
        (window as any).electron.ipcRenderer.send('action:desktop:control', { 
            method: 'pressShortcut', 
            args: { keys } 
        });
        eventBus.emit('action:desktop:shortcut_executed', 'desktop_controller', { appName, action }, 'medium');
    }
  }

  public async typeText(text: string): Promise<void> {
    console.log(`[HANDS:GUI] Requesting keyboard typing...`);
    if ((window as any).electron) {
        (window as any).electron.ipcRenderer.send('action:desktop:control', { 
            method: 'type', 
            args: { text } 
        });
        eventBus.emit('action:result:keyboard', 'success', { length: text.length });
    }
  }
}

export const desktopController = new DesktopController();

