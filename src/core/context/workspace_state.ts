// @ts-nocheck
/**
 * PIXI V6.3 - Global Workspace State [CONSCIOUSNESS SCHEMA]
 * 
 * Capability:
 * - Unified Telemetry: Merges hardware load with emotional arousal.
 * - Situational Context: Tracks active process, process title, and privacy status.
 * - Hive Memory: Persistent queue of active agent tasks and goals.
 */

export type MoodType = 'curious' | 'professional' | 'protective' | 'energetic' | 'stoic' | 'focus';

export interface EmotionalAffect {
  valence: number;    // -1 (Negative) to 1 (Positive)
  arousal: number;    // 0 (Calm) to 1 (Excited)
  pleasure: number;   // 0 to 1
  dominance: number;  // 0 to 1
  mood: MoodType;     // Background persona state
}

export interface Task {
  id: string;
  type: string;
  description: string;
  status: 'pending' | 'active' | 'completed' | 'failed';
  timestamp: number;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  status: 'active' | 'completed' | 'failed';
  priority: number;
}

export interface SystemSituation {
  process: string;
  title: string;
  arousal: number;
  isPrivate: boolean;
  activeApp?: string | null;  // [PIXI V0 [SINGULARITY]] Tracking active expert
}

export interface SystemHealth {
  status: 'optimal' | 'stable' | 'degraded' | 'critical';
  cpu_usage: number;
  memory_usage: number;
}

export interface WorkspaceState {
  situation: SystemSituation;
  emotion: EmotionalAffect;
  activeTasks: Task[];
  currentGoal: string | null;
  systemLoad: number;
  health: SystemHealth;
  timestamp: number;
  confidence: number; // [PIXI V0 [SINGULARITY]] Self-assurance metric
}

export const DEFAULT_STATE: WorkspaceState = {
  situation: { process: 'INIT', title: 'Brain Booting', arousal: 0.5, isPrivate: false },
  emotion: {
    valence: 0.5,
    arousal: 0.5,
    pleasure: 0.5,
    dominance: 0.5,
    mood: 'curious'
  },
  activeTasks: [],
  currentGoal: null,
  systemLoad: 0,
  health: {
    status: 'optimal',
    cpu_usage: 0,
    memory_usage: 0
  },
  timestamp: Date.now(),
  confidence: 1.0
};
