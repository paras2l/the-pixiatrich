export interface LearnedTool {
  id: string;
  name: string;
  type: string;
  description: string;
  sourceCode: string;
  sourcePath: string;
  status: 'validating' | 'approved' | 'rejected';
  metadata: Record<string, any>;
  learnedAt: string;
}

/**
 * [PIXI] Tool Registry
 * 
 * Manages the lifecycle of autonomously acquired tools.
 * Tracks source origin, validation status, and deployment into the main Skill System.
 */
export class ToolRegistry {
  private learnedTools: Map<string, LearnedTool> = new Map();

  public registerLearnedTool(tool: LearnedTool): void {
    this.learnedTools.set(tool.id, tool);
    console.log(`🧠 [LEARNING] New Tool Logged: ${tool.name} [Status: ${tool.status}]`);
  }

  public getTool(toolId: string): LearnedTool | undefined {
    return this.learnedTools.get(toolId);
  }

  public approveTool(toolId: string): void {
    const tool = this.learnedTools.get(toolId);
    if (tool) {
      tool.status = 'approved';
      console.log(`✅ [LEARNING] Tool Approved for Deployment: ${tool.name}`);
    }
  }

  public rejectTool(toolId: string, reason: string): void {
    const tool = this.learnedTools.get(toolId);
    if (tool) {
      tool.status = 'rejected';
      tool.metadata.rejectionReason = reason;
    }
  }

  public listTools(status?: LearnedTool['status']): LearnedTool[] {
    const all = Array.from(this.learnedTools.values());
    return status ? all.filter(t => t.status === status) : all;
  }

  public exportForSkillRegistry(): any[] {
    return this.listTools('approved').map(t => ({
      name: t.name,
      description: t.description,
      type: t.type,
      parameters: t.metadata.parameters || {},
      learned: true
    }));
  }
}
