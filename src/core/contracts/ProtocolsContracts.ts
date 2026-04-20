// @ts-nocheck
/**
 * Unified Core Protocols [PIXI V0 [SINGULARITY]]
 */
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type TaskStatus = 'PENDING' | 'ACTIVE' | 'DONE' | 'FAILED' | 'QUARANTINED';

export interface TaskContract {
    id: string;
    missionId: string;    // The 'Root' mission identifier
    lineage: string[];    // Array of ancestor task IDs: [root, child1, child2...]
    task: string;
    params: Record<string, any>;
    priority: TaskPriority;
    status: TaskStatus;
    module: string;
    confidence?: number;
}

export function validateTask(input: any): input is TaskContract {
    return (
        typeof input.id === 'string' &&
        typeof input.task === 'string' &&
        typeof input.params === 'object'
    );
}

/**
 * AgentContract [Core Architecture V6.0]
 */
export type AgentRole = 'PLANNER' | 'CRITIC' | 'EXECUTOR' | 'OBSERVER';

export interface AgentContract {
    agentId: string;
    role: AgentRole;
    capabilities: string[];
    active: boolean;
    lastHeartbeat: number;
}

/**
 * SystemEventContract [Core Architecture V6.0]
 */
export interface SystemEventContract {
    eventId: string;
    topic: string;
    payload: any;
    origin: string;
    timestamp: number;
}

/**
 * MemoryEntryContract [REIFIED PIXI LOGIC]
 */
export interface MemoryEntryContract {
  entryId: string;
  timestamp: string;
  data: any;
  tags: string[];
  source: string;
}
