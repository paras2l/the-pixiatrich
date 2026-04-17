import { SovereignMemory } from '../../core/memory/SovereignMemory';
import { GeneratedToolArtifact } from './ToolGenerator';
import { ToolRegistry } from './ToolRegistry';

export interface ToolValidationReport {
  toolName: string;
  sourcePath: string;
  syntaxOk: boolean;
  securityOk: boolean;
  performanceOk: boolean;
  activationAllowed: boolean;
  checks: Record<string, any>;
  issues: string[];
  metrics: Record<string, any>;
  validatedAt: string;
}

/**
 * Performs syntax, security, and runtime validation on generated tools.
 */
export class ToolValidator {
  private readonly BANNED_KEYWORDS = [
    'unsafe', 'eval', 'Function(', 'process.exit', 'XMLHttpRequest', 'fetch('
  ];

  constructor(
    private memory: SovereignMemory,
    private toolRegistry: ToolRegistry
  ) {}

  public async validate(artifact: GeneratedToolArtifact, params?: { 
    samplePayload?: Record<string, any>, 
    maxRuntimeMs?: number 
  }): Promise<ToolValidationReport> {
    const sample = params?.samplePayload || this.defaultSamplePayload(artifact);
    const maxRuntime = params?.maxRuntimeMs || 25.0;
    const issues: string[] = [];
    const checks: Record<string, any> = {};

    const syntaxOk = this.checkSyntax(artifact.sourceCode, artifact.sourcePath, issues, checks);
    const securityOk = this.checkSecurity(artifact.sourceCode, issues, checks);
    
    let performanceOk = false;
    let runtimeOutput: any = null;
    let runtimeMs: number | null = null;

    if (syntaxOk && securityOk && artifact.inMemoryCallable) {
      try {
        const start = performance.now();
        runtimeOutput = await artifact.inMemoryCallable(sample);
        runtimeMs = performance.now() - start;
        
        checks['runtime_ms'] = runtimeMs;
        checks['runtime_output_keys'] = runtimeOutput && typeof runtimeOutput === 'object' ? Object.keys(runtimeOutput).sort() : [];
        
        performanceOk = runtimeMs <= maxRuntime;
        if (!performanceOk) {
          issues.push(`runtime exceeded threshold: ${runtimeMs.toFixed(2)}ms > ${maxRuntime.toFixed(2)}ms`);
        }
      } catch (err: any) {
        issues.push(`runtime error during validation: ${err.message}`);
        performanceOk = false;
      }
    }

    const activationAllowed = syntaxOk && securityOk && performanceOk;
    const report: ToolValidationReport = {
      toolName: artifact.toolName,
      sourcePath: artifact.sourcePath,
      syntaxOk,
      securityOk,
      performanceOk,
      activationAllowed,
      checks,
      issues,
      metrics: {
        sample_payload_keys: Object.keys(sample).sort(),
        runtime_output: runtimeOutput
      },
      validatedAt: new Date().toISOString()
    };

    this.persist(report);
    return report;
  }

  public async validateHandler(toolName: string, payload: Record<string, any>): Promise<ToolValidationReport> {
    const handler = this.toolRegistry.getHandler(toolName);
    const tool = this.toolRegistry.getTool(toolName);

    if (!handler) {
      return {
        toolName,
        sourcePath: tool?.sourcePath || '',
        syntaxOk: false,
        securityOk: false,
        performanceOk: false,
        activationAllowed: false,
        issues: ['tool handler unavailable'],
        checks: { handler_present: false },
        metrics: {},
        validatedAt: new Date().toISOString()
      };
    }

    const start = performance.now();
    try {
      const output = await handler(payload);
      const runtimeMs = performance.now() - start;
      const ok = runtimeMs <= 25.0;
      
      return {
        toolName,
        sourcePath: tool?.sourcePath || '',
        syntaxOk: true,
        securityOk: true,
        performanceOk: ok,
        activationAllowed: ok,
        checks: { handler_present: true, runtime_ms: runtimeMs },
        issues: ok ? [] : [`handler runtime ${runtimeMs.toFixed(2)}ms exceeded threshold`],
        metrics: { output },
        validatedAt: new Date().toISOString()
      };
    } catch (err: any) {
      return {
        toolName,
        sourcePath: tool?.sourcePath || '',
        syntaxOk: true,
        securityOk: true,
        performanceOk: false,
        activationAllowed: false,
        checks: { handler_present: true },
        issues: [String(err)],
        metrics: {},
        validatedAt: new Date().toISOString()
      };
    }
  }

  private checkSyntax(source: string, sourcePath: string, issues: string[], checks: Record<string, any>): boolean {
    // In TS, we check for 'export async function execute' or 'export function execute'
    const hasExecute = source.includes('export async function execute') || source.includes('export function execute');
    if (!hasExecute) {
      issues.push('missing execute(payload) entrypoint export');
    }

    checks['has_execute'] = hasExecute;
    checks['source_length'] = source.length;
    return hasExecute;
  }

  private checkSecurity(source: string, issues: string[], checks: Record<string, any>): boolean {
    const bannedHits: string[] = [];

    this.BANNED_KEYWORDS.forEach(keyword => {
      if (source.includes(keyword)) {
        bannedHits.push(keyword);
      }
    });

    checks['banned_hits'] = bannedHits;
    if (bannedHits.length > 0) {
      issues.push(...bannedHits.map(hit => `security issue: contains banned keyword '${hit}'`));
    }

    return bannedHits.length === 0;
  }

  private defaultSamplePayload(artifact: GeneratedToolArtifact): Record<string, any> {
    return {
      task: `validate ${artifact.toolName}`,
      goal: artifact.description || artifact.toolName,
      context: { source_path: artifact.sourcePath }
    };
  }

  private persist(report: ToolValidationReport): void {
    const payload = {
      type: 'tool_validation',
      ...report
    };

    if (!this.memory) return;
    this.memory.remember(`telemetry:tool_learning:validation:${report.toolName}`, payload, ['tool_learning', 'validation']);
  }
}
