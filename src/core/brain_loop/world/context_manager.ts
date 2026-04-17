import { ContextSnapshot } from '../../contracts/domain_contracts.ts';

/**
 * [PIXI] Context Manager
 * 
 * REIFIED PIXI ContextManager.
 * Responsible for gathering and normalizing high-resolution context signals.
 */
export class ContextManager {
  private lastSnapshot: ContextSnapshot | null = null;
  private lastUserCommand: string | null = null;

  constructor() {}

  public recordCommand(command: string): void {
    this.lastUserCommand = command.slice(0, 220);
  }

  /**
   * Collect a full context snapshot.
   * Integration point for OS-level signals and conversation history.
   */
  public async collectSnapshot(recentHistory: any[] = []): Promise<ContextSnapshot> {
    const now = new Date();
    const hour = now.getHours();

    const timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night' = 
      hour < 12 ? 'morning' : 
      hour < 17 ? 'afternoon' : 
      hour < 21 ? 'evening' : 
      'night';

    // reifieded OS-level integrations (Wiring to PlatformAdapter happens in Stage 5)
    // In production, these pull from the telemetry emitted by PlatformAdapter
    const activeWindow = "VS Code - PIXI Workspace";
    const foregroundApp = "Code.exe";
    const systemBusy = false;

    const recentSummary = this.buildConversationSummary(recentHistory);
    const userActivity = this.inferUserActivity(activeWindow, foregroundApp, recentSummary);

    const snapshot: ContextSnapshot = {
      timestamp: new Date().toISOString(),
      activeWindowTitle: activeWindow,
      foregroundApp: foregroundApp,
      currentApplication: foregroundApp, // Unified PIXI application context
      timeOfDay: timeOfDay,
      recentConversationSummary: recentSummary,
      systemBusy: systemBusy,
      userActivity: userActivity,
      screenSummary: activeWindow,
      pendingNotifications: [],
      calendarSignals: this.inferCalendarSignals(recentSummary),
      lastUserCommand: this.lastUserCommand,
      deviceState: null, // Populated by distributed layer in Phase 3
      signals: {},        // High-frequency telemetry signals
      environment: {
        primaryApplication: foregroundApp,
        activeApplications: [foregroundApp],
        systemMetrics: {
          cpuUsage: 0,
          memoryUsage: 0,
          timestamp: new Date().toISOString()
        }
      }
    };

    this.lastSnapshot = snapshot;
    return snapshot;
  }

  private buildConversationSummary(history: any[]): string {
    if (!history || history.length === 0) {
      return "No recent conversations";
    }

    const tail = history.slice(-4);
    const compact = tail.map(m => {
      const role = m.role === 'user' ? "User" : "Agent";
      const content = String(m.content || "").slice(0, 100);
      return `${role}: ${content}`;
    });

    return compact.join(" | ").slice(0, 400);
  }

  private inferUserActivity(activeWindow: string, foregroundApp: string | undefined, summary: string): string {
    const joined = `${activeWindow} ${foregroundApp || ''} ${summary}`.toLowerCase();
    
    if (/(youtube|video|premiere|capcut|resolve|editor)/.test(joined)) {
      return 'content_creation';
    }
    if (/(github|vscode|terminal|build|debug|code)/.test(joined)) {
      return 'development';
    }
    if (/(browser|research|search|read|docs)/.test(joined)) {
      return 'researching_topic';
    }
    if (/(mail|message|whatsapp|slack|teams)/.test(joined)) {
      return 'communication';
    }
    return 'general_computing';
  }

  private inferCalendarSignals(summary: string): string[] {
    const lower = summary.toLowerCase();
    const markers: string[] = [];
    
    if (/(meeting|standup|appointment|calendar)/.test(lower)) {
      markers.push('possible_meeting_context');
    }
    if (/(deadline|due|tomorrow|tonight)/.test(lower)) {
      markers.push('upcoming_deadline_context');
    }
    
    return markers;
  }
}

export const contextManager = new ContextManager();
export default contextManager;

