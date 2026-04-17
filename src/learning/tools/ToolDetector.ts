import { v4 as uuidv4 } from 'uuid';
import { SovereignMemory } from '../../core/memory/SovereignMemory';
import { RegisteredTool, ToolRegistry } from './ToolRegistry';
import { SkillRegistry } from '../../skills/skill_registry';
import { ContextSnapshot } from '../../core/contracts/domain_contracts';

export interface ToolNeedSource {
  sourceType: string;
  summary: string;
  confidence: number;
  metadata: Record<string, any>;
}

export interface ToolNeed {
  needId: string;
  toolName: string;
  category: string;
  title: string;
  description: string;
  confidence: number;
  urgency: number;
  requiredCapabilities: string[];
  preferredToolType: string;
  evidence: ToolNeedSource[];
  context: Record<string, any>;
  metadata: Record<string, any>;
  priorityScore: number;
}

/**
 * Analyzes tasks, plans, and failures to identify missing tools.
 */
export class ToolDetector {
  constructor(
    private memory: SovereignMemory,
    private toolRegistry: ToolRegistry,
    private skillRegistry?: SkillRegistry
  ) {}

  public async detect(params: {
    task: Record<string, any> | string;
    context?: ContextSnapshot;
    plan?: any; // ExecutionPlan
    actionResult?: Record<string, any>;
    agentSignals?: Record<string, any>;
    limit?: number;
  }): Promise<ToolNeed[]> {
    const candidates: ToolNeed[] = [];
    const taskMap = this.normalizeTask(params.task);
    const taskText = this.getTaskText(taskMap);

    candidates.push(...this.detectMissingTools(taskMap, taskText, params.context));
    candidates.push(...this.detectPlanGaps(params.plan, params.context));
    candidates.push(...this.detectActionResultFailures(taskMap, params.actionResult));
    candidates.push(...this.detectAgentCapacityGaps(taskMap, params.agentSignals));
    
    const memoryNeeds = await this.detectMemoryPatterns(taskText, params.context);
    candidates.push(...memoryNeeds);

    const deduped = this.deduplicate(candidates);
    const ranked = deduped
      .sort((a, b) => {
        if (a.priorityScore !== b.priorityScore) return b.priorityScore - a.priorityScore;
        if (a.confidence !== b.confidence) return b.confidence - a.confidence;
        return b.urgency - a.urgency;
      })
      .slice(0, Math.max(1, params.limit || 5));

    this.persist(taskMap, ranked, params.context, params.plan, params.actionResult);
    return ranked;
  }

  public hasMissingToolSignal(task: Record<string, any> | string): boolean {
    const taskMap = this.normalizeTask(task);
    const text = this.getTaskText(taskMap).toLowerCase();
    const markers = ['missing tool', 'unknown skill', 'not registered', 'cannot execute', 'capability gap'];
    return markers.some(m => text.includes(m));
  }

  private detectMissingTools(taskMap: Record<string, any>, taskText: string, context?: ContextSnapshot): ToolNeed[] {
    const needs: ToolNeed[] = [];
    const requestedTool = String(taskMap.tool || taskMap.tool_name || taskMap.skill_name || '').trim();

    if (requestedTool) {
      const missingInSkillRegistry = !this.skillRegistry || !this.skillRegistry.get_skill(requestedTool);
      const missingInToolRegistry = !this.toolRegistry.hasTool(requestedTool);

      if (missingInSkillRegistry || missingInToolRegistry) {
        needs.push(this.createNeed({
          category: 'explicit_request',
          toolName: requestedTool,
          title: `Create ${requestedTool}`,
          description: `Task explicitly requested tool '${requestedTool}', but it's unavailable.`,
          confidence: 0.92,
          urgency: 0.88,
          requiredCapabilities: this.getCapabilitiesFromTask(taskMap),
          preferredToolType: this.guessToolType(requestedTool, taskText, context),
          evidence: [{ sourceType: 'task_payload', summary: `Requested tool '${requestedTool}'`, confidence: 0.95, metadata: { ...taskMap } }],
          context: this.contextToDict(context),
          metadata: { requested_tool: requestedTool }
        }));
      }
    }

    const phrases = [
      { pattern: /cannot (?:find|resolve|execute) (?:a )?tool/i, category: 'missing_tool' },
      { pattern: /need(?:s|) (?:a )?new tool/i, category: 'tool_gap' },
      { pattern: /build (?:a )?custom tool/i, category: 'tool_gap' },
      { pattern: /automate (?:this|that|the task)/i, category: 'automation_need' },
      { pattern: /create (?:an )?api/i, category: 'api_tool' }
    ];

    phrases.forEach(({ pattern, category }) => {
      if (pattern.test(taskText)) {
        needs.push(this.createNeed({
          category,
          toolName: this.deriveToolName(taskMap, category),
          title: 'Generate supreifying tool',
          description: `Signals indicate a missing tool for category '${category}'.`,
          confidence: 0.74,
          urgency: 0.63,
          requiredCapabilities: this.getCapabilitiesFromTask(taskMap),
          preferredToolType: this.guessToolType('', taskText, context),
          evidence: [{ sourceType: 'task_text', summary: `Matched pattern: ${pattern.source}`, confidence: 0.72, metadata: { text: taskText } }],
          context: this.contextToDict(context),
          metadata: { category }
        }));
      }
    });

    return needs;
  }

  private detectPlanGaps(plan?: any, context?: ContextSnapshot): ToolNeed[] {
    if (!plan || !plan.steps) return [];
    
    const needs: ToolNeed[] = [];
    for (const step of plan.steps) {
      const skillName = String(step.skill_name || '').trim();
      if (!skillName) continue;

      const missing = (!this.skillRegistry || !this.skillRegistry.get_skill(skillName)) && !this.toolRegistry.hasTool(skillName);
      if (missing) {
        needs.push(this.createNeed({
          category: 'planning_gap',
          toolName: skillName,
          title: `Support planned step ${step.id}`,
          description: `Planner step references unavailable skill '${skillName}'.`,
          confidence: 0.81,
          urgency: 0.7,
          requiredCapabilities: [step.agent_role || 'agent', skillName],
          preferredToolType: 'script',
          evidence: [{ sourceType: 'execution_plan', summary: step.description, confidence: 0.8, metadata: { step_id: step.id } }],
          context: this.contextToDict(context),
          metadata: { plan_goal: plan.goal, step_id: step.id }
        }));
      }
    }
    return needs;
  }

  private detectActionResultFailures(taskMap: Record<string, any>, actionResult?: Record<string, any>): ToolNeed[] {
    if (!actionResult) return [];
    const status = String(actionResult.status || '').toLowerCase();
    const error = String(actionResult.error || '').toLowerCase();
    
    if (!['failed', 'error', 'blocked'].includes(status) && !error) return [];

    const evidence: ToolNeedSource[] = [{ sourceType: 'action_result', summary: status || 'failure', confidence: 0.74, metadata: { ...actionResult } }];
    
    if (error.includes('tool') || error.includes('skill') || error.includes('not registered')) {
      const toolName = String(taskMap.tool || actionResult.tool || this.deriveToolName(taskMap, 'recovery'));
      return [this.createNeed({
        category: 'runtime_failure_recovery',
        toolName,
        title: `Recover ${toolName}`,
        description: 'Execution failed due to missing tool; need recovery artifact.',
        confidence: 0.86,
        urgency: 0.83,
        requiredCapabilities: this.getCapabilitiesFromTask(taskMap),
        preferredToolType: 'script',
        evidence,
        context: {},
        metadata: { error: error.substring(0, 300) }
      })];
    }

    return [this.createNeed({
      category: 'runtime_failure_recovery',
      toolName: this.deriveToolName(taskMap, 'recovery'),
      title: 'Add recovery helper',
      description: 'Persistent runtime failure implies a helper tool is needed.',
      confidence: 0.68,
      urgency: 0.58,
      requiredCapabilities: this.getCapabilitiesFromTask(taskMap),
      preferredToolType: 'automation',
      evidence,
      context: {},
      metadata: { status }
    })];
  }

  private detectAgentCapacityGaps(taskMap: Record<string, any>, agentSignals?: Record<string, any>): ToolNeed[] {
    if (!agentSignals) return [];
    const missing = agentSignals.missing_capabilities || agentSignals.missing_tools || [];
    if (!Array.isArray(missing) || missing.length === 0) return [];

    const caps = missing.map(String);
    return [this.createNeed({
      category: 'agent_capacity',
      toolName: this.deriveToolName(taskMap, 'agent_support'),
      title: 'Support agent capability gap',
      description: 'Agent layer signaled missing capabilities.',
      confidence: 0.78,
      urgency: 0.74,
      requiredCapabilities: caps,
      preferredToolType: caps.some(c => c.includes('api')) ? 'api' : 'script',
      evidence: [{ sourceType: 'agent_signals', summary: 'missing capabilities', confidence: 0.78, metadata: { ...agentSignals } }],
      context: {},
      metadata: { missing_capabilities: caps }
    })];
  }

  private async detectMemoryPatterns(taskText: string, context?: ContextSnapshot): Promise<ToolNeed[]> {
    let query = 'tool gap missing tool automation skill';
    if (context) {
      query = `${context.current_application} ${context.user_activity} ${query}`;
    }

    const hits = await this.memory.semanticSearch(query, 3);
    if (!hits || hits.length === 0) return [];

    const best = hits[0];
    if (best.score < 0.2) return [];

    return [this.createNeed({
      category: 'memory_pattern',
      toolName: this.deriveToolName({ task: taskText }, 'memory_match'),
      title: 'Reinforce recurring workflow',
      description: 'Memory patterns indicate recurring tool needs.',
      confidence: Math.min(0.84, 0.45 + best.score),
      urgency: Math.min(0.8, 0.35 + best.score),
      requiredCapabilities: ['memory', 'automation'],
      preferredToolType: 'script',
      evidence: hits.map(h => ({ sourceType: 'memory_search', summary: `Memory hit: ${h.docId}`, confidence: h.score, metadata: { text: h.text.substring(0, 200) } })),
      context: this.contextToDict(context),
      metadata: { top_score: best.score }
    })];
  }

  private deduplicate(needs: ToolNeed[]): ToolNeed[] {
    const merged: Map<string, ToolNeed> = new Map();
    for (const need of needs) {
      const key = `${need.category}|${need.toolName}`;
      const existing = merged.get(key);
      if (!existing) {
        merged.set(key, need);
        continue;
      }
      existing.confidence = Math.max(existing.confidence, need.confidence);
      existing.urgency = Math.max(existing.urgency, need.urgency);
      existing.requiredCapabilities = Array.from(new Set([...existing.requiredCapabilities, ...need.requiredCapabilities]));
      existing.evidence.push(...need.evidence);
      existing.context = { ...existing.context, ...need.context };
      existing.metadata = { ...existing.metadata, ...need.metadata };
      existing.priorityScore = this.calculatePriorityScore(existing.confidence, existing.urgency);
    }
    return Array.from(merged.values());
  }

  private persist(taskMap: Record<string, any>, needs: ToolNeed[], context?: ContextSnapshot, plan?: any, actionResult?: Record<string, any>): void {
    const payload = {
      type: 'tool_need_detection',
      generated_at: new Date().toISOString(),
      task: taskMap,
      context: this.contextToDict(context),
      plan_goal: plan?.goal,
      action_result: actionResult || {},
      needs: needs.map(n => ({
        need_id: n.needId,
        tool_name: n.toolName,
        category: n.category,
        title: n.title,
        confidence: n.confidence,
        urgency: n.urgency,
        priority_score: n.priorityScore,
        required_capabilities: n.requiredCapabilities,
        evidence: n.evidence.map(e => e.summary)
      }))
    };

    if (!this.memory) return;
    this.memory.remember(`telemetry:tool_learning:last_detection`, payload, ['tool_learning', 'detection']);
  }

  private normalizeTask(task: Record<string, any> | string): Record<string, any> {
    return typeof task === 'string' ? { task } : { ...task };
  }

  private getTaskText(taskMap: Record<string, any>): string {
    const keys = ['task', 'goal', 'title', 'description', 'text', 'prompt'];
    const parts = keys.map(k => taskMap[k]).filter(v => !!v);
    if (taskMap.payload && typeof taskMap.payload === 'object') {
      parts.push(JSON.stringify(taskMap.payload));
    }
    return parts.join(' | ');
  }

  private getCapabilitiesFromTask(taskMap: Record<string, any>): string[] {
    const caps = taskMap.required_capabilities || taskMap.tags || [];
    return Array.isArray(caps) ? caps.map(String) : [];
  }

  private guessToolType(toolName: string, taskText: string, context?: ContextSnapshot): string {
    const probe = (`${toolName} ${taskText} ${context?.current_application || ''} ${context?.user_activity || ''}`).toLowerCase();
    if (probe.includes('api') || probe.includes('endpoint') || probe.includes('service')) return 'api';
    if (probe.includes('browser') || probe.includes('click') || probe.includes('ui')) return 'automation';
    return 'script';
  }

  private deriveToolName(taskMap: Record<string, any>, category: string): string {
    const seed = String(taskMap.tool || taskMap.tool_name || taskMap.skill_name || taskMap.goal || taskMap.task || category);
    const cleaned = seed.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').toLowerCase();
    return `learned_${cleaned.substring(0, 48) || category}`;
  }

  private createNeed(params: Omit<ToolNeed, 'needId' | 'priorityScore'>): ToolNeed {
    const confidence = Number(Math.min(1.0, Math.max(0.05, params.confidence)).toFixed(4));
    const urgency = Number(Math.min(1.0, Math.max(0.05, params.urgency)).toFixed(4));
    return {
      ...params,
      needId: `need-${uuidv4().substring(0, 12)}`,
      confidence,
      urgency,
      priorityScore: this.calculatePriorityScore(confidence, urgency)
    };
  }

  private calculatePriorityScore(confidence: number, urgency: number): number {
    return Number(((confidence * 0.65) + (urgency * 0.35)).toFixed(4));
  }

  private contextToDict(context?: ContextSnapshot): Record<string, any> {
    if (!context) return {};
    return {
      current_application: context.current_application,
      user_activity: context.user_activity,
      time_of_day: context.time_of_day,
      signals: context.signals
    };
  }
}

