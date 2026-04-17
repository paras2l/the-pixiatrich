// Skill Registry system for PIXI (TypeScript)
// Provides dynamic tool registry, schema validation, and skill execution

export type SkillHandler = (payload: Record<string, any>) => any;

export class SkillRegistryError extends Error {}
export class SkillNotFoundError extends SkillRegistryError {}
export class SkillValidationError extends SkillRegistryError {}

export interface SkillDefinition {
  name: string;
  description: string;
  input_schema: Record<string, any>;
  execution_fn: SkillHandler;
  tags: string[];
  version: string;
  run(payload: Record<string, any>): any;
  to_summary(include_schema?: boolean): Record<string, any>;
}

export class SkillDefinitionImpl implements SkillDefinition {
  name: string;
  description: string;
  input_schema: Record<string, any>;
  execution_fn: SkillHandler;
  tags: string[];
  version: string;

  constructor(opts: Omit<SkillDefinition, 'run' | 'to_summary'>) {
    Object.assign(this, opts);
  }

  run(payload: Record<string, any>): any {
    return this.execution_fn(payload);
  }

  to_summary(include_schema: boolean = false): Record<string, any> {
    const data: Record<string, any> = {
      name: this.name,
      description: this.description,
      version: this.version,
      tags: [...this.tags],
    };
    if (include_schema) data.input_schema = this.input_schema;
    return data;
  }
}

export class SchemaValidator {
  private static ALLOWED_TYPES: Record<string, any> = {
    string: String,
    number: Number,
    integer: Number,
    boolean: Boolean,
    object: Object,
    array: Array,
  };

  validate(payload: Record<string, any>, schema: Record<string, any>, skill_name: string): void {
    const schema_type = schema.type || 'object';
    if (schema_type !== 'object') throw new SkillValidationError(`Invalid schema for ${skill_name}: top-level type must be 'object'.`);
    const required_fields = schema.required || [];
    if (!Array.isArray(required_fields)) throw new SkillValidationError(`Invalid schema for ${skill_name}: 'required' must be a list.`);
    for (const key of required_fields) {
      if (!(key in payload)) throw new SkillValidationError(`Skill '${skill_name}' missing required input: '${key}'.`);
    }
    const properties = schema.properties || {};
    if (typeof properties !== 'object') throw new SkillValidationError(`Invalid schema for ${skill_name}: 'properties' must be an object.`);
    for (const key in payload) {
      if (!(key in properties)) continue;
      const prop_schema = properties[key] || {};
      const expected_type = prop_schema.type;
      if (!expected_type) continue;
      if (!(expected_type in SchemaValidator.ALLOWED_TYPES)) throw new SkillValidationError(`Invalid schema type '${expected_type}' for ${skill_name}.${key}.`);
      const expected = SchemaValidator.ALLOWED_TYPES[expected_type];
      if (expected_type === 'integer' && !Number.isInteger(payload[key])) throw new SkillValidationError(`Skill '${skill_name}' expected '${key}' to be integer; got ${typeof payload[key]}.`);
      if (expected_type !== 'integer' && typeof payload[key] !== expected_type) throw new SkillValidationError(`Skill '${skill_name}' expected '${key}' to be ${expected_type}; got ${typeof payload[key]}.`);
    }
  }
}

export class SkillRegistry {
  private skills: Record<string, SkillDefinitionImpl> = {};
  private validator = new SchemaValidator();

  constructor() {
    this.registerBuiltinSkills();
  }

  register_skill(opts: Omit<SkillDefinition, 'run' | 'to_summary'>): SkillDefinitionImpl {
    const normalized_name = opts.name.trim();
    if (!normalized_name) throw new SkillRegistryError('Skill name cannot be empty.');
    if (typeof opts.execution_fn !== 'function') throw new SkillRegistryError(`Skill '${normalized_name}' execution_fn must be callable.`);
    if (typeof opts.input_schema !== 'object') throw new SkillRegistryError(`Skill '${normalized_name}' input schema must be a dict.`);
    this.validator.validate({}, { type: 'object', properties: {} }, normalized_name);
    const skill = new SkillDefinitionImpl({ ...opts, name: normalized_name });
    this.skills[normalized_name] = skill;
    return skill;
  }

  get_skill(name: string): SkillDefinitionImpl | undefined {
    return this.skills[name];
  }

  list_skills(include_schema: boolean = false): Record<string, any>[] {
    return Object.keys(this.skills).sort().map(name => this.skills[name].to_summary(include_schema));
  }

  unregister_skill(name: string): boolean {
    if (name in this.skills) {
      delete this.skills[name];
      return true;
    }
    return false;
  }

  execute_skill(skill_name: string, payload: Record<string, any>): string {
    const result = this.execute_skill_raw(skill_name, payload);
    return typeof result === 'string' ? result : JSON.stringify(result);
  }

  execute_skill_raw(skill_name: string, payload: Record<string, any>): any {
    const skill = this.get_skill(skill_name);
    if (!skill) throw new SkillNotFoundError(`Unknown skill: ${skill_name}`);
    this.validator.validate(payload, skill.input_schema, skill_name);
    return skill.run(payload);
  }

  private registerBuiltinSkills(): void {
    this.register_skill({
      name: 'analyze_goal',
      description: 'Analyze user goal and return concise intent summary.',
      input_schema: {
        type: 'object',
        required: ['goal'],
        properties: { goal: { type: 'string' } },
      },
      execution_fn: (payload) => {
        const goal = String(payload.goal || 'unknown').trim();
        const words = goal.split(' ').filter(Boolean);
        return `Goal analyzed (${words.length} words): ${goal}`;
      },
      tags: ['planning', 'core'],
      version: '1.0.0',
    });
    this.register_skill({
      name: 'collect_context',
      description: 'Format context snapshot into human-readable summary.',
      input_schema: {
        type: 'object',
        required: ['context'],
        properties: { context: { type: 'object' } },
      },
      execution_fn: (payload) => {
        const context = payload.context || {};
        if (typeof context !== 'object') return 'Context collected: invalid context format';
        const parts = Object.entries(context).map(([k, v]) => `${k}=${v}`);
        return 'Context collected: ' + parts.join(', ');
      },
      tags: ['context', 'core'],
      version: '1.0.0',
    });
    this.register_skill({
      name: 'synthesize_response',
      description: 'Produce execution guidance for one plan step.',
      input_schema: {
        type: 'object',
        required: ['step'],
        properties: { step: { type: 'string' }, goal: { type: 'string' } },
      },
      execution_fn: (payload) => {
        const goal = String(payload.goal || 'goal');
        const step = String(payload.step || 'step');
        return `Execution guidance synthesized for '${step}' under goal '${goal}'.`;
      },
      tags: ['planning', 'execution', 'core'],
      version: '1.0.0',
    });
    this.register_skill({
      name: 'produce_checklist',
      description: 'Generate short checklist for follow-up work.',
      input_schema: {
        type: 'object',
        required: ['goal'],
        properties: { goal: { type: 'string' } },
      },
      execution_fn: (payload) => {
        const goal = String(payload.goal || 'goal');
        return `Checklist:\n1. Confirm objective for: ${goal}\n2. Execute highest-priority action\n3. Validate output and log learnings`;
      },
      tags: ['planning', 'support'],
      version: '1.0.0',
    });
    this.register_skill({
      name: 'research_snapshot',
      description: 'Return a deterministic research snapshot from a topic.',
      input_schema: {
        type: 'object',
        required: ['topic'],
        properties: { topic: { type: 'string' }, depth: { type: 'string' } },
      },
      execution_fn: (payload) => {
        const topic = String(payload.topic || 'general topic');
        const depth = String(payload.depth || 'standard');
        return `Research snapshot ready for '${topic}' at depth '${depth}'.`;
      },
      tags: ['research', 'example'],
      version: '1.0.0',
    });
    this.register_skill({
      name: 'automation_blueprint',
      description: 'Create a deterministic automation blueprint for a workflow.',
      input_schema: {
        type: 'object',
        required: ['workflow'],
        properties: { workflow: { type: 'string' }, priority: { type: 'string' } },
      },
      execution_fn: (payload) => {
        const workflow = String(payload.workflow || 'workflow');
        const priority = String(payload.priority || 'normal');
        return `Automation blueprint drafted for '${workflow}' with priority '${priority}'.`;
      },
      tags: ['automation', 'example'],
      version: '1.0.0',
    });
  }
}

