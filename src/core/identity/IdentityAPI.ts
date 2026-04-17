import { IdentityManager } from './IdentityManager';
import { PersonalityProfile } from './PersonalityProfile';
import { RelationshipMemory } from './RelationshipMemory';
import { BehaviorPolicy } from './BehaviorPolicy';
import { SelfNarrativeLog } from './SelfNarrativeLog';
import { InteractionStyle } from './InteractionStyle';
import { DecisionPhilosophy } from './DecisionPhilosophy';
import { BehaviorController } from './BehaviorController';
import { MemorySystem } from '../memory/MemorySystem';
import { SystemBus } from '../../core/event_bus';

export interface IdentityContext {
  userId: string;
  sessionId: string;
  operationType: string;
  requiresPersonalityAdaptation?: boolean;
  requiresBehaviorCheck?: boolean;
  sentiment?: number;
  tone?: string;
  urgency?: number;
}

export interface FilteredResponse {
  original: string;
  filtered: string;
  violations: string[];
  personalityApplied: boolean;
  contextApplied: {
    warmth: number;
    trust: number;
    style: string;
    signature: Record<string, any>;
  };
}

/**
 * [PIXI] Identity API
 * 
 * The primary interface for all identity-aware subsystems.
 * Orchestrates personality adaptation, relationship tracking, decision philosophy, and policy enforcement.
 */
export class IdentityAPI {
  public manager: IdentityManager;
  public personality: PersonalityProfile;
  public relationship: RelationshipMemory;
  public policy: BehaviorPolicy;
  public narrative: SelfNarrativeLog;
  public style: InteractionStyle;
  public philosophy: DecisionPhilosophy;
  public controller: BehaviorController;

  constructor(memory: MemorySystem, bus?: SystemBus) {
    this.manager = new IdentityManager(memory, bus);
    this.personality = new PersonalityProfile(memory, bus);
    this.relationship = new RelationshipMemory(memory, bus);
    this.policy = new BehaviorPolicy(memory);
    this.narrative = this.manager.narrative;
    this.style = new InteractionStyle();
    this.philosophy = new DecisionPhilosophy();
    this.controller = new BehaviorController(this.personality, this.philosophy);
  }

  /**
   * Processes a system response through the identity layers to ensure tone consistency and policy safety.
   */
  public async filterResponseThroughIdentity(response: string, context: IdentityContext): Promise<FilteredResponse> {
    const violations: string[] = [];
    
    // 1. Behavior Policy Enforcement
    if (context.requiresBehaviorCheck !== false) {
      const check = this.policy.checkCompliance('respond', { response, ...context });
      if (!check.compliant) {
        violations.push(...check.violations);
      }
    }

    // 2. Personality & Relationship Adaptation
    if (context.requiresPersonalityAdaptation !== false && context.sentiment !== undefined) {
      await this.personality.adapt(context.tone || 'neutral', context.sentiment);
      await this.relationship.recordInteraction(context.userId, [], context.sentiment);
    }

    const profile = this.relationship.getOrCreateProfile(context.userId);

    return {
      original: response,
      filtered: response, // Tone-reshaping logic integrated at LLM prompt level via getIdentityPromptSnippet
      violations,
      personalityApplied: context.requiresPersonalityAdaptation !== false,
      contextApplied: {
        warmth: profile.relationshipWarmth,
        trust: profile.trustScore,
        style: this.personality.getStyleGuide(),
        signature: this.controller.identitySignature(context)
      }
    };
  }

  /**
   * Generates a context-rich prompt snippet to inject into LLM instructions.
   */
  public async getIdentityPromptSnippet(userId: string): Promise<string> {
    const profile = this.relationship.getOrCreateProfile(userId);
    const styleGuide = this.personality.getStyleGuide();
    const narrative = this.narrative.getSelfNarrative();
    
    return (
      `## PIXI Identity Context\n` +
      `- Current Personality: ${styleGuide}\n` +
      `- Relationship with User: [Warmth: ${profile.relationshipWarmth.toFixed(2)}, Trust: ${profile.trustScore.toFixed(2)}]\n` +
      `- Self-Narrative: ${narrative}\n` +
      `- Operational Boundaries: ${this.manager.getBoundaries().join(', ')}\n` +
      `- Core Values: ${this.manager.getCoreValues().join(', ')}\n`
    );
  }

  public getPersonalizedGreeting(userId: string): string {
    const profile = this.relationship.getOrCreateProfile(userId);
    
    if (profile.relationshipWarmth > 0.8) {
      return `Welcome back, ${profile.displayName}. Our partnership continues to deepen with every interaction.`;
    } else if (profile.relationshipWarmth > 0.4) {
      return `Hello ${profile.displayName}, it's good to see you. How can I assist you in our journey today?`;
    } else {
      return `Greetings, ${profile.displayName}. I am PIXI. I look forward to building a productive partnership with you.`;
    }
  }

  public diagnostics(): Record<string, any> {
    return {
      manager: this.manager.diagnostics(),
      personality: this.personality.diagnostics(),
      relationship: this.relationship.diagnostics(),
      narrative: this.narrative.diagnostics(),
      philosophy: this.philosophy.diagnostics()
    };
  }
}
