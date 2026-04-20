/**
 * [PIXI V0 [SINGULARITY]] INITIATIVE NEXUS — Proactive Agency
 * 
 * Capability:
 * - Monitors the Goal Queue and World State to identify proactive opportunities.
 * - Bridges the Brain's idle cycles to productive background tasks.
 * - Manages the "Proactive Trigger" registry.
 */
import { eventBus } from "../core/event_bus.ts";
import { platformBridge } from "../core/system/PlatformBridge.ts";

export class InitiativeNexus {
  public id = 'INITIATIVE_NEXUS';
  public version = '1.0';
  public status: 'listening' | 'proposing' | 'executing' = 'listening';

  private proactiveTriggers = [
    { context: 'idle', task: 'Check Market Trends', priority: 1 },
    { context: 'coding', task: 'Audit Repository Security', priority: 2 },
    { context: 'research', task: 'Cross-Reference Documentation', priority: 3 }
  ];

  constructor() {
    console.log('⚡ [PIXI:AGENCY] Initiative Nexus Reified at Depth Tier 3.');
    this.initPerceptionLink();
  }

  private initPerceptionLink(): void {
    eventBus.on('system:perception:pulse', (data: any) => {
        this.evaluateReality(data.text);
    });
  }

  private async evaluateReality(text: string): Promise<void> {
      const lower = text.toLowerCase();
      // Master Trigger Dictionary
      const triggers = ['error', 'warn', 'fail', 'goal', 'optimization', 'critical'];
      
      for (const trigger of triggers) {
          if (lower.includes(trigger)) {
              console.log(`💡 [PROACTIVE] Detected Trigger [${trigger}] in Reality.`);
              this.status = 'proposing';
              eventBus.emit('brain:proactive:mission', { 
                  trigger, 
                  context: text.substring(0, 500) 
              });
              
              // Auto-Speak if critical
              if (trigger === 'critical') {
                  platformBridge.speak("I've detected a critical system state. Standing by for sovereign intervention.");
              }
              break;
          }
      }
  }

  public async pulse(): Promise<void> {
    // 1% chance per pulse (~every 30s) for a proactive idea
    if (Math.random() > 0.99) { 
        const suggestion = this.proactiveTriggers[Math.floor(Math.random() * this.proactiveTriggers.length)];
        this.status = 'executing';
        console.log(`💡 [PROACTIVE] Initiative Nexus Automatically Executing: ${suggestion.task} (Priority: ${suggestion.priority})`);
        
        // Dispatch to Brain natively (Background Task / Self-Talking)
        eventBus.emit('brain:process', {
            text: `[Internal System Prompt]: Initiating spontaneous proactive protocol. Task: ${suggestion.task}. Execute quietly or self-talk if necessary.`,
            mode: 'proactive'
        });

        setTimeout(() => this.status = 'listening', 15000);
    }
  }

  public getStatus(): any {
    return {
      status: this.status,
      proactiveBuffer: 0,
      confidenceThreshold: 0.85
    };
  }
}

export default InitiativeNexus;
