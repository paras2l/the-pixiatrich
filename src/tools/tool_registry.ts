import { v4 as uuidv4 } from 'uuid';

export interface Tool {
  name: string;
  description: string;
  inputSchema: Record<string, any>;
  execute: (payload: any) => Promise<any>;
}

export class ToolRegistry {
  private tools: Map<string, Tool> = new Map();

  register(tool: Tool): void {
    this.tools.set(tool.name, tool);
  }

  get(name: string): Tool | undefined {
    return this.tools.get(name);
  }

  list(): Tool[] {
    return Array.from(this.tools.values());
  }

  findBest(query: string): Tool[] {
    return this.list().filter(t => t.description.includes(query));
  }
}

export const toolRegistry = new ToolRegistry();

