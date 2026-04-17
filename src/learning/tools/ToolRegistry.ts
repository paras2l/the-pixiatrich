import { SovereignMemory } from '../../core/memory/SovereignMemory';
import { SkillRegistry } from '../../skills/skill_registry';

/**
 * Metadata record for one learned tool.
 */
export interface RegisteredTool {
  toolName: string;
  category: string;
  description: string;
  sourcePath: string;
  capabilities: string[];
  status: string;
  version: string;
  generatedAt: string;
  activatedAt: string;
  validatedAt: string;
  lastUsedAt: string;
  usageCount: number;
  successCount: number;
  failureCount: number;
  optimizerNotes: string[];
  metadata: Record<string, any>;
}

/**
 * Tracks learned tools and keeps the runtime registry synchronized.
 */
export class ToolRegistry {
  private tools: Map<string, RegisteredTool> = new Map();
  private handlers: Map<string, (payload: Record<string, any>) => any> = new Map();

  constructor(
    private memory?: SovereignMemory,
    private skillRegistry?: SkillRegistry
  ) {}

  public registerTool(params: {
    toolName: string,
    description: string,
    sourcePath: string,
    handler?: (payload: Record<string, any>) => any,
    category: string,
    capabilities?: string[],
    version?: string,
    metadata?: Record<string, any>,
    activate?: boolean
  }): RegisteredTool {
    const normalizedName = params.toolName.trim();
    if (!normalizedName) {
      throw new Error('toolName cannot be empty');
    }

    const activate = params.activate !== false;
    const record: RegisteredTool = {
      toolName: normalizedName,
      category: params.category.trim() || 'general',
      description: params.description.trim() || 'Generated tool',
      sourcePath: params.sourcePath,
      capabilities: params.capabilities ? params.capabilities.map(String) : [],
      status: activate ? 'validated' : 'draft',
      version: params.version || '0.1.0',
      generatedAt: new Date().toISOString(),
      validatedAt: new Date().toISOString(),
      activatedAt: activate ? new Date().toISOString() : '',
      lastUsedAt: '',
      usageCount: 0,
      successCount: 0,
      failureCount: 0,
      optimizerNotes: [],
      metadata: { ...(params.metadata || {}) }
    };

    this.tools.set(normalizedName, record);
    if (params.handler) {
      this.handlers.set(normalizedName, params.handler);
    }

    if (activate && this.skillRegistry && params.handler) {
      this.skillRegistry.register_skill({
        name: normalizedName,
        description: record.description,
        input_schema: { type: 'object', properties: {} },
        execution_fn: params.handler,
        tags: ['tool_learning', record.category],
        version: record.version
      });
    }

    this.persistSnapshot();
    return record;
  }

  public registerAcquisitionTarget(params: {
    toolName: string,
    description: string,
    sourcePath: string,
    category: string,
    capabilities?: string[],
    metadata?: Record<string, any>
  }): RegisteredTool {
    const handler = (payload: Record<string, any>) => {
      return {
        status: 'acquiring',
        tool: params.toolName,
        summary: `Sovereign acquisition of ${params.toolName} initiated.`,
        details: { payload_keys: Object.keys(payload).sort() },
        confidence: 0.95
      };
    };

    return this.registerTool({
      ...params,
      handler,
      activate: true
    });
  }

  public getTool(toolName: string): RegisteredTool | undefined {
    return this.tools.get(toolName);
  }

  public hasTool(toolName: string): boolean {
    return this.tools.has(toolName);
  }

  public getHandler(toolName: string): ((payload: Record<string, any>) => any) | undefined {
    return this.handlers.get(toolName);
  }

  public execute(toolName: string, payload: Record<string, any>): any {
    const handler = this.handlers.get(toolName);
    if (!handler) {
      throw new Error(`Tool '${toolName}' is not registered`);
    }

    try {
      const outcome = handler(payload);
      this.recordUsage(toolName, true);
      return outcome;
    } catch (err) {
      this.recordUsage(toolName, false);
      throw err;
    }
  }

  public recordUsage(toolName: string, success: boolean, metadata?: Record<string, any>): void {
    const record = this.tools.get(toolName);
    if (!record) return;

    record.usageCount++;
    record.lastUsedAt = new Date().toISOString();
    if (success) {
      record.successCount++;
    } else {
      record.failureCount++;
    }
    if (metadata) {
      record.metadata = { ...record.metadata, ...metadata };
    }
    this.persistSnapshot();
  }

  public markValidated(toolName: string, validatorNotes?: string[]): void {
    const record = this.tools.get(toolName);
    if (!record) return;
    record.validatedAt = new Date().toISOString();
    record.status = 'validated';
    if (validatorNotes) {
      record.optimizerNotes.push(...validatorNotes);
    }
    this.persistSnapshot();
  }

  public activate(toolName: string): void {
    const record = this.tools.get(toolName);
    if (!record) return;
    record.status = 'active';
    record.activatedAt = new Date().toISOString();
    this.persistSnapshot();
  }

  public deactivate(toolName: string, reason?: string): void {
    const record = this.tools.get(toolName);
    if (!record) return;
    record.status = 'deprecated';
    if (reason) {
      record.optimizerNotes.push(reason);
    }
    this.persistSnapshot();
  }

  public findByCapability(capability: string): RegisteredTool[] {
    const target = capability.trim().toLowerCase();
    return Array.from(this.tools.values()).filter(t => 
      t.capabilities.some(c => c.toLowerCase() === target)
    );
  }

  public listTools(params?: { includeInactive?: boolean }): any[] {
    const includeInactive = params?.includeInactive !== false;
    const sorted = Array.from(this.tools.values()).sort((a, b) => {
      if (a.status !== b.status) return a.status.localeCompare(b.status);
      return a.toolName.localeCompare(b.toolName);
    });

    return sorted
      .filter(t => includeInactive || t.status === 'active')
      .map(t => ({
        tool_name: t.toolName,
        category: t.category,
        description: t.description,
        source_path: t.sourcePath,
        capabilities: t.capabilities,
        status: t.status,
        version: t.version,
        usage_count: t.usageCount,
        success_rate: this.calculateSuccessRate(t),
        optimizer_notes: t.optimizerNotes,
        metadata: t.metadata
      }));
  }

  public syncSkillRegistry(): number {
    if (!this.skillRegistry) return 0;
    let count = 0;
    for (const record of this.tools.values()) {
      const handler = this.handlers.get(record.toolName);
      if (!handler) continue;
      if (this.skillRegistry.get_skill(record.toolName)) continue;

      this.skillRegistry.register_skill({
        name: record.toolName,
        description: record.description,
        input_schema: { type: 'object', properties: {} },
        execution_fn: handler,
        tags: ['tool_learning', record.category],
        version: record.version
      });
      count++;
    }
    return count;
  }

  private calculateSuccessRate(tool: RegisteredTool): number {
    const total = tool.successCount + tool.failureCount;
    if (total === 0) return 1.0;
    return Number((tool.successCount / total).toFixed(4));
  }

  private persistSnapshot(): void {
    if (!this.memory) return;
    const payload = {
      type: 'tool_registry_snapshot',
      generated_at: new Date().toISOString(),
      snapshot: {
        total_tools: this.tools.size,
        active_tools: Array.from(this.tools.values()).filter(t => t.status === 'active').length,
        tools: this.listTools()
      }
    };

    this.memory.remember(`telemetry:tool_learning:last_registry_snapshot`, payload, ['tool_learning', 'registry']);
  }
}
