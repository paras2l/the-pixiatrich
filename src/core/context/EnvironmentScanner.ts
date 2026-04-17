import * as os from 'os';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export interface SystemMetrics {
  cpu_usage: number;
  memory_free_gb: number;
  memory_total_gb: number;
  load_average: number[];
  uptime: number;
}

export interface EnvironmentSnapshot {
  active_applications: string[];
  primary_application: string;
  system_time_iso: string;
  local_timezone: string;
  weekday: string;
  time_of_day: string;
  metrics: SystemMetrics;
  scan_warnings: string[];
}

/**
 * EnvironmentScanner [PIXI]
 * 
 * Capability:
 * - Real-time system monitoring.
 * - Active window/app detection (Windows Optimized).
 * - Resource pressure detection.
 */
export class EnvironmentScanner {
  constructor() {}

  /**
   * Performs a comprehensive system scan.
   */
  public async scan(): Promise<EnvironmentSnapshot> {
    const warnings: string[] = [];
    const now = new Date();

    let primaryApp = 'unknown';
    let activeApps: string[] = [];

    try {
      const { stdout } = await execAsync('powershell "Get-Process | Where-Object {$_.MainWindowTitle} | Select-Object -ExpandProperty Name"');
      activeApps = stdout.split('\r\n').filter(line => line.trim().length > 0);
      primaryApp = activeApps[0] || 'Desktop';
    } catch (e) {
      warnings.push('failed_to_scan_applications');
    }

    const metrics: SystemMetrics = {
      cpu_usage: os.loadavg()[0], // approximation for windows
      memory_free_gb: os.freemem() / (1024 ** 3),
      memory_total_gb: os.totalmem() / (1024 ** 3),
      load_average: os.loadavg(),
      uptime: os.uptime()
    };

    return {
      active_applications: activeApps,
      primary_application: primaryApp,
      system_time_iso: now.toISOString(),
      local_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      weekday: now.toLocaleDateString('en-US', { weekday: 'long' }),
      time_of_day: this.deriveTimeOfDay(now),
      metrics,
      scan_warnings: warnings
    };
  }

  private deriveTimeOfDay(date: Date): string {
    const hour = date.getHours();
    if (hour < 6) return 'late_night';
    if (hour < 12) return 'morning';
    if (hour < 17) return 'afternoon';
    if (hour < 21) return 'evening';
    return 'night';
  }
}

export const environmentScanner = new EnvironmentScanner();
export default environmentScanner;
