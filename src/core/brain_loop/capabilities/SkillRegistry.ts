export type SkillHandler = (payload: Record<string, any>) => any;

export interface SkillDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, any>;
  executionFn: SkillHandler;
  tags: string[];
  version: string;
}

/**
 * [PIXI] Skill Registry
 * 
 * Manages dynamic capability registration, discovery, and execution.
 * Ensures input payloads satisfy defined schemas before execution.
 */
export class SkillRegistry {
  private skills: Map<string, SkillDefinition> = new Map();

  constructor() {
    this.registerBuiltinSkills();
  }

  /**
   * Registers a new skill in the system.
   */
  public registerSkill(def: Partial<SkillDefinition> & { name: string; executionFn: SkillHandler }): SkillDefinition {
    const skill: SkillDefinition = {
      name: def.name,
      description: def.description || 'No description',
      inputSchema: def.inputSchema || { type: 'object', properties: {} },
      executionFn: def.executionFn,
      tags: def.tags || [],
      version: def.version || '1.0.0'
    };

    this.skills.set(skill.name, skill);
    return skill;
  }

  /**
   * Returns a skill definition by name.
   */
  public getSkill(name: string): SkillDefinition | undefined {
    return this.skills.get(name);
  }

  /**
   * Lists all registered skills.
   */
  public listSkills(): SkillDefinition[] {
    return Array.from(this.skills.values()).sort((a, b) => a.name.localeCompare(b.name));
  }

  /**
   * Executes a skill by name with schema validation.
   */
  public async executeSkill(name: string, payload: Record<string, any>): Promise<any> {
    const skill = this.skills.get(name);
    if (!skill) throw new Error(`Skill not found: ${name}`);

    // Basic Validation (reifying the logic from SchemaValidator)
    this.validatePayload(payload, skill.inputSchema, name);

    return await Promise.resolve(skill.executionFn(payload));
  }

  private validatePayload(payload: Record<string, any>, schema: Record<string, any>, skillName: string): void {
    const required = schema.required || [];
    for (const key of required) {
      if (!(key in payload)) {
        throw new Error(`Skill '${skillName}' missing required input: '${key}'`);
      }
    }
  }

  private registerBuiltinSkills(): void {
    this.registerSkill({
      name: 'analyze_goal',
      description: 'Analyze user goal and return concise intent summary.',
      inputSchema: {
        type: 'object',
        required: ['goal'],
        properties: { goal: { type: 'string' } }
      },
      executionFn: (p) => `Goal analyzed: ${p.goal}`
    });

    this.registerSkill({
      name: 'collect_context',
      description: 'Format context snapshot into human-readable summary.',
      inputSchema: {
        type: 'object',
        required: ['context'],
        properties: { context: { type: 'object' } }
      },
      executionFn: (p) => `Context collected for ${Object.keys(p.context).length} fields.`
    });
  }
}
