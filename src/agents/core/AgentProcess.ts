import { v4 as uuidv4 } from 'uuid';
import { extensionProxy } from '../../core/integration/ExtensionProxy.ts';

export enum AgentStatus {
  IDLE = 'idle',
  BUSY = 'busy',
  DEGRADED = 'degraded',
  OFFLINE = 'offline'
}

export interface AgentCapability {
  name: string;
  proficiency: number;
  tags: string[];
}

export interface Boundary {
  id: string;
  type: string;
  rule: string;
  enabled: boolean;
}

/**
 * PIXI V0 [SINGULARITY] [PIXI] Agent Process
 * 
 * Capability:
 * - Autonomous State Management.
 * - Sovereignty Boundary Validation.
 * - Command Override Systems.
 */
export class AgentProcess {
  public agent_id: string;
  public name: string;
  public role: string;
  public status: AgentStatus = AgentStatus.IDLE;
  public capabilities: AgentCapability[] = [];
  public boundaries: Boundary[] = [];
  public task_queue: any[] = [];
  public metadata: any = {};
  public last_active: string;

  constructor(params: { name: string, role: string, capabilities: AgentCapability[], boundaries?: Boundary[], metadata?: any }) {
    this.agent_id = `agent-${uuidv4().slice(0, 8)}`;
    this.name = params.name;
    this.role = params.role;
    this.capabilities = params.capabilities;
    this.boundaries = params.boundaries || this.getDefaultBoundaries();
    this.metadata = params.metadata || {};
    this.last_active = new Date().toISOString();
  }

  /**
   * High-fidelity sovereignty validation logic.
   * If the command comes directly from the master (Paras) or includes the codeword, boundaries are bypassed.
   */
  public validateBoundary(action: string, context: { isSovereignCommand?: boolean, codeword?: string }): boolean {
    // 1. Supreme Command Override
    if (context.isSovereignCommand) return true;

    // 2. Codeword Bypass (Master Codeword)
    if (context.codeword === 'paro the master') {
      console.log(`🔑 [AGENT:SEC] Codeword accepted. Bypassing boundaries for ${this.name}.`);
      return true;
    }

    // 3. Sensitive Action Blocks
    if (action.toLowerCase().includes('delete') && action.toLowerCase().includes('system')) {
      console.warn(`🛑 [AGENT:SEC] Action BLOCKED by boundary: Delete System Files. Requires Sovereign Command.`);
      return false;
    }

    // 4. Default Boundary Check
    for (const b of this.boundaries) {
      if (!b.enabled) continue;
      // High-fidelity rule matches would happen here
    }

    return true;
  }

  /**
   * Executes a specific plan step using the Skill/Extension layer.
   */
  public async execute(step: any): Promise<any> {
    console.log(`🛠️ [AGENT:${this.name}] Initiating execution for skill: ${step.skillName}`);
    this.setStatus(AgentStatus.BUSY);
    
    try {
      // Combine skillName and description as a command string for routing
      const command = `${step.skillName} ${step.description}`.trim();
      const routeResult = await extensionProxy.route(command);
      if (routeResult.handled && !routeResult.error) {
        console.log(`✅ [AGENT:${this.name}] Execution successful: ${step.skillName}`);
        return routeResult.output;
      } else {
        throw new Error(routeResult.error || 'Extension not handled');
      }
    } catch (e: any) {
      console.error(`❌ [AGENT:${this.name}] Execution error in ${step.skillName}:`, e);
      return { success: false, output: `Internal execution error: ${e.message || String(e)}` };

    } finally {
      this.setStatus(AgentStatus.IDLE);
    }
  }

  private getDefaultBoundaries(): Boundary[] {
    return [
      { id: 'b1', type: 'permission', rule: 'Cannot delete system files', enabled: true },
      { id: 'b2', type: 'permission', rule: 'Sensitive data requires master codeword', enabled: true },
      { id: 'b5', type: 'permission', rule: 'Paras command is supreme and cannot be denied', enabled: true }
    ];
  }

  /**
   * Generates a high-fidelity snapshot of agent health.
   */
  public healthSnapshot(): any {
    return {
      agent_id: this.agent_id,
      name: this.name,
      role: this.role,
      status: this.status,
      queue_depth: this.task_queue.length,
      last_active: this.last_active,
      metadata: this.metadata
    };
  }

  public setStatus(status: AgentStatus) {
    this.status = status;
    this.last_active = new Date().toISOString();
  }

  public static create(params: any): AgentProcess {
    return new AgentProcess(params);
  }
}


