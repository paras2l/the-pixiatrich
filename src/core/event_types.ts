// @ts-nocheck
/**
 * PIXI V2 Signal Taxonomy
 * 
 * Defines all standard event types and their payloads.
 * This ensures "Gateway Normalization" across the 20 cognitive modules.
 */

export type EventPriority = 'low' | 'medium' | 'high' | 'critical';

export interface PixiEvent<T = any> {
  id: string;            // Unique UUID for trace-ability
  timestamp: number;     // Performance/Episodic timing
  source: string;        // The module that emitted the signal
  type: string;          // Hierarchical type (e.g., 'perception:voice:wake')
  priority: EventPriority;
  payload: T;
  stateSnapshot?: any;   // [PIXI] Optional state capture for loop prevention
}

/**
 * Standard Signal Categories
 */
export type SystemSignal = 
  | 'system:boot'
  | 'system:shutdown'
  | 'system:error'
  | 'system:heartbeat:tick'
  | 'system:stability:status'
  | 'system:emergency:kill_switch';

export type PerceptionSignal = 
  | 'perception:voice:wake'
  | 'perception:voice:transcript'
  | 'perception:vision:ocr'
  | 'perception:vision:appearance'
  | 'perception:system:window_focus'
  | 'perception:context:snapshot';

export type CognitionSignal = 
  | 'cognition:goal:created'
  | 'cognition:goal:updated'
  | 'cognition:reasoning:start'
  | 'cognition:reasoning:conclusion'
  | 'cognition:emotion:shift'
  | 'brain:heartbeat';

export type ActionSignal = 
  | 'action:tool:invoke'
  | 'action:tool:result'
  | 'action:agent:spawn'
  | 'action:agent:status'
  | 'budget:allocation:failed';

export type MemorySignal = 
  | 'memory:working:update'
  | 'memory:episodic:record'
  | 'memory:semantic:query';

