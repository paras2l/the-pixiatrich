import { ghostBridge } from './GhostBridge.ts';
import { eventBus } from '../event_bus.ts';
import type { SovereignBrain } from '../SovereignBrain.ts';

/**
 * PIXI V15 - Neural Switchboard [SINGULARITY CORE]
 * 
 * Capability:
 * - Aggregates 40+ disparate modules into a single nervous system.
 * - Bridges legacy logic to the reified PIXI Core.
 * - HARDENED: Fault-tolerant loading with real-time telemetry.
 */
export class ModuleRegistry {
  private static async safeImport(path: string, property: string): Promise<any> {
    try {
      const mod = await import(path);
      return mod[property];
    } catch (e: any) {
      console.warn(`⚠️ [PIXI:NEURAL] Peripheral Gap Detected: ${path}. Telemetry active.`);
      eventBus.emit('sys.warning', 'module_registry', { 
        message: `Neural gap at ${path}`,
        error: e.message
      });
      return null;
    }
  }

  public static async ignite(brainInstance?: SovereignBrain): Promise<number> {
    console.log('⚡ [PIXI_CORE] Initiating Neural Switchboard ignition...');
    eventBus.emit('sys.igniting', 'module_registry', { timestamp: Date.now() });

    // --- 1. CORE COGNITION (Brain Internals) ---
    if (brainInstance) {
      ghostBridge.registerModule(brainInstance as any);
    }

    // [PIXI V15] WISDOM HYDRATION & COORDINATION
    const { WisdomLoader } = await import('../knowledge/WisdomLoader.ts');
    const { AgentLogicBible } = await import('../../brain/LogicBible_Agents.ts');
    await WisdomLoader.loadAll();
    
    ghostBridge.registerModule({ id: 'AGENT_LOGIC_BIBLE', version: '15.0', wisdom: AgentLogicBible } as any);

    // Lazy load reified core modules
    const { MemoryManager } = await import('../memory/MemoryManager.ts');
    const { AgentManager } = await import('../orchestrator/AgentManager.ts');
    const { ExpertDispatcher } = await import('../orchestrator/ExpertDispatcher.ts');
    const { WorkflowNexus } = await import('../orchestrator/WorkflowNexus.ts');
    const { AgentRegistry } = await import('../contracts/agent_protocols.ts');
    
    // Register agents into the runtime map
    AgentRegistry.register();

    ghostBridge.registerModule(new MemoryManager() as any);
    ghostBridge.registerModule(new AgentManager() as any);
    ghostBridge.registerModule(new ExpertDispatcher() as any);
    ghostBridge.registerModule(new WorkflowNexus() as any);

    // --- 3. MOTOR CORTEX ---
    const PhantomDriver = await this.safeImport('../../agents/control/PhantomDriver.ts', 'PhantomDriver');
    const GitHubAgent = await this.safeImport('../../agents/GitHubAgent.ts', 'GitHubAgent');
    const DeckGenerator = await this.safeImport('../../agents/tools/DeckGenerator.ts', 'DeckGenerator');
    
    if (PhantomDriver) ghostBridge.registerModule(new PhantomDriver() as any);
    if (GitHubAgent) ghostBridge.registerModule(new GitHubAgent() as any);
    if (DeckGenerator) ghostBridge.registerModule(new DeckGenerator() as any);
    
    // --- 2. SENSORY PERIPHERALS (The Senses) ---
    const visionHub = await this.safeImport('../../perception/vision/vision_hub.ts', 'visionHub');
    const screenAnalyzer = await this.safeImport('../../perception/screen/screen_analyzer.ts', 'screenAnalyzer');
    const sttGateway = await this.safeImport('../../perception/speech/speech_to_text.ts', 'sttGateway');
    
    if (visionHub) ghostBridge.registerModule({ id: 'VISION_HUB', version: '6.0', cycle: () => visionHub.getActiveStream() } as any);
    if (screenAnalyzer) ghostBridge.registerModule({ id: 'SCREEN_ANALYZER', version: '6.0', cycle: () => screenAnalyzer.startIrisLoop() } as any);
    if (sttGateway) ghostBridge.registerModule({ id: 'STT_GATEWAY', version: '6.0', cycle: () => sttGateway.checkWakeWord('') } as any);

    // --- 3. AGENT SWARM (The Muscle) ---
    const subAgentPool = await this.safeImport('../../agents/swarm/sub_agent_pool.ts', 'subAgentPool');
    const ActionLayer = await this.safeImport('../../agents/index.ts', 'ActionLayer');
    
    if (subAgentPool) ghostBridge.registerModule({ id: 'AGENT_SWARM', version: '7.0', cycle: () => subAgentPool.status() } as any);
    if (ActionLayer) ghostBridge.registerModule({ id: 'ACTION_LAYER', version: '7.0', cycle: () => ActionLayer.initialize() } as any);

    // --- 4. OS & APP AUTOMATION (The Body) ---
    const { LogicBible_OS } = await import('./LogicBible_OS.ts');
    const { LogicBible_Apps } = await import('../automation/app_protocols.ts');
    
    ghostBridge.registerModule({ id: 'BIBLE_OS', version: '10.0', cycle: () => LogicBible_OS.getSystemMetrics() } as any);
    ghostBridge.registerModule({ id: 'BIBLE_APPS', version: '10.0', cycle: () => LogicBible_Apps.syncWorkspaceState() } as any);

    // --- 5. INFRASTRUCTURE & SECURITY ---
    const SecurityGuard = await this.safeImport('../../security/SecurityGuard.ts', 'SecurityGuard');
    const EthicalGuardrail = await this.safeImport('../../security/EthicalGuardrail.ts', 'EthicalGuardrail');
    
    if (SecurityGuard) ghostBridge.registerModule(new SecurityGuard() as any);
    if (EthicalGuardrail) ghostBridge.registerModule(new EthicalGuardrail() as any);

    // --- 6. PROACTIVE AGENCY ---
    const InitiativeNexus = await this.safeImport('../../proactive/InitiativeNexus.ts', 'InitiativeNexus');
    const initiativeEngine = await this.safeImport('../../implants/proactivity/initiative_engine.ts', 'initiativeEngine');
    
    if (InitiativeNexus) ghostBridge.registerModule(new InitiativeNexus() as any);
    if (initiativeEngine) ghostBridge.registerModule({ id: 'INITIATIVE_ENGINE', version: '7.0', cycle: () => initiativeEngine.evaluateOpportunities() } as any);

    // --- 7. NEURAL EVOLUTION & PERSISTENCE ---
    const EvolutionEngine = await this.safeImport('./EvolutionEngine.ts', 'EvolutionEngine');
    const SovereignWallet = await this.safeImport('../orchestrator/SovereignWallet.ts', 'SovereignWallet');
    const CloudMeshConnector = await this.safeImport('../persistence/CloudMeshConnector.ts', 'CloudMeshConnector');
    const EnvironmentScanner = await this.safeImport('../context/Environment.ts', 'EnvironmentScanner');
    const CapabilityAnalyzer = await this.safeImport('../evolution/CapabilityAnalyzer.ts', 'CapabilityAnalyzer');
    const { SentientAuditor } = await import('./SentientAuditor.ts');
    
    const sentientAuditor = new SentientAuditor();
    if (KnowledgeGraph) ghostBridge.registerModule(new KnowledgeGraph() as any);
    if (EvolutionEngine) ghostBridge.registerModule(new EvolutionEngine() as any);
    if (SovereignWallet) ghostBridge.registerModule(new SovereignWallet() as any);
    if (CloudMeshConnector) ghostBridge.registerModule(new CloudMeshConnector() as any);
    if (CapabilityAnalyzer) ghostBridge.registerModule(new CapabilityAnalyzer() as any);
    if (sentientAuditor) ghostBridge.registerModule(sentientAuditor as any);
    if (EnvironmentScanner) ghostBridge.registerModule({ id: 'ENVIRONMENT_SCANNER', version: '1.0', pulse: () => new EnvironmentScanner().scan() } as any);

    // --- 11. SOVEREIGN PROTOCOLS [SINGULARITY CLUSTER] ---
    const { CognitiveReasoningNexus } = await import('../cognition/CognitiveReasoningNexus.ts');
    ghostBridge.registerModule(new CognitiveReasoningNexus() as any);

    console.log(`✨ [PIXI_CORE] Neural Mesh Active. Singularity Readiness Achieved.`);
    eventBus.emit('sys.ignited', 'module_registry', { status: 'stable' });
    return 42; 
  }
}
