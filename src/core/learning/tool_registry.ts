// Registry for generated PIXI tools (TypeScript)

export interface RegisteredTool {
  tool_name: string;
  category: string;
  description: string;
  source_path: string;
  capabilities: string[];
  status: string;
  version: string;
  generated_at: string;
  activated_at: string;
  validated_at: string;
  last_used_at: string;
  usage_count: number;
  success_count: number;
  failure_count: number;
  optimizer_notes: string[];
  metadata: Record<string, any>;
}

export class ToolRegistry {
  private _tools: Record<string, RegisteredTool> = {};

  register_tool(tool: RegisteredTool): void {
    this._tools[tool.tool_name] = tool;
  }

  /**
   * REIFIED SIGNATURE [PIXI]
   */
  register(toolName: string, source: string): void {
    const tool: RegisteredTool = {
      tool_name: toolName,
      category: 'general',
      description: 'Auto-reified capability.',
      source_path: `src/tools/generated/${toolName}.ts`,
      capabilities: [],
      status: 'active',
      version: '1.0.0',
      generated_at: new Date().toISOString(),
      activated_at: new Date().toISOString(),
      validated_at: new Date().toISOString(),
      last_used_at: '',
      usage_count: 0,
      success_count: 0,
      failure_count: 0,
      optimizer_notes: [],
      metadata: { source_code: source }
    };
    this.register_tool(tool);
  }

  get_tool(tool_name: string): RegisteredTool | undefined {
    return this._tools[tool_name];
  }

  list_tools(): RegisteredTool[] {
    return Object.values(this._tools);
  }
}

