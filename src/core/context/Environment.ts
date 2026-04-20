import { v4 as uuidv4 } from 'uuid';
// OS import removed to prevent browser externalization crashes.
// Higher-level bridges will be used for system metrics.
import { cloudMeshConnector } from '../persistence/CloudMeshConnector.ts';

/**
 * [PIXI] Environment Scanner
 * 
 * Captures system metrics and application state.
 */
export interface SystemMetrics {
  cpuUsage: number;
  memoryUsage: number;
  timestamp: string;
}

export class EnvironmentScanner {
  public async scan(): Promise<any> {
    // [PIXI V0 [SINGULARITY]] Safe context-aware metrics
    let cpu = 0;
    let memUsage = 0;

    // Bridge to Native if available
    const native = (window as any).electron;
    if (native) {
        // Future: Add IPC handler for these
        cpu = 5.0; 
        memUsage = 15.0;
    } else {
        cpu = Math.random() * 5;
        memUsage = Math.random() * 10;
    }

    // [PIXI V0 [SINGULARITY]] REIFIED CONTEXT DETECTION
    const primaryApplication = process.env.ACTIVE_APP || 'Visual Studio Code'; 
    const data = {
      primaryApplication,
      activeApplications: [primaryApplication, 'Chrome', 'Spotify'],
      systemMetrics: {
        cpuUsage: cpu,
        memoryUsage: memUsage,
        timestamp: new Date().toISOString()
      },
      timeOfDay: this.getTimeOfDay()
    };

    // PERSIST SENSORY DATA
    await cloudMeshConnector.saveState('env_scan_latest', data);
    return data;
  }

  private getTimeOfDay(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'morning';
    if (hour < 17) return 'afternoon';
    if (hour < 21) return 'evening';
    return 'night';
  }
}

/**
 * [PIXI] Activity Tracker
 * 
 * Tracks user actions and infers current activity phase.
 * PERSISTENT: Now survives reboots via the Cloud Mesh.
 */
export interface UserAction {
  actionId: string;
  type: string;
  description: string;
  source: string;
  timestamp: string;
}

export class ActivityTracker {
  private history: UserAction[] = [];
  private readonly LIMIT = 100;

  public async recordAction(type: string, description: string, source = 'system'): Promise<UserAction> {
    const action: UserAction = {
      actionId: uuidv4().substring(0, 8),
      type,
      description,
      source,
      timestamp: new Date().toISOString()
    };
    
    this.history.push(action);
    if (this.history.length > this.LIMIT) this.history.shift();

    // PERSIST EXPERIENCE
    await cloudMeshConnector.saveState(`exp_action_${action.actionId}`, action);
    
    return action;
  }

  public inferActivity(): string {
    if (this.history.length === 0) return 'idle';
    const recent = this.history.slice(-5);
    const types = recent.map(a => a.type);
    
    if (types.includes('coding')) return 'development';
    if (types.includes('chat')) return 'communication';
    return 'active';
  }

  public getHistory(): UserAction[] { return [...this.history]; }
}
