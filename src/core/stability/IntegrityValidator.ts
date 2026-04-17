/**
 * ComponentHealth [PIXI]
 */
export interface ComponentHealth {
  name: string;
  online: boolean;
  last_heartbeat: string;
  latency_ms?: number;
  status_info?: string;
}

/**
 * IntegrityValidator [PIXI]
 * 
 * Capability:
 * - Periodically checks the heartbeat of core system components.
 * - Detects disconnected or stalled modules (Memory, Bus, Models).
 * - Identifies "Zombie" components that are registered but unresponsive.
 */
export class IntegrityValidator {
  private components: Map<string, { lastSeen: number; status: string }> = new Map();

  /**
   * Heartbeat registration from a component.
   */
  public heartbeat(name: string, status: string = 'active'): void {
    this.components.set(name, { lastSeen: Date.now(), status });
  }

  /**
   * Check the overall integrity of the registered fleet.
   */
  public checkIntegrity(criticalComponents: string[] = []): { healthy: boolean; reports: ComponentHealth[] } {
    const now = Date.now();
    const reports: ComponentHealth[] = [];
    let overallHealthy = true;

    // Check registered components
    for (const [name, info] of this.components.entries()) {
      const isOnline = (now - info.lastSeen) < 30000; // 30 second threshold
      reports.push({
        name,
        online: isOnline,
        last_heartbeat: new Date(info.lastSeen).toISOString(),
        status_info: info.status
      });
      
      if (criticalComponents.includes(name) && !isOnline) {
        overallHealthy = false;
      }
    }

    // Check for missing critical components
    for (const critical of criticalComponents) {
      if (!this.components.has(critical)) {
        overallHealthy = false;
        reports.push({
          name: critical,
          online: false,
          last_heartbeat: 'never',
          status_info: 'component_not_registered'
        });
      }
    }

    return { healthy: overallHealthy, reports };
  }

  public diagnostics(): Record<string, any> {
    return {
      registered_count: this.components.size,
      all_components: Array.from(this.components.keys())
    };
  }
}
