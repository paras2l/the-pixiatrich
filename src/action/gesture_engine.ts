import { registerPlugin } from '@capacitor/core';

interface SovereignPlugin {
  dispatchGesture(options: { x: number; y: number; speed: number; multi: boolean }): Promise<void>;
  launchApp(options: { packageName: string }): Promise<void>;
}

const Sovereign = registerPlugin<SovereignPlugin>('Sovereign');

console.log('🖐️ [GESTURE] Engine ready for mobile overlay touches.');

export class GestureEngine {
  private speedMultiplier = 1.0; 
  private enableMultiTouch = true;

  async setSpeed(speed: number) {
    this.speedMultiplier = speed;
  }

  async setMultiTouch(count: number) {
    this.enableMultiTouch = count > 1;
    console.log(`✋ [GESTURE] Multi-touch support: ${this.enableMultiTouch}`);
  }

  async simulateTouch(x: number, y: number, type: 'tap' | 'swipe' | 'multi' = 'tap', duration?: number) {
    console.log(`👆 [GESTURE] Native ${type} at (${x}, ${y})`);
    try {
      await Sovereign.dispatchGesture({
        x,
        y,
        speed: this.speedMultiplier,
        multi: type === 'multi' || this.enableMultiTouch
      });
    } catch (e) {
      console.error('❌ [GESTURE] Native simulation failed:', e);
    }
  }

  async openApp(packageName: string) {
    console.log(`📱 [GESTURE] Requesting native launch: ${packageName}`);
    try {
      await Sovereign.launchApp({ packageName });
    } catch (e) {
      console.error('❌ [GESTURE] App launch failed:', e);
    }
  }
}

export const gestureEngine = new GestureEngine();
export default gestureEngine;

