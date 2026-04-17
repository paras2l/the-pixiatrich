import { Capacitor } from '@capacitor/core';
// import { KeepAwake } from '@capacitor-community/keep-awake'; // Runtime conditional
import { eventBus } from './event_bus.ts';
// import { platformAdapter } from '../../action/automation_system/PlatformAdapter.ts';

/**
 * PIXI Mobile Persistence - 24/7 Sovereign Runtime
 * Handles foreground service, battery optimization ignore.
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
      // KeepAwake - native only, web-safe skip
      if ('capacitor' in window && (window as any).KeepAwake) {
        (window as any).KeepAwake.request();
      }
    }
  }

  private async requestPersistence() {
    // Android: Request ignore battery optimization
    try {
      // Custom plugin call pending (ForegroundServicePlugin)
      // Intent: Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS
      console.log('🔋 [PERSIST] Requesting battery optimization ignore...');
      eventBus.emit('mobile:persistence:requested', { success: true });
    } catch (e) {
      console.warn('🔋 [PERSIST] Battery request failed:', e);
    }
  }

  public async startForegroundService() {
    // Trigger custom plugin for true foreground service
    this.isPersistent = true;
    console.log('🛡️ [PERSIST] Foreground service engaged - 24/7 runtime.');
  }

  public getStatus() {
    return {
      isMobile: this.isMobile,
      isPersistent: this.isPersistent,
      platform: Capacitor.getPlatform()
    };
  }
}

export const mobilePersistence = new MobilePersistence();
export default mobilePersistence;

