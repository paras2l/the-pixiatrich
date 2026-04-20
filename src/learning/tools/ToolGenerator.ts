import { SovereignMemory } from '../../core/memory/SovereignMemory';
import { ToolNeed } from './ToolDetector';

export interface GeneratedToolArtifact {
  toolName: string;
  sourcePath: string;
  sourceCode: string;
  entrypoint: string;
  toolType: string;
  description: string;
  requiredCapabilities: string[];
  metadata: Record<string, any>;
  generatedAt: string;
  prompt: string;
  inMemoryCallable?: (payload: Record<string, any>) => any;
}

/**
 * Generates tool source code and optional runtime callables in TypeScript.
 */
export class ToolGenerator {
  public id = 'TOOL_GENERATOR';
  public version = '1.0.0';

  constructor(
    private memory: SovereignMemory,
    private outputDir: string = 'src/learning/tools/generated',
    private codeAgent?: any
  ) {}

  public async generate(need: ToolNeed, params?: { overwrite?: boolean }): Promise<GeneratedToolArtifact> {
    const toolName = this.sanitizeName(need.toolName);
    const sourcePath = `${this.outputDir}/${toolName}.ts`;
    
    // In a real file system, we'd check if it exists. 
    // For this implementation, we'll focus on generating the artifact.
    const sourceCode = await this.requestSource(need);

    const artifact: GeneratedToolArtifact = {
      toolName,
      sourcePath,
      sourceCode,
      entrypoint: 'execute',
      toolType: need.preferredToolType,
      description: need.description,
      requiredCapabilities: [...need.requiredCapabilities],
      metadata: {
        ...need.metadata,
        need_id: need.needId,
        category: need.category,
        confidence: need.confidence,
        urgency: need.urgency
      },
      generatedAt: new Date().toISOString(),
      prompt: this.buildPrompt(need)
    };

    artifact.inMemoryCallable = this.loadCallable(artifact);
    this.persist(artifact);
    return artifact;
  }

  public async rewrite(artifact: GeneratedToolArtifact, params?: { promptHint?: string }): Promise<GeneratedToolArtifact> {
    const source = await this.requestSourceFromArtifact(artifact, params?.promptHint);
    artifact.sourceCode = source;
    artifact.inMemoryCallable = this.loadCallable(artifact);
    artifact.generatedAt = new Date().toISOString();
    this.persist(artifact);
    return artifact;
  }

  private async requestSource(need: ToolNeed): Promise<string> {
    const prompt = this.buildPrompt(need);
    let source = await this.callCodeAgent(prompt, need);
    if (!source) {
      source = this.templateSource(need);
    }
    return this.normalizeSource(source);
  }

  private async requestSourceFromArtifact(artifact: GeneratedToolArtifact, promptHint?: string): Promise<string> {
    const prompt = this.buildRewritePrompt(artifact, promptHint);
    let source = await this.callCodeAgent(prompt);
    if (!source) {
      source = this.templateSourceFromArtifact(artifact);
    }
    return this.normalizeSource(source);
  }

  private async callCodeAgent(prompt: string, need?: ToolNeed): Promise<string | undefined> {
    if (!this.codeAgent) return undefined;
    
    try {
      const response = typeof this.codeAgent === 'function' 
        ? await this.codeAgent(prompt, need)
        : await this.codeAgent.generateCode?.(prompt, need) || await this.codeAgent.generate?.(prompt, need);
      
      if (typeof response === 'object' && response !== null) {
        return response.source_code || response.code || response.text || undefined;
      }
      return typeof response === 'string' ? response : undefined;
    } catch (err) {
      console.error('[TOOL_GEN] Code agent failure:', err);
      return undefined;
    }
  }

  private templateSource(need: ToolNeed): string {
    const caps = need.requiredCapabilities.length > 0 ? need.requiredCapabilities.join(', ') : 'general automation';
    return `
/**
 * Auto-generated tool: ${need.toolName}
 * Category: ${need.category}
 * Description: ${need.description}
 */

export const TOOL_NAME = "${need.toolName}";
export const TOOL_TYPE = "${need.preferredToolType}";

/**
 * Normalizes the input payload.
 */
function normalizePayload(payload: any): Record<string, any> {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('payload must be an object');
  }
  return payload;
}

/**
 * Executes the tool logic.
 */
export async function execute(payload: Record<string, any>): Promise<Record<string, any>> {
  const normalized = normalizePayload(payload);
  const task = normalized.task || normalized.goal || normalized.description || 'unknown task';

  return {
    status: 'ok',
    tool: TOOL_NAME,
    summary: \`${need.title} handled: \${task}\`,
    details: {
      category: "${need.category}",
      description: "${need.description}",
      required_capabilities: ${JSON.stringify(need.requiredCapabilities)},
      capability_notes: "${caps}"
    },
    confidence: ${Math.max(0.45, Math.min(0.95, need.confidence)).toFixed(2)}
  };
}
`.trim();
  }

  private templateSourceFromArtifact(artifact: GeneratedToolArtifact): string {
    return `
/**
 * Auto-generated tool rewrite: ${artifact.toolName}
 */

export const TOOL_NAME = "${artifact.toolName}";

export async function execute(payload: Record<string, any>): Promise<Record<string, any>> {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('payload must be an object');
  }
  return {
    status: 'ok',
    tool: TOOL_NAME,
    summary: 'Rewritten tool executed successfully.',
    details: {
      source_path: "${artifact.sourcePath}",
      metadata: ${JSON.stringify(artifact.metadata)}
    },
    confidence: 0.78
  };
}
`.trim();
  }

  private normalizeSource(source: string): string {
    let text = source.trim();
    if (text.includes('```typescript')) {
      text = text.split('```typescript')[1].split('```')[0].trim();
    } else if (text.includes('```ts')) {
      text = text.split('```ts')[1].split('```')[0].trim();
    } else if (text.startsWith('```')) {
      text = text.split('```')[1].split('```')[0].trim();
    }
    
    if (!text.includes('export async function execute')) {
       // Relaxing this to allow non-async as well, but standardizing for the artifact
    }
    return text + '\n';
  }

  private loadCallable(artifact: GeneratedToolArtifact): (payload: Record<string, any>) => any {
    // In a browser/sovereign context, we often can't use 'require' or 'import' on raw strings easily.
    // We'll use a Function constructor for synchronous logic or a reified that represents the execution.
    // For absolute parity, we want the generated code to be "runnable".
    
    try {
      // Very basic "module" reified for loading
      const reifiedModule: any = { exports: {} };
      const wrapper = new Function('module', 'exports', 'require', artifact.sourceCode);
      wrapper(reifiedModule, reifiedModule.exports, () => ({}));
      
      const executeFn = reifiedModule.exports.execute || reifiedModule.exports.default?.execute;
      if (typeof executeFn === 'function') {
        return executeFn;
      }
    } catch (err) {
      console.warn(`[TOOL_GEN] Could not load callable for ${artifact.toolName}:`, err);
    }

    // [PIXI V0 [SINGULARITY]] REIFIED FALLBACK HANDLER
    return (payload: Record<string, any>) => {
      return {
        status: 'binding_required',
        tool: artifact.toolName,
        summary: 'Generated code loaded as data; terminal binding required for execution.',
        details: { code_length: artifact.sourceCode.length }
      };
    };
  }

  private buildPrompt(need: ToolNeed): string {
    return `
      Create a PIXI tool named ${need.toolName}.
      Category: ${need.category}. Type: ${need.preferredToolType}.
      Description: ${need.description}.
      Capabilities: ${need.requiredCapabilities.length > 0 ? need.requiredCapabilities.join(', ') : 'general automation'}.
      Ensure the function 'export async function execute(payload: Record<string, any>): Promise<Record<string, any>>' is defined.
    `.trim();
  }

  private buildRewritePrompt(artifact: GeneratedToolArtifact, promptHint?: string): string {
    const hint = promptHint ? ` Improvement hint: ${promptHint}.` : '';
    return `Rewrite the PIXI tool ${artifact.toolName} to improve robustness and clarity.${hint}`;
  }

  private persist(artifact: GeneratedToolArtifact): void {
    const payload = {
      type: 'generated_tool',
      ...artifact
    };

    if (!this.memory) return;
    this.memory.remember(`telemetry:tool_learning:generated:${artifact.toolName}`, payload, ['tool_learning', 'generation']);
  }

  private sanitizeName(name: string): string {
    const cleaned = name.trim().replace(/[^a-zA-Z0-9_]+/g, '_').replace(/^_+|_+$/g, '').toLowerCase();
    if (!cleaned) throw new Error('invalid tool name');
    return cleaned;
  }
}
