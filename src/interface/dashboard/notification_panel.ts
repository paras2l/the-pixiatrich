// @ts-nocheck
import { eventBus } from '../../core/event_bus.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] Notification Panel (Alert Controller)
 * 
 * Capability:
 * - Silent Event Buffer: Queues system updates without interrupting the user.
 * - High-Risk Interrupter: Only triggers UI "Pop" alerts for critical approvals or alerts.
 */
export class PixiNotificationPanel {
  private notificationQueue: any[] = [];
  private highRiskCooldown: boolean = false;

  constructor() {
    this.setupListeners();
  }

  private setupListeners(): void {
    // Listen for ALL system alerts but filter them
    eventBus.on('system:alert', (alert) => {
      this.handleIncomingAlert(alert);
    });

    eventBus.on('execution:approval:pending', (data) => {
      this.triggerHighRiskAlert(data);
    });
  }

  /**
   * Decides whether to silently queue or loudly alert the user.
   */
  public handleIncomingAlert(alert: any): void {
    if (alert.priority === 'critical' || alert.type === 'security_breach') {
      this.triggerHighRiskAlert(alert);
    } else {
      console.log(`🔕 [INTERFACE:NOTIFY] Silently queuing alert: ${alert.type}`);
      this.notificationQueue.push({ ...alert, t: Date.now() });
      if (this.notificationQueue.length > 50) this.notificationQueue.shift();
    }
  }

  /**
   * Forces a UI interruption for high-risk system states.
   */
  public triggerHighRiskAlert(data: any): void {
    if (this.highRiskCooldown) return;
    
    console.warn(`🚨 [INTERFACE:NOTIFY] HIGH-RISK INTERRUPT: ${data.reason || data.goal}`);
    eventBus.emit('interface:ui:popup', data);

    // Prevent notification spam
    this.highRiskCooldown = true;
    setTimeout(() => { this.highRiskCooldown = false; }, 5000);
  }

  public getUnreadCount(): number {
    return this.notificationQueue.length;
  }
}

export const notificationPanel = new PixiNotificationPanel();
export default notificationPanel;

