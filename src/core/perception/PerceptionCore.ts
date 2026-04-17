import { v4 as uuidv4 } from 'uuid';
import { ContextSnapshot } from '../contracts/Domain';

export interface PerceptionRecord {
  perceptionId: string;
  timestamp: string;
  currentApplication: string;
  userActivity: string;
  timeOfDay: string;
  signals: Record<string, any>;
}

/**
 * [PIXI] Perception Core
 * 
 * Sensory layer that collects environment signals and produces context snapshots.
 */
export class PerceptionCore {
  private lastRecord?: PerceptionRecord;

  public observe(
    currentApplication: string,
    userActivity: string,
    timeOfDay: string,
    signals?: Record<string, any>
  ): ContextSnapshot {
    const observedAt = new Date().toISOString();
    const perceptionId = uuidv4();
    
    const payload = {
      ...(signals || {}),
      observedAt,
      perceptionId
    };

    const record: PerceptionRecord = {
      perceptionId,
      timestamp: observedAt,
      currentApplication,
      userActivity,
      timeOfDay,
      signals: payload
    };

    this.lastRecord = record;

    return {
      timestamp: observedAt,
      currentApplication,
      activeWindowTitle: signals?.activeWindowTitle || "Unknown Window",
      userActivity,
      timeOfDay,
      systemBusy: signals?.systemBusy || false,
      environment: {
        primaryApplication: currentApplication,
        activeApplications: [currentApplication],
        systemMetrics: {
          cpuUsage: 0,
          memoryUsage: 0,
          timestamp: observedAt
        }
      },
      signals: payload,
      deviceState: {
        localDeviceId: "PIXI-MASTER",
        localDeviceStatus: "active",
        activeDeviceCount: 1,
        totalDeviceCount: 1,
        capabilities: ["perception", "multimedia", "autonomy"]
      }
    };
  }

  public summarize(): Record<string, any> {
    if (!this.lastRecord) return { available: false };
    return {
      available: true,
      ...this.lastRecord
    };
  }

  /**
   * [PIXI] Alias Resolver
   * Maps common nicknames to absolute application targets.
   */
  public resolveAlias(alias: string): string {
    const map: Record<string, string> = {
      'wp': 'whatsapp',
      'vs': 'visual_studio_code',
      'vscode': 'visual_studio_code',
      'tg': 'telegram',
      'sp': 'spotify',
      'spot': 'spotify',
      'chr': 'chrome',
      'cmd': 'terminal'
    };
    return map[alias.toLowerCase()] || alias;
  }
}

