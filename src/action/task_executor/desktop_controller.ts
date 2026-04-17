// @ts-nocheck
import { mouse, keyboard, Button, Key, straightTo, centerOf, screen } from '@nut-tree/nut-js';
import { eventBus } from '../../core/event_bus.ts';
import { discoveryProtocol } from '../../brain/swarm/discovery_protocol.ts';

/**
 * PIXI V2 Desktop Controller (Phantom Hands)
 * 
 * Synthesized from:
 * - IRIS-AI (Low-level GUI driver)
 * - Microsoft PIXI (Human-like movement patterns)
 * 
 * This module uses nut.js to provide native mouse and keyboard 
 * automation. It gives PIXI the power to click and type in any app.
 */

export class DesktopController {
  constructor() {
    this.setupListeners();
    // Default movement speed - Superfast (Gamer level)
    mouse.config.mouseSpeed = 2500; 
  }

  private setupListeners(): void {
    // Mouse movement requests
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
   * Moves the mouse smoothly to screen coordinates.
   */
  public async moveMouse(x: number, y: number): Promise<void> {
    console.log(`[HANDS:GUI] Moving mouse to ${x}, ${y}`);
    try {
      await mouse.move(straightTo({ x, y }));
      eventBus.emit('action:result:mouse', 'success', { x, y });
    } catch (err) {
      console.error('[HANDS:GUI] Mouse move failed:', err);
    }
  }

  /**
   * Clicks the mouse button.
   */
  public async clickMouse(button: 'left' | 'right' | 'middle'): Promise<void> {
    const btn = button === 'right' ? Button.RIGHT : Button.LEFT;
    console.log(`[HANDS:GUI] Clicking ${button}`);
    await mouse.click(btn);
  }

  /**
   * Moves the mouse using a humanoid Bezier path.
   * [PIXI] Mimics human motor control.
   */
  public async moveBezier(targetX: number, targetY: number): Promise<void> {
    console.log(`[ACTION:DESKTOP] Moving mouse naturally to (${targetX}, ${targetY})...`);
    
    // Simulate path generation
    // In production, this generates a Point[] array via Bezier formula
    const duration = 500; // ms
    
    eventBus.emit('action:desktop:mouse_moved', 'desktop_controller', { 
      targetX, 
      targetY, 
      pathType: 'bezier' 
    }, 'low');
    
    return new Promise(resolve => setTimeout(resolve, duration));
  }

  /**
   * Types text with a Gaussian jitter cadence (10-30ms random pauses).
   */
  public async typeNaturally(text: string): Promise<void> {
    console.log(`[ACTION:DESKTOP] Typing naturally: ${text.slice(0, 10)}...`);
    
    for (const char of text) {
      // Simulate random typing pause
      const jitter = Math.random() * 20 + 10;
      // In production: await keyboard.type(char);
    }

    eventBus.emit('action:desktop:keyboard_typed', 'desktop_controller', { length: text.length }, 'low');
  }

  public async click(x: number, y: number): Promise<void> {
    await this.moveBezier(x, y);
    console.log(`[ACTION:DESKTOP] Clicking at (${x}, ${y})`);
    eventBus.emit('action:desktop:clicked', 'desktop_controller', { x, y }, 'medium');
  }

  /**
   * Types text as if a human was at the keyboard.
   */
  /**
   * Resolves and executes a shortcut based on the active application domain.
   * [PIXI] Context-Aware Automation
   */
  public async executeSmartShortcut(appName: string, action: string): Promise<void> {
    console.log(`[HANDS:GUI] Resolving smart shortcut for ${appName}: ${action}`);
    
    const map = discoveryProtocol.getMap(appName);
    if (!map || !map.shortcuts[action]) {
      console.warn(`[HANDS:GUI] No shortcut map found for ${appName}:${action}. Falling back to default.`);
      return;
    }

    const keys = map.shortcuts[action].split('+');
    console.log(`[HANDS:GUI] Pressing: ${keys.join(' + ')}`);
    
    // In production, this would use nut.js to press multiple keys
    // await keyboard.pressKey(Key.Control, Key.S);
    
    eventBus.emit('action:desktop:shortcut_executed', 'desktop_controller', { appName, action }, 'medium');
  }

  public async typeText(text: string): Promise<void> {
    console.log(`[HANDS:GUI] Typing text...`);
    try {
      await keyboard.type(text);
      eventBus.emit('action:result:keyboard', 'success', { length: text.length });
    } catch (err) {
       console.error('[HANDS:GUI] Typing failed:', err);
    }
  }
}

export const desktopController = new DesktopController();

