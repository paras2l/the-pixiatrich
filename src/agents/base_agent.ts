// Full REIFIED PIXI LOGIC/PIXI/agents/base_agent.py

export interface BaseAgent {
  name: string;
  role: string;
}

export class Agent implements BaseAgent {
  name: string;
  role: string;

  constructor(name: string, role: string) {
    this.name = name;
    this.role = role;
  }

  describe(): string {
    return `${this.name} (${this.role})`;
  }
}


