import { v4 as uuidv4 } from 'uuid';

export interface ToolNeed {
  needId: string;
  toolName: string;
  category: string;
  description: string;
  preferredToolType: 'script' | 'api' | 'agent';
  requiredCapabilities: string[];
  confidence: number;
  urgency: 'low' | 'medium' | 'high' | 'critical';
  context: Record<string, any>;
  metadata: Record<string, any>;
  detectedAt: string;
}

/**
 * [PIXI] Tool Detector
 * 
 * Analyzes tasks, plans, action results, and memory patterns to detect
 * missing capabilities that should be autonomously acquired.
 */
export class ToolDetector {
  private readonly ERROR_PATTERNS = [
    /no tool found for/i,
    /missing capability/i,
    /failed to execute.*not found/i,
    /unsupported action/i,
    /attributeerror.*has no attribute/i
  ];

  public detectFromTaskResult(result: any): ToolNeed | null {
    if (result.success !== false) return null;

    const error = String(result.error || result.details?.error || '').toLowerCase();
    
    // 1. Simple heuristic: look for "missing tool" signals
    const isMissingTool = this.ERROR_PATTERNS.some(p => p.test(error));
    if (!isMissingTool) return null;

    // 2. Extract tool name hint
    const nameMatch = error.match(/tool\s+['"]?([a-zA-Z0-9_]+)['"]?/i) || 
                      error.match(/capability\s+['"]?([a-zA-Z0-9_]+)['"]?/i);
    const toolName = nameMatch ? nameMatch[1] : 'unknown_tool';

    return this.createNeed({
      toolName,
      category: 'automation',
      description: `Automatically detected need for ${toolName} due to error: ${error}`,
      urgency: 'medium',
      confidence: 0.75,
      context: { source: 'runtime_error', error }
    });
  }

  public detectFromPlan(plan: any): ToolNeed[] {
    const needs: ToolNeed[] = [];
    if (!plan.steps) return needs;

    for (const step of plan.steps) {
      // [PIXI V0 [SINGULARITY]] REIFIED CAPABILITY DETECTION
      if (step.tool === 'ACQUIRE_TOOL' || (step.notes && step.notes.includes('acquire tool'))) {
        needs.push(this.createNeed({
          toolName: step.acquiredToolName || 'new_capability',
          category: 'planning',
          description: `Required for plan step: ${step.description}`,
          urgency: 'high',
          confidence: 0.85,
          context: { source: 'planning', stepId: step.id }
        }));
      }
    }
    return needs;
  }

  private createNeed(input: Partial<ToolNeed>): ToolNeed {
    return {
      needId: `need-${uuidv4().substring(0, 8)}`,
      toolName: input.toolName || 'unknown',
      category: input.category || 'general',
      description: input.description || '',
      preferredToolType: input.preferredToolType || 'script',
      requiredCapabilities: input.requiredCapabilities || [],
      confidence: input.confidence ?? 0.5,
      urgency: input.urgency || 'low',
      context: input.context || {},
      metadata: input.metadata || {},
      detectedAt: new Date().toISOString()
    };
  }
}
