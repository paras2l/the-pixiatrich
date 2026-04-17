import { eventBus } from '../event_bus.ts';

export type NotificationPriority = 'low' | 'normal' | 'high' | 'critical';

export interface PixiNotification {
  id: string;
  title: string;
  body: string;
  priority: NotificationPriority;
  timestamp: number;
  read: boolean;
  metadata: Record<string, any>;
}

/**
 * [PIXI] Notification Engine
 * 
 * Ported from notification_core.py.
 * Manages system feedback, user alerts, and mission status updates.
 */
export class NotificationEngine {
  private history: PixiNotification[] = [];
  private unreadCount: number = 0;
  private readonly MAX_HISTORY = 200;

  /**
   * Triggers a system-wide notification.
   */
  public notify(title: string, body: string, priority: NotificationPriority = 'normal', metadata: Record<string, any> = {}): string {
    const id = `notif_${Date.now()}`;
    const notification: PixiNotification = {
      id,
      title,
      body,
      priority,
      timestamp: Date.now(),
      read: false,
      metadata
    };

    this.history.push(notification);
    this.unreadCount++;

    // Limit history as per legacy patterns
    if (this.history.length > this.MAX_HISTORY) {
      const removed = this.history.shift();
      if (removed && !removed.read) {
        this.unreadCount = Math.max(0, this.unreadCount - 1);
      }
    }

    console.log(`[NOTIFICATION] (${priority.toUpperCase()}) ${title}: ${body}`);

    // Emit event for UI consumption
    eventBus.emit('system:notification:new', notification);

    return id;
  }

  public markAsRead(notificationId: string): void {
    const notification = this.history.find(n => n.id === notificationId);
    if (notification && !notification.read) {
      notification.read = true;
      this.unreadCount = Math.max(0, this.unreadCount - 1);
      eventBus.emit('system:notification:updated', { id: notificationId, read: true });
    }
  }

  public getUnread(): PixiNotification[] {
    return this.history.filter(n => !n.read);
  }

  public getHistory(): PixiNotification[] {
    return [...this.history];
  }

  public getUnreadCount(): number {
    return this.unreadCount;
  }

  public clearAll(): void {
    this.history = [];
    this.unreadCount = 0;
    eventBus.emit('system:notification:cleared', {});
  }
}

export const notificationEngine = new NotificationEngine();
export default notificationEngine;
