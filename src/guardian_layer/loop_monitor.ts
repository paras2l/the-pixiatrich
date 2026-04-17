// LoopMonitor for PIXI Guardian Layer (TypeScript)

export interface LoopSignal {
  signalId: string;
  timestamp: string;
  loopType: string;
  sourceModule: string;
  severity: string;
  fingerprint: string;
  summary: string;
  metadata: Record<string, any>;
}

export interface LoopGuardDecision {
  allow: boolean;
  reason: string;
  cooldownSeconds: number;
  maxDepthAllowed: number;
}

export class LoopMonitor {
  // memory: any;
  constructor(/*memory: any, ...params*/) {
    // this.memory = memory;
  }
  // Add methods for loop monitoring as needed
}

