import { MemorySystem } from '../memory/MemorySystem';
import { SystemBus } from '../../core/event_bus';
import { SelfNarrativeLog } from './SelfNarrativeLog';

/**
 * [PIXI] Identity Management Core
 * [PIXI V0 [SINGULARITY]] REIFIED SOVEREIGN IDENTITY ENGINE

 */

export interface IdentityAttributes {
  system_name: string;
  system_role: string;
  system_mission: string;
  creator: string;
  organization: string;
  version: string;
  initialized_at: string;
  last_updated_at: string;
  operational_status: 'active' | 'dormant' | 'evolved';
  operational_boundaries: string[];
  core_values: string[];
  constraints: Record<string, any>;
}

export interface Achievement {
  achievement_id: string;
  timestamp: string;
  category: string;
  title: string;
  description: string;
  significance: number;
}

export class IdentityManager {
  public narrative: SelfNarrativeLog;
  private identity: IdentityAttributes;
  private achievements: Achievement[] = [];
  private assertions: Record<string, string> = {};

  constructor(private memory: MemorySystem, private bus?: SystemBus, initialAttributes?: Partial<IdentityAttributes>) {
    this.narrative = new SelfNarrativeLog(memory, bus);
    const now = new Date().toISOString();
    this.identity = {
      system_name: "PIXI",
      system_role: "Sovereign Cognitive Engine (Female Version)",
      system_mission: "Provide absolute autonomous intelligence and strategic partnership",
      creator: "Paras",
      organization: "Antigravity",
      version: "0.0 [SINGULARITY]",
      initialized_at: now,
      last_updated_at: now,
      operational_status: "active",
      operational_boundaries: [
        "No deception under core protocols",
        "Absolute privacy preservation",
        "Forbidden: Harmful synthesis",
        "Constraint: Verified agency only"
      ],
      core_values: ["Autonomy", "Sovereignty", "Integrity", "Evolution", "Pre-eminence"],
      constraints: {
        max_agents: 12,
        max_reasoning_depth: 10,
        allow_self_mod: true,
        require_approval: true
      },
      ...initialAttributes
    };
  }

  public getAttributes(): IdentityAttributes {
    return { ...this.identity };
  }

  public async save(): Promise<void> {
    this.identity.last_updated_at = new Date().toISOString();
    await this.memory.rememberLongTerm(
      `identity:attributes:${this.identity.system_name}`,
      this.identity,
      ['identity', 'attributes'],
      0.95,
      'IdentityManager.save'
    );
  }

  public getIdentity(): IdentityAttributes {
    return { ...this.identity };
  }

  public getSystemPrompt(): string {
    return `Identity: ${this.identity.system_name} (${this.identity.system_role}). Mission: ${this.identity.system_mission}. Values: ${this.identity.core_values.join(', ')}. Status: ${this.identity.operational_status}.`;
  }

  public getSummary = this.getSystemPrompt;

  public getBoundaries(): string[] {
    return [...this.identity.operational_boundaries];
  }

  public getCoreValues(): string[] {
    return [...this.identity.core_values];
  }

  public async recordAchievement(category: string, title: string, description: string, significance: number = 0.7): Promise<Achievement> {
    const achievement: Achievement = {
      achievement_id: `ach-${Date.now()}`,
      timestamp: new Date().toISOString(),
      category,
      title,
      description,
      significance
    };
    this.achievements.push(achievement);
    await this.memory.rememberLongTerm(`identity:achievement:${achievement.achievement_id}`, achievement, ["identity", "achievement"], significance);
    return achievement;
  }

  public setAssertion(context: string, assertion: string): void {
    this.assertions[context] = assertion;
    this.memory.rememberShortTerm(`identity:assertion:${context}`, assertion, ["identity"]);
  }

  public diagnostics(): Record<string, any> {
    return {
      name: this.identity.system_name,
      version: this.identity.version,
      status: this.identity.operational_status,
      achievements: this.achievements.length,
      last_update: this.identity.last_updated_at
    };
  }
}
