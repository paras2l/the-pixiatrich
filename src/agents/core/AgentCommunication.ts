import { eventBus } from '../../core/event_bus.ts';

export interface AgentMessage {
  from: string;
  to: string;
  type: 'task_handoff' | 'info_sharing' | 'alert' | 'status_update';
  payload: any;
  timestamp: number;
}

/**
 * PIXI V0 [SINGULARITY] [PIXI] Agent Communication Bus
 * 
 * Capability:
 * - Distributed Messaging among sub-agents.
 * - Collaborative Workflow Handoffs.
 */
export class AgentCommunication {
  /**
   * Sends a message from one agent to another.
   */
  public async sendMessage(msg: AgentMessage): Promise<void> {
    console.log(`📡 [FLEET:COMM] Agent ${msg.from} -> ${msg.to}: ${msg.type}`);
    
    // Publish to the main system bus so monitors can see it
    eventBus.emit(`agent:comm:${msg.to}`, msg);
    
    if (msg.type === 'alert') {
      eventBus.emit('security:alert', { 
        level: 'info', 
        message: `Fleet Alert from ${msg.from}: ${msg.payload?.message || 'Generic Alert'}` 
      });
    }
  }

  /**
   * Broadcasts a message to all active agents.
   */
  public async broadcast(from: string, payload: any): Promise<void> {
    console.log(`📢 [FLEET:COMM] Broadcast from ${from}`);
    eventBus.emit('agent:comm:broadcast', { from, payload, timestamp: Date.now() });
  }
}

export const agentCommunication = new AgentCommunication();
export default agentCommunication;

