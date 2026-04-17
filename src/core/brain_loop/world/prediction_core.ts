import { ContextSnapshot } from '../../contracts/domain_contracts.ts';

/**
 * [PIXI] Prediction Signal
 * 
 * REIFIED PIXI PredictionSignal.
 */
export interface PredictionSignal {
  id: string;
  reason: string;
  confidence: number;
  suggestedAction: string;
  timestamp: number;
}

/**
 * [PIXI] Prediction Core
 * 
 * REIFIED PIXI PredictionCore.
 * Analyzes ContextSnapshot to generate proactive signals.
 */
export class PredictionCore {
  private cooldownByReason: Map<string, number> = new Map();

  constructor() {}

  /**
   * Infer proactive signals from the latest world context.
   * Synthesized PIXI predictive logic.
   */
  public async infer(context: ContextSnapshot): Promise<PredictionSignal[]> {
    const predictions: PredictionSignal[] = [];
    const activeTitle = context.activeWindowTitle.toLowerCase();
    const activeApp = (context.foregroundApp || "").toLowerCase();
    const fullContext = `${activeTitle} ${activeApp}`;
    const now = Date.now() / 1000;

    // 1. Trading Research Trigger
    if (this.isOffCooldown('trading_research', 5 * 60, now)) {
      if (/(tradingview|binance|metatrader|stocks?|crypto)/.test(fullContext)) {
        predictions.push(this.createSignal(
          'trading_research',
          'Detected trading workflow in foreground app.',
          0.82,
          'launch_research_agent: gather market news and summarize actionable events',
          now
        ));
      }
    }

    // 2. Focus Break Trigger
    if (this.isOffCooldown('focus_break', 30 * 60, now)) {
      if (context.timeOfDay === 'night' && context.systemBusy) {
        predictions.push(this.createSignal(
          'focus_break',
          'Sustained late-night intensive activity detected.',
          0.64,
          'proactive_reminder: suggest hydration and a 5-minute reset',
          now
        ));
      }
    }

    // 3. Development Workflow Trigger
    if (this.isOffCooldown('dev_assist', 10 * 60, now)) {
      if (/(vscode|github|terminal|powershell|cmd|build|debug)/.test(fullContext)) {
        predictions.push(this.createSignal(
          'dev_assist',
          'Active development detected.',
          0.75,
          'enable_sentinel_mode: monitor for build errors and provide rapid fixes',
          now
        ));
      }
    }

    return predictions;
  }

  private createSignal(sigId: string, reason: string, confidence: number, action: string, now: number): PredictionSignal {
    this.cooldownByReason.set(sigId, now);
    return {
      id: `${sigId}_${Date.now()}`,
      reason,
      confidence,
      suggestedAction: action,
      timestamp: now
    };
  }

  private isOffCooldown(reason: string, cooldownSeconds: number, now: number): boolean {
    const last = this.cooldownByReason.get(reason);
    if (last === undefined) {
      return true;
    }
    return (now - last) >= cooldownSeconds;
  }
}

export const predictionCore = new PredictionCore();
export default predictionCore;
