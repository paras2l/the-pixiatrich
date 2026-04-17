import { SovereignMemory } from '../../core/memory/SovereignMemory';
import * as crypto from 'crypto';

export interface ErrorSignal {
  timestamp: string;
  sourceModule: string;
  severity: string;
  category: string;
  message: string;
  trace?: string;
}

export interface ErrorBurst {
  burstId: string;
  timestamp: string;
  sourceModule: string;
  errorCount: number;
  dominantCategory: string;
  severity: string;
  signals: ErrorSignal[];
}

export class ErrorDetector {
  private memory: SovereignMemory;
  private signalHistory: ErrorSignal[] = [];
  private historyLimit = 1000;
  private burstThreshold = 5;
  private burstWindowMs = 60000; // 1 minute

  constructor(memory: SovereignMemory) {
    this.memory = memory;
  }

  public recordSignal(signal: Omit<ErrorSignal, 'timestamp'>) {
    const fullSignal: ErrorSignal = {
      timestamp: new Date().toISOString(),
      ...signal
    };
    this.signalHistory.push(fullSignal);
    if (this.signalHistory.length > this.historyLimit) this.signalHistory.shift();
  }

  public detectErrorBursts(): ErrorBurst[] {
    const now = Date.now();
    const windowStart = now - this.burstWindowMs;
    
    // Group signals by source within the window
    const recent = this.signalHistory.filter(s => new Date(s.timestamp).getTime() >= windowStart);
    const groups = new Map<string, ErrorSignal[]>();

    for (const signal of recent) {
      const g = groups.get(signal.sourceModule) || [];
      g.push(signal);
      groups.set(signal.sourceModule, g);
    }

    const bursts: ErrorBurst[] = [];
    for (const [source, signals] of groups.entries()) {
      if (signals.length >= this.burstThreshold) {
        bursts.push({
          burstId: `burst-${crypto.randomBytes(4).toString('hex')}`,
          timestamp: new Date().toISOString(),
          sourceModule: source,
          errorCount: signals.length,
          dominantCategory: this.findDominantCategory(signals),
          severity: this.deriveBurstSeverity(signals),
          signals: signals.slice(-10) // keep last 10 for evidence
        });
      }
    }

    return bursts;
  }

  private findDominantCategory(signals: ErrorSignal[]): string {
    const counts = new Map<string, number>();
    for (const s of signals) {
      counts.set(s.category, (counts.get(s.category) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0][0];
  }

  private deriveBurstSeverity(signals: ErrorSignal[]): string {
    if (signals.some(s => s.severity === 'critical')) return 'critical';
    if (signals.length >= this.burstThreshold * 3) return 'critical';
    return 'error';
  }
}
