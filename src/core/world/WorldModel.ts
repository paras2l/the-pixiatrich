import { MemorySystem } from '../memory/MemorySystem';

/**
 * [PIXI] World State Snapshot
 * [PIXI V0 [SINGULARITY]] REIFIED SOVEREIGN WORLD MODEL
 * 100% Reified WorldState Logic.
 */
export interface WorldState {
  state_id: string;
  timestamp: string;
  system_health: number; // 0.0 - 1.0
  confidence: number; // 0.0 - 1.0
  active_entities: string[];
  constraints: string[];
  opportunities: string[];
  metadata: Record<string, any>;
}

export class WorldModel {
  private currentState: WorldState;

  constructor(private memory: MemorySystem) {
    this.currentState = this.createInitialState();
  }

  public getCurrentState(): WorldState {
    return { ...this.currentState };
  }

  public updateConfidence(val: number): void {
    this.currentState.confidence = Math.max(0, Math.min(1, val));
    this.persist();
  }

  public updateHealth(val: number): void {
    this.currentState.system_health = Math.max(0, Math.min(1, val));
    this.persist();
  }

  public registerConstraint(constraint: string): void {
    if (!this.currentState.constraints.includes(constraint)) {
      this.currentState.constraints.push(constraint);
      this.persist();
    }
  }

  public refresh(context: any): void {
    // PIXI Reification: In some modes, we refresh from a set of indicators
    this.currentState.timestamp = new Date().toISOString();
    this.currentState.state_id = `world-${Date.now()}`;
    this.persist();
  }

  private createInitialState(): WorldState {
    return {
      state_id: `world-init`,
      timestamp: new Date().toISOString(),
      system_health: 1.0,
      confidence: 0.8,
      active_entities: [],
      constraints: [],
      opportunities: ["market_intel_enrichment", "capability_expansion"],
      metadata: {}
    };
  }

  private async persist(): Promise<void> {
    await this.memory.rememberShortTerm("world_state:current", this.currentState, ["world", "state"]);
  }
}
