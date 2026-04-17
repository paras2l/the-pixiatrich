import { SovereignMemory } from '../../core/memory/SovereignMemory';
import { SkillRegistry } from '../../skills/skill_registry';
import { ToolRegistry, RegisteredTool } from './ToolRegistry';
import { ToolDetector, ToolNeed } from './ToolDetector';
import { ToolGenerator, GeneratedToolArtifact } from './ToolGenerator';
import { ToolValidator, ToolValidationReport } from './ToolValidator';
import { ToolOptimizer, ToolOptimizationReport } from './ToolOptimizer';
import { ContextSnapshot } from '../../core/contracts/domain_contracts';

export interface ToolLearningCycleResult {
  cycleId: string;
  generatedAt: string;
  taskSummary: string;
  needs: ToolNeed[];
  artifacts: GeneratedToolArtifact[];
  validationReports: ToolValidationReport[];
  registeredTools: string[];
  optimizationReports: ToolOptimizationReport[];
  notes: string[];
  metadata: Record<string, any>;
}

/**
 * Orchestrates the full lifecycle of autonomous tool discovery, generation, and agent distribution.
 */
export class ToolLearningCore {
  public registry: ToolRegistry;
  public detector: ToolDetector;
  public generator: ToolGenerator;
  public validator: ToolValidator;
  public optimizer: ToolOptimizer;

  constructor(
    private memory: SovereignMemory,
    private skillRegistry: SkillRegistry,
    private options?: { 
      outputDir?: string, 
      codeAgent?: any,
      agentManager?: any 
    }
  ) {
    this.registry = new ToolRegistry(this.memory, this.skillRegistry);
    this.detector = new ToolDetector(this.memory, this.registry, this.skillRegistry);
    this.generator = new ToolGenerator(this.memory, options?.outputDir || 'src/learning/tools/generated', options?.codeAgent);
    this.validator = new ToolValidator(this.memory, this.registry);
    this.optimizer = new ToolOptimizer(this.memory, this.registry, options?.codeAgent);
  }

  /**
   * Run a learning cycle based on a specific task.
   */
  public async learnFromTask(params: {
    task: any;
    context?: ContextSnapshot;
    plan?: any;
    actionResult?: Record<string, any>;
    agentSignals?: Record<string, any>;
    maxTools?: number;
    autoRegister?: boolean;
    applyOptimizations?: boolean;
  }): Promise<ToolLearningCycleResult> {
    const taskMap = this.normalizeTask(params.task);
    const needs = await this.detector.detect({
      task: taskMap,
      context: params.context,
      plan: params.plan,
      actionResult: params.actionResult,
      agentSignals: params.agentSignals,
      limit: params.maxTools || 3
    });

    return this.executeLearningCycle({
      taskMap,
      needs,
      context: params.context,
      autoRegister: params.autoRegister !== false,
      applyOptimizations: !!params.applyOptimizations
    });
  }

  /**
   * Specifically targets detected capability gaps.
   */
  public async learnFromGaps(params: {
    gaps: any[];
    context?: ContextSnapshot;
    maxTools?: number;
    autoRegister?: boolean;
    applyOptimizations?: boolean;
  }): Promise<ToolLearningCycleResult> {
    const taskMap = {
      task: 'learn from detected capability gaps',
      goal: 'learn from detected capability gaps',
      required_capabilities: []
    };

    const needs: ToolNeed[] = params.gaps.slice(0, params.maxTools || 3).map((gap: any): ToolNeed => {
      const confidence = Number(gap.confidence || 0.75);
      const urgency = Number(gap.severity || 0.7);
      const score = Number(((confidence * 0.65) + (urgency * 0.35)).toFixed(4));
      
      return {
        needId: `gap-${gap.gap_id || Date.now()}`,
        toolName: this.deriveToolNameFromGap(gap),
        category: String(gap.category || 'gap'),
        title: `Learn tool for ${gap.category || 'gap'}`,
        description: String(gap.description || 'Capability gap detected.'),
        confidence,
        urgency,
        requiredCapabilities: Array.isArray(gap.missing_capability) ? gap.missing_capability : (gap.missing_capability ? [gap.missing_capability] : []),
        preferredToolType: this.preferredTypeFromGap(gap),
        evidence: [],
        context: params.context || {},
        metadata: { gap_id: gap.gap_id, impact_score: gap.impact_score },
        priorityScore: score
      };
    });

    return this.executeLearningCycle({
      taskMap,
      needs,
      context: params.context,
      autoRegister: params.autoRegister !== false,
      applyOptimizations: !!params.applyOptimizations
    });
  }

  /**
   * Learns from a specific action failure.
   */
  public async learnFromActionResult(
    task: any,
    actionResult: Record<string, any>,
    options?: { context?: ContextSnapshot, maxTools?: number }
  ): Promise<ToolLearningCycleResult> {
    return this.learnFromTask({
      task,
      actionResult,
      context: options?.context,
      maxTools: options?.maxTools || 2
    });
  }

  private async executeLearningCycle(params: {
    taskMap: any,
    needs: ToolNeed[],
    context?: ContextSnapshot,
    autoRegister: boolean,
    applyOptimizations: boolean
  }): Promise<ToolLearningCycleResult> {
    const cycleId = `tool-learn-${Date.now()}`;
    const generatedAt = new Date().toISOString();
    const notes: string[] = [];
    const artifacts: GeneratedToolArtifact[] = [];
    const validationReports: ToolValidationReport[] = [];
    const registeredTools: string[] = [];

    for (const need of params.needs) {
      try {
        const artifact = await this.generator.generate(need);
        artifacts.push(artifact);
        
        const validation = await this.validator.validate(artifact);
        validationReports.push(validation);

        if (validation.activationAllowed && params.autoRegister) {
          const registered = this.registry.registerTool({
            toolName: artifact.toolName,
            description: artifact.description,
            sourcePath: artifact.sourcePath,
            handler: artifact.inMemoryCallable,
            category: need.category,
            capabilities: need.requiredCapabilities,
            activate: true,
            metadata: { ...artifact.metadata, tool_type: artifact.toolType }
          });

          registeredTools.push(registered.toolName);
          notes.push(`activated ${registered.toolName}`);
          
          // Wiring: Attach to Agents
          await this.attachToAgents(registered);
        } else {
          notes.push(`kept ${artifact.toolName} in draft state`);
        }
      } catch (err: any) {
        notes.push(`failed to process ${need.toolName}: ${err.message}`);
      }
    }

    const optimizationReports: ToolOptimizationReport[] = [];
    if (params.needs.length > 0) {
      const opt = await this.optimizer.optimize({ applyChanges: params.applyOptimizations });
      optimizationReports.push(opt);
    }

    const result: ToolLearningCycleResult = {
      cycleId,
      generatedAt,
      taskSummary: this.getTaskSummary(params.taskMap, params.context),
      needs: params.needs,
      artifacts,
      validationReports,
      registeredTools,
      optimizationReports,
      notes,
      metadata: {
        auto_register: params.autoRegister,
        apply_optimizations: params.applyOptimizations,
        task: params.taskMap
      }
    };

    this.persist(result);
    return result;
  }

  private async attachToAgents(record: RegisteredTool): Promise<void> {
    if (!this.options?.agentManager) return;
    
    // In TS project, agents use ExtensionProxy or have a direct tools[] array
    // Here we simulate the PIXI sovereignty of role-based distribution
    const agentRegistry = this.options.agentManager.registry;
    if (!agentRegistry) return;

    const toolType = record.metadata?.tool_type || 'script';
    const targetRoles = this.targetRolesForTool(record.category, toolType);
    
    const agents = agentRegistry.allAgents();
    for (const agent of agents) {
      const role = agent.role.toLowerCase();
      const hasCapMatch = agent.capabilities.some((cap: any) => 
        cap.name.toLowerCase() === record.category.toLowerCase() || 
        record.capabilities.map(c => c.toLowerCase()).includes(cap.name.toLowerCase())
      );

      if (targetRoles.has(role) || hasCapMatch) {
         if (agent.registerTool) {
            agent.registerTool({
              name: record.toolName,
              description: record.description,
              handler: this.registry.getHandler(record.toolName)
            });
         }
      }
    }
  }

  private normalizeTask(task: any): any {
    if (typeof task === 'string') return { task, goal: task };
    return { ...task };
  }

  private deriveToolNameFromGap(gap: any): string {
    const seed = gap.missing_capability || gap.title || 'tool';
    const cleaned = String(seed).replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').toLowerCase();
    return `learned_${cleaned || 'tool'}`;
  }

  private preferredTypeFromGap(gap: any): string {
    const category = String(gap.category || '').toLowerCase();
    if (category.includes('api') || category.includes('integration')) return 'api';
    if (category.includes('automation') || category.includes('execution')) return 'automation';
    return 'script';
  }

  private targetRolesForTool(category: string, toolType: string): Set<string> {
    const roles = new Set<string>();
    const type = toolType.toLowerCase();
    const cat = category.toLowerCase();

    if (type === 'automation') {
      ['action', 'execution', 'browser'].forEach(r => roles.add(r));
    } else if (type === 'api') {
      ['reasoning', 'action', 'researcher'].forEach(r => roles.add(r));
    } else {
      ['planning', 'reasoning', 'orchestrator'].forEach(r => roles.add(r));
    }

    if (cat.includes('analysis') || cat.includes('reason')) roles.add('reasoning');
    if (cat.includes('plan') || cat.includes('workflow')) roles.add('planning');
    if (cat.includes('execute') || cat.includes('automation')) roles.add('action');
    
    return roles;
  }

  private getTaskSummary(taskMap: any, context?: ContextSnapshot): string {
    const base = taskMap.goal || taskMap.task || 'cycle';
    if (!context) return base;
    return `${base} [${context.current_application}/${context.user_activity}]`;
  }

  private persist(result: ToolLearningCycleResult): void {
    if (!this.memory) return;
    const payload = {
      type: 'tool_learning_result',
      ...result
    };
    this.memory.remember(`telemetry:tool_learning:last_result`, payload, ['tool_learning', 'result']);
  }
}
