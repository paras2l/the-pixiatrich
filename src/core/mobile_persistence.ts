import { Capacitor, registerPlugin } from '@capacitor/core';
import { eventBus } from './event_bus.ts';

interface SovereignPlugin {
  dispatchGesture(options: { x: number; y: number; speed: number; multi: boolean }): Promise<void>;
  launchApp(options: { packageName: string }): Promise<void>;
  requestBatteryOptimization(): Promise<void>;
  toggleKeepAwake(options: { enable: boolean }): Promise<void>;
}

/**
 * PIXI Mobile Persistence - 24/7 Sovereign Runtime
 * Handles native bridge calls for 24/7 engagement.
 */
export class MobilePersistence {
  private isMobile = false;
  private isPersistent = false;

  constructor() {
    this.init();
  }

  private async init() {
    if (Capacitor.isNativePlatform()) {
      this.isMobile = true;
      console.log('📱 [MOBILE_PERSIST] Native mobile platform detected.');
      await this.requestPersistence();
      
      // KeepAwake natively via Sovereign Plugin
      try {
        const Sovereign = getSovereignPlugin();
        await Sovereign.toggleKeepAwake({ enable: true });
        console.log('💡 [PERSIST] Screen keep-awake engaged.');
      } catch (e) {
        console.warn('💡 [PERSIST] Keep-awake failed:', e);
      }
    }
  }

  private async requestPersistence() {
    if (!this.isMobile) return;
    
    try {
      console.log('🔋 [PERSIST] Requesting battery optimization ignore...');
      const Sovereign = getSovereignPlugin();
      await Sovereign.requestBatteryOptimization();
      eventBus.emit('mobile:persistence:requested', { success: true });
    } catch (e) {
      console.warn('🔋 [PERSIST] Battery request failed:', e);
    }
  }

  public async startForegroundService() {
    // Accessibility Service is already effectively a foreground service.
    // We signal persistence status here.
    this.isPersistent = true;
    console.log('🛡️ [PERSIST] Sovereign persistent runtime engaged.');
  }

  public getStatus() {
    return {
      isMobile: this.isMobile,
      isPersistent: this.isPersistent,
      platform: Capacitor.getPlatform()
    };
  }
}

// --- LAZY INITIALIZATION ---
let _persistence: MobilePersistence | null = null;
let _sovereignPlugin: SovereignPlugin | null = null;

const getSovereignPlugin = () => {
  if (!_sovereignPlugin) {
    _sovereignPlugin = registerPlugin<SovereignPlugin>('Sovereign');
  }
  return _sovereignPlugin;
};

const getPersistence = (): MobilePersistence => {
  if (!_persistence) _persistence = new MobilePersistence();
  return _persistence;
};

/**
 * [PIXI] Mobile Persistence Proxy
 * Bypasses circular dependency loops in production bundles.
 */
export const mobilePersistence = new Proxy({} as MobilePersistence, {
  get: (_, prop) => {
    const p = getPersistence();
    const val = (p as any)[prop];
    return typeof val === 'function' ? val.bind(p) : val;
  }
});

export default mobilePersistence;
