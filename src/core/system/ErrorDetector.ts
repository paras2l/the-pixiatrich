import { MemorySystem } from '../memory/MemorySystem';

/**
 * [PIXI] Error Detection & Burst Analysis
 */

export interface ErrorSignal {
  timestamp: string;
  source: string;
  message: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

export interface ErrorBurst {
  source: string;
  count: number;
  dominant_severity: string;
}

export class ErrorDetector {
  private errorWindow: ErrorSignal[] = [];
  private maxWindowSize = 100;

  constructor(private memory: MemorySystem) {}

  public registerError(e: ErrorSignal): void {
    this.errorWindow.push(e);
    if (this.errorWindow.length > this.maxWindowSize) this.errorWindow.shift();
    
    this.memory.rememberShortTerm(`error:${Date.now()}`, e, ["error", e.severity]);
  }

  public detectBursts(): ErrorBurst[] {
    const now = Date.now();
    const recent = this.errorWindow.filter(e => now - new Date(e.timestamp).getTime() < 60000); // Last 60s

    const bursts: Record<string, number> = {};
    recent.forEach(e => bursts[e.source] = (bursts[e.source] || 0) + 1);

    return Object.entries(bursts)
      .filter(([_, count]) => count >= 3)
      .map(([source, count]) => ({
        source,
        count,
        dominant_severity: this.getDominantSeverity(recent.filter(e => e.source === source))
      }));
  }

  private getDominantSeverity(errors: ErrorSignal[]): string {
    const criticals = errors.filter(e => e.severity === 'critical').length;
    if (criticals > 0) return 'critical';
    return 'high';
  }
}
