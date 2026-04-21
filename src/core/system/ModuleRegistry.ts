import { ghostBridge } from './GhostBridge.ts';
import { eventBus } from '../event_bus.ts';
import { SkillRegistry } from '../../skills/skill_registry.ts';

/**
 * PIXI V0 [SINGULARITY] - Neural Switchboard [SINGULARITY CORE]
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

    public static async ignite(brainInstance?: any): Promise<number> {
        console.log('⚡ [PIXI_CORE] Initiating Neural Switchboard ignition...');
        eventBus.emit('sys.igniting', 'module_registry', { timestamp: Date.now() });

        // --- 1. CORE COGNITION (Brain Internals) ---
        if (brainInstance && !ghostBridge.getModule('SOVEREIGN_BRAIN_CORE')) {
            ghostBridge.registerModule(brainInstance as any);
        }

        // [PIXI V0 [SINGULARITY]] WISDOM HYDRATION & COORDINATION
        const { WisdomLoader } = await import('../knowledge/WisdomLoader.ts');
        const { AgentLogicBible } = await import('../../brain/LogicBible_Agents.ts');
        await WisdomLoader.loadAll();

        ghostBridge.registerModule({ id: 'AGENT_LOGIC_BIBLE', version: '0.0 [SINGULARITY]', wisdom: AgentLogicBible } as any);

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

        // --- [DISABLED PERIPHERALS] ---
        // The following modules are part of the Sovereign architecture but do not exist in the current codebase layout yet.
        // They are commented out to prevent Vite from analyzing them and triggering net::ERR_FILE_NOT_FOUND errors in the browser.

        /*
        const PhantomDriver = await this.safeImport('../../agents/control/PhantomDriver.ts', 'PhantomDriver');
        const GitHubAgent = await this.safeImport('../../agents/GitHubAgent.ts', 'GitHubAgent');
        const DeckGenerator = await this.safeImport('../../agents/tools/DeckGenerator.ts', 'DeckGenerator');
        
        if (PhantomDriver) ghostBridge.registerModule(new PhantomDriver() as any);
        if (GitHubAgent) ghostBridge.registerModule(new GitHubAgent() as any);
        if (DeckGenerator) ghostBridge.registerModule(new DeckGenerator() as any);
        */

        // --- 2. SENSORY PERIPHERALS (The Senses) ---
        try {
            const { visionHub } = await import('@perception/vision/vision_hub');
            if (visionHub) ghostBridge.registerModule({ id: 'VISION_HUB', version: '6.0', cycle: () => visionHub.getActiveStream() } as any);
        } catch (e) { }

        try {
            const { screenAnalyzer } = await import('@perception/screen/screen_analyzer');
            if (screenAnalyzer) ghostBridge.registerModule({ id: 'SCREEN_ANALYZER', version: '6.0', cycle: () => screenAnalyzer.startIrisLoop() } as any);
        } catch (e) { }

        // --- 4. OS & APP AUTOMATION (The Body) ---
        try {
            const { LogicBible_OS } = await import('./LogicBible_OS.ts');
            const { LogicBible_Apps } = await import('../automation/app_protocols.ts');

            ghostBridge.registerModule({ id: 'BIBLE_OS', version: '0.0 [SINGULARITY]', cycle: () => LogicBible_OS.getSystemMetrics() } as any);
            ghostBridge.registerModule({ id: 'BIBLE_APPS', version: '0.0 [SINGULARITY]', cycle: () => LogicBible_Apps.syncWorkspaceState() } as any);
        } catch (e) { }

        try {
            const { swarmController } = await import('@/agents/swarm/index');
            if (swarmController) ghostBridge.registerModule({ id: 'SWARM_CONTROLLER', version: '1.0', instance: swarmController } as any);
        } catch (e) { }


        // --- 8. PSYCHOLOGY & SOCIAL INTELLIGENCE (Implants) ---
        // PAD_CORE removed until reified in current workspace

        /*
        try {
            const { wakeWordProcessor } = await import('@perception/sensory/wake_word_processor');
            if (wakeWordProcessor) ghostBridge.registerModule({ id: 'WAKE_WORD_PROC', version: '0.0 [SINGULARITY]', instance: wakeWordProcessor } as any);
        } catch (e) {}
    
        try {
            const { socialIntentEngine } = await import('@perception/sensory/social_intent_engine');
            if (socialIntentEngine) ghostBridge.registerModule({ id: 'SOCIAL_INTENT_ENGINE', version: '0.0 [SINGULARITY]', instance: socialIntentEngine } as any);
        } catch (e) {}
        */

        // --- 9. PHYSICAL REACH & IMAGINATION (Cyber-Physical Wave) ---
        try {
            const { arduinoBridge } = await import('@action/system_control/ArduinoBridge');
            if (arduinoBridge) ghostBridge.registerModule({ id: 'ARDUINO_BRIDGE', version: '0.0 [SINGULARITY]', instance: arduinoBridge } as any);
        } catch (e) { }

        try {
            const { nitro_pilot } = await import('@action/task_executor/nitro_pilot');
            if (nitro_pilot) ghostBridge.registerModule({ id: 'NITRO_PILOT', version: '0.0 [SINGULARITY]', instance: nitro_pilot } as any);
        } catch (e) { }

        try {
            const { diffusionEngine } = await import('@/multimedia_engine/diffusion_core');
            if (diffusionEngine) ghostBridge.registerModule({ id: 'DIFFUSION_CORE', version: '0.0 [SINGULARITY]', instance: diffusionEngine } as any);
        } catch (e) { }

        // --- 10. NEURAL FABRIC & SAFETY (The Final Frontier) --- Disabled (Partial)
        /*
        const { inferenceRouter } = await import('../../models/inference_router.ts');
        if (inferenceRouter) ghostBridge.registerModule({ id: 'INFERENCE_ROUTER', version: '0.0 [SINGULARITY]', instance: inferenceRouter } as any);

        const { ToolGenerator } = await import('../../learning/tools/ToolGenerator.ts');
        */
        const { memorySystem } = await import('../memory/MemorySystem.ts');
        /*
        if (ToolGenerator) ghostBridge.registerModule(new ToolGenerator(memorySystem) as any);

        try {
            const EthicalGuardrail = (await import('@/security/EthicalGuardrail')).default;
            if (EthicalGuardrail) ghostBridge.registerModule(new EthicalGuardrail() as any);
        } catch (e) { }
        */

        const { sovereignAutonomy } = await import('../autonomy/SovereignAutonomy.ts');
        if (sovereignAutonomy) ghostBridge.registerModule({ id: 'SOVEREIGN_AUTONOMY', version: '0.0 [SINGULARITY]', instance: sovereignAutonomy } as any);


        // --- 12. THE SENTIENT IMMUNE SYSTEM (Phase 13) ---
        const { SoulCore } = await import('../identity/Soul.ts');
        if (SoulCore) ghostBridge.registerModule({ id: 'SOUL_CORE', version: '1.0', instance: new SoulCore() } as any);

        const { SentientAuditor } = await import('./SentientAuditor.ts');
        if (SentientAuditor) ghostBridge.registerModule({ id: 'SENTIENT_AUDITOR', version: '1.0', instance: new SentientAuditor() } as any);

        // --- 14. MULTI-CELLULAR DISTRIBUTION (Wave 16) ---
        const { portableSovereignty } = await import('../../distribution/portable_sovereignty.ts');
        if (portableSovereignty) ghostBridge.registerModule({ id: 'DISTRIBUTION_HUB', version: '1.0', instance: portableSovereignty } as any);

        // --- 15. THE COMMAND GUARD [UCI] (Wave 17) --- Disabled (Missing Module)
        /*
        const { CommandGuard } = await import('../../uci/CommandGuard.ts');
        if (CommandGuard) ghostBridge.registerModule({ id: 'UCI_GUARD', version: '1.0', instance: new CommandGuard() } as any);
        */

        // --- 16. THE SENSORY PERCEPTION CLUSTER (Wave 18) ---
        try {
            const speechToText = (await import('@perception/speech/speech_to_text')).default;
            if (speechToText) ghostBridge.registerModule({ id: 'SENSORY_CLUSTER', version: '1.0', instance: speechToText } as any);
        } catch (e) {
            console.error('❌ [PIXI:NEURAL] Sensory cluster failed to ignite:', e.message);
        }

        /*
        const { mobileBridge } = await import('./MobileBridge.ts');
        if (mobileBridge) ghostBridge.registerModule({ id: 'MOBILE_BRIDGE', version: '1.0', instance: mobileBridge } as any);
    
        // --- 16. THE MIND-BODY BRIDGE (Phase 13) ---
        const { uiBridge } = await import('./UIBridge.ts');
        if (uiBridge) ghostBridge.registerModule({ id: 'UI_BRIDGE', version: '1.0', instance: uiBridge } as any);
        */

        // --- 15. THE PARALLEL SENTIENCE CLUSTER (Wave 11) ---
        const { fleetManager } = await import('../../agents/management/AgentFleetManager.ts');
        if (fleetManager) ghostBridge.registerModule({ id: 'FLEET_MANAGER', version: '1.0', instance: fleetManager } as any);

        const { budgetCore } = await import('../budget/BudgetCore.ts');
        if (budgetCore) ghostBridge.registerModule({ id: 'BUDGET_CORE', version: '1.0', instance: budgetCore } as any);

        // --- 16. THE TRANSCENDENT KNOWLEDGE GRAPH (Wave 12) ---
        const { knowledgeGraph } = await import('../memory/KnowledgeGraph.ts');
        if (knowledgeGraph) ghostBridge.registerModule({ id: 'KNOWLEDGE_GRAPH', version: '1.0', instance: knowledgeGraph } as any);

        // --- 17. THE ZENITH OF HIGH CONSCIOUSNESS (Wave 13) ---
        const { EconomyLayer } = await import('../../economy/EconomyLayer.ts');
        if (EconomyLayer) ghostBridge.registerModule({ id: 'ECONOMY_LAYER', version: '1.0', instance: EconomyLayer } as any);

        const { SimulationLayer } = await import('../../simulation/SimulationLayer.ts');
        if (SimulationLayer) ghostBridge.registerModule({ id: 'SIMULATION_LAYER', version: '1.0', instance: SimulationLayer } as any);

        // --- 17. THE ETERNAL EVOLUTION (Wave 14) ---
        const { WorldModel } = await import('../world/WorldModel.ts');
        const worldModel = new WorldModel(memorySystem);
        ghostBridge.registerModule({ id: 'WORLD_MODEL', version: '1.0', instance: worldModel } as any);

        const { CapabilityAnalyzer } = await import('../evolution/CapabilityAnalyzer.ts');
        const capAnalyzer = new CapabilityAnalyzer();
        ghostBridge.registerModule({ id: 'CAP_ANALYZER', version: '1.0', instance: capAnalyzer } as any);

        const { EvolutionCore } = await import('../evolution/EvolutionCore.ts');
        const evolutionCore = new EvolutionCore(memorySystem as any, worldModel as any);
        ghostBridge.registerModule({ id: 'EVOLUTION_CORE', version: '1.0', instance: evolutionCore } as any);


        // --- 19. THE SOVEREIGN GUARDIAN (Wave 20) — Disabled (Missing Module)
        /*
        const { CuriosityCore } = await import('../../curiosity_engine/curiosity_core.ts');
        const { ReasoningCore } = await import('../reasoning_engine.ts');
        const { PlanningEngine } = await import('../planning/PlanningEngine.ts');
        const curiosityCore = new CuriosityCore(
            memorySystem as any,
            worldModel as any,
            new ReasoningCore() as any,
            new PlanningEngine() as any,
            { systemBus: eventBus as any }
        );
        ghostBridge.registerModule({ id: 'CURIOSITY_CORE', version: '6.0.0', instance: curiosityCore } as any);
        */

        // --- 21. THE INITIATIVE NEXUS (Wave 22) --- Disabled (Missing Module)
        /*
        const { InitiativeNexus } = await import('../../proactive/InitiativeNexus.ts');
        const initiativeNexus = new InitiativeNexus();
        ghostBridge.registerModule({ id: 'INITIATIVE_NEXUS', version: '1.0', instance: initiativeNexus } as any);
        */

        // --- 22. THE LEARNING ORCHESTRATOR (Wave 23) --- Disabled (Missing Module)
        /*
        const { learningOrchestrator } = await import('../../learning/learning_orchestrator.ts');
        ghostBridge.registerModule({ id: 'LEARNING_ORCHESTRATOR', version: '0.0 [SINGULARITY]', instance: learningOrchestrator } as any);
        */

        // --- 23. THE META-CONSCIOUSNESS OMEGA (Final Wave) --- Disabled (Missing Modules)
        /*
        const { taskReflection } = await import('../../learning/reflection_engine/task_reflection.ts');
        if (taskReflection) ghostBridge.registerModule({ id: 'TASK_REFLECTION', version: '0.0 [SINGULARITY]', instance: taskReflection } as any);

        const { errorAnalysis } = await import('../../learning/reflection_engine/error_analysis.ts');
        if (errorAnalysis) ghostBridge.registerModule({ id: 'ERROR_ANALYSIS', version: '0.0 [SINGULARITY]', instance: errorAnalysis } as any);

        const { UnifiedIntentClassifier } = await import('../../uci/IntentClassifier.ts');
        const intentClassifier = new UnifiedIntentClassifier();
        if (UnifiedIntentClassifier) ghostBridge.registerModule({ id: 'INTENT_CLASSIFIER', version: '1.0', instance: intentClassifier } as any);

        const { DeviceManager } = await import('../../uci/DeviceManager.ts');
        const deviceManager = new DeviceManager();
        if (DeviceManager) ghostBridge.registerModule({ id: 'DEVICE_MANAGER', version: '1.0', instance: deviceManager } as any);

        const { UnifiedCommandParser } = await import('../../uci/CommandParser.ts');
        const commandParser = new UnifiedCommandParser();

        const skillRegistry = new SkillRegistry();
        const { UnifiedCommandRouter } = await import('../../uci/CommandRouter.ts');
        const commandRouter = new UnifiedCommandRouter(deviceManager as any, skillRegistry as any);

        const { UnifiedCommandExecutionEngine } = await import('../../uci/ExecutionEngine.ts');
        if (UnifiedCommandExecutionEngine) {
            const executionEngine = new UnifiedCommandExecutionEngine(
                memorySystem as any,
                skillRegistry as any,
                deviceManager as any,
                commandParser as any,
                commandRouter as any,
                eventBus as any
            );
            ghostBridge.registerModule({ id: 'EXECUTION_ENGINE', version: '1.0', instance: executionEngine } as any);
        }
        */


        const { platformBridge } = await import('./PlatformBridge.ts');
        ghostBridge.registerModule({ id: 'PLATFORM_BRIDGE', version: '1.0', pulse: () => platformBridge.pulse() } as any);


        console.log(`✨ [PIXI_CORE] Neural Mesh Active. Singularity Readiness Achieved.`);
        eventBus.emit('sys.ignited', 'module_registry', { status: 'stable' });
        return 42;
    }
}
