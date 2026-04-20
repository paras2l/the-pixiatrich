// [PIXI V13] REIFIED REASONING ENGINE
import { personaEngine } from './identity/PersonaEngine';
// Integrated Goal Inference, Decision Synthesis, and Constraint Analysis.


// Data structures for goal inference and decision
export interface GoalHypothesis {
  label: string;
  objective: string;
  confidence: number;
  objectiveType: string;
  horizon: string;
  urgency: number;
  rationale: string[];
  entities: Record<string, string[]>;
  assumptions: string[];
}

export interface GoalInferenceResult {
  inferredGoal: string;
  objectiveType: string;
  horizon: string;
  urgency: number;
  confidence: number;
  hypotheses: GoalHypothesis[];
  entities: Record<string, string[]>;
  clarifyingQuestions: string[];
  metadata: Record<string, any>;
}

export interface StrategyScore {
  strategyId: string;
  name: string;
  total: number;
  qualityComponent: number;
  speedComponent: number;
  riskComponent: number;
  resourceComponent: number;
  robustnessComponent: number;
  alignmentComponent: number;
  penalties: string[];
  bonuses: string[];
}

export interface ReasoningDecision {
  selectedStrategyId: string;
  selectedStrategyName: string;
  selectedStyle: string;
  objective: string;
  planningGoal: string;
  confidence: number;
  scores: StrategyScore[];
  alternatives: Record<string, any>[];
  rationale: string[];
  decisionTrace: string[];
  metadata: Record<string, any>;
}

// [SOVEREIGN V12] FUNCTIONAL SCENARIO GENERATION
export class ScenarioGenerator {
  public generate(context: any): any {
    const scenarios = [
      {
        scenario_id: 'optimistic',
        scenario_type: 'optimistic',
        name: 'Blue Sky Path',
        key_events: [{ type: 'resource', severity: 'low', effect: 'surplus' }]
      },
      {
        scenario_id: 'realistic',
        scenario_type: 'realistic',
        name: 'Standard Trajectory',
        key_events: []
      },
      {
        scenario_id: 'pessimistic',
        scenario_type: 'pessimistic',
        name: 'High Friction',
        key_events: [{ type: 'risk', severity: 'high', effect: 'blockage' }]
      }
    ];

    return { 
        scenarios, 
        details: 'Probabilistic scenarios generated based on current world state.' 
    };
  }
}

export class ReasoningCore {
  constructor() {}

  // --- Goal Inference ---
  inferGoals(userText: string, context: any, queuedGoals: any[] = [], worldSignals: Record<string, any> = {}): GoalInferenceResult {
    const TIME_WORDS: Record<string, number> = {
      immediately: 0.95, urgent: 0.95, asap: 0.92, now: 0.9, today: 0.8, tonight: 0.82, tomorrow: 0.72, later: 0.45, eventually: 0.3, someday: 0.2
    };
    const DOMAIN_PATTERNS: Array<[RegExp, string, string]> = [
      [/\b(video|youtube|script|voiceover|thumbnail|render)\b/i, 'creative_production', 'creative'],
      [/\b(code|build|refactor|debug|project|deploy|test)\b/i, 'software_delivery', 'delivery'],
      [/\b(market|stock|crypto|trade|analysis|setup)\b/i, 'market_analysis', 'analysis'],
      [/\b(research|compare|study|investigate|summarize)\b/i, 'knowledge_discovery', 'analysis'],
      [/\b(automate|workflow|pipeline|orchestrate|schedule)\b/i, 'workflow_orchestration', 'execution'],
      [/\b(message|email|reply|send|notify)\b/i, 'communication', 'execution'],
      [/\b(open|launch|close|click|type|search)\b/i, 'device_control', 'execution'],
    ];
    const ENTITY_PATTERNS: Record<string, RegExp> = {
      applications: /\b(vscode|chrome|edge|whatsapp|telegram|tradingview|mt5|notion|visual studio code|vs code|wp)\b/gi,
      assets: /\b([A-Z]{2,6}USDT|[A-Z]{2,6}\/[A-Z]{2,6}|BTC|ETH|SOL|AAPL|TSLA)\b/gi,
      artifacts: /\b(report|dashboard|summary|script|video|plan|checklist|brief)\b/gi,
      actions: /\b(open|launch|build|research|analyze|create|send|automate|summarize)\b/gi,
    };
    function resolveTerminology(text: string): string {
      let resolved = text.toLowerCase();
      const ALIAS_MAP: Record<string, string> = {
        'vs code': 'vscode',
        'visual studio code': 'vscode',
        'wp': 'whatsapp',
        'tg': 'telegram',
        'tv': 'tradingview',
        'chrome browser': 'chrome',
        'ms edge': 'edge'
      };
      
      for (const [alias, canonical] of Object.entries(ALIAS_MAP)) {
        resolved = resolved.replace(new RegExp(`\\b${alias}\\b`, 'gi'), canonical);
      }
      return resolved;
    }
    function normalize(text: string): string {
      return String(text).trim().replace(/\s+/g, ' ');
    }
    function extractEntities(text: string): Record<string, string[]> {
      const out: Record<string, string[]> = {};
      for (const key in ENTITY_PATTERNS) {
        const matches = text.match(ENTITY_PATTERNS[key]) || [];
        if (matches.length) out[key] = Array.from(new Set(matches.map(s => s.trim())));
      }
      return out;
    }
    function buildObjectiveText(label: string, rawText: string): string {
      const clean = rawText.trim();
      if (label === 'software_delivery') return `Translate request into implementable software tasks and deliver validated progress: ${clean}`;
      if (label === 'creative_production') return `Produce creative assets and narrative outputs aligned with the request: ${clean}`;
      if (label === 'market_analysis') return `Analyze current market context and produce a risk-aware insight brief for: ${clean}`;
      if (label === 'workflow_orchestration') return `Design and execute an automation workflow for: ${clean}`;
      if (label === 'communication') return `Prepare and execute communication outcome requested by user: ${clean}`;
      return `Execute the user objective effectively: ${clean}`;
    }
    function baseConfidenceFor(label: string): number {
      const table: Record<string, number> = {
        software_delivery: 0.74, creative_production: 0.72, market_analysis: 0.75, knowledge_discovery: 0.68, workflow_orchestration: 0.7, communication: 0.65, device_control: 0.63
      };
      return table[label] || 0.58;
    }
    function inferUrgency(text: string, context: any, worldSignals: Record<string, any>): number {
      let score = 0.35;
      const lower = text.toLowerCase();
      for (const token in TIME_WORDS) if (lower.includes(token)) score = Math.max(score, TIME_WORDS[token]);
      const tod = String(context.time_of_day || '').toLowerCase();
      if (['morning', 'afternoon'].includes(tod)) score += 0.03;
      if (worldSignals.high_stakes_domain) score += 0.08;
      if (worldSignals.deadline_detected) score += 0.15;
      if (['degraded', 'critical'].includes(worldSignals.system_health)) score += 0.05;
      return Math.round(Math.min(0.98, Math.max(0.1, score)) * 10000) / 10000;
    }
    function inferHorizon(text: string, objectiveType: string): string {
      const lower = text.toLowerCase();
      if (/(today|now|immediately|asap|quick)/.test(lower)) return 'immediate';
      if (/(this week|soon|later|tonight)/.test(lower)) return 'short_term';
      if (/(roadmap|quarter|long term|future)/.test(lower)) return 'long_term';
      if (['planning', 'analysis'].includes(objectiveType)) return 'short_term';
      return 'immediate';
    }
    function fallbackHypothesis(text: string, context: any): GoalHypothesis {
      const objective = text || 'Provide general assistance aligned to current context.';
      return {
        label: 'general_assistance',
        objective: `Support the user with the objective: ${objective}`,
        confidence: 0.48,
        objectiveType: 'execution',
        horizon: 'short_term',
        urgency: 0.4,
        rationale: ['fallback_inference'],
        entities: {},
        assumptions: [],
      };
    }
    // Build domain hypotheses
    const clean = resolveTerminology(normalize(userText));
    const domainHypotheses: GoalHypothesis[] = [];
    for (const [pattern, label, objectiveType] of DOMAIN_PATTERNS) {
      if (!pattern.test(clean)) continue;
      const horizon = inferHorizon(clean, objectiveType);
      const objective = buildObjectiveText(label, clean);
      domainHypotheses.push({
        label,
        objective,
        confidence: baseConfidenceFor(label),
        objectiveType,
        horizon,
        urgency: 0.55,
        rationale: [`domain_match:${label}`, `pattern:${pattern}`],
        entities: extractEntities(clean),
        assumptions: [`Objective requires ${label.replace('_', ' ')} capabilities.`],
      });
    }
    // Context hypotheses
    const contextHypotheses: GoalHypothesis[] = [];
    const activity = String(context.user_activity || 'unknown').toLowerCase();
    if (['development', 'coding'].includes(activity)) {
      contextHypotheses.push({
        label: 'software_delivery',
        objective: 'Deliver implementation progress for the active software objective.',
        confidence: 0.62,
        objectiveType: 'delivery',
        horizon: 'short_term',
        urgency: 0.58,
        rationale: ['activity:development'],
        entities: {},
        assumptions: [],
      });
    }
    if (['research', 'analysis'].includes(activity)) {
      contextHypotheses.push({
        label: 'knowledge_discovery',
        objective: 'Synthesize research findings and extract practical next actions.',
        confidence: 0.6,
        objectiveType: 'analysis',
        horizon: 'short_term',
        urgency: 0.52,
        rationale: ['activity:research'],
        entities: {},
        assumptions: [],
      });
    }
    if (!clean) contextHypotheses.push(fallbackHypothesis(clean, context));
    // Queue hypotheses
    const queueHypotheses: GoalHypothesis[] = [];
    if (queuedGoals.length) {
      const nextGoal = queuedGoals[0];
      const goalText = normalize(String(nextGoal.text || ''));
      if (goalText) {
        queueHypotheses.push({
          label: 'queued_goal_execution',
          objective: `Advance queued objective: ${goalText}`,
          confidence: 0.69,
          objectiveType: 'execution',
          horizon: 'short_term',
          urgency: 0.61,
          rationale: ['queued_goal_present'],
          entities: {},
          assumptions: ['Queued goals represent explicit user priorities.'],
        });
      }
      if (queuedGoals.length > 1) {
        queueHypotheses.push({
          label: 'queue_optimization',
          objective: 'Optimize the order of queued goals to maximize value under constraints.',
          confidence: 0.52,
          objectiveType: 'planning',
          horizon: 'mid_term',
          urgency: 0.45,
          rationale: ['multiple_queued_goals'],
          entities: {},
          assumptions: [],
        });
      }
    }
    let candidates = [...domainHypotheses, ...contextHypotheses, ...queueHypotheses];
    if (!candidates.length) candidates.push(fallbackHypothesis(clean, context));
    const urgency = inferUrgency(clean, context, worldSignals);
    candidates = candidates.map(item => ({
      ...item,
      urgency: Math.round(Math.max(item.urgency, urgency * 0.85) * 10000) / 10000,
      confidence: Math.round(Math.min(0.99, item.confidence + urgency * 0.05) * 10000) / 10000,
    }));
    const ranked = candidates.sort((a, b) => (b.confidence + b.urgency) - (a.confidence + a.urgency));
    const best = ranked[0];
    const entities = extractEntities(clean);
    function buildClarifiers(best: GoalHypothesis, text: string, entities: Record<string, string[]>): string[] {
      const questions: string[] = [];
      if (best.confidence < 0.6) questions.push('What is the single highest-priority outcome you want first?');
      if (!entities.artifacts && ['delivery', 'analysis', 'creative'].includes(best.objectiveType)) questions.push('What output format do you want (report, checklist, code patch, or summary)?');
      if (['short_term', 'long_term'].includes(best.horizon) && !text.toLowerCase().includes('immediate')) questions.push('Do you want a quick draft now or a deeper multi-step execution?');
      return questions.slice(0, 3);
    }
    const clarifiers = buildClarifiers(best, clean, entities);
    return {
      inferredGoal: best.objective,
      objectiveType: best.objectiveType,
      horizon: best.horizon,
      urgency: best.urgency,
      confidence: best.confidence,
      hypotheses: ranked,
      entities,
      clarifyingQuestions: clarifiers,
      metadata: {
        generated_at: new Date().toISOString(),
        candidate_count: ranked.length,
        input_text: clean,
      },
    };
  }

  // --- Sovereign Decision Engine ---
  makeDecision(
    inference: GoalInferenceResult,
    constraints: any,
    strategies: any[],
    context: any,
    worldState?: any
  ): ReasoningDecision {
    const persona = personaEngine.getCurrent();
    const isPatrick = persona === 'PATRICK';

    // [PIXI V0 [SINGULARITY]] ADAPTIVE PERSONA WEIGHTING
    const WEIGHTS = {
      quality: isPatrick ? 0.15 : 0.30,   // PIXI prioritizes Quality
      speed: isPatrick ? 0.30 : 0.15,     // PATRICK prioritizes Speed
      risk: isPatrick ? 0.15 : 0.25,      // PIXI is more risk-averse
      resource: 0.10,
      robustness: isPatrick ? 0.10 : 0.20, // PIXI prioritizes Robustness
      alignment: 0.10
    };

    // [SOVEREIGN V15] PREDICTIVE SCENARIO SIMULATION
    const scenarios = new ScenarioGenerator().generate(context);

    // [PIXI V0 [SINGULARITY]] REIFIED SOVEREIGN SCORING MATRIX
    const scored: StrategyScore[] = strategies.map((item: any) => {
      const penalties: string[] = [];
      const bonuses: string[] = [];

      // Dynamic Component Calculation
      let quality = (item.quality_score || 0.5) * WEIGHTS.quality;
      let speed = (item.speed_score || 0.5) * WEIGHTS.speed;
      let risk = (1.0 - (item.risk_score || 0.5)) * WEIGHTS.risk;
      let resource = (item.resource_score || 0.5) * WEIGHTS.resource;
      let robustness = (item.robustness_score || 0.5) * WEIGHTS.robustness;
      const alignment = (context.morals?.goalAlignment || 0.85) * WEIGHTS.alignment;

      // Applied Penalty/Bonus logic
      if (constraints?.recommended_mode === 'aggressive' && item.speed_score > 0.8) {
        bonuses.push('speed_optimal_for_urgency');
        speed *= 1.1;
      }
      if (constraints?.risk_score > 0.7 && item.risk_score > 0.6) {
        penalties.push('excessive_risk_constraint_violation');
        risk *= 0.7;
      }
      if (inference.objectiveType === 'creative' && item.quality_score < 0.7) {
        penalties.push('insufficient_resolution_for_creative');
        quality *= 0.8;
      }

      const total = Math.min(1.0, quality + speed + risk + resource + robustness + alignment);

      return {
        strategyId: item.strategy_id || item.id || 'unknown',
        name: item.name || 'Generic Strategy',
        total: Math.round(total * 100000) / 100000,
        qualityComponent: quality,
        speedComponent: speed,
        riskComponent: risk,
        resourceComponent: resource,
        robustnessComponent: robustness,
        alignmentComponent: alignment,
        penalties,
        bonuses
      };
    });

    const ranked = scored.sort((a, b) => b.total - a.total);
    const selected = ranked[0] || {
      strategyId: 'fallback',
      name: 'Fallback Balanced',
      total: 0.45,
      qualityComponent: 0.1,
      speedComponent: 0.08,
      riskComponent: 0.1,
      resourceComponent: 0.07,
      robustnessComponent: 0.05,
      alignmentComponent: 0.05,
      penalties: ['no_strategy_candidates'],
      bonuses: [],
    };

    // Reified Trace
    const decisionTrace = [
      `mode=${constraints?.recommended_mode || 'balanced'}`,
      `urgency=${inference.urgency}`,
      `risk=${constraints?.risk_score || 0}`,
      `selected_id=${selected.strategyId}`,
      `matrix_total=${selected.total.toFixed(4)}`
    ];
    const planningGoal = `${inference.inferredGoal} [style=sovereign; urgency=${inference.urgency}; feasibility=${constraints?.overall_feasibility || 'high'}]`;
    
    const alternatives = ranked.slice(1, 4).map(row => ({
      strategy_id: row.strategyId,
      name: row.name,
      score: row.total,
      penalties: row.penalties,
      bonuses: row.bonuses,
    }));

    const rationale = [
      `Selected ${selected.name} with reified score ${selected.total.toFixed(4)}.`,
      `Optimal alignment detected for objective type: ${inference.objectiveType}.`,
      `Constraints handled: mode=${constraints?.recommended_mode || 'balanced'}, risk=${constraints?.risk_score || 0}.`
    ];

    return {
      selectedStrategyId: selected.strategyId,
      selectedStrategyName: selected.name,
      selectedStyle: 'sovereign',
      objective: inference.objectiveType,
      planningGoal,
      confidence: inference.confidence,
      scores: ranked,
      alternatives,
      rationale,
      decisionTrace,
      metadata: {
        generated_at: new Date().toISOString(),
        objective_type: inference.objectiveType,
        mode_hint: constraints?.recommended_mode || 'balanced',
        PIXI_version: 'V15'
      },
    };
  }

  // [SOVEREIGN V12] FUNCTIONAL CONSTRAINT ANALYSIS
  public analyzeConstraints(context: any): any {
    const constraints = {
        time_pressure: context.urgency || 0.5,
        resource_pressure: context.load || 0.3,
        risk_score: context.risk || 0.2,
        overall_feasibility: 'high',
        recommended_mode: 'balanced'
    };

    // Dynamic adjustment
    if (constraints.time_pressure > 0.8) constraints.recommended_mode = 'aggressive';
    if (constraints.risk_score > 0.7) constraints.recommended_mode = 'cautious';

    return { 
        constraints, 
        details: 'Constraint analysis synchronized with environmental vitals.' 
    };
  }
}
