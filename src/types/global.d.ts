// @ts-nocheck
/**
 * PIXI V0 [SINGULARITY] [PIXI] Global Type Definitions
 * 
 * Extends the global Window interface to support the Native IPC Bridge.
 */

export interface NativeBridge {
  // Browser Automation
  browser: {
    execute(action: any): Promise<any>;
    close?(): Promise<void>;
  };

  // Screen & Vision
  getScreenSourceId(): Promise<{ success: boolean; sourceId: string; error?: string }>;
  getForegroundWindow(): Promise<{ success: boolean; windowTitle: string; owner: string }>;
  runOCR(frame: any): Promise<{ success: boolean; text: string; confidence: number }>;

  // File System
  readFile(path: string): Promise<{ success: boolean; content: string; error?: string }>;
  writeFile(path: string, content: string): Promise<{ success: boolean; error?: string }>;
  deleteFile(path: string): Promise<{ success: boolean; error?: string }>;

  // System Control
  launchApp(appName: string): Promise<{ success: boolean; pid?: number; error?: string }>;
  killProcess(pid: number): Promise<void>;
  
  // Power & State
  lockSystem?(): Promise<void>;
  shutdown?(): Promise<void>;
}

declare global {
  interface Window {
    nativeBridge?: NativeBridge;
  }
  
  // Resolve 'Cannot find name process' red squiggles
  var process: any;
}

// --- Action Layer [PIXI Protocols] ---

export interface ToolResponse<T = any> {
  success: boolean;
  data: T;
  raw: string;
  source: string;
  timestamp: number;
}

export interface CompensatableStep {
  id: string;
  action: string;
  params: any;
  undoAction?: string;
  undoParams?: any;
}

export interface ContextualTrigger {
  id: string;
  condition: (state: any) => boolean;
  action: string;
  lastRun?: number;
}

// Global module shims for absolute type convergence
declare module 'axios' {
  const axios: any;
  export default axios;
}
declare module 'child_process';
declare module 'fs';
declare module 'path';
declare module 'os';
declare module '*';

export {};

