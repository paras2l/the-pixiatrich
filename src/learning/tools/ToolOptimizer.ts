import { SovereignMemory } from '../../core/memory/SovereignMemory';
import { ToolRegistry, RegisteredTool } from './ToolRegistry';

export interface ToolOptimizationReport {
  generatedAt: string;
  totalTools: number;
  optimizedTools: number;
  suggestions: any[];
  metadata: Record<string, any>;
  notes: string[];
}

/**
 * Improves existing tools using usage and performance signals.
 */
export class ToolOptimizer {
  constructor(
    private memory: SovereignMemory,
    private toolRegistry: ToolRegistry,
    private codeAgent?: any
  ) {}

  public async optimize(params?: { minUsage?: number, applyChanges?: boolean }): Promise<ToolOptimizationReport> {
    const minUsage = params?.minUsage ?? 3;
    const applyChanges = params?.applyChanges ?? false;
    
    const toolList = this.toolRegistry.listTools();
    const suggestions: any[] = [];
    const notes: string[] = [];
    let optimized = 0;

    for (const item of toolList) {
      const record = this.toolRegistry.getTool(item.tool_name);
      if (!record) continue;

      const suggestion = this.analyzeRecord(record, minUsage);
      if (!suggestion) continue;

      suggestions.push(suggestion);
      if (suggestion.notes) notes.push(...suggestion.notes);

      if (applyChanges) {
        this.applySuggestion(record, suggestion);
        optimized++;
      }
    }

    const report: ToolOptimizationReport = {
      generatedAt: new Date().toISOString(),
      totalTools: toolList.length,
      optimizedTools: optimized,
      suggestions,
      metadata: { min_usage: minUsage, apply_changes: applyChanges },
      notes
    };

    this.persist(report);
    return report;
  }

  public async optimizeTool(toolName: string, params?: { applyChanges?: boolean }): Promise<ToolOptimizationReport> {
    const record = this.toolRegistry.getTool(toolName);
    const applyChanges = params?.applyChanges ?? false;

    if (!record) {
      return {
        generatedAt: new Date().toISOString(),
        totalTools: 0,
        optimizedTools: 0,
        suggestions: [],
        metadata: { missing_tool: toolName },
        notes: ['tool not found']
      };
    }

    const suggestion = this.analyzeRecord(record, 1);
    const suggestions = suggestion ? [suggestion] : [];
    
    if (applyChanges && suggestion) {
      this.applySuggestion(record, suggestion);
    }

    const report: ToolOptimizationReport = {
      generatedAt: new Date().toISOString(),
      totalTools: 1,
      optimizedTools: (applyChanges && suggestion) ? 1 : 0,
      suggestions,
      metadata: { tool_name: toolName, apply_changes: applyChanges },
      notes: suggestion ? [...(suggestion.notes || [])] : []
    };

    this.persist(report);
    return report;
  }

  private analyzeRecord(record: RegisteredTool, minUsage: number): any | null {
    if (record.usageCount < minUsage && record.status !== 'active') {
      return {
        tool_name: record.toolName,
        action: 'deprecate_candidate',
        reason: 'low usage and not yet active',
        confidence: 0.6,
        notes: ['review whether the tool should be kept or merged']
      };
    }

    const failureRate = 1.0 - this.calculateSuccessRate(record);
    if (failureRate > 0.25) {
      return {
        tool_name: record.toolName,
        action: 'harden_validation',
        reason: `failure rate is ${(failureRate * 100).toFixed(1)}%`,
        confidence: 0.82,
        notes: ['tighten input validation', 'add fallback output shape checks']
      };
    }

    if (record.usageCount >= minUsage && this.calculateSuccessRate(record) >= 0.95) {
      return {
        tool_name: record.toolName,
        action: 'streamline_success_path',
        reason: 'high success rate suggests the tool can be optimized',
        confidence: 0.7,
        notes: ['consider caching stable substeps', 'reduce prompt size in generator']
      };
    }

    return null;
  }

  private applySuggestion(record: RegisteredTool, suggestion: any): void {
    const action = suggestion.action;
    const reason = suggestion.reason;

    if (reason) {
      record.optimizerNotes.push(reason);
    }

    if (action === 'deprecate_candidate') {
      this.toolRegistry.deactivate(record.toolName, reason);
    } else if (action === 'harden_validation') {
      this.toolRegistry.markValidated(record.toolName, ['optimizer: harden validation']);
    }
  }

  private calculateSuccessRate(tool: RegisteredTool): number {
    const total = tool.successCount + tool.failureCount;
    if (total === 0) return 1.0;
    return tool.successCount / total;
  }

  private persist(report: ToolOptimizationReport): void {
    const payload = {
      type: 'tool_optimization',
      ...report
    };

    if (!this.memory) return;
    this.memory.remember(`telemetry:tool_learning:last_optimization`, payload, ['tool_learning', 'optimization']);
  }
}
