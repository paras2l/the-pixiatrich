import { MemorySystem, memorySystem } from '../memory/MemorySystem';
import { SystemBus, eventBus } from '../event_bus';
import { IdentityManager, IdentityAttributes } from './IdentityManager';
import { PersonalityProfile, PersonalityTraits } from './PersonalityProfile';
import { RelationshipMemory } from './RelationshipMemory';
import { DecisionPhilosophy } from './DecisionPhilosophy';
import { BehaviorController } from './BehaviorController';
import { BehaviorPolicy } from './BehaviorPolicy';
import { SelfNarrativeLog } from './SelfNarrativeLog';
import { InteractionStyle } from './InteractionStyle';
import { IdentityAPI, IdentityContext } from './IdentityAPI';
import { personaEngine, PersonaId } from './PersonaEngine';

export interface IdentityState {
  activeProfile: string;
  profileVersion: string;
  philosophyVersion: string;
  revision: number;
  lastLoadedAt: string;
  lastAppliedAt: string;
}

export interface IdentityCoreOptions {
  configPath: string;
  attributes?: Partial<IdentityAttributes>;
  personality?: Partial<PersonalityTraits>;
}

export class IdentityCore {
  public manager: IdentityManager;
  public personality: PersonalityProfile;
  public relationship: RelationshipMemory;
  public philosophy: DecisionPhilosophy;
  public controller: BehaviorController;
  public policy: BehaviorPolicy;
  public narrative: SelfNarrativeLog;
  public style: InteractionStyle;
  public api: IdentityAPI;
  public state: IdentityState;

  private memory: MemorySystem;
  private bus?: SystemBus;
  private configPath: string;

  constructor(memory: MemorySystem, bus?: SystemBus, options: IdentityCoreOptions = { configPath: './identity_config.json' }) {
    this.memory = memory;
    this.bus = bus;
    this.configPath = options.configPath;

    // Default State: Start as Pixi (Female)
    this.state = {
      activeProfile: 'PIXI',
      profileVersion: '1.0.0',
      philosophyVersion: '1.0.0',
      revision: 1,
      lastLoadedAt: new Date().toISOString(),
      lastAppliedAt: new Date().toISOString()
    };

    // Standard Components
    this.manager = new IdentityManager(memory, bus, {
      system_name: "Pixi",
      system_role: "Sovereign Cognitive Engine (Female)"
    });
    this.personality = new PersonalityProfile(memory, bus, options.personality);
    this.relationship = new RelationshipMemory(memory, bus);
    this.philosophy = new DecisionPhilosophy();
    this.controller = new BehaviorController(this.personality, this.philosophy);

    // Advanced Sovereignty Components [Parity Gap Closure]
    this.policy = new BehaviorPolicy(memory);
    this.narrative = this.manager.narrative;
    this.style = new InteractionStyle();
    
    // Final API Facade
    this.api = new IdentityAPI(memory, bus);
    this.api.manager = this.manager;
    this.api.personality = this.personality;
    this.api.relationship = this.relationship;
    this.api.policy = this.policy;
    this.api.narrative = this.narrative;
    this.api.style = this.style;
  }

  /**
   * Loads personality, philosophy, and interaction style from config.
   */
  public async loadConfiguration(): Promise<void> {
    // In a real environment, this might read from fs. 
    // For now, we interact with MemorySystem or assume file access is handled via platform layer.
    this.state.lastLoadedAt = new Date().toISOString();
    
    if (this.bus) {
      this.bus.publish({
        topic: 'identity.config_loaded',
        source: 'IdentityCore',
        payload: { profile: this.state.activeProfile, revision: this.state.revision }
      });
    }
  }

  /**
   * Primary entry point for other layers to get identity-influenced instructions.
   */
  public async getInstructions(context: IdentityContext): Promise<Record<string, any>> {
    const userId = context.userId || 'default_user';
    await this.relationship.loadUserContext(userId);
    const profile = this.relationship.getOrCreateProfile(userId);
    
    // Filter and adapt through the API facade
    const filter = await this.api.filterResponseThroughIdentity('', context);

    const traits = this.personality.getTraits();
    return {
      identitySignature: this.controller.identitySignature(),
      narrative: this.manager.narrative.getSelfNarrative(),
      styleGuide: this.personality.getStyleGuide(),
      promptPrefix: this.style.getPromptPrefix(context),
      userRelationship: {
        name: profile.displayName,
        trust: profile.trustScore,
        warmth: profile.relationshipWarmth
      },
      reasoningModifiers: this.controller.applyToReasoning({}),
      actionModifiers: this.controller.applyToAction({}),
      interactionModifiers: this.api.getPersonalizedGreeting(userId),
      policyViolations: filter.violations
    };
  }

  public async persistState(): Promise<void> {
    this.state.lastAppliedAt = new Date().toISOString();
    this.state.revision++;

    const stateBlob = { ...this.state };
    
    await this.memory.rememberShortTerm('identity:active_state', stateBlob, ['identity', 'session']);
    await this.memory.rememberLongTerm(
      `identity:state:${this.state.activeProfile}`,
      stateBlob,
      ['identity', 'continuity'],
      0.85,
      'IdentityCore.persistState'
    );

    await this.manager.save();
  }

  public async restoreState(): Promise<void> {
    const recovered = await this.memory.get('identity:active_state') as Partial<IdentityState>;
    if (recovered) {
      this.state = { ...this.state, ...recovered };
    }
  }

  public getInstructionSnippet(): string {
     return this.manager.getSummary();
  }

  public async switchPersona(id: 'PIXI' | 'PATRICK'): Promise<void> {
    if (this.state.activeProfile === id) return;

    this.state.activeProfile = id;
    const isPatrick = id === 'PATRICK';
    
    // Update Manager Attributes
    const attributes = this.manager.getIdentity();
    attributes.system_name = isPatrick ? "Patrick" : "Pixi";
    attributes.system_role = isPatrick ? "Sovereign Cognitive Engine (Male)" : "Sovereign Cognitive Engine (Female)";
    
    // Re-initialize manager (or update in-memory)
    // For this implementation, we directly update the identity object
    Object.assign(this.manager.getIdentity(), attributes);

    if (this.bus) {
      this.bus.publish({
        topic: 'identity.persona_switched',
        source: 'IdentityCore',
        payload: { persona: id, name: attributes.system_name }
      });
      
      // Also sync with the PersonaEngine singleton
      personaEngine.setPersona(id);
    }

    await this.persistState();
  }

  public diagnostics(): Record<string, any> {
    return {
      identity: this.manager.getAttributes(),
      personality: this.personality.getTraits(),
      relationshipActive: true,
      policies: this.policy !== undefined
    };
  }
}

// --- LAZY INITIALIZATION ---
let _identity: IdentityCore | null = null;
const getIdentity = (): IdentityCore => {
    if (!_identity) _identity = new IdentityCore(memorySystem, eventBus);
    return _identity;
};

/**
 * [PIXI] Identity Core Proxy
 * Manages cognitive personality and self-narrative with lazy reification.
 */
export const identityCore = new Proxy({} as IdentityCore, {
    get: (_, prop) => {
        const identity = getIdentity();
        const val = (identity as any)[prop];
        return typeof val === 'function' ? val.bind(identity) : val;
    }
});

export default identityCore;
