/**
 * PIXI — CORE BUS CONTEXT [REIFIED]
 * 
 * Provides a decoupled storage for system-wide singletons (EventBus, Workspace).
 * This version uses a generic type for Workspace to resolve broken legacy anchors.
 */

import type { SystemBus } from './event_bus';

export interface GlobalWorkspace {
  id: string;
  config: Record<string, any>;
  metadata: Record<string, any>;
}

let globalBus: SystemBus | null = null;
let globalWorkspace: GlobalWorkspace | null = null;

export const setGlobalBus = (bus: SystemBus) => { globalBus = bus; };
export const getGlobalBus = (): SystemBus | null => globalBus;

export const setGlobalWorkspace = (ws: GlobalWorkspace) => { globalWorkspace = ws; };
export const getGlobalWorkspace = (): GlobalWorkspace | null => globalWorkspace;
