import { EnvironmentScanner, ActivityTracker } from './Environment';
import { SystemBus } from '../event_bus';
import { ContextSnapshot } from '../contracts/domain_contracts.ts';

/**
 * [PIXI] Context Manager
 * 
 * Orchestrates periodic environmental scans and maintains latest context state.
 */
export class ContextManager {
  private scanner: EnvironmentScanner;
  private tracker: ActivityTracker;
  private sequence = 0;
  private currentContext: ContextSnapshot | null = null;
  private interval: NodeJS.Timeout | null = null;

  constructor(private bus: SystemBus, private scanInterval = 3000) {
    this.scanner = new EnvironmentScanner();
    this.tracker = new ActivityTracker();
  }

  public async start(): Promise<void> {
    if (this.interval) return;
    this.interval = setInterval(() => this.updateLoop(), this.scanInterval);
    await this.updateLoop(); // First immediate scan
  }

  public stop(): void {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  public getContext(): ContextSnapshot | null {
    return this.currentContext;
  }

  public recordAction(type: string, description: string, source?: string): void {
    this.tracker.recordAction(type, description, source);
  }

  private async updateLoop(): Promise<void> {
    try {
      const env = await this.scanner.scan();
      const activity = this.tracker.inferActivity();
      
      this.sequence++;
      const now = new Date().toISOString();

      this.currentContext = {
        timestamp: now,
        currentApplication: env.primaryApplication || 'unknown',
        activeWindowTitle: env.primaryApplication || 'unknown',
        userActivity: activity,
        inferredActivity: activity,
        timeOfDay: env.timeOfDay || 'unknown',
        systemBusy: env.systemMetrics.cpuUsage > 80,
        environment: env,
        signals: {
          sequence: this.sequence
        },
        deviceState: null
      };

      this.bus.publish({
        topic: 'context.updated',
        source: 'context_manager',
        payload: this.currentContext
      });

    } catch (error) {
      this.bus.publish({
        topic: 'system.error',
        source: 'context_manager',
        payload: { error: `Context scan failed: ${error}` }
      });
    }
  }
}

import { eventBus } from '../event_bus';
export const contextManager = new ContextManager(eventBus);
export default contextManager;
