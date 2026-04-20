import { databaseManager } from '../../storage/database_manager.ts';
import { Capacitor } from '@capacitor/core';
import { mobilePersistence } from '../../core/mobile_persistence.ts';
import { eventBus } from '../../core/event_bus.ts';
import { notificationEngine } from '../../core/integration/NotificationEngine.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Universal Platform Adapter
 * 
 * Capability:
 * - Cross-device App Launching (Local & Relay).
 * - High-fidelity System Metrics.
 * - Safety-critical Emergency Stop.
 */

export interface LaunchResult {
  success: boolean;
  platform: string;
  message: string;
  strategy: 'native' | 'relay';
}

export interface SystemMetrics {
  cpu_percent: number;
  memory_percent: number;
  platform: string;
  boot_time: number;
  timestamp: number;
}

export class PlatformAdapter {
  private isEmergencyStop = false;
  private isNode = typeof process !== 'undefined' && process.versions && process.versions.node !== undefined;
  private currentPlatform = 'unknown';
  private telemetryInterval: any = null;

  constructor() {
    this.detectPlatform();
    mobilePersistence; // Init persistence
    this.startTelemetry(1000); // Default to 1s as per sovereign requirement
  }

  private detectPlatform() {
    if (Capacitor.isNativePlatform()) {
      this.currentPlatform = Capacitor.getPlatform();
    } else if (this.isNode) {
      this.currentPlatform = process.platform === 'win32' ? 'windows' : 'linux';
    } else {
      this.currentPlatform = 'web';
    }
  }

  /**
   * Universal Telemetry Loop (Pulse)
   */
  public startTelemetry(intervalMs: number = 1000) {
    if (this.telemetryInterval) clearInterval(this.telemetryInterval);
    
    console.log(`📡 [PLATFORM] Pulse established at ${intervalMs}ms interval.`);
    this.telemetryInterval = setInterval(async () => {
      const metrics = await this.getMetrics();
      eventBus.emit('platform:telemetry', metrics);
    }, intervalMs);
  }

  public stopTelemetry() {
    if (this.telemetryInterval) {
      clearInterval(this.telemetryInterval);
      this.telemetryInterval = null;
    }
  }

  /**
   * Launch application or task on the target platform.
   */
  public async launchApp(appName: string, targetPlatform?: string): Promise<LaunchResult> {
    if (this.isEmergencyStop) {
      return { success: false, platform: 'any', message: 'Automation locked by Emergency Stop', strategy: 'native' };
    }

    const target = targetPlatform || this.currentPlatform;

    // 1. Local Execution (PC Anchor)
    if (this.isNode && target === this.currentPlatform) {
      return this.executeNativeLaunch(appName);
    }

    // 2. Cloud Relay (Mobile / Foreign PC)
    return this.executeRelayLaunch(appName, target);
  }

  private async executeNativeLaunch(appName: string): Promise<LaunchResult> {
    if (this.currentPlatform === 'windows') {
      try {
        const { exec } = await import('child_process');
        return new Promise((resolve) => {
            exec(`start ${appName}`, (err: Error | null) => {
              if (err) resolve({ success: false, platform: 'windows', message: err.message, strategy: 'native' });
              else resolve({ success: true, platform: 'windows', message: `Launched ${appName}`, strategy: 'native' });
          });
        });
      } catch (err) {
        return { success: false, platform: 'windows', message: String(err), strategy: 'native' };
      }
    }
    return { success: false, platform: this.currentPlatform, message: 'Native launch not implemented for this OS', strategy: 'native' };
  }

  private async executeRelayLaunch(appName: string, target: string): Promise<LaunchResult> {
    console.log(`🚀 [PLATFORM:RELAY] Offloading launch for ${appName} to ${target}...`);
    try {
      await databaseManager.queryGlobal(`
        insert into public.neural_task_relay (domain, action, params, source_device)
        values ('app', 'launch', '${JSON.stringify({ appName, target })}', 'remote_nexus')
      `);
      return { success: true, platform: target, message: 'Relay task submitted', strategy: 'relay' };
    } catch (err) {
      return { success: false, platform: target, message: `Relay failed: ${err}`, strategy: 'relay' };
    }
  }

  /**
   * Universal System Metrics
   */
  public async getMetrics(): Promise<SystemMetrics> {
    if (this.isNode) {
      const os = await import('os');
      const cpus = os.cpus();
      const load = os.loadavg();
      // Simple CPU calc: 1m load / core count
      const cpu_percent = Math.min(100, (load[0] / cpus.length) * 100);
      const totalMem = os.totalmem();
      const freeMem = os.freemem();
      const memory_percent = ((totalMem - freeMem) / totalMem) * 100;

      return {
        cpu_percent: Math.round(cpu_percent),
        memory_percent: Math.round(memory_percent),
        platform: this.currentPlatform,
        boot_time: Date.now() - os.uptime() * 1000,
        timestamp: Date.now()
      };
    }

    // [PIXI V0 [SINGULARITY]] REIFIED CLOUD HANDOFF
    return {
      cpu_percent: 1, // Base neural idling
      memory_percent: 0,
      platform: 'web',
      boot_time: 0,
      timestamp: Date.now()
    };
  }

  public triggerEmergencyStop() {
    this.isEmergencyStop = true;
    console.warn('🚨 [PLATFORM:CRITICAL] EMERGENCY STOP ACTIVATED.');
    
    eventBus.emit('system:emergency_stop', { timestamp: Date.now() });
    notificationEngine.notify(
      'EMERGENCY STOP',
      'Autonomous automation has been locked for safety.',
      'critical'
    );
  }

  public clearEmergencyStop() {
    this.isEmergencyStop = false;
    console.log('✅ [PLATFORM:INFO] Emergency stop cleared.');
    eventBus.emit('system:security:info', { message: 'Emergency stop cleared by authority.' });
  }

  public getStatus() {
    return {
      emergency: this.isEmergencyStop,
      platform: this.currentPlatform,
      isNode: this.isNode,
      telemetryActive: !!this.telemetryInterval
    };
  }
}


export const platformAdapter = new PlatformAdapter();
export default platformAdapter;


