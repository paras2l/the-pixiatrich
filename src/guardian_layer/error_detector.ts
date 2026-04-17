// ErrorDetector for PIXI Guardian Layer (TypeScript)

export interface ErrorSignal {
  signalId: string;
  timestamp: string;
  sourceModule: string;
  category: string;
  severity: string;
  summary: string;
  details: Record<string, any>;
  tags: string[];
}

export interface ErrorBurst {
  burstId: string;
  startedAt: string;
  endedAt: string;
  sourceModule: string;
  errorCount: number;
  dominantCategory: string;
  severity: string;
}

export class ErrorDetector {
  // memory: any;
  private maxSignals: number;
  private burstWindow: number;
  private burstThreshold: number;
  private signals: ErrorSignal[] = [];
  private bursts: ErrorBurst[] = [];

  constructor(/*memory: any,*/ maxSignals = 1500, burstWindowSeconds = 120, burstThreshold = 5) {
    // this.memory = memory;
    this.maxSignals = Math.max(200, maxSignals);
    this.burstWindow = Math.max(15, burstWindowSeconds);
    this.burstThreshold = Math.max(2, burstThreshold);
  }
  // Add methods for error tracking as needed
}

