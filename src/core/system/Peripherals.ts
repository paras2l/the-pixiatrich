/**
 * [PIXI] Notification System
 * 
 * Manages system-to-user alerts and internal event notifications.
 */
export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'critical';
  title: string;
  message: string;
  timestamp: string;
  persistent: boolean;
}

export class NotificationSystem {
  private history: Notification[] = [];
  private readonly LIMIT = 50;

  constructor(private bus: any) {
    this.bus.subscribe('*', (msg: any) => this.processInternalMessage(msg));
  }

  public notify(type: Notification['type'], title: string, message: string, persistent = false): void {
    const notification: Notification = {
      id: Math.random().toString(36).substring(7),
      type,
      title,
      message,
      timestamp: new Date().toISOString(),
      persistent
    };

    this.history.push(notification);
    if (this.history.length > this.LIMIT) this.history.shift();

    console.log(`[NOTIFY] ${type.toUpperCase()}: ${title} - ${message}`);
    this.bus.publish({ topic: 'ui.notification', source: 'notification_system', payload: notification });
  }

  private processInternalMessage(msg: any): void {
    if (msg.topic === 'system.error') {
      this.notify('error', 'System Error', msg.payload.error);
    } else if (msg.topic === 'brain_loop.cycle_completed' && msg.payload.notes?.length > 0) {
      this.notify('info', 'Cognitive Insight', msg.payload.notes[0]);
    }
  }
}

/**
 * [PIXI] Extension System
 * 
 * Future-proof core for managing dynamic plugins and system extensions.
 */
export interface Extension {
  id: string;
  name: string;
  version: string;
  enabled: boolean;
}

export class ExtensionSystem {
  private extensions: Map<string, Extension> = new Map();

  public register(ext: Extension): void {
    this.extensions.set(ext.id, ext);
    console.log(`[EXT] Registered: ${ext.name} v${ext.version}`);
  }

  public enable(id: string): boolean {
    const ext = this.extensions.get(id);
    if (ext) {
      ext.enabled = true;
      return true;
    }
    return false;
  }

  public list(): Extension[] {
    return Array.from(this.extensions.values());
  }
}
