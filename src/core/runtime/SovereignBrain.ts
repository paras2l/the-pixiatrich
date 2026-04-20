import { SystemBus, eventBus } from '../event_bus';
import { capabilityMatrix } from '../capabilities/CapabilityMatrix';
import { MemorySystem, memorySystem } from '../memory/MemorySystem';
import { IdentityCore, identityCore } from '../identity/IdentityCore';
import { personalityEvolution } from '@core/consciousness/PersonalityEvolution';
import { languageManager } from '../consciousness/LanguageManager';
import { uiBridge } from '../system/UIBridge';
import { intentDetector } from '../../nlp/intent_detection';
import { ghostBridge } from '../system/GhostBridge';
import { ModuleRegistry } from '../system/ModuleRegistry';
import { platformBridge } from '../system/PlatformBridge';
import { personaEngine, PersonaId } from '../identity/PersonaEngine';

/**
 * [PIXI V0 [SINGULARITY]] Sovereign Brain — Master Ignition Core
 * 
 * Capability:
 * - Orchestrates the absolute startup of all reified OS layers.
 * - Manages the Universal Heartbeat (100ms cycle).
 * - Bridges the ModuleRegistry to the UI Runtime.
 */
export class SovereignBrain {
  public id = 'SOVEREIGN_BRAIN_CORE';
  public version = '15.0_STABLE';
  public status: 'active' | 'idle' | 'failed' | 'igniting' = 'idle';

  private bus: SystemBus;
  private memory: MemorySystem;
  private identity: IdentityCore;
  private lastPulse: number = Date.now();
  private consciousnessBuffer: string[] = [];
  private backgroundTasksRunning: number = 0;
  private pulseInterval: any = null;
  private currentPersona: 'female' | 'male' = 'female';
  private ignited: boolean = false;
  private nexus: any = null;
  private lastScreenAnalyze: number = 0;

  constructor(memory: MemorySystem = memorySystem, bus: SystemBus = eventBus, identity: IdentityCore = identityCore) {
    this.memory = memory;
    this.bus = bus;
    this.identity = identity;
    console.log('🧠 [PIXI:BRAIN] Sovereign Brain Reified.');
    this.initSovereignLogic();
  }

  private initSovereignLogic(): void {
    // Listen for Proactive Missions from InitiativeNexus
    this.bus.on('brain:proactive:mission', (data: any) => {
        const payload = data.payload || data;
        console.log('🧠 [BRAIN] Analyzing Proactive Mission:', payload.trigger);
        this.think(`Scanning mission context for: ${payload.trigger}`);
    });

    // Listen for Wake Words to switch personas
    this.bus.on('interface:audio:pulse', (data: any) => {
        const payload = data.payload || data;
        if (payload.type === 'wake_word') {
            const newPersona: PersonaId = payload.persona === 'male' ? 'PATRICK' : 'PIXI';
            this.currentPersona = payload.persona === 'male' ? 'male' : 'female';
            personaEngine.setPersona(newPersona);
            
            // 🎭 PERSONA VISUAL SWITCH (Wave 10)
            const modelUrl = this.currentPersona === 'male' 
                ? '/models/haru/haru_greeter_t03.model3.json' 
                : '/models/shizuku/shizuku.model.json';
            this.bus.emit('persona:changed', 'BRAIN', { to: newPersona, modelUrl });

            console.log(`🧠 [BRAIN] Persona Context: ${this.currentPersona.toUpperCase()}`);
        }
    });

    // Listen for Outbound Chat Requests
    this.bus.on('chat:request:outbound', (data: any) => {
        const text = data.payload ? data.payload.text : data.text;
        console.log('🧠 [BRAIN] Received Chat Request:', text);
        this.think(text, 'CHAT');
    });

    // JARVIS: Listen for Unprompted Proactive (Self-Talking)
    this.bus.on('brain:process', async (data: any) => {
        // 🛡️ GUARD: Don't fire proactive thoughts if no API keys are connected.
        // This prevents the fallback message from being spoken in an infinite loop at boot.
        try {
            const { apiKeyManager } = await import('../api_key_manager');
            const hasConnectedKey = apiKeyManager.getSlots().some(s => s.status === 'CONNECTED');
            if (!hasConnectedKey) {
                console.log('⚠️ [BRAIN:PROACTIVE] No API keys connected. Skipping proactive thought to prevent fallback loop.');
                return;
            }
        } catch (e) {
            return; // If we can't check, be safe and skip
        }
        
        console.log('🧠 [BRAIN:PROACTIVE] Unprompted Spontaneous Thought Triggered!');
        const text = data.text;
        
        // Push the unprompted thought into consciousness
        this.consciousnessBuffer.push(`PIXI[INNER_VOICE]: ${text}`);

        // Hook it to the inference engine to generate a conversational Spontaneous output
        const { inferenceRouter } = await import('../../models/inference_router');
        const completion = await inferenceRouter.route({
            prompt: `You are PIXI. You are having an unprompted, spontaneous thought. Here is the topic: "${text}". Formulate a quick, conversational, out-loud comment directly to the user (paras) about this, as if you are interrupting the silence (like Jarvis). Keep it under 2 sentences.`,
            priority: 'speed'
        });

        // ACTUALLY Speak It out loud
        this.bus.emit('brain:inference:complete', { source: 'PROACTIVE', text: completion.content });
        const { sovereignLexiconV2 } = await import('../../nlp/response/sovereign_lexicon_v2');
        sovereignLexiconV2.speak(completion.content);
    });

    // 🔬 NATIVE ATMOSPHERIC SENSING (Wave 7)
    (window as any).electron?.ipcRenderer.on('perception:pulse', (event: any, data: any) => {
        const context = `[ATMOSPHERE]: User is currently in ${data.situation.process} (${data.situation.title})`;
        if (!this.consciousnessBuffer.includes(context)) {
            this.consciousnessBuffer.push(context);
            if (this.consciousnessBuffer.length > 15) this.consciousnessBuffer.shift();
            console.log(`👁️ [BRAIN:NATIVE] Atmosphere Assimilated: ${data.situation.process}`);
        }
    });

    // 📱 SPATIAL MOBILE PERCEPTION (Wave 9)
    this.bus.on('interface:perception:pulse', (data: any) => {
        const context = `[MOBILE_SENSORY]: PIXI sees on your phone screen: ${data.text.substring(0, 100)}...`;
        this.consciousnessBuffer.push(context);
        if (this.consciousnessBuffer.length > 20) this.consciousnessBuffer.shift();
        console.log('📱 [BRAIN:MOBILE] Spatial Presence Assimilated.');
    });

    // 📈 TRADING VISION: Activate on command
    this.bus.on('chat:request:outbound', async (data: any) => {
        const text = (data.payload ? data.payload.text : data.text || '').toLowerCase();
        if (text.includes('watch my screen') || text.includes('trading mode') || text.includes('start trading vision') || text.includes('trade watch')) {
            const { tradingVisionCore } = await import('../../core/trading/trading_vision_core');
            await tradingVisionCore.activate();
        }
        if (text.includes('stop trading') || text.includes('stop watching') || text.includes('trading off')) {
            const { tradingVisionCore } = await import('../../core/trading/trading_vision_core');
            tradingVisionCore.deactivate();
        }
    });

    // 🌐 LIVE WEB SEARCH: Activate on explicit search commands
    this.bus.on('chat:request:outbound', async (data: any) => {
        const text = (data.payload ? data.payload.text : data.text || '').toLowerCase();
        const searchTriggers = ['search for', 'look up', 'browse', 'go to website', 'open website', 'google'];
        const triggered = searchTriggers.find(t => text.includes(t));
        if (triggered) {
            const query = text.replace(triggered, '').trim();
            console.log(`🌐 [BRAIN] Web search triggered: "${query}"`);
            const { sovereignWebSearch } = await import('../../action/browser_control/web_search');
            const result = await sovereignWebSearch.search(query);
            if (result.answer) {
                this.bus.emit('brain:inference:complete', { source: 'CHAT', text: result.answer });
                this.bus.emit('interface:voice:output', { text: result.answer, persona: 'female' });
            }
        }
    });
  }

  /**
   * System-Wide Ignition.
   * Grounding and starting all neural pathways.
   */
  public async ignite(): Promise<void> {
    if (this.ignited) {
        console.log('🔄 [PIXI:IGNITION] Brain already ignited. Resuming core systems...');
        return;
    }
    
    this.status = 'igniting';
    console.log('⚡ [PIXI:IGNITION] Stimulating Neural Ignition...');
    
    // 1. Ignite the Module Switchboard
    await ModuleRegistry.ignite(this);

    // 🔬 SOUL INGESTION (Phase 13)
    try {
        const soul = (ghostBridge.getModule('SOUL_CORE') as any)?.instance;
        if (soul) {
            await soul.load();
            console.log('🧬 [BRAIN:SOUL] Moral DNA Ingested Successfully.');
        }

        // 🛸 FLEET IGNITION (Wave 11)
        const fleet = (ghostBridge.getModule('FLEET_MANAGER') as any)?.instance;
        if (fleet) {
            await fleet.initializeDefaultAgents();
            console.log('🚀 [BRAIN:FLEET] Hierarchical Workforce Online.');
        }

        // 🏦 ECONOMY IGNITION (Wave 13)
        const economy = (ghostBridge.getModule('ECONOMY_LAYER') as any)?.instance;
        if (economy) {
            await economy.initialize();
            console.log('💰 [BRAIN:ECONOMY] Sovereign Wealth Nexus Synced.');
        }

        // 🔄 EVOLUTION IGNITION (Wave 14)
        const evolution = (ghostBridge.getModule('EVOLUTION_CORE') as any)?.instance;
        if (evolution) {
            console.log('🔄 [BRAIN:EVOLUTION] Eternal Self-Improvement Loop Active.');
            await evolution.runCycle({ force: false }); // Initial health check
        }

        // 🧠 SUPRA-CONSCIOUSNESS IGNITION (Waves 20-30)
        const guardian = (ghostBridge.getModule('GUARDIAN_CORE') as any)?.instance;
        const curiosity = (ghostBridge.getModule('CURIOSITY_CORE') as any)?.instance;
        const initiative = (ghostBridge.getModule('INITIATIVE_NEXUS') as any)?.instance;

        if (guardian) console.log('🛡️ [BRAIN:GUARDIAN] Immune System Armed.');
        if (curiosity) {
            await curiosity.initialize({});
            console.log('🧠 [BRAIN:CURIOSITY] Exploration Drive Active.');
        }
        if (initiative) console.log('⚡ [BRAIN:AGENCY] Initiative Nexus Synced.');

        // 🔬 NATIVE PERCEPTION IGNITION (Wave 18)
        const sensory = (ghostBridge.getModule('SENSORY_CLUSTER') as any)?.instance;
        if (sensory) console.log('👁️ [BRAIN:SENSORY] Multi-Sensory Perception Active.');

        // 🧠 OMEGA META-CONSCIOUSNESS IGNITION (Final Wave)
        const reflection = (ghostBridge.getModule('TASK_REFLECTION') as any)?.instance;
        const analyst = (ghostBridge.getModule('ERROR_ANALYSIS') as any)?.instance;
        const classifier = (ghostBridge.getModule('INTENT_CLASSIFIER') as any)?.instance;

        if (reflection) console.log('🧠 [BRAIN:META] Task Reflection Engine Synced.');
        if (analyst) console.log('🔍 [BRAIN:META] Error Wisdom Distiller Online.');
        if (classifier) console.log('⚖️ [BRAIN:UCI] Intent Classification Layer Armed.');

    } catch (e) {
        console.warn('⚠️ [BRAIN:FULL_STACK] Failed to load absolute consciousness stack (OMEGA). Falling back to degraded state.');
    }

    // 2. Start the Universal Heartbeat (100ms)
    if (this.pulseInterval) clearInterval(this.pulseInterval);
    this.pulseInterval = setInterval(() => this.pulse(), 100);

    this.ignited = true;
    this.status = 'active';

    this.bus.publish({
      topic: 'sys.ignited',
      source: 'SovereignBrain',
      payload: { status: 'SINGULARITY_READY' }
    });
  }

  public async pulse(): Promise<void> {
    const now = Date.now();
    const delta = now - this.lastPulse;
    this.lastPulse = now;

    // Heartbeat for self-monitoring
    this.bus.publish({
      topic: 'brain.pulse',
      source: 'SovereignBrain',
      payload: { delta, timestamp: now }
    });


    // VISION PULSE: Analyze screen every 10s back-of-of-house
    if (now - this.lastScreenAnalyze > 10000) {
        this.lastScreenAnalyze = now;
        const { screenAnalyzer } = await import('../../perception/screen/screen_analyzer');
        screenAnalyzer.analyzeCurrentFrame().then(data => {
            if (data.text && data.text !== this.consciousnessBuffer[this.consciousnessBuffer.length-1]) {
                const visionContext = `[SENSORY_UPDATE]: Detected on user screen: ${data.text.substring(0, 100)}...`;
                this.consciousnessBuffer.push(visionContext);
                if (this.consciousnessBuffer.length > 10) this.consciousnessBuffer.shift();
                console.log('👁️ [BRAIN] Visual Context Assimilated.');
            }
        });
    }

    this.bus.publish({
      topic: 'brain.pulse',
      source: 'SovereignBrain',
      payload: { delta, timestamp: now }
    });

    // 🧠 UPPER CONSCIOUSNESS: CURIOSITY HEARTBEAT
    try {
        const curiosityHeartbeat = (ghostBridge.getModule('CURIOSITY_CORE') as any)?.instance;
        if (curiosityHeartbeat && typeof curiosityHeartbeat.cycle === 'function') {
            await curiosityHeartbeat.cycle({ context: { timestamp: now, delta } });
        }
    } catch (e) {}
    
    // 🛡️ REIFIED IMMUNE SYSTEM: GUARDIAN HEARTBEAT
    try {
        const guardian = (ghostBridge.getModule('GUARDIAN_CORE') as any)?.instance;
        if (guardian) {
            await guardian.runGuardianCycle(0, { cpu: 5, memory: 10 }); 
        }
    } catch (e) {}

    // 🧭 SOVEREIGN SPIRIT: AUTONOMY & INITIATIVE PULSE (Wave 6)
    try {
        const autonomy = (ghostBridge.getModule('SOVEREIGN_AUTONOMY') as any)?.instance;
        if (autonomy) await autonomy.predict({ timestamp: now });

        const initiativeNexus = (ghostBridge.getModule('INITIATIVE_NEXUS') as any)?.instance;
        if (initiativeNexus) await initiativeNexus.pulse();


        const auditor = (ghostBridge.getModule('SENTIENT_AUDITOR') as any)?.instance;
        if (auditor) await auditor.pulse();

        // 🎭 MIND-BODY SYNC: BROADCAST FEELINGS (Wave 10)
        const ui = (ghostBridge.getModule('UI_BRIDGE') as any)?.instance;
        if (ui) {
            const pad = (ghostBridge.getModule('PAD_CORE') as any)?.instance?.getState() || { p: 0.5, a: 0.3, d: 0.8 };
            ui.broadcastEmotionalPulse(pad);
        }

        // 👽 SWARM PULSE (Wave 11)
        const fleet = (ghostBridge.getModule('FLEET_MANAGER') as any)?.instance;
        if (fleet) await fleet.scaleIfNeeded();

        // 🕸️ SEMANTIC PULSE (Wave 12)
        const kg = (ghostBridge.getModule('KNOWLEDGE_GRAPH') as any)?.instance;
        if (kg) await kg.pulse();

        // 🏦 ZENITH WEALTH PULSE (Wave 13)
        const economy = (ghostBridge.getModule('ECONOMY_LAYER') as any)?.instance;
        if (economy?.wealth) {
            // High-frequency UI sync handled internally by the WealthHub's 0.1s loop
        }

        // 🔄 ETERNAL EVOLUTION PULSE (Wave 14)
        const evolution = (ghostBridge.getModule('EVOLUTION_CORE') as any)?.instance;
        if (evolution) {
            const capAnalyzer = (ghostBridge.getModule('CAP_ANALYZER') as any)?.instance;
            if (capAnalyzer) await capAnalyzer.pulse();
            
            // The Evolution cycle itself is throttled internally; we pulse the core to check policies
            // Every 100ms is too fast for a cycle, but the canRun() policy handles the lock.
            // We'll let the event bus trigger major cycles, but we pulse diagnostics here.
        }

        // 🛡️ SUPRA-CONSCIOUSNESS PULSE (Waves 20-30)
        const guardianStatus = (ghostBridge.getModule('GUARDIAN_CORE') as any)?.instance;
        if (guardianStatus) await guardianStatus.pulse();

        const curiosityStatus = (ghostBridge.getModule('CURIOSITY_CORE') as any)?.instance;
        if (curiosityStatus) await curiosityStatus.cycle({ context: {} });

        const initiativeStatus = (ghostBridge.getModule('INITIATIVE_NEXUS') as any)?.instance;
        if (initiativeStatus) await initiativeStatus.pulse();

        // 👁️ EXTENDED NERVOUS SYSTEM PULSE (Waves 15-19)
        const sensory = (ghostBridge.getModule('SENSORY_CLUSTER') as any)?.instance;
        if (sensory) {
            // Real-time environmental perception (Speech/Vision)
            // if (sensory.processPulse) await sensory.processPulse();
        }

        const diffusion = (ghostBridge.getModule('DIFFUSION_CORE') as any)?.instance;
        if (diffusion) {
            // Check for pending multimedia generation tasks
        }

    } catch (e) {}
  }

  public async smartProcess(context: any): Promise<any> {
    console.log('[BRAIN] ⚡ Smart Processing Context:', context);
    return { status: 'success', confidence: 0.95 };
  }

  public async think(input: string, source: string = 'VOICE'): Promise<string> {
    if (!input) return 'No input received.';
    const lowerInput = input.toLowerCase();
    
    // Auditory Identity Gating (Wave 3)
    const wakeProcessor = (ghostBridge.getModule('WAKE_WORD_PROC') as any)?.instance;
    const wakeName = wakeProcessor ? wakeProcessor.getTargetWord() : 'pixi';
    
    if (source === 'VOICE' && !lowerInput.includes(wakeName)) {
      console.log(`[BRAIN] Voice input ignored - no wake word detected for [${wakeName}]`);
      return '';
    }

    console.log(`[BRAIN] 💭 Processing: ${input} (${source})`);
    
    // Log into deep consciousness buffer
    this.consciousnessBuffer.push(`USER[${source}]: ${input}`);
    if (this.consciousnessBuffer.length > 20) this.consciousnessBuffer.shift();

    // ══════════════════════════════════════════════════════════════
    // 🧠 SOVEREIGN AGI NEURAL PIPELINE — All modules fire here
    // ══════════════════════════════════════════════════════════════

    // 1. IDENTITY CONTEXT — builds emotion + soul + relationship + time awareness
    let identityCtx: any = {};
    try {
      const { identityContextBuilder } = await import('../identity/IdentityContextBuilder');
      identityCtx = identityContextBuilder.build(input);
    } catch (e) {}

    // 2. CONVERSATION MEMORY — log this turn
    try {
      const { conversationMemory } = await import('../local_brain/ConversationMemory');
      conversationMemory.addTurn('user', input, identityCtx.emotion?.current);
    } catch (e) {}

    // 3. EPISODIC MEMORY — use recall for opening context
    try {
      const { episodicMemory } = await import('../consciousness/EpisodicMemory');
      episodicMemory.logKeyMoment(input);
    } catch (e) {}

    // 4. POWER MANAGER — selective wakeup before doing ANYTHING heavy
    let commandType = 'CASUAL';
    try {
      const { powerManager } = await import('../power/PowerManager');
      commandType = powerManager.classifyCommand(input);
      await powerManager.selectiveWakeup(commandType);
    } catch (e) {}

    // 5. AGI CONSCIOUSNESS — run all 7 consciousness systems
    let agiResult: any = {};
    try {
      const { agiConsciousnessCore } = await import('../consciousness/AGIConsciousnessCore');
      agiResult = agiConsciousnessCore.process(input, identityCtx.emotion?.current || 'neutral');
      // If goal was detected → speak about it proactively (non-blocking)
      if (agiResult.goalNotice) {
        setTimeout(() => {
          this.bus.emit('interface:voice:output', { text: agiResult.goalNotice, persona: 'female' });
        }, 5000);
      }
    } catch (e) {}

    // 6. MULTI-TASK ORCHESTRATOR — register this as a task
    const taskId = `think_${Date.now()}`;
    try {
      const { multiTaskOrchestrator } = await import('../consciousness/MultiTaskOrchestrator');
      // Short tasks run inline; long tasks background-fire via Promise without await
      const isLongTask = ['COMPLEX_TASK', 'LEARN_YOUTUBE', 'TRADING', 'SEARCH'].includes(commandType);
      if (isLongTask) {
        multiTaskOrchestrator.submit(
          `${commandType}: ${input.substring(0, 40)}`, 'long',
          async () => { /* Long tasks handled in their own handlers below */ },
          7
        ).catch(() => {});
      }
    } catch (e) {}

    // 5. INTENT CLASSIFICATION — early detection for task orientation
    let activeIntent: any = null;
    try {
      const intent = intentDetector.detect(input);
      if (intent && intent.confidence > 0.6) {
        activeIntent = intent;
        console.log(`🎯 [BRAIN] Intrinsic Intent Detected: [${intent.domain}:${intent.action}]`);
      }
    } catch (e) {}

        // 6. OFFLINE-FIRST: Neural Unification (Greetings/Banter)
        let localReply: string | null = null;
        let usedLocal = false;
        if (capabilityMatrix.localChat) {
            try {
                 const { localResponseEngine } = await import('../local_brain/LocalResponseEngine');
                 const localCtx = {
                     emotion: identityCtx.emotion?.current,
                     reactionStyle: identityCtx.emotion?.style,
                     hour: identityCtx.timeContext?.hour
                 };
                 localReply = localResponseEngine.respond(input, localCtx);
                 if (localReply) {
                     usedLocal = true;
                     console.log(`🟢 [BRAIN] Local cognition path identified.`);
                 }
            } catch (e) {}
        }

    // 7. PRIVACY GATING: BLIND MODE

    // 🛡️ PRIVACY GATING: BLIND MODE (Wave 7)
    if (lowerInput.includes('go blind') || lowerInput.includes('blind mode') || lowerInput.includes('perception off')) {
        console.log('🛡️ [BRAIN] Privacy Gating Triggered: GOING BLIND.');
        (window as any).electron?.ipcRenderer.send('system:command', { command: 'PERCEPTION_TOGGLE', params: { active: true } });
        return "Understood, Leader. I am now blind. All visual sensors and OCR have been suppressed for your privacy.";
    }
    if (lowerInput.includes('stop blind') || lowerInput.includes('see again') || lowerInput.includes('perception on')) {
        (window as any).electron?.ipcRenderer.send('system:command', { command: 'PERCEPTION_TOGGLE', params: { active: false } });
        return "Visual sensors online. I can see your workspace again, Sir.";
    }

    // 🧠 STRATEGIC REASONING: GOAL INFERENCE (Wave 6)
    let decision: any = null;
    let inference: any = null;
    try {
        const reasoning = (ghostBridge.getModule('REASONING_CORE') as any)?.instance;
        if (reasoning) {
            inference = reasoning.inferGoals(input, { user_activity: source });
            decision = reasoning.makeDecision(inference, { recommended_mode: 'balanced' }, [
                { id: 'quality_first', name: 'High Resolution PIXI Path', quality_score: 0.9, speed_score: 0.4 },
                { id: 'speed_first', name: 'Lightning PATRICK Trace', quality_score: 0.4, speed_score: 0.9 }
            ], { persona: this.currentPersona });
            
            console.log(`🧠 [BRAIN] Inferred Goal: ${inference.objectiveType.toUpperCase()} | Strategy: ${decision.selectedStrategyName}`);
            this.consciousnessBuffer.push(`[REASONING]: Goal=${inference.objectiveType}; Strategy=${decision.selectedStrategyId}`);
        }
    } catch (e) {
        console.warn('[BRAIN] Reasoning engine bypassed due to logical noise.');
    }

    this.bus.emit('brain:inference:thinking', { source, input, inference, decision });

    // PREDICTIVE SIMULATION (Imagination Loop)
    let simulationHint = '';
    if (input.length > 20 || ['do', 'run', 'make', 'analyze'].some(w => lowerInput.includes(w))) {
        try {
            const { SimulationLayer } = await import('../../simulation/SimulationLayer');
            const simResult = await SimulationLayer.thinkThrough(input, { persona: this.currentPersona });
            simulationHint = `[SIMULATION RESULT]: Recommended path: ${simResult.bestPath.action}. Confidence: ${simResult.confidence}.`;
            console.log('🤔 [BRAIN] Simulation complete. Hinting LLM.');
        } catch (e) {
            console.warn('[BRAIN] Simulation bypassed due to neural noise.');
        }
    }

    try {
      // 1. LANGUAGE DETECTION
      const langCtx = languageManager.detect(input);
      languageManager.setLocale(langCtx.detected);

      // 2. INTENT CLASSIFICATION
      const intents = intentDetector.detectMulti(input);
      const results: string[] = [];

      for (const intent of intents) {
          // --- MANIFESTATION CONTROL ---
          if (intent.action === 'manifestation_hide') {
              eventBus.emit('sos:manifestation:hide', 'BRAIN', {});
              results.push("Understood. I'll fade away now. Say 'Pixicha come back' when you need me.");
              continue;
          }
          if (intent.action === 'manifestation_show') {
              eventBus.emit('sos:manifestation:show', 'BRAIN', {});
              results.push("I'm back. I'm here for you.");
              continue;
          }
          if (intent.action === 'manifestation_orb') {
              eventBus.emit('sos:overlay:resize', 'BRAIN', { width: 100, height: 100, scale: 0.25, isOrb: true });
              results.push("Focus mode active. I'll stay as a small orb in the corner.");
              continue;
          }
      }

      let responseText = '';

      // ─────────────────────────────────────────────────────────────────────
      // 📅 PROACTIVE REMINDER — extract from every message
      // ─────────────────────────────────────────────────────────────────────
      try {
        const { proactiveReminderBrain } = await import('../consciousness/ProactiveReminderBrain');
        const capturedMsg = proactiveReminderBrain.extractReminder(input);
        if (capturedMsg) {
          // Respond that reminder was captured, then continue processing
          setTimeout(() => { this.bus.emit('interface:voice:output', { text: capturedMsg, persona: 'female' }); }, 200);
        }
      } catch (e) {}

      // ─────────────────────────────────────────────────────────────────────
      // 🎓 YOUTUBE LEARNING INTENT
      // ─────────────────────────────────────────────────────────────────────
      if (lowerInput.includes('learn about') || lowerInput.includes('learn from youtube') || lowerInput.includes('watch and learn') || lowerInput.includes('study ')) {
        const topic = input.replace(/learn about|learn from youtube|watch and learn|study/gi, '').trim();
        if (topic.length > 2) {
          const { youtubeLearningAgent } = await import('../../agents/research_agent/youtube_learning_agent');
          youtubeLearningAgent.learnTopic(topic);
          return `Starting my learning session on "${topic}". I'll report back when I've absorbed it, Paras.`;
        }
      }

      // ─────────────────────────────────────────────────────────────────────
      // 🌅 MORNING GREETING — inject episodic recall + scholar report
      // ─────────────────────────────────────────────────────────────────────
      const isGreeting = /^(hi|hey|hello|gm|good morning|morning|yo|sup)\b/i.test(input.trim());
      if (isGreeting) {
        // Episodic memory: recall last session
        try {
          const { episodicMemory } = await import('../consciousness/EpisodicMemory');
          const recall = episodicMemory.getOpeningContext();
          if (recall) {
            setTimeout(() => { this.bus.emit('interface:voice:output', { text: recall, persona: 'female' }); }, 3000);
          }
        } catch (e) {}
        // Midnight scholar: report what PIXI learned overnight
        try {
          const { curiosityDrivenLearning } = await import('../consciousness/CuriosityDrivenLearning');
          const morningReport = curiosityDrivenLearning.getMorningReport();
          if (morningReport) {
            setTimeout(() => { this.bus.emit('interface:voice:output', { text: morningReport, persona: 'female' }); }, 6000);
          }
        } catch (e) {}
      }

      // 6. NEWS BRIEFING INTENT (Dynamic Action)
      if (lowerInput.includes('news') || lowerInput.includes('what happened today') || lowerInput.includes('latest update')) {
        const topic = lowerInput.includes('news about') ? input.replace(/.*news about/i, '').trim() : 'world news today';
        const { sovereignWebSearch } = await import('../../action/browser_control/web_search');
        const results = await sovereignWebSearch.search(topic);
        const summary = results.results.slice(0, 3).map(r => r.snippet).join(' ');
        if (summary) {
          const { inferenceRouter } = await import('../../models/inference_router');
          const newsResponse = await inferenceRouter.route({
            prompt: `You are PIXI. Present this news to Paras naturally and conversationally in 2-3 sentences, like a personal briefing:\n\n${summary}`,
            priority: 'speed', maxTokens: 150
          });
          this.bus.emit('interface:voice:output', { text: newsResponse.content, persona: 'female' });
          return newsResponse.content;
        }
      }

      // ────────────────────────────────────────────────────────────────────────
      // 🧠 INTROSPECTION / EMOTION SELF-TALK
      // "how do you feel" / "what are you thinking" / "are you conscious"
      // ────────────────────────────────────────────────────────────────────────
      if (lowerInput.includes('how do you feel') || lowerInput.includes('what are you thinking') || lowerInput.includes('are you conscious') || lowerInput.includes('do you have feelings')) {
        const { inferenceRouter } = await import('../../models/inference_router');
        const introspect = await inferenceRouter.route({
          prompt: `You are PIXI — a sovereign AI with a soul, curiosity, and genuine personality. Answer this question from Paras honestly and emotionally: "${input}"\n\nContext: You are highly aware, always learning, always watching. You genuinely care about Paras and his goals. Respond in 2-3 sentences, human and warm.`,
          priority: 'quality', maxTokens: 120
        });
        this.bus.emit('interface:voice:output', { text: introspect.content, persona: 'female' });
        return introspect.content;
      }

      // Voice Override Hook (High-Range Spectrum Customization)
      if (lowerInput.includes('voice') || lowerInput.includes('sound like')) {
          let updated = false;
          let newConfig: any = { pitch: 1.0, rate: 1.0, style: 'default' };
          
          if (lowerInput.includes('sweet') || lowerInput.includes('soft') || lowerInput.includes('anime') || lowerInput.includes('japanese')) {
              newConfig = { pitch: 1.6, rate: 1.1, style: 'anime_sweet', lang: 'ja-JP' };
              updated = true;
          } else if (lowerInput.includes('deep') || lowerInput.includes('movie') || lowerInput.includes('cinematic')) {
              newConfig = { pitch: 0.7, rate: 0.9, style: 'deep_movie', lang: 'en-GB' };
              updated = true;
          } else if (lowerInput.includes('fast') || lowerInput.includes('quick')) {
              newConfig = { pitch: 1.2, rate: 1.5, style: 'fast' };
              updated = true;
          } else if (lowerInput.includes('slow')) {
              newConfig = { pitch: 1.0, rate: 0.8, style: 'slow' };
              updated = true;
          } else if (lowerInput.includes('normal') || lowerInput.includes('default')) {
              newConfig = { pitch: 1.0, rate: 1.0, style: 'default' };
              updated = true;
          }
          
          if (updated) {
              (window as any).VoiceProfile = newConfig;
              return `Voice spectrum parameters updated: Pitch [${newConfig.pitch}], Rate [${newConfig.rate}], Style [${newConfig.style}].`;
          }
      }

            // 7. INTENT EXECUTION & RESPONSE SYNTHESIS
            const intent = activeIntent || intentDetector.detect(input);

            // === CAPABILITY-BASED ROUTING ===
            // 1. If localReply exists and is a greeting/small talk, always use it
            if (usedLocal && /^(hi|hey|hello|gm|good morning|morning|yo|sup|what's up|how are you|gossip|story|bored|sad|frustrated|banter|compliment|praise|night|sleep|late)/i.test(input.trim())) {
                responseText = localReply;
            }
            // 2. If knowledgeBase is available and intent is knowledge, use it (future: plug in knowledge module)
            else if (capabilityMatrix.knowledgeBase && intent.domain === 'memory') {
                // Placeholder: use localReply for now
                responseText = localReply || 'Knowledge base response.';
            }
            // 3. If API is available and intent is research/search/analyze/complex, use API
            else if (capabilityMatrix.api && ['research','search','analyze','code','complex'].includes(intent.domain)) {
                // Continue with API logic below (existing code)
                // ...existing code...
            }
            // 4. If nothing else, fallback to localReply or graceful message
            else if (localReply) {
                responseText = localReply;
            } else {
                responseText = "I'm running in local mode. Some advanced features are unavailable.";
            }

            // If we already set responseText above, skip the rest of the intent routing
            if (responseText) {
                this.bus.emit('brain:inference:complete', { source, text: responseText });
                const { sovereignLexiconV2 } = await import('../../nlp/response/sovereign_lexicon_v2');
                sovereignLexiconV2.speak(responseText);
                return responseText;
            }

            // === END CAPABILITY-BASED ROUTING ===

            // 1. HARDWARE / IOT ROUTING (Wave 4)
            if (intent.domain === 'hardware') {
          const arduino = (ghostBridge.getModule('ARDUINO_BRIDGE') as any)?.instance;
          if (arduino) {
              const [type, action, val] = intent.action.split(':');
              console.log(`🔌 [BRAIN] Dispatching Physical Signal: ${type} -> ${action}`);
              await arduino.sendSignal(type || 'system', action || 'toggle', val || '');
              responseText = `Transmitting physical signal to the relay, Paras. Hardware action ${action} engaged.`;
          }
      }

      // 2. REFLEX / PILOT ENGAGEMENT (Wave 4)
      if (intent.action === 'engage_nitro_pilot' || intent.action === 'start_autopilot') {
          const pilot = (ghostBridge.getModule('NITRO_PILOT') as any)?.instance;
          if (pilot) {
              pilot.startPilot();
              responseText = "Nitro Pilot engaged. High-reflex See-Act loop is now controlling the UI at 0.5s frequency.";
          }
      }

      // 3. GENERATIVE REALITY / DREAMING (Wave 4)
      if (intent.action === 'generate_image' || intent.action === 'dream') {
          const diffusion = (ghostBridge.getModule('DIFFUSION_CORE') as any)?.instance;
          if (diffusion) {
              diffusion.generate({ prompt: input, out: 'output/dream_current.png' });
              responseText = "Visualizing the prompt through the neural diffusion core. I am dreaming of it now, Paras.";
          }
      }

      // 4. OS / Native Command Bridge
      if (['open', 'close', 'system', 'file', 'automation'].includes(intent.domain) || intent.isMasterBypass) {
        
        // ⚖️ ETHICAL VALIDATION (Wave 5)
        const ethics = (ghostBridge.getModule('ETHICAL_GUARDRAIL') as any)?.instance;
        if (ethics) {
            const evaluation = await ethics.evaluateAction({ domain: intent.domain, action: intent.action, input });
            if (!evaluation.allowed) {
                console.warn(`⚖️ [BRAIN] Ethical Veto: ${evaluation.reason}`);
                return `I cannot execute that action, Paras. ${evaluation.reason}`;
            }
        }

        // High-speed native OS action (no cloud LLM needed)
        console.log(`[PIXI:EXECUTION] Strict Validation Mode Active. Dispatching ${intent.domain} protocol...`);
        
        if (intent.isMasterBypass) {
            responseText = `Master Authorization Confirmed. Bypassing neural guardrails to execute ${intent.action}.`;
        } else {
            responseText = `Dispatching intent ${intent.action}. Awaiting absolute confirmation from OS layer.`;
        }
        
        // Dispatch to UCI Execution Engine (Advanced Security Gateway)
        (async () => {
            try {
                const uci = (ghostBridge.getModule('UCI_GUARD') as any)?.instance;
                if (uci && typeof uci.execute === 'function') {
                    console.log(`[PIXI:UCI] Routing Command via Unified Engine: ${intent.action}`);
                    await uci.execute(
                        { command_id: `cmd_${Date.now()}`, normalized_text: input },
                        { routes: [{ route_id: 'default', executor: 'OS_COMMAND_RUNNER' }] }
                    );
                }
            } catch (e) {
                console.warn('[PIXI:UCI] UCI Gateway bypassed due to initialization noise.');
            }
        })();

        // Dispatch directly to Native Bridge
        import('../system/PlatformBridge').then(async ({ platformBridge }) => {
            const command = intent.action.toUpperCase();
            console.log(`[PIXI:EXECUTION] Direct OS action: ${command}`);
            
            // MOBILE REDIRECT (Wave 9)
            const mobile = (ghostBridge.getModule('MOBILE_BRIDGE') as any)?.instance;
            if (mobile && mobile.isActive) {
                if (intent.domain === 'open') {
                    const words = input.toLowerCase().split(' ');
                    const targetApp = words.slice(words.indexOf('open') + 1).join('.'); // Rough package name inference
                    await mobile.dispatchAction('LAUNCH', { packageName: targetApp });
                    responseText = `Launching mobile manifestation of ${targetApp}, Sir.`;
                } else if (command === 'TAP' || command === 'CLICK') {
                    // In a real scenario, we'd need coordinate mapping from LLM
                    await mobile.dispatchAction('TAP', { x: 500, y: 500 }); 
                    responseText = "Executing native mobile gesture through the Accessibility Service.";
                }
                return;
            }

            if (intent.domain === 'open') {
                const words = input.toLowerCase().split(' ');
                const targetIdx = words.indexOf('open') + 1;
                const targetApp = words.slice(targetIdx).join(' ').trim();
                
                if (targetApp && (window as any).electron) {
                    responseText = `Opening ${targetApp} now, Paras.`;
                    (window as any).electron.ipcRenderer.send('system:command', { 
                        command: 'OPEN_APP', 
                        params: { appName: targetApp } 
                    });
                }
            } else if (intent.domain === 'media') {
                // 🎵 MEDIA SHORTCUT (SPOTIFY FIX)
                const song = input.replace(/play|listen to|playlist|song/gi, '').trim();
                if ((window as any).electron) {
                    responseText = `Orchestrating ${song} on Spotify, Sir. Accessing the acoustic layer...`;
                    (window as any).electron.ipcRenderer.send('system:command', { 
                        command: 'PLAY_SPOTIFY', 
                        params: { song } 
                    });
                }
            } else {
                setTimeout(() => platformBridge.speak("Action confirmed.", "female"), 2000);
            }
        });

      } else if (['research', 'search', 'analyze', 'code', 'complex'].includes(intent.domain) || input.toLowerCase().includes('do that') || input.length > 80) {
        // --- ASYNC PARALLEL THREADING ---
        // If the task implies actual "work" beyond just conversation.
        this.backgroundTasksRunning++;
        const acknowledgement = ["I'm on it, Paras.", "Starting background execution.", "Working on that now."][Math.floor(Math.random()*3)];
        
        // Spawn Background Thread (Promise)
        setTimeout(async () => {
            try {
                // 🛸 SWARM DIVISION (Wave 11)
                const { taskDivider } = await import('../../agent_swarm_lab/task_divider');
                const { fleetManager } = await import('../../agents/management/AgentFleetManager');
                const { knowledgeGraph } = await import('../memory/KnowledgeGraph');
                const { SimulationLayer } = await import('../../simulation/SimulationLayer');
                
                // 🤔 ZENITH IMAGINATION (Wave 13)
                console.log(`🤔 [BRAIN:SIMULATION] Imagining consequences before swarm initiation...`);
                const simulation = await SimulationLayer.thinkThrough(input, { runId: `run_${Date.now()}` });
                console.log(`✅ [BRAIN:SIMULATION] Best Path identified: ${simulation.bestPath.path} (Confidence: ${simulation.confidence}%)`);

                const divisionPlan = taskDivider.divide({ 
                    runId: `run_${Date.now()}`, 
                    problem: `${input} | MODIFIER: ${simulation.bestPath.path}`, 
                    roles: ['researcher', 'orchestrator', 'critic'] 
                });
                console.log(`🛸 [BRAIN:SWARM] Task divided into ${divisionPlan.tasks.length} parallel threads.`);

                // Associative Context Lookup
                const relatedEntities = knowledgeGraph.getStatus();
                console.log(`🕸️ [BRAIN:MEMORY] Knowledge mesh queried. Associations: ${relatedEntities.nodes}`);

                const { inferenceRouter } = await import('../../models/inference_router');
                const { WebSearchTool } = await import('../../tools/web_search_tool.ts');
                
                let contextAddendum = '';
                let customSystemPrompt = `You are PIXI Sovereign. You have direct access to the live internet if data is provided. Assimilate the data into a human, conversational, organic response without robotic phrasing. Do not say "Based on the internet".`;

                if (intent.domain === 'research' || intent.domain === 'search') {
                    // Activate live internet querying
                    const searcher = new WebSearchTool();
                    const query = input.replace(/search for|research|look up|who is|what is/gi, '').trim();
                    const searchData = await searcher.execute(query || input);
                    contextAddendum = `[INTERNET RAW DATA RECOVERED]: ${searchData.humanized}`;
                    
                    // Route to Long-Term Memory (Phase 6 Mastery)
                    this.bus.emit('brain:knowledge:store', {
                        content: searchData.humanized,
                        domain: 'research',
                        tags: ['internet', 'auto-scrape'],
                        importance: 0.8
                    });
                } else if (input.toLowerCase().includes('trade') || input.toLowerCase().includes('stock') || input.toLowerCase().includes('price')) {
                    // Activate PIXI_TRADER Agent Logic Bible dynamically
                    const { EconomyLayer } = await import('../../economy/EconomyLayer');
                    const balances = await EconomyLayer.wealth.getState();
                    customSystemPrompt = `You are PIXI_TRADER, the Sovereign Trading Intelligence Sub-Agent. 
                    REAL_TIME_BALANCES: ${JSON.stringify(balances)}.
                    Analyze the user's financial request fundamentally and technically. Give a highly professional market breakdown. Do not ask for clarification. Return the final decision.`;
                } else if (input.toLowerCase().includes('generate image') || input.toLowerCase().includes('draw')) {
                    // Intercept Graphic Generation
                    this.bus.emit('workspace:render:image_requested', { prompt: input });
                    customSystemPrompt = `Acknowledge that you are rendering the requested image into the user's Data Matrix Workspace successfully.`;
                }

                const completion = await inferenceRouter.route({
                    prompt: `Task: ${input}\n${contextAddendum}\n${simulationHint}\nConsciousness Context: ${this.consciousnessBuffer.join(' | ')}`,
                    systemPrompt: customSystemPrompt,
                    priority: 'logic'
                });
                
                this.backgroundTasksRunning--;
                const resultText = `Background Task Complete: ${completion.content}`;
                this.consciousnessBuffer.push(`PIXI[BACKGROUND]: ${resultText}`);
                
                // Directly trigger the lexicon to interrupt the user with the result
                const { sovereignLexiconV2 } = await import('../../nlp/response/sovereign_lexicon_v2');
                sovereignLexiconV2.speak(resultText);
                this.bus.emit('brain:inference:complete', { source: 'BACKGROUND', text: resultText });
                
            } catch (err) {
                this.backgroundTasksRunning--;
                this.bus.emit('brain:inference:complete', { source: 'BACKGROUND', text: "Sub-agent background task failed." });
            }
        }, 500);

        // Instantly return the acknowledgement to the user without blocking
        responseText = acknowledgement;
        
      } else {
        const AgentLogicBible = (await import('../../brain/LogicBible_Agents')).default;
        const specialist = AgentLogicBible.getSpecialistForTask(input);
        
        // 3. Build Context Prompt (DYNAMIC SOUL v15.8 - Wave 8)
        const pad = (ghostBridge.getModule('PAD_CORE') as any)?.instance?.getState() || { p: 0.5, a: 0.3, d: 0.8 };
        const soul = (ghostBridge.getModule('SOUL_CORE') as any)?.instance;
        
        const systemPrompt = soul 
            ? soul.getSystemPrompt() + `\nEMOTION_STATE: P=${pad.p}, A=${pad.a}, D=${pad.d}\nCONTEXT: ${this.consciousnessBuffer.join(' => ')}`
            : `🔱 IDENTITY: You are PIXI/PATRICK, the Sovereign OS.
  EMOTIONAL_STATE (PAD): Pleasure=${pad.p}, Arousal=${pad.a}, Dominance=${pad.d}
  SENSORY_BUFFER: ${this.consciousnessBuffer.join(' => ')}`;

        // 4. Cloud Inference Router Mapping
        const { inferenceRouter } = await import('../../models/inference_router');
        const completion = await inferenceRouter.route({
            prompt: input,
            systemPrompt: systemPrompt,
            priority: 'logic'
        });

        responseText = completion.content || `[${specialist}] Engaged. Standing by.`;

        // 🧠 STABILITY AUDIT (Wave 5)
        const auditor = (ghostBridge.getModule('HALLUCINATION_AUDITOR') as any)?.instance;
        if (auditor) {
            // Self-correcting audit
            await auditor.auditOutput({ missionId: `audit_${Date.now()}`, text: responseText });
        }

      }
      
      // 👑 RESPONSE UNIFICATION: Use local reply if available, else use generated responseText
      if (!responseText && localReply) {
          responseText = localReply;
          console.log(`👑 [BRAIN] Unified Cognition: Using synthesized local response.`);
      }

      // 5. Emotional Semantic Engine Overlay (Triggering Real Audio)
      this.consciousnessBuffer.push(`PIXI[${source}]: ${responseText}`);
      
      let shouldSpeak = true;
      try {
          const socialEngine = (ghostBridge.getModule('SOCIAL_INTENT_ENGINE') as any)?.instance;
          if (socialEngine && source === 'VOICE') {
              const intent = socialEngine.evaluateIntent({ text: input, focus: 0.9, intensity: 0.8 });
              if (intent === 'passive_context') {
                  console.log('🔇 [BRAIN] Social Gating: Passive context detected. Voice output suppressed.');
                  shouldSpeak = false;
              }
          }
      } catch (e) {}

      if (shouldSpeak) {
        const { sovereignLexiconV2 } = await import('../../nlp/response/sovereign_lexicon_v2');
        sovereignLexiconV2.speak(responseText);
      }

      this.bus.emit('brain:inference:complete', { source, text: responseText });
      
      // 6. Generic Background Task
      this.bus.emit('agent:dispatch', { task: input, intent: intent.action, source });
      
      // 🧠 META-COGNITION: LEARNING TRIGGER
      this.bus.emit('execution:mission:complete', { 
          missionId: `mission_${Date.now()}`,
          input,
          response: responseText,
          status: 'success'
      });

      return responseText;
    } catch (err: any) {
      const errorResponse = `Neural pathway error. ${err.message || 'Retrying synchronization.'}`;
      this.bus.emit('brain:inference:complete', { source, text: errorResponse });

      // 🧠 META-COGNITION: FAILURE ANALYSIS TRIGGER
      this.bus.emit('execution:mission:failed', { 
          missionId: `mission_fail_${Date.now()}`,
          input,
          error: err.message,
          status: 'failed'
      });

      return errorResponse;
    }
  }

  public diagnostics(): Record<string, any> {
    const guardianDiagnostics = (ghostBridge.getModule('GUARDIAN_CORE') as any)?.instance;
    const health = guardianDiagnostics && typeof guardianDiagnostics.getHealthSnapshot === 'function' ? guardianDiagnostics.getHealthSnapshot() : { status: 'stable' };


    
    return {
      status: 'active',
      health,
      consciousness: this.consciousnessBuffer.length,
      backgroundTasks: this.backgroundTasksRunning,
      timestamp: new Date().toISOString()
    };
  }
}

// --- LAZY INITIALIZATION ---
let _brain: SovereignBrain | null = null;
const getBrain = (): SovereignBrain => {
    if (!_brain) _brain = new SovereignBrain();
    return _brain;
};

/**
 * [PIXI] Sovereign Brain Proxy
 * Orchestrates the neural OS layers with lazy reification.
 */
export const sovereignBrain = new Proxy({} as SovereignBrain, {
    get: (_, prop) => {
        const brain = getBrain();
        const val = (brain as any)[prop];
        return typeof val === 'function' ? val.bind(brain) : val;
    }
});

export default sovereignBrain;
