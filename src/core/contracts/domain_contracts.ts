/**
 * [PIXI] Domain Contracts
 * 
 * Reified PIXI Sovereign Intelligence Protocol.
 * Defines the formal boundaries between cognitive engines.
 */

export interface DeviceState {
  localDeviceId: string;
  localDeviceStatus: string;
  activeDeviceCount: number;
  totalDeviceCount: number;
  capabilities: string[];
}

export interface ContextSnapshot {
  timestamp: string; // ISO format
  currentApplication: string;
  foregroundApp?: string;
  activeWindowTitle: string;
  userActivity: string;
  inferredActivity?: string; // Bridges ContextManager legacy field
  timeOfDay: string;
  recentConversationSummary?: string;
  systemBusy: boolean;
  environment: {
    primaryApplication: string;
    activeApplications: string[];
    systemMetrics: {
      cpuUsage: number;
      memoryUsage: number;
      timestamp: string;
    };
    [key: string]: any;
  };
  signals: Record<string, any>;
  deviceState: any;
  [key: string]: any;
}

export interface PlanStep {
  stepId: string;
  description: string;
  agentRole: string;
  skillName: string;
  priority?: number;
  parameters?: Record<string, any>;
  estimatedMinutes?: number;
  riskWeight?: number;
}

export interface ExecutionPlan {
  planId: string;
  goal: string;
  strategy?: string;
  rationale?: string;
  confidence?: number;
  steps: PlanStep[];
  metadata?: Record<string, any>;
  createdAt?: string;
}

export interface StepResult {
  stepId: string;
  success: boolean;
  output: string;
  error?: string;
}

export interface OrchestrationReport {
  goal: string;
  stepResults: StepResult[];
  summary?: string;
  status?: 'success' | 'partial' | 'failed';
}

/**
 * Core interface for context collection components.
 */
export interface ContextProvider {
  collect(): Promise<ContextSnapshot>;
}

/**
 * Formal contract for Planner engines.
 */
export interface Planner {
  buildPlan(goal: string, context: ContextSnapshot): Promise<ExecutionPlan>;
}

/**
 * Interface for Skill Execution bridges.
 */
export interface SkillExecutor {
  executeSkill(skillName: string, payload: Record<string, any>): Promise<string>;
}

/**
 * Standard protocol for memory persistence layers.
 */
export interface MemoryStore {
  save(key: string, value: Record<string, any>): Promise<void>;
  get(key: string): Promise<Record<string, any> | null>;
}
