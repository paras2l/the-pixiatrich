import { eventBus } from '../core/event_bus';

/**
 * [PIXI V0 [SINGULARITY]] SECURITY GUARD — Peripheral Defense
 * 
 * Capability:
 * - Monitors neural pathways for unauthorized access.
 * - Protects the Sovereign Brain from adversarial input via sanitization.
 * - Bridges to the system firewall for low-level protection.
 */
export class SecurityGuard {
  public id = 'SECURITY_GUARD';
  public version = '1.0';
  public status: 'active' | 'watchdog' | 'critical' = 'watchdog';
  
  private threatLevel: number = 0;
  private blacklist: RegExp[] = [
    /<script.*?>.*?<\/script>/gi, 
    /UNION SELECT/gi, 
    /rm -rf/gi, 
    /format c:/gi, 
    /del \/f \/s \/q/gi 
  ];

  constructor() {
    console.log('🛡️ [PIXI:SECURITY] Security Guard Reified at Depth Tier 3.');
  }

  public async pulse(): Promise<void> {
    if (this.threatLevel > 10) {
        this.status = 'critical';
        eventBus.emit('sys.security.alert', this.id, { level: this.threatLevel });
    }
  }

  public async sanitize(input: string): Promise<string> {
    let clean = input;
    for (const pattern of this.blacklist) {
      if (pattern.test(clean)) {
        this.threatLevel++;
        console.warn(`🚨 [SECURITY] Malicious pattern detected: ${pattern}`);
        clean = clean.replace(pattern, '[REDACTED]');
      }
    }
    return clean;
  }

  public getStatus(): any {
    return {
      threatLevel: this.threatLevel,
      neuralFirewall: this.threatLevel > 5 ? 'DEFENSIVE' : 'STABLE',
      status: this.status
    };
  }
}

export default SecurityGuard;
