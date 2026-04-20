// @ts-nocheck
import { eventBus } from '../core/event_bus.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Logging System
 * 
 * Capability:
 * - Cognitive Audit Trail (Thoughts & Reasons)
 * - Muscular Telemetry (Actions & Results)
 * - Local Log Persistence & Rotation
 */

export type LogLevel = 'info' | 'warn' | 'error' | 'trace' | 'thought' | 'action';

export interface LogEntry {
  level: LogLevel;
  module: string;
  message: string;
  data?: any;
  timestamp: number;
}

class PIXILogger {
  private logs: LogEntry[] = [];
  private maxLogs = 5000;

  constructor() {
    this.attachListeners();
  }

  /**
   * Automatically captures events from across the system.
   */
  private attachListeners(): void {
    // 1. Capture Thoughts
    eventBus.on('cognition:thought', (data) => {
      this.log('thought', 'Cognition', `Processed thought: ${data.thought}`, data);
    });

    // 2. Capture Actions
    eventBus.on('action:executed', (data) => {
      this.log('action', 'ActionHub', `Executed action: ${data.action}`, data);
    });

    // 3. Capture Security Alerts
    eventBus.on('security:alert', (data) => {
      this.log('warn', 'Security', `Alert: ${data.message}`, data);
    });
  }

  /**
   * Records a manual log entry.
   */
  public log(level: LogLevel, module: string, message: string, data?: any): void {
    const entry: LogEntry = {
      level,
      module,
      message,
      data,
      timestamp: Date.now()
    };

    this.logs.push(entry);
    
    // Console output with semantic coloring (reifieded here, useful for terminal)
    const prefix = `[${new Date(entry.timestamp).toISOString()}] [${level.toUpperCase()}] [${module}]`;
    console.log(`${prefix} ${message}`);

    if (this.logs.length > this.maxLogs) this.logs.shift();
  }

  /**
   * Exports the audit trail for debugging.
   */
  public getAuditTrail(): LogEntry[] {
    return this.logs;
  }
}

export const logger = new PIXILogger();
export default logger;

