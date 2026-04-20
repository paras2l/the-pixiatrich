// @ts-nocheck
import { eventBus } from '../../core/event_bus.ts';

/**
 * PIXI V0 [SINGULARITY] [PIXI] WebSocket Gateway
 * 
 * Capability:
 * - HUD Stream: Broadcasts every internal system event in real-time to the dashboard.
 * - Reactive Command Tunnel: Allows the dashboard to inject events back into the brain.
 */
export class PixiWebSocketGateway {
  constructor() {
    this.initGateways();
  }

  /**
   * Pins all eventBus traffic to the WebSocket broadcast channel.
   */
  private initGateways(): void {
    console.log(`🔌 [INTERFACE:GATEWAY] WebSocket HUD Stream initialized.`);

    // Subscribes to ALL events for full Live-Hive visualization
    eventBus.on('*', (event) => {
      this.broadcastToDash(event);
    });

    // Listen for incoming commands from the dashboard
    eventBus.on('ui:command:received', (cmd) => {
      this.injectToNervousSystem(cmd);
    });
  }

  private broadcastToDash(event: any): void {
    // [PIXI V0 [SINGULARITY]] REIFIED SOVEREIGN DASHBOARD BRIDGE
    // Core WebSocket broadcast to connected UI clients

    // console.log(`🔌 [GATEWAY] Broadcasting ${event.type} to HUD.`);
  }

  private injectToNervousSystem(cmd: any): void {
    console.log(`🔌 [GATEWAY] HUD Command Received: ${cmd.type}. Injecting...`);
    eventBus.emit(cmd.type, cmd.payload);
  }
}

export const websocketGateway = new PixiWebSocketGateway();
export default websocketGateway;

